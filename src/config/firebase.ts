import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
    apiKey: "AIzaSyAHprGJV1Zwz0u1zYfCS8U6EO0flkql-uI",
    authDomain: "screening-project.firebaseapp.com",
    projectId: "screening-project",
    storageBucket: "screening-project.firebasestorage.app",
    messagingSenderId: "534063320126",
    appId: "1:534063320126:web:ac64a95f4c412c0693956f",
    measurementId: "G-M5X2G909W0"
};
  
// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Initialize Firestore with persistence
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});

export const storage = getStorage(app);

// Initialize Analytics only if supported
let analytics;
isSupported().then(yes => yes && (analytics = getAnalytics(app))); 