# DanceScore

Mobile-first DanceSport competition prototype and Firebase implementation foundation.

## Local preview

```powershell
cd C:\xampp\htdocs\DanceScore
python -m http.server 5500
```

Open `http://127.0.0.1:5500/`.

## Firebase setup

1. Create a Firebase project.
2. Enable Authentication and select the Email/Password provider.
3. Create a Cloud Firestore database.
4. Create a Firebase Storage bucket.
5. Copy `firebase-config.example.js` to `firebase-config.runtime.js` in the project root.
6. Replace all placeholder values in `firebase-config.runtime.js`.
7. Deploy rules:

```powershell
firebase deploy --only firestore:rules,storage:rules
```

8. Install and deploy functions:

```powershell
cd functions
npm install
npm run deploy
```

Do not commit `firebase-config.runtime.js`. Firebase web configuration is not an authentication secret, but service-account private keys must never be placed in the frontend.

## Custom user roles

Set role claims using the `assignUserRole` callable or Firebase Admin:

- `super_admin`
- `admin`
- `staff`
- `judge`
- `viewer`
- `athlete`

Firestore and Storage rules require a matching authentication role claim.

## Local Firebase emulators

```powershell
firebase emulators:start --only auth,firestore,storage,functions
```

## Vercel deployment

1. Import the repository in Vercel.
2. Add `firebase-config.runtime.js` as a build-generated file or use Vercel project environment variables and a build step that generates it.
3. The static application is served from the repository root.
4. Configure `vercel.json` with a single-page fallback if a hash-free route is adopted.
5. Deploy Firebase rules and functions independently from Vercel.
6. Configure the Firebase authorized domains for the Vercel production domain.

Never place Firebase Admin private keys or service-account JSON files in Vercel environment variables that are exposed to the browser.
