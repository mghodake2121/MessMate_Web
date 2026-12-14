
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

// Firebase Web Configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD9e2Cq7O8nXCDxOybps-J8gLFZZdS0gm4",
  authDomain: "messmateweb.firebaseapp.com",
  databaseURL: "https://messmateweb-default-rtdb.firebaseio.com",
  projectId: "messmateweb",
  storageBucket: "messmateweb.firebasestorage.app",
  messagingSenderId: "523310684860",
  appId: "1:523310684860:web:511006a7cf120b40128eb9",
  measurementId: "G-1WPZMB78BT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
const auth = getAuth(app);

export { app, auth };
