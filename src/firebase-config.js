window.DanceScoreFirebase = {
  app: null,
  auth: null,
  db: null,
  storage: null,
  functions: null,
  configured: false,
  error: null
};

const firebaseConfig = window.FIREBASE_CONFIG || null;

function isUsableFirebaseConfig(config) {
  return Boolean(
    config &&
    config.apiKey &&
    config.authDomain &&
    config.projectId &&
    config.appId
  );
}

try {
  if (!isUsableFirebaseConfig(firebaseConfig)) {
    window.DanceScoreFirebase.error =
      "Firebase configuration is missing. Add window.FIREBASE_CONFIG before loading the application.";
  } else if (!window.firebase) {
    window.DanceScoreFirebase.error =
      "Firebase SDK failed to load. Check network access and CDN availability.";
  } else {
    window.DanceScoreFirebase.app = firebase.initializeApp(firebaseConfig);
    window.DanceScoreFirebase.auth = firebase.auth();
    window.DanceScoreFirebase.db = firebase.firestore();
    window.DanceScoreFirebase.storage = firebase.storage();
    window.DanceScoreFirebase.functions = firebase.functions();
    window.DanceScoreFirebase.configured = true;
  }
} catch (error) {
  window.DanceScoreFirebase.error =
    `Firebase initialization failed: ${error.message || "Unknown error"}`;
}
