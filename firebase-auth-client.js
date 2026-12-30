import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  reload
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export {
  auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  reload
};
