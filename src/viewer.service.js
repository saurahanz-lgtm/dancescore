window.DanceScoreViewer = (() => {
  const state = window.DanceScoreFirebase;

  function requireFirebase() {
    if (!state.configured) throw new Error(state.error || "Firebase is not configured.");
  }

  async function listPublishedCompetitions() {
    requireFirebase();
    const snapshot = await state.db.collection("competitions")
      .where("status", "==", "completed")
      .where("visibility", "==", "public")
      .get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  async function getPublishedRoundResult(competitionId, roundId) {
    requireFirebase();
    const roundRef = state.db.collection("competitions").doc(competitionId)
      .collection("rounds").doc(roundId);
    const roundSnap = await roundRef.get();
    if (!roundSnap.exists || roundSnap.data().status !== "published") {
      return null;
    }
    const resultSnap = await roundRef.collection("results").doc("official").get();
    return resultSnap.exists ? { id: resultSnap.id, ...resultSnap.data() } : null;
  }

  async function listPublishedRounds(competitionId) {
    requireFirebase();
    const snapshot = await state.db.collection("competitions").doc(competitionId)
      .collection("rounds")
      .where("status", "==", "published")
      .get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  async function getAthleteRecords(athleteId) {
    requireFirebase();
    const snapshot = await state.db.collection("athletes").doc(athleteId)
      .collection("performanceRecords")
      .get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  return {
    listPublishedCompetitions,
    getPublishedRoundResult,
    listPublishedRounds,
    getAthleteRecords
  };
})();
