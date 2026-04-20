import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// YOUR FIREBASE CONFIGURATION
// 1. Go to Firebase Console > Project Settings
// 2. Copy the 'firebaseConfig' object and paste it below:
const firebaseConfig = {
    apiKey: "AIzaSyBholwNZptqgqe47B0ZrawOQm7mnO2EkJg",
    authDomain: "rafid-the-wordpress-dev.firebaseapp.com",
    projectId: "rafid-the-wordpress-dev",
    storageBucket: "rafid-the-wordpress-dev.firebasestorage.app",
    messagingSenderId: "449841814811",
    appId: "1:449841814811:web:3e248fa849a0eb3a70c7be"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
