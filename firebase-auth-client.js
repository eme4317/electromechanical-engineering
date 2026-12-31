import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword as firebaseCreateUser,
  signInWithEmailAndPassword as firebaseSignIn,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  sendEmailVerification as firebaseSendEmailVerification,
  reload as firebaseReload
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const firebaseConfig = Object.freeze({
  apiKey: "AIzaSyAWTOa9tWqJ-MzdISqmCpvBU9ovys0v_dI",
  authDomain: "eme-learning-platform.firebaseapp.com",
  projectId: "eme-learning-platform",
  storageBucket: "eme-learning-platform.firebasestorage.app",
  messagingSenderId: "283912313931",
  appId: "1:283912313931:web:9934869b5b64a7695941ce",
  measurementId: "G-TMDEWXVPD1"
});

// Firebase may initialize only on the dedicated PR branch alias for approved preview testing.
// All deployment-specific preview URLs, other branches, and production remain disconnected.
const FIREBASE_AUTH_PREVIEW_TEST_ENABLED = true;
const APPROVED_PREVIEW_ORIGIN =
  "https://ai-tutor-isolated.electromechanical-engineering.pages.dev";
const FIREBASE_AUTH_RELEASE_ENABLED = false;
const isApprovedPreviewOrigin = FIREBASE_AUTH_PREVIEW_TEST_ENABLED &&
  window.location.origin === APPROVED_PREVIEW_ORIGIN;
const isProductionOrigin = FIREBASE_AUTH_RELEASE_ENABLED &&
  window.location.origin === "https://electromechanical-engineering.pages.dev";
// Account creation stays disabled on the public preview alias; only an explicitly
// enabled production release may expose sign-up to learners.
const allowAccountCreation = isProductionOrigin;
const app = isApprovedPreviewOrigin || isProductionOrigin ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;

function previewAuthError() {
  const error = new Error("Firebase authentication is disabled on development previews.");
  error.code = "auth/preview-disabled";
  return error;
}

function onAuthStateChanged(_auth, callback) {
  if (!auth) {
    queueMicrotask(() => callback(null));
    return () => {};
  }
  return firebaseOnAuthStateChanged(auth, callback);
}

function createUserWithEmailAndPassword(_auth, email, password) {
  if (!auth) return Promise.reject(previewAuthError());
  return firebaseCreateUser(auth, email, password);
}

function signInWithEmailAndPassword(_auth, email, password) {
  if (!auth) return Promise.reject(previewAuthError());
  return firebaseSignIn(auth, email, password);
}

function signOut() {
  if (!auth) return Promise.reject(previewAuthError());
  return firebaseSignOut(auth);
}

function sendEmailVerification(user) {
  if (!auth) return Promise.reject(previewAuthError());
  return firebaseSendEmailVerification(user);
}

function reload(user) {
  if (!auth) return Promise.reject(previewAuthError());
  return firebaseReload(user);
}

export {
  auth,
  allowAccountCreation,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  reload
};
