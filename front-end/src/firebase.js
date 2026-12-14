import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signOut,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain &&
  firebaseConfig.projectId && firebaseConfig.appId
);

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

function requireFirebaseConfig() {
  if (!firebaseConfigured) {
    throw new Error("Firebase is not configured. Copy front-end/.env.example to front-end/.env and add your Firebase web app settings.");
  }
}

export async function sendEmailLink(email, continueUrl) {
  requireFirebaseConfig();
  return sendSignInLinkToEmail(auth, email, {
    url: continueUrl,
    handleCodeInApp: true,
  });
}

export function isEmailSignInLink(url = window.location.href) {
  return isSignInWithEmailLink(auth, url);
}

export async function finishEmailLink(email, url = window.location.href) {
  requireFirebaseConfig();
  return signInWithEmailLink(auth, email, url);
}

export async function currentFirebaseIdToken() {
  const current = auth.currentUser;
  if (!current) throw new Error("Complete the Firebase email link before continuing.");
  return current.getIdToken(true);
}

export async function clearFirebaseSession() {
  if (auth.currentUser) await signOut(auth);
}