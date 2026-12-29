// Optional cloud sync. Replace these placeholders with your Firebase Web App config.
// Keep this file in the project; Firebase web config is not a password. Secure data with Firestore rules.
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};
export const cloudEnabled = !Object.values(firebaseConfig).some(v => String(v).startsWith("YOUR_"));
