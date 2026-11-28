window.DanceScoreQR = (() => {
  const state = window.DanceScoreFirebase;

  function requireFirebase() {
    if (!state.configured) throw new Error(state.error || "Firebase is not configured.");
  }

  async function hashToken(token) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error("Secure QR hashing is not available in this browser.");
    }
    const bytes = new TextEncoder().encode(token);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  async function verifyToken(token, competitionId) {
    requireFirebase();
    const tokenHash = await hashToken(token);
    const snapshot = await state.db.collection("qrRecords")
      .where("tokenHash", "==", tokenHash)
      .where("competitionRef", "==", state.db.collection("competitions").doc(competitionId))
      .limit(1)
      .get();

    if (snapshot.empty) return { valid: false, reason: "QR record was not found." };
    const qr = snapshot.docs[0];
    const data = qr.data();
    if (data.status !== "active") return { valid: false, reason: "QR record is not active." };
    if (data.expiresAt && data.expiresAt.toMillis() < Date.now()) {
      return { valid: false, reason: "QR record has expired." };
    }
    return { valid: true, qrId: qr.id, data };
  }

  async function recordCheckIn(competitionId, data) {
    return window.DanceScoreCompetition.recordCheckIn({
      ...data,
      competitionId
    });
  }

  return { hashToken, verifyToken, recordCheckIn };
})();
