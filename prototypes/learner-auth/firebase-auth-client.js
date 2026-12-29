/**
 * EME learner authentication client foundation.
 * Isolated prototype: not imported by public pages and not deployed.
 */
import { getApps, initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  browserSessionPersistence, createUserWithEmailAndPassword, getAuth, getIdToken,
  onAuthStateChanged, reload, sendEmailVerification,
  sendPasswordResetEmail, setPersistence, signInWithEmailAndPassword,
  signInWithPopup, signOut, GoogleAuthProvider,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const APP_NAME = "eme-learning-platform-client";
const FIREBASE_CONFIG = Object.freeze({
  apiKey: "AIzaSyAWTOa9tWqJ-MzdISqmCpvBU9ovys0v_dI",
  authDomain: "eme-learning-platform.firebaseapp.com",
  projectId: "eme-learning-platform",
  storageBucket: "eme-learning-platform.firebasestorage.app",
  messagingSenderId: "283912313931",
  appId: "1:283912313931:web:9934869b5b64a7695941ce",
});

let authInitialization;
let authInstance;

function authError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

const SAFE_ERROR_MESSAGES = Object.freeze({
  "auth/email-already-in-use": "An account already exists for this email address.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password": "Choose a stronger password.",
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/user-disabled": "This account is disabled. Contact EME support.",
  "auth/too-many-requests": "Too many attempts. Wait a while and try again.",
  "auth/network-request-failed": "Network connection failed. Check your connection and try again.",
  "auth/popup-blocked": "The sign-in window was blocked. Allow pop-ups for this site and try again.",
  "auth/not-initialized": "EME sign-in is still loading. Wait a moment and try again.",
  "auth/operation-not-allowed": "This sign-in method is not enabled for EME.",
  "auth/unauthorized-domain": "This website domain is not authorized for EME sign-in.",
  "auth/requires-recent-login": "Sign in again before repeating this sensitive action.",
  "auth/no-current-user": "Sign in before continuing.",
  "auth/email-not-verified": "Verify your email address before syncing learning progress.",
  "auth/browser-required": "EME sign-in requires a supported web browser.",
  "auth/invalid-callback": "A valid authentication-state callback is required.",
});

export function toSafeAuthError(error) {
  const code = typeof error?.code === "string" ? error.code : "auth/unknown";
  return authError(code, SAFE_ERROR_MESSAGES[code] || "Sign-in could not be completed. Please try again.");
}

export async function initializeEmEAuth() {
  if (typeof window === "undefined") {
    throw authError("auth/browser-required", "EME sign-in requires a supported web browser.");
  }
  if (!authInitialization) {
    authInitialization = (async () => {
      const existing = getApps().find((app) => app.name === APP_NAME);
      const app = existing || initializeApp(FIREBASE_CONFIG, APP_NAME);
      const auth = getAuth(app);
      await setPersistence(auth, browserSessionPersistence);
      authInstance = auth;
      return auth;
    })().catch((error) => {
      authInitialization = undefined;
      throw toSafeAuthError(error);
    });
  }
  return authInitialization;
}

export async function registerWithEmailPassword(email, password) {
  try {
    const auth = await initializeEmEAuth();
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    try {
      await sendEmailVerification(credential.user);
      return { user: credential.user, verificationEmailSent: true, verificationError: null };
    } catch (verificationError) {
      return { user: credential.user, verificationEmailSent: false, verificationError: toSafeAuthError(verificationError) };
    }
  } catch (error) {
    throw toSafeAuthError(error);
  }
}

export async function signInWithEmailPassword(email, password) {
  try {
    const auth = await initializeEmEAuth();
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return credential.user;
  } catch (error) {
    throw toSafeAuthError(error);
  }
}

/**
 * Call initializeEmEAuth() during page startup before enabling the Google button.
 * Starting signInWithPopup synchronously in the click handler preserves browser
 * user activation, which is important on mobile browsers.
 */
export function signInWithGooglePopup() {
  if (!authInstance) {
    return Promise.reject(authError("auth/not-initialized", "EME sign-in is still loading."));
  }
  // Do not await initialization here: popup creation must begin in the user gesture.
  return signInWithPopup(authInstance, new GoogleAuthProvider())
    .then((credential) => credential.user)
    .catch((error) => { throw toSafeAuthError(error); });
}

export async function resendVerificationEmail() {
  try {
    const auth = await initializeEmEAuth();
    const user = auth.currentUser;
    if (!user) throw authError("auth/no-current-user", "Sign in before requesting a verification email.");
    if (user.emailVerified) return { alreadyVerified: true };
    await sendEmailVerification(user);
    return { alreadyVerified: false, sent: true };
  } catch (error) {
    throw toSafeAuthError(error);
  }
}

export async function requestPasswordReset(email) {
  try {
    const auth = await initializeEmEAuth();
    await sendPasswordResetEmail(auth, email.trim());
    return { sent: true };
  } catch (error) {
    throw toSafeAuthError(error);
  }
}

export async function signOutLearner() {
  try {
    const auth = await initializeEmEAuth();
    await signOut(auth);
  } catch (error) {
    throw toSafeAuthError(error);
  }
}

export async function observeLearnerAuthState(callback) {
  if (typeof callback !== "function") {
    throw authError("auth/invalid-callback", "A valid authentication-state callback is required.");
  }
  const auth = await initializeEmEAuth();
  return onAuthStateChanged(auth, callback, (error) => callback(null, toSafeAuthError(error)));
}

/** Return a token only after email verification; never store or transmit it here. */
export async function getVerifiedLearnerIdToken() {
  const auth = await initializeEmEAuth();
  const user = auth.currentUser;
  if (!user) throw authError("auth/no-current-user", "Sign in to continue.");
  try {
    await reload(user);
  } catch (error) {
    throw toSafeAuthError(error);
  }
  if (!user.emailVerified) {
    throw authError("auth/email-not-verified", "Verify your email address before syncing learning progress.");
  }
  try {
    return await getIdToken(user, true);
  } catch (error) {
    throw toSafeAuthError(error);
  }
}
