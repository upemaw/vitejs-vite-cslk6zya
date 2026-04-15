import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDktuPk0526ERPC6-McRHKmxV415TFg9rY",
  authDomain: "aplikasi-hris-1e7ab.firebaseapp.com",
  projectId: "aplikasi-hris-1e7ab",
  storageBucket: "aplikasi-hris-1e7ab.firebasestorage.app",
  messagingSenderId: "83888456004",
  appId: "1:83888456004:web:1409112d846f90b9799711"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);