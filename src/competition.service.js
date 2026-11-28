window.DanceScoreCompetition = (() => {
  const state = window.DanceScoreFirebase;

  function requireFirebase() {
    if (!state.configured) {
      throw new Error(state.error || "Firebase is not configured.");
    }
  }

  async function saveCompetition(competitionId, data) {
    requireFirebase();
    const ref = state.db.collection("competitions").doc(competitionId);
    await ref.set({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    return ref;
  }

  async function createCompetition(data) {
    requireFirebase();
    const ref = state.db.collection("competitions").doc();
    await ref.set({
      ...data,
      status: data.status || "draft",
      visibility: data.visibility || "draft",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return { id: ref.id, ref };
  }

  async function getCompetition(competitionId) {
    requireFirebase();
    const snap = await state.db.collection("competitions").doc(competitionId).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async function listActiveCompetitions() {
    requireFirebase();
    const snapshot = await state.db.collection("competitions")
      .where("status", "in", ["draft", "active"])
      .orderBy("competitionDate", "desc")
      .get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  async function createRound(competitionId, roundId, data) {
    requireFirebase();
    const ref = state.db.collection("competitions").doc(competitionId)
      .collection("rounds").doc(roundId);
    await ref.set({
      ...data,
      status: data.status || "draft",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    return { id: ref.id, ref };
  }

  async function saveCoupleRegistration(data) {
    requireFirebase();
    const ref = state.db.collection("coupleRegistrations").doc();
    await ref.set({
      ...data,
      registrationStatus: data.registrationStatus || "registered",
      checkInStatus: data.checkInStatus || "pending",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return { id: ref.id, ref };
  }

  async function assignJudge(competitionId, roundId, judgeUid, assignment) {
    requireFirebase();
    const ref = state.db.collection("competitions").doc(competitionId)
      .collection("rounds").doc(roundId)
      .collection("judgeAssignments").doc(judgeUid);
    await ref.set({
      ...assignment,
      judgeUserId: judgeUid,
      isActive: true,
      submissionStatus: "pending",
      submittedAt: null,
      confirmedAt: null,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    return { id: ref.id, ref };
  }

  async function removeJudge(competitionId, roundId, judgeUid) {
    requireFirebase();
    await state.db.collection("competitions").doc(competitionId)
      .collection("rounds").doc(roundId)
      .collection("judgeAssignments").doc(judgeUid)
      .update({
        isActive: false,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
  }

  async function recordCheckIn(data) {
    requireFirebase();
    const ref = state.db.collection("competitions").doc(data.competitionId)
      .collection("checkIns").doc();
    await ref.set({
      competitionRef: state.db.collection("competitions").doc(data.competitionId),
      subjectType: data.subjectType,
      subjectRef: data.subjectRef || null,
      registrationRef: data.registrationRef || null,
      qrRef: data.qrRef || null,
      checkedInBy: data.checkedInBy,
      checkedInAt: firebase.firestore.FieldValue.serverTimestamp(),
      deviceId: data.deviceId || null,
      location: data.location || null,
      status: data.status || "valid",
      notes: data.notes || null,
      offlineClientId: data.offlineClientId || null
    });
    return { id: ref.id, ref };
  }

  return {
    saveCompetition,
    createCompetition,
    getCompetition,
    listActiveCompetitions,
    createRound,
    saveCoupleRegistration,
    assignJudge,
    removeJudge,
    recordCheckIn
  };
})();
