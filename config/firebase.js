
const { initializeApp, cert, getApps, getApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const path = require("path");
const fs = require("fs");

// Load Firebase service account credentials
const credentialPath = path.join(__dirname, "../secrets/firebase-service-account.json");
const serviceAccount = require(fs.existsSync(credentialPath) ? credentialPath : credentialPath + ".json");

// Initialize Firebase
const app = getApps().length === 0
    ? initializeApp({
        credential: cert(serviceAccount)
    })
    : getApp();

// Connect Firestore database
const db = getFirestore(app);

// Export Firebase connection
module.exports = { app, db };
