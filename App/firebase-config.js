// Firebase Web App config for cloud sync.
// Firebase web config is not a password. Data is secured by Firestore rules (see firestore.rules).
export const firebaseConfig = {
  apiKey: "AIzaSyBOTH40D2mfihFzGUj-QlPBY1Y0poCS0iM",
  authDomain: "personal-tracker-67fa7.firebaseapp.com",
  projectId: "personal-tracker-67fa7",
  storageBucket: "personal-tracker-67fa7.firebasestorage.app",
  messagingSenderId: "448367218378",
  appId: "1:448367218378:web:2fabe99a02b0603162ee33",
  measurementId: "G-S9TB5W0GT9"
};
export const cloudEnabled = !Object.values(firebaseConfig).some(v => String(v).startsWith("YOUR_"));
// AI coach (Firebase AI Logic). The reCAPTCHA Enterprise site key is public; the AI stays off until it is set.
export const recaptchaSiteKey = "6Lc0-1IuAAAAAAN-jKPlkU0TzqSBZtGFd8uUHpxo";
export const aiModel = "gemini-3.5-flash-lite";
