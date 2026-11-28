window.DanceScoreJudge = (() => {
  const state = window.DanceScoreFirebase;

  function requireFirebase() {
    if (!state.configured) throw new Error(state.error || "Firebase is not configured.");
  }

  function callable(name) {
    requireFirebase();
    return state.functions.httpsCallable(name);
  }

  async function submitRecallMarks(data) {
    const result = await callable("submitRecallMarks")(data);
    return result.data;
  }

  async function submitFinalRanking(data) {
    const result = await callable("submitFinalRanking")(data);
    return result.data;
  }

  async function submitComponentScores(data) {
    const result = await callable("submitComponentScores")(data);
    return result.data;
  }

  async function calculateRoundResult(data) {
    const result = await callable("calculateRoundResult")(data);
    return result.data;
  }

  async function publishResults(data) {
    const result = await callable("publishCompetitionResults")(data);
    return result.data;
  }

  async function syncPendingSubmissions() {
    requireFirebase();
    const pending = await window.DanceScoreOffline.getPendingSubmissions();
    if (!pending.length) return { synced: 0, remaining: 0 };

    let synced = 0;
    for (const submission of pending) {
      const payload = submission.payload || {};
      try {
        if (submission.submissionType === "recall") {
          await submitRecallMarks({ ...payload, offlineClientId: submission.clientSubmissionId });
        } else if (submission.submissionType === "ranking") {
          await submitFinalRanking({ ...payload, offlineClientId: submission.clientSubmissionId });
        } else if (submission.submissionType === "component") {
          await submitComponentScores({ ...payload, offlineClientId: submission.clientSubmissionId });
        } else {
          continue;
        }
        await window.DanceScoreOffline.deleteSubmission(submission.clientSubmissionId);
        synced += 1;
      } catch (error) {
        await window.DanceScoreOffline.updateSubmission(submission.clientSubmissionId, {
          status: "conflict",
          errorCode: error.code || "sync_failed",
          errorMessage: error.message
        });
      }
    }

    const remaining = await window.DanceScoreOffline.getPendingSubmissions();
    return { synced, remaining: remaining.length };
  }

  return {
    submitRecallMarks,
    submitFinalRanking,
    submitComponentScores,
    calculateRoundResult,
    publishResults,
    syncPendingSubmissions
  };
})();
