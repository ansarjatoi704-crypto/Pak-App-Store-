import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyBJ2F2dJbbePMyta3lvUDNUaagfrQSnxBw',
  authDomain: 'pak-app-store-d14ed.firebaseapp.com',
  projectId: 'pak-app-store-d14ed',
  storageBucket: 'pak-app-store-d14ed.firebasestorage.app',
  messagingSenderId: '14452085613',
  appId: '1:14452085613:web:1654f621cb5e0a71574064',
  measurementId: 'G-YQLNE7L55S',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithGoogleRedirectFallback() {
  return signInWithRedirect(auth, googleProvider);
}

export async function checkGoogleRedirectResult() {
  return getRedirectResult(auth);
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}
