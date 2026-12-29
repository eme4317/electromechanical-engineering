import {
  initializeEmEAuth,
  registerWithEmailPassword,
  signInWithEmailPassword,
  signInWithGooglePopup,
  resendVerificationEmail,
  requestPasswordReset,
  signOutLearner,
  observeLearnerAuthState,
  getVerifiedLearnerIdToken,
} from "./firebase-auth-client.js";

const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const status = document.querySelector("#status");
const accountStatus = document.querySelector("#accountStatus");
const buttons = [...document.querySelectorAll("button")];
let ready = false;

function showStatus(message) {
  status.textContent = message;
}

function setBusy(busy) {
  buttons.forEach((button) => { button.disabled = busy || !ready; });
}

function credentialsAreValid() {
  if (!emailInput.reportValidity()) return false;
  if (!passwordInput.reportValidity()) return false;
  return true;
}

async function finishAction(promise, successMessage) {
  setBusy(true);
  try {
    const result = await promise;
    showStatus(typeof successMessage === "function" ? successMessage(result) : successMessage);
  } catch (error) {
    showStatus(error?.message || "The test action could not be completed.");
  } finally {
    setBusy(false);
  }
}

document.querySelector("#register").addEventListener("click", () => {
  if (!credentialsAreValid()) return;
  finishAction(
    registerWithEmailPassword(emailInput.value, passwordInput.value),
    (result) => result.verificationEmailSent
      ? "Test account created. Check the test inbox for the verification email."
      : "Test account created, but the verification email could not be sent. Use Resend verification email. " + (result.verificationError?.message || "")
  );
});

document.querySelector("#emailSignIn").addEventListener("click", () => {
  if (!credentialsAreValid()) return;
  finishAction(signInWithEmailPassword(emailInput.value, passwordInput.value), "Email/password sign-in completed.");
});

document.querySelector("#googleSignIn").addEventListener("click", () => {
  // Start the popup immediately in this click handler, before any await.
  const popupPromise = signInWithGooglePopup();
  finishAction(popupPromise, "Google sign-in completed.");
});

document.querySelector("#resendVerification").addEventListener("click", () => {
  finishAction(
    resendVerificationEmail(),
    (result) => result.alreadyVerified ? "This account is already email-verified." : "Verification email sent. Check the test inbox."
  );
});

document.querySelector("#passwordReset").addEventListener("click", () => {
  if (!emailInput.reportValidity()) return;
  finishAction(requestPasswordReset(emailInput.value), "If an account exists for this address, a password-reset email has been sent.");
});

document.querySelector("#tokenCheck").addEventListener("click", () => {
  const tokenPromise = getVerifiedLearnerIdToken();
  finishAction(tokenPromise, "Verified ID token retrieval succeeded. The token was not displayed, stored, or sent anywhere.");
});

document.querySelector("#signOut").addEventListener("click", () => {
  finishAction(signOutLearner(), "Signed out of the test account.");
});

async function start() {
  try {
    await initializeEmEAuth();
    await observeLearnerAuthState((user, error) => {
      if (error) {
        accountStatus.textContent = error.message;
      } else if (!user) {
        accountStatus.textContent = "Signed out.";
      } else {
        const providerIds = [...new Set((user.providerData || []).map((provider) => provider.providerId))];
        accountStatus.textContent = "Signed in as " + (user.email || "Google account") +
          ". Email verified: " + (user.emailVerified ? "yes" : "no") +
          ". Sign-in providers: " + (providerIds.length ? providerIds.join(", ") : "none reported") + ".";
      }
    });
    ready = true;
    emailInput.disabled = false;
    passwordInput.disabled = false;
    setBusy(false);
    showStatus("Firebase Authentication initialized. Use only a synthetic test account.");
  } catch (error) {
    showStatus(error?.message || "Firebase Authentication could not initialize.");
  }
}

start();
