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
4. Restart `npm run dev`. The first page should say `Firebase: configured`.

## Admin setup

In the [Firebase console](https://console.firebase.google.com):

1. **Authentication > Sign-in method:** enable **Google**.
2. **Authentication > Settings > Authorized domains:** add your `vercel.app` domain (and your laptop's network address to sign in from a phone during development).
3. **Firestore Database:** create the database (production mode).
4. **Firestore Database > Rules:** paste `firestore.rules`, replace `OWNER_EMAIL` with the owner's address, and select **Publish**. Do not commit the real address.

Then open `/admin`, sign in as the owner, select **Content > Start editing**, and add the other admins under **Access**.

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
