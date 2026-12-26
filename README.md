# Curious Innovator of TN

Personal website and dashboard. See [plan.md](./plan.md).

## Run locally

Needs Node.js 22.12 or newer.

```
npm install
copy .env.example .env.local
npm run dev
```

## Firebase setup

1. Open https://console.firebase.google.com and create a project. Stay on the **Spark** plan.
2. Add a **Web app** (`</>` icon). Firebase Hosting is not needed.
3. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `.env.local`.
4. Restart `npm run dev`. The page should say `Firebase: configured`.

Google sign-in and Firestore are set up in phase 3.

## Deploy to Vercel

Run these in this folder:

```
npx vercel login
npx vercel
```

Accept the defaults (Vite is detected). Then add the four `VITE_FIREBASE_*` values in the Vercel dashboard under **Settings > Environment Variables**, and publish:

```
npx vercel --prod
```
