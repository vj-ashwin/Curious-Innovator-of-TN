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

## Photos and app files

**Photos:** add them under **Admin > Content**. They are shrunk in the browser and saved in Firestore, so there is nothing extra to set up. Publish `firestore.rules` again (step 4 above) after it changes.

**Apps:**
1. On GitHub, open the repository's **Releases > Draft a new release**, attach the `.apk` or `.exe` (under 2 GiB) and publish it.
2. Right-click the file name on the release page and copy the link.
3. Paste it under **Admin > Apps**.

Only public repositories work, because visitors have to be able to download the file.

## Comment spam protection (App Check)

Stay on the Spark plan. If any step asks for a payment card, stop.

1. In the [Google Cloud console](https://console.cloud.google.com/security/recaptcha), with the Firebase project selected, enable the reCAPTCHA Enterprise API and create a **Website** key. Add the domains `localhost` and your `vercel.app` address. Do not use checkbox challenges.
2. In the Firebase console under **App Check > Apps**, register the web app with **reCAPTCHA Enterprise** and that key. Set the token time to live to 1 day to save quota.
3. Set `VITE_RECAPTCHA_SITE_KEY` in `.env.local` and in Vercel, then restart or redeploy.
4. On a development server, copy the debug token from the browser console into **App Check > Apps > Manage debug tokens**. Never commit it.
5. Publish `firestore.rules`.
6. Once the live site and your laptop show as verified under **App Check > APIs > Cloud Firestore**, select **Enforce**.

Until step 6, anyone can post comments with a script. Enforcement covers every database request, so if the 10,000 free checks a month run out, the public pages show only the built-in text until the next month.

## Notes, to-dos, calendar and codes

These are under **Admin** for anyone with the private permission. No extra setup is needed: the rules already cover them.

- They keep working offline and sync when the device reconnects. **Sign out** removes the offline copy from that device, so sign out on shared computers.
- To install the site, open the live address on your phone and choose **Add to Home screen** (or **Install app**). This needs the deployed site; `npm run dev` does not run the service worker.
- Codes are locked with a master password of at least 12 characters. It cannot be recovered.
- The codes page locks after 5 minutes without activity, or 1 minute in the background. Unsaved changes on it are lost.
- Use **Codes > Download a backup** after adding codes or changing the master password. The file is encrypted and needs the master password from that time. **Restore a backup** brings back missing codes.
- **Add to Google Calendar** on an event copies it once, and Google Calendar handles the reminder. Later edits or deletions are not copied.

## Home page feeds

Latest GitHub repositories need no API key. Change or clear the GitHub username and YouTube channel ID under **Admin > Content**.

**Most viewed videos** need a free YouTube API key. Without it, Home shows a player with the latest uploads. If any step asks for a payment card, stop.

1. In the [Google Cloud console](https://console.cloud.google.com/apis/library/youtube.googleapis.com), select the Firebase project and enable **YouTube Data API v3**.
2. Under **APIs & Services > Credentials**, select **Create credentials > API key**.
3. Open the new key. Under **Application restrictions**, choose **Websites** and add `https://curious-innovator-of-tn.vercel.app/*`, `http://localhost:5173/*` and `http://localhost:4173/*`. Under **API restrictions**, allow only **YouTube Data API v3**. Visitors can see this key, so these limits matter.
4. Set `VITE_YOUTUBE_API_KEY` in `.env.local` and in Vercel, then restart or redeploy.

The 4 videos are updated once a day for each visitor. To choose some yourself, add their links under **Admin > Content**.

## Home page, backgrounds and sign-ins

- **Your photo** is under **Admin > Content**. Without one, Home shows the photo from the YouTube banner.
- **Featured projects:** tick **Feature on Home** on up to 3 projects. If none are ticked, the first 3 are shown. Publish `firestore.rules` again before saving projects.
- **Background images** are under **Admin > Content**. Without any, the circuit design from the YouTube banner is shown.
- **Admin > Sign-ins** lists who signed in and when, including accounts without access. Only the owner can delete entries. Publish `firestore.rules` again for this to work.
## Google Search

The build makes a page file with its own title, description and link preview for each public page, plus `sitemap.xml` and `robots.txt`. When adding a public page, add it to `src/page-info.js`. Admin pages are marked `noindex`.

Google sees the text that admins save. Previews of shared links use the built-in text in `src/content.js` and the picture `public/share.jpg`.

After deploying:

1. In [Google Search Console](https://search.google.com/search-console), select **Add property > URL prefix** and enter `https://curious-innovator-of-tn.vercel.app`.
2. Choose **HTML file**, download the file into `public/`, deploy, then select **Verify**. Keep the file there.
3. Under **Sitemaps**, submit `sitemap.xml`.
4. Under **URL Inspection**, test `/home` and `/about`, check that the page picture shows the real text, and select **Request indexing**.

Google decides whether and when to list a page. It can take days or weeks.

## Deploy to Vercel

Run these in this folder:

```
npx vercel login
npx vercel
```

Accept the defaults (Vite is detected). Then add the `VITE_*` values from `.env.local` in the Vercel dashboard under **Settings > Environment Variables**, and publish:

```
npx vercel --prod
```

## Security headers

`vercel.json` limits which outside addresses the site may use (`Content-Security-Policy`). When adding a new outside service, or changing the Firebase project, add its address there or the browser will block it.

To test the headers before deploying, run `npm run build` and then `npm run preview`. `npm run dev` does not send them.
