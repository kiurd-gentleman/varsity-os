// VarsityOS · Firebase Setup
// Database (Firestore) + Login (Auth) + File Upload (Storage)
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDt7s5HC50TN9Q3xBOFMpPSF-NCPb5r20g",
  authDomain: "varsityos.firebaseapp.com",
  projectId: "varsityos",
  storageBucket: "varsityos.firebasestorage.app",
  messagingSenderId: "35324710238",
  appId: "1:35324710238:web:b808e27056b801d357d3cf"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export default app;
