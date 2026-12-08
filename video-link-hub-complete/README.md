# Video Link Hub — Complete Ready-to-Use Package (GitHub Pages + Render + Firebase + Drive)

## Folder Structure
- `frontend/` -> GitHub Pages-এ আপলোড করার জন্য (public, login, profile, admin, assets)
- `backend/` -> Render Web Service-এ চালানোর জন্য (Node.js + Express + Firebase Admin SDK)
- `firestore.rules` -> Firebase Firestore Security Rules

## Quick Setup
1. **Firebase:** Authentication (Email/Password) ও Firestore চালু করুন। Web config কপি করে `frontend/assets/js/firebase-config.js`-এ বসান এবং `firestore.rules` Publish করুন।
2. **Backend (Render):** `backend` ফোল্ডার GitHub-এ পুশ করে Render-এ Web Service বানান (`Build: npm install`, `Start: npm start`, Env: `FIREBASE_SERVICE_ACCOUNT_JSON`)।
3. **Connect URL:** Render-এর লাইভ URL কপি করে `frontend/assets/js/firebase-config.js`-এর `BACKEND_API_URL`-এ বসান।
4. **Frontend (GitHub Pages):** `frontend` ফোল্ডারের সব ফাইল GitHub Repository-তে আপলোড করে Settings -> Pages থেকে লাইভ করুন।
5. **Make Admin:** প্রথম ইউজার রেজিস্টার করার পর Firestore-এ `users/{uid}` ডকুমেন্টে `role: "admin"` সেট করুন।
