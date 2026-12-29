# 2027 Personal Growth Tracker

A phone-friendly Progressive Web App (PWA). It runs in local mode immediately and can optionally sync across devices through Firebase Authentication + Cloud Firestore.

## Included
- Daily date selector for 2027
- Native editable time fields for your daily routine
- Night checklist and completion percentage
- Exercise minutes, weight, energy, .NET study minutes, English practice minutes
- Daily achievement, improvement and notes
- Monthly completion dashboard
- JSON backup export/import
- PWA install support and basic offline app shell
- Optional Firebase email/password sign-in and per-user cloud sync

## Run locally
Because this app uses ES modules, run it through a local web server (not by opening index.html directly).

With Python installed:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

## Enable free cloud sync
1. Create a Firebase project and stay on the Spark (no-cost) plan.
2. In Firebase Authentication, enable Email/Password.
3. Create a Cloud Firestore database.
4. In Project settings, register a Web app and copy its config into `firebase-config.js`.
5. Publish this folder to a public GitHub repository and enable GitHub Pages.
6. In Firestore Rules, publish the contents of `firestore.rules`.
7. Open the published HTTPS URL on your phone and computer; create one account and sign in on both.

Important: GitHub Pages on GitHub Free requires a public repository. Do not commit personal exports or private information. Firebase web config is visible in browser code; it is not a password. Firestore security rules are essential. Do not enable phone authentication if you want to avoid SMS charges. Keep Firebase on Spark and do not attach a billing account if you require a strict $0 setup. Free quotas can be exhausted; check current Firebase pricing and usage regularly.

## Notes / limitations
- Local mode stores data in the current browser only. Browser data clearing can erase it; export backups regularly.
- Cloud sync works only after Firebase configuration, hosting over HTTPS, and signing in.
- Schedule times are editable time inputs, not alarm notifications. Browser push reminders are not included in this starter app.
- This app is a personal habit tracker, not a secure vault for sensitive information.
