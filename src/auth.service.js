window.DanceScoreAuth = (() => {
  const firebaseState = window.DanceScoreFirebase;

  function requireFirebase() {
    if (!firebaseState.configured) {
      throw new Error(firebaseState.error || "Firebase is not configured.");
    }
  }

  async function signIn(email, password) {
    requireFirebase();
    const result = await firebaseState.auth.signInWithEmailAndPassword(email, password);
    return getSession();
  }

  async function signOut() {
    requireFirebase();
    await firebaseState.auth.signOut();
  }

  async function getSession() {
    requireFirebase();
    const user = firebaseState.auth.currentUser;
    if (!user) return null;

    const token = await user.getIdTokenResult(true);
    const profileSnap = await firebaseState.db.collection("users").doc(user.uid).get();
    const profile = profileSnap.exists ? profileSnap.data() : null;
    const role = token.claims.role || (profile && profile.role) || "viewer";

    return {
      uid: user.uid,
      email: user.email,
      displayName: profile && profile.displayName || user.displayName || user.email,
      role,
      assignedCompetitions: profile && profile.assignedCompetitions || []
    };
  }

  function observeSession(callback) {
    requireFirebase();
    return firebaseState.auth.onAuthStateChanged(async user => {
      if (!user) {
        callback(null);
        return;
      }
      try {
        callback(await getSession());
      } catch (error) {
        callback(null, error);
      }
    });
  }

  async function hasRole(allowedRoles) {
    const session = await getSession();
    return Boolean(session && allowedRoles.includes(session.role));
  }

  return {
    signIn,
    signOut,
    getSession,
    observeSession,
    hasRole
  };
})();
