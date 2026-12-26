# Personal Website and Dashboard: Plan

## 1. Goal
One website with two sides:
- **Public:** portfolio, projects, social links, photos, app downloads, comment box.
- **Private:** content editor, app uploads, notes, to-dos, calendar, comment inbox, access manager, synced across phone and laptop.

## 2. Stack

| Need | Choice |
|---|---|
| Google login | Firebase Authentication |
| Text, notes, events, comments, access list | Cloud Firestore (Spark, no-cost plan) |
| Photos, APK, EXE | Cloudflare R2 |
| Upload permission and downloads | Cloudflare Worker |
| Website | React + Vite on Vercel (Hobby plan) |

No second *database* is needed, but a separate *file store* is. Cloud Storage for Firebase requires the pay-as-you-go Blaze plan, and the Spark plan blocks APK and EXE files.

**Decided:** use R2 and add a payment card. Its free tier includes 10 GB of storage a month with no download fees, and use above the limits is billed.

**Rule: free tiers only.** No paid plans and no purchased domain. Firebase stays on Spark, and the site uses its free `vercel.app` address.

| Service | Free limit (checked Dec 2026) | If exceeded |
|---|---|---|
| Firestore | 1 GiB; 50K reads and 20K writes a day | Requests fail until reset |
| R2 | 10 GB; 1M write and 10M read operations a month | **Card is charged** |
| Workers | 100K requests a day | Requests fail until reset |
| Vercel Hobby | 100 GB transfer and 1M requests a month; 100 deploys a day | Feature pauses, usually for up to 30 days |
| reCAPTCHA (App Check) | 10K checks a month | Checks fail until next month |

To stay free:
- The Worker refuses uploads that would take R2 storage above 9 GB.
- Delete old app versions.
- Keep the site non-commercial (no ads, sales or donation requests), as Vercel Hobby requires.

## 3. Roles and access

**Owner:** OWNER_EMAIL. Always has full access, is the only one who can manage access, and cannot be removed from the website.

Real addresses are kept out of this public repository, in the untracked file `admins.local.md`.

**Starting admins:**

| Email | Edit public pages | Upload apps and photos | Comment inbox | Private notes, codes, to-dos, calendar | Manage access |
|---|---|---|---|---|---|
| OWNER_EMAIL | Yes | Yes | Yes | Yes | Yes |
| ADMIN_EMAIL_1 | Yes | Yes | Yes | Yes | No |
| ADMIN_EMAIL_2 | Yes | Yes | Yes | Yes | No |

The owner can, on `/admin/access`:
- Add or remove the emails allowed into the private side.
- Switch each permission on or off for each email: `content`, `apps`, `inbox`, `private`.

Private data is one shared space: anyone with `private` can view, add, edit and delete it.

**Managing projects and photos:** from the website, without changing code, the owner (and anyone with `content`) can create, edit and delete projects, and add or remove photos on projects and the About page. Text and projects arrive in phase 3; photo uploads arrive in phase 4.

Any Google account can complete the Google sign-in screen, but an email that is not on the list gets no access.

## 4. Pages
**Public:** `/` intro, `/home`, `/projects`, `/downloads`, `/about`, `/contact` (with comment box). Bottom nav: About us, Contact us.

**Private:** `/admin` (Today), `/admin/content`, `/admin/apps`, `/admin/inbox`, `/admin/notes`, `/admin/todos`, `/admin/calendar`, `/admin/access` (owner only). Each admin sees only the pages they have permission for.

## 5. Data model (Firestore)

| Path | Contents | Read | Write |
|---|---|---|---|
| `users/{email}` | `content`, `apps`, `inbox`, `private` (true/false) | Owner, or that user | Owner |
| `site/{page}` | Page text, links, contact info | Everyone | `content` |
| `projects/{id}` | Title, description, tags, links, photo URL | Everyone | `content` |
| `apps/{id}` | Name, version, platform, size, checksum, download URL | Everyone | `apps` |
| `comments/{id}` | Name, message, time, status | `inbox` | Anyone can create; `inbox` can update and delete |
| `private/shared/notes`, `codes`, `todos`, `events` | Shared private data | `private` | `private` |

Emails are stored in lowercase.

## 6. Security rules (starting point)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null && request.auth.token.email_verified;
    }
    function isOwner() {
      return signedIn() && request.auth.token.email == 'OWNER_EMAIL';
    }
    function can(permission) {
      return isOwner() || (signedIn()
        && get(/databases/$(database)/documents/users/$(request.auth.token.email))
             .data.get(permission, false) == true);
    }
    match /users/{email} {
      allow read: if isOwner() || (signedIn() && request.auth.token.email == email);
      allow write: if isOwner();
    }
    match /site/{id}     { allow read: if true; allow write: if can('content'); }
    match /projects/{id} { allow read: if true; allow write: if can('content'); }
    match /apps/{id}     { allow read: if true; allow write: if can('apps'); }
    match /comments/{id} {
      allow create: if request.resource.data.keys().hasOnly(['name','message','createdAt','status'])
        && request.resource.data.name is string
        && request.resource.data.name.size() <= 60
        && request.resource.data.message is string
        && request.resource.data.message.size() <= 1000
        && request.resource.data.createdAt == request.time
        && request.resource.data.status == 'new';
      allow read, update, delete: if can('inbox');
    }
    match /private/{document=**} {
      allow read, write: if can('private');
    }
  }
}
```

## 7. File upload flow
1. An admin picks a file on `/admin/apps` or `/admin/content`.
2. The site sends the Firebase ID token to the Worker.
3. The Worker verifies the token and checks the user's permission (`apps` or `content`) in Firestore, then returns a short-lived upload URL.
4. The browser uploads straight to R2.
5. The site saves the file details in Firestore.
6. Visitors download apps from `/downloads`.

Keep R2 keys only in the Worker's secrets. Serve downloads through the Worker on its free `workers.dev` address. The `r2.dev` address is rate limited and meant for testing, and a custom domain costs money.

## 8. Secret codes
Encrypt in the browser (Web Crypto, AES-GCM, key derived from a master password) before saving. Never store the master password. If you forget it, the data cannot be recovered. Keep bank and account passwords in a password manager.

Admins need the master password, as well as `private` permission, to read the codes. Removing an admin does not make them forget it, so change the master password and re-encrypt the codes afterwards.

## 9. Build phases
- [ ] **1. Setup:** repo, React app, Firebase project, Vercel deploy.
- [ ] **2. Public site:** all public pages, mobile layout.
- [ ] **3. Login and editor:** Google sign-in, security rules, access manager, starting admins, content editing.
- [ ] **4. Files:** R2, Worker, photo and app uploads, downloads page.
- [ ] **5. Comments:** form, App Check for spam, inbox.
- [ ] **6. Personal tools:** notes, codes, to-dos, calendar, offline sync, installable PWA.
- [ ] **7. Extras:** reminders, Google Calendar sync, YouTube and GitHub feeds.

## 10. Done when
- A signed-out visitor can browse, download and comment, but cannot read the inbox or private data.
- A Google account that is not on the list is refused.
- All three starting admins can open the private notes.
- Only the owner can change access, and a removed permission is refused.
- A note saved on the phone appears on the laptop.
- An uploaded APK and EXE download correctly.
