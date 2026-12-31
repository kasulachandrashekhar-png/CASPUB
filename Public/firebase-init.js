import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { 
    initializeFirestore,
    persistentLocalCache,
    persistentMultipleTabManager,
    collection, doc, getDocs, setDoc, 
    deleteDoc, query, where, getDoc, onSnapshot 
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

// Vite Environment Variables बाट कन्फिगरेसन तान्ने
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID
};

if (!firebaseConfig.apiKey) {
    document.body.innerHTML = "<h1 style='color:red; text-align:center; margin-top:50px;'>Configuration Missing!<br>Vercel/Environment Variables मा Firebase Keys राखिएको छैन।</h1>";
    throw new Error("Firebase ENV configuration is missing.");
}

// Firebase Initialize गर्ने
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

window.firebaseAuth = auth;
window.googleProvider = provider;
window.signInWithPopup = signInWithPopup;
window.signOut = signOut;

const firestoreDB = initializeFirestore(app, {
    localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
    })
});

console.log("✅ Firebase initialized successfully");

window.firestoreDB = firestoreDB;
window.fs = { collection, doc, getDocs, setDoc, deleteDoc, query, where, getDoc, onSnapshot };
window.activeConfig = firebaseConfig;
window.firebaseReady = true;
