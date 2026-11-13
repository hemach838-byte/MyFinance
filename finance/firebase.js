import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBSx0BAhdVjdGpy6Od-85wRux62m6Zo9ZU",
  authDomain: "myfinance-4577c.firebaseapp.com",
  projectId: "myfinance-4577c",
  storageBucket: "myfinance-4577c.firebasestorage.app",
  messagingSenderId: "588056039965",
  appId: "1:588056039965:web:d8924c9f1f2decdce72cf4",
  measurementId: "G-QCLMD01GLQ",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
