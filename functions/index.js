const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue, Timestamp } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

function requireAuth(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication is required.");
  }
  return request.auth;
}

function requireRole(request, allowedRoles) {
  const auth = requireAuth(request);
  if (!allowedRoles.includes(auth.token.role)) {
    throw new HttpsError("permission-denied", "You do not have permission for this operation.");
  }
  return auth;
}

function assertRoundOpen(round) {
  if (!round || round.status !== "open") {
    throw new HttpsError("failed-precondition", "The round is not open for judging.");
  }
}

async function audit(actor, action, targetRef, competitionRef, roundRef, before, after, reason = null) {
  await db.collection("auditLogs").add({
    actorId: actor.uid,
    actorRole: actor.token.role || "unknown",
    actorName: actor.token.name || "",
    action,
    targetRef,
    competitionRef: competitionRef || null,
    roundRef: roundRef || null,
    beforeState: before || null,
    afterState: after || null,
    reason,
    source: "function",
    createdAt: Timestamp.now()
  });
}

exports.assignUserRole = onCall(async request => {
  requireRole(request, ["super_admin", "admin"]);
  const { uid, role } = request.data || {};
  const allowedRoles = ["super_admin", "admin", "staff", "judge", "viewer", "athlete"];
  if (!uid || !allowedRoles.includes(role)) {
    throw new HttpsError("invalid-argument", "A valid UID and role are required.");
  }

  await getAuth().setCustomUserClaims(uid, { role });
  await db.collection("users").doc(uid).set({
    role,
    status: "active",
    updatedAt: Timestamp.now()
  }, { merge: true });

  await audit(
    request.auth,
    "user.role_assigned",
    db.collection("users").doc(uid),
    null,
    null,
    null,
    { role }
  );
  return { success: true, uid, role };
});

exports.submitRecallMarks = onCall(async request => {
  const auth = requireRole(request, ["judge", "admin", "super_admin"]);
  const { competitionId, roundId, marks, offlineClientId } = request.data || {};
  if (!competitionId || !roundId || !Array.isArray(marks)) {
    throw new HttpsError("invalid-argument", "Competition, round, and marks are required.");
  }

  const roundRef = db.collection("competitions").doc(competitionId)
    .collection("rounds").doc(roundId);
  const roundSnap = await roundRef.get();
  assertRoundOpen(roundSnap.data());

  const assignmentSnap = await roundRef.collection("judgeAssignments").doc(auth.uid).get();
  if (!assignmentSnap.exists) {
    throw new HttpsError("permission-denied", "Judge is not assigned to this round.");
  }

  const submissionRef = roundRef.collection("recallSubmissions").doc(auth.uid);
  if ((await submissionRef.get()).exists) {
    throw new HttpsError("already-exists", "A recall submission already exists for this judge.");
  }

  const round = roundSnap.data();
  const eligibleIds = new Set((round.eligibleCoupleRefs || []).map(ref => ref.id));
  if (marks.length === 0 || marks.some(mark => !eligibleIds.has(mark.roundCoupleId))) {
    throw new HttpsError("invalid-argument", "Recall marks contain an invalid couple.");
  }

  await db.runTransaction(async transaction => {
    transaction.set(submissionRef, {
      judgeUserId: auth.uid,
      judgeNumber: assignmentSnap.data().judgeNumber,
      roundRef,
      marks,
      submissionStatus: "submitted",
      offlineClientId: offlineClientId || null,
      submittedAtClient: null,
      submittedAtServer: Timestamp.now(),
      synchronizedAt: Timestamp.now(),
      isSynced: true,
      isLate: false,
      version: 1,
      rejectionReason: null,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    transaction.update(roundRef.collection("judgeAssignments").doc(auth.uid), {
      submissionStatus: "submitted",
      submittedAt: Timestamp.now(),
      confirmedAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
  });

  await audit(
    auth,
    "recall.submitted",
    submissionRef,
    roundRef.parent.parent,
    roundRef,
    null,
    { submissionStatus: "submitted" }
  );
  return { success: true, submissionId: auth.uid };
});

exports.submitFinalRanking = onCall(async request => {
  const auth = requireRole(request, ["judge", "admin", "super_admin"]);
  const { competitionId, roundId, rankings, offlineClientId } = request.data || {};
  if (!competitionId || !roundId || !Array.isArray(rankings)) {
    throw new HttpsError("invalid-argument", "Competition, round, and rankings are required.");
  }

  const roundRef = db.collection("competitions").doc(competitionId)
    .collection("rounds").doc(roundId);
  const roundSnap = await roundRef.get();
  assertRoundOpen(roundSnap.data());

  const assignmentRef = roundRef.collection("judgeAssignments").doc(auth.uid);
  const assignmentSnap = await assignmentRef.get();
  if (!assignmentSnap.exists) {
    throw new HttpsError("permission-denied", "Judge is not assigned to this round.");
  }

  const ranks = rankings.map(entry => entry.rank);
  if (new Set(ranks).size !== ranks.length || ranks.some(rank => !Number.isInteger(rank) || rank < 1)) {
    throw new HttpsError("invalid-argument", "Final ranks must be unique positive integers.");
  }

  const submissionRef = roundRef.collection("finalRankingSubmissions").doc(auth.uid);
  if ((await submissionRef.get()).exists) {
    throw new HttpsError("already-exists", "A final ranking already exists for this judge.");
  }

  await db.runTransaction(async transaction => {
    transaction.set(submissionRef, {
      judgeUserId: auth.uid,
      judgeNumber: assignmentSnap.data().judgeNumber,
      roundRef,
      rankings,
      submissionStatus: "submitted",
      offlineClientId: offlineClientId || null,
      submittedAtClient: null,
      submittedAtServer: Timestamp.now(),
      isSynced: true,
      isLate: false,
      version: 1,
      rejectionReason: null,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    transaction.update(assignmentRef, {
      submissionStatus: "submitted",
      submittedAt: Timestamp.now(),
      confirmedAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
  });

  await audit(
    auth,
    "ranking.submitted",
    submissionRef,
    roundRef.parent.parent,
    roundRef,
    null,
    { submissionStatus: "submitted" }
  );
  return { success: true, submissionId: auth.uid };
});

exports.submitComponentScores = onCall(async request => {
  const auth = requireRole(request, ["judge", "admin", "super_admin"]);
  const { competitionId, roundId, danceId, scores, offlineClientId } = request.data || {};
  if (!competitionId || !roundId || !danceId || !Array.isArray(scores)) {
    throw new HttpsError("invalid-argument", "Competition, round, dance, and scores are required.");
  }

  const roundRef = db.collection("competitions").doc(competitionId)
    .collection("rounds").doc(roundId);
  const roundSnap = await roundRef.get();
  assertRoundOpen(roundSnap.data());

  const assignmentRef = roundRef.collection("judgeAssignments").doc(auth.uid);
  if (!(await assignmentRef.get()).exists) {
    throw new HttpsError("permission-denied", "Judge is not assigned to this round.");
  }

  for (const score of scores) {
    for (const criterion of ["TQ", "MM", "PS", "CP"]) {
      const value = score[criterion];
      if (typeof value !== "number" || value < 1 || value > 10) {
        throw new HttpsError("invalid-argument", "Each criterion must be scored from 1 to 10.");
      }
    }
  }

  const submissionRef = roundRef.collection("componentScoreSubmissions")
    .doc(`${auth.uid}_${danceId}`);

  await submissionRef.set({
    judgeUserId: auth.uid,
    judgeNumber: (await assignmentRef.get()).data().judgeNumber,
    roundRef,
    danceId,
    scores,
    submissionStatus: "submitted",
    submittedAtClient: null,
    submittedAtServer: Timestamp.now(),
    isSynced: true,
    offlineClientId: offlineClientId || null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  });

  await audit(
    auth,
    "components.submitted",
    submissionRef,
    roundRef.parent.parent,
    roundRef,
    null,
    { danceId, submissionStatus: "submitted" }
  );
  return { success: true, submissionId: submissionRef.id };
});

exports.calculateRoundResult = onCall(async request => {
  const auth = requireRole(request, ["admin", "super_admin"]);
  const { competitionId, roundId } = request.data || {};
  if (!competitionId || !roundId) {
    throw new HttpsError("invalid-argument", "Competition and round are required.");
  }

  const roundRef = db.collection("competitions").doc(competitionId)
    .collection("rounds").doc(roundId);
  const roundSnap = await roundRef.get();
  if (!roundSnap.exists) {
    throw new HttpsError("not-found", "Round was not found.");
  }

  const round = roundSnap.data();
  if (!["closed", "calculating", "calculated"].includes(round.status)) {
    throw new HttpsError("failed-precondition", "The round must be closed before calculation.");
  }

  await roundRef.update({ status: "calculating", updatedAt: Timestamp.now() });

  let rankings = [];
  let qualificationResults = [];
  let componentTotals = [];

  if (round.scoringMethod === "majority_recall") {
    const submissions = await roundRef.collection("recallSubmissions").get();
    const threshold = round.qualifiedCount || Math.ceil(submissions.size / 2);
    const coupleTotals = {};

    for (const submissionSnap of submissions.docs) {
      for (const mark of submissionSnap.data().marks) {
        if (mark.recalled) {
          coupleTotals[mark.roundCoupleId] = (coupleTotals[mark.roundCoupleId] || 0) + 1;
        }
      }
    }

    qualificationResults = Object.entries(coupleTotals).map(([roundCoupleId, recallCount]) => ({
      roundCoupleId,
      recallCount,
      judgeCount: submissions.size,
      qualified: recallCount >= threshold,
      qualificationReason: "majority_recall"
    }));
  } else if (round.scoringMethod === "skating") {
    const submissions = await roundRef.collection("finalRankingSubmissions").get();
    const placementMarks = {};

    for (const submissionSnap of submissions.docs) {
      for (const entry of submissionSnap.data().rankings) {
        if (!placementMarks[entry.roundCoupleId]) {
          placementMarks[entry.roundCoupleId] = [];
        }
        placementMarks[entry.roundCoupleId].push(entry.rank);
      }
    }

    rankings = Object.entries(placementMarks).map(([roundCoupleId, marks]) => {
      const sum = marks.reduce((total, rank) => total + rank, 0);
      const sorted = [...marks].sort((a, b) => a - b);
      return {
        roundCoupleId,
        placementMarks: marks,
        sumOfPlacements: sum,
        majorityPlacement: sorted[Math.floor(sorted.length / 2)],
        tieBreakDetails: {}
      };
    }).sort((a, b) =>
      a.majorityPlacement - b.majorityPlacement ||
      a.sumOfPlacements - b.sumOfPlacements
    ).map((entry, index) => ({ ...entry, rank: index + 1 }));
  } else if (round.scoringMethod === "component") {
    const submissions = await roundRef.collection("componentScoreSubmissions").get();
    const totals = {};

    for (const submissionSnap of submissions.docs) {
      const submission = submissionSnap.data();
      for (const score of submission.scores) {
        const total = ["TQ", "MM", "PS", "CP"].reduce(
          (sum, criterion) => sum + score[criterion],
          0
        );
        if (!totals[score.roundCoupleId]) {
          totals[score.roundCoupleId] = { total: 0, count: 0 };
        }
        totals[score.roundCoupleId].total += total;
        totals[score.roundCoupleId].count += 1;
      }
    }

    componentTotals = Object.entries(totals).map(([roundCoupleId, value]) => ({
      roundCoupleId,
      totalComponentScore: value.total,
      averageComponentScore: value.count ? value.total / value.count : 0
    })).sort((a, b) => b.averageComponentScore - a.averageComponentScore)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));
  } else {
    throw new HttpsError(
      "failed-precondition",
      "The round scoring method is not supported."
    );
  }

  const resultRef = roundRef.collection("results").doc("official");
  await db.runTransaction(async transaction => {
    transaction.set(resultRef, {
      calculationMethod: round.scoringMethod,
      resultStatus: "draft",
      rankings,
      qualificationResults,
      componentTotals,
      calculatedAt: Timestamp.now(),
      calculatedBy: auth.uid,
      calculationVersion: 1,
      verifiedAt: null,
      verifiedBy: null,
      publishedAt: null,
      publishedBy: null,
      sourceSubmissionIds: [],
      auditRef: null
    });
    transaction.update(roundRef, {
      status: "calculated",
      updatedAt: Timestamp.now()
    });
  });

  await audit(
    auth,
    "ranking.calculated",
    resultRef,
    roundRef.parent.parent,
    roundRef,
    null,
    { resultStatus: "draft", calculationMethod: round.scoringMethod }
  );
  return { success: true, resultId: resultRef.id };
});

exports.publishCompetitionResults = onCall(async request => {
  const auth = requireRole(request, ["admin", "super_admin"]);
  const { competitionId, roundId } = request.data || {};
  if (!competitionId || !roundId) {
    throw new HttpsError("invalid-argument", "Competition and round are required.");
  }

  const roundRef = db.collection("competitions").doc(competitionId)
    .collection("rounds").doc(roundId);
  const resultRef = roundRef.collection("results").doc("official");
  const [roundSnap, resultSnap] = await Promise.all([roundRef.get(), resultRef.get()]);

  if (!roundSnap.exists || !resultSnap.exists) {
    throw new HttpsError("not-found", "Round or calculated result was not found.");
  }
  if (roundSnap.data().status !== "calculated") {
    throw new HttpsError("failed-precondition", "The result must be calculated before publication.");
  }

  await db.runTransaction(async transaction => {
    transaction.update(resultRef, {
      resultStatus: "published",
      publishedAt: Timestamp.now(),
      publishedBy: auth.uid,
      verifiedAt: Timestamp.now(),
      verifiedBy: auth.uid
    });
    transaction.update(roundRef, {
      status: "published",
      publishedAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
  });

  await audit(
    auth,
    "ranking.published",
    resultRef,
    roundRef.parent.parent,
    roundRef,
    null,
    { resultStatus: "published" }
  );
  return { success: true };
});
