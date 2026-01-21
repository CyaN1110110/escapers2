// src/firebaseConfig.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-storage.js";

export const firebaseConfig = {
  apiKey: "AIzaSyAsmXe9kuSLFPf4J8NZS1m_j6A8iyNR30Y",
  authDomain: "escapers-69c13.firebaseapp.com",
  projectId: "escapers-69c13",
  storageBucket: "escapers-69c13.firebasestorage.app",
  messagingSenderId: "740549640221",
  appId: "1:740549640221:web:a1e1a27edd68a6f3bc86f4",
  measurementId: "G-2LJDV450MQ",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);
