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
| Photos | Cloud Firestore, shrunk in the browser to under 300 KB each |
| APK, EXE | GitHub Releases |
| Website | React + Vite on Vercel (Hobby plan) |

No separate file store or server is needed, and none of these asks for a payment card.

**Decided:** Cloudflare R2 was dropped because the card payment did not go through. Cloud Storage for Firebase requires the pay-as-you-go Blaze plan, so it is not used either.

**Rule: free tiers only.** No paid plans and no purchased domain. Firebase stays on Spark, and the site uses its free `vercel.app` address.

| Service | Free limit (checked Dec 2026) | If exceeded |
|---|---|---|
| Firestore | 1 GiB; 50K reads and 20K writes a day | Requests fail until reset |
| GitHub Releases | Under 2 GiB per file; no limit on total size or downloads | Larger files are refused |
| Vercel Hobby | 100 GB transfer and 1M requests a month; 100 deploys a day | Feature pauses, usually for up to 30 days |
| reCAPTCHA (App Check) | 10K checks a month | Checks fail until next month |

To stay free:
- Watch Firestore storage: photos share the 1 GiB with all other data.
- Keep the site non-commercial (no ads, sales or donation requests), as Vercel Hobby requires.

## 3. Roles and access

**Owner:** OWNER_EMAIL. Always has full access, is the only one who can manage access, and cannot be removed from the website.

Real addresses are kept out of this public repository, in the untracked file `admins.local.md`.

**Starting admins:**

| Email | Edit public pages | Publish apps | Comment inbox | Private notes, codes, to-dos, calendar | Manage access |
|---|---|---|---|---|---|
| OWNER_EMAIL | Yes | Yes | Yes | Yes | Yes |
| ADMIN_EMAIL_1 | Yes | Yes | Yes | Yes | No |
| ADMIN_EMAIL_2 | Yes | Yes | Yes | Yes | No |

The owner can, on `/admin/access`:
- Add or remove the emails allowed into the private side.
- Switch each permission on or off for each email: `content`, `apps`, `inbox`, `private`.

Private data is one shared space: anyone with `private` can view, add, edit and delete it.

**Managing projects and photos:** from the website, without changing code, the owner (and anyone with `content`) can create, edit and delete projects, and add or remove photos on projects and the About page. Text and projects arrive in phase 3; photos arrive in phase 4.

**Photo editing (4A):** admins can change a photo's caption, rotate it, replace it and change its order.

**Standing rule for every phase:** whatever a phase adds to the public site, admins must be able to add and edit it from the website.

Any Google account can complete the Google sign-in screen, but an email that is not on the list gets no access.

## 4. Pages
**Public:** `/` intro, `/home`, `/projects`, `/downloads`, `/about`, `/contact` (with comment box). Bottom nav: About us, Contact us.

**Private:** `/admin` (Today), `/admin/content`, `/admin/apps`, `/admin/inbox`, `/admin/notes`, `/admin/codes`, `/admin/todos`, `/admin/calendar`, `/admin/access` (owner only). Each admin sees only the pages they have permission for.

## 5. Data model (Firestore)

| Path | Contents | Read | Write |
|---|---|---|---|
| `users/{email}` | `content`, `apps`, `inbox`, `private` (true/false) | Owner, or that user | Owner |
| `site/{page}` | Page text, links, contact info | Everyone | `content` |
| `projects/{id}` | Title, description, tags, links, position | Everyone | `content` |
| `photos/{id}` | Image data, description, where it is shown (`about` or a project id) | Everyone | `content` |
| `apps/{id}` | Name, version, platform, size, checksum, download URL | Everyone | `apps` |
| `comments/{id}` | Name, message, time, status | `inbox` | Anyone can create; `inbox` can update and delete |
| `signins/{id}` | Name, email, time of each sign-in | Any admin | The person signing in can create; owner can delete |
| `private/shared/notes`, `codes`, `todos`, `events` | Shared private data | `private` | `private` |

Emails are stored in lowercase.

## 6. Security rules (starting point)

The current rules are in `firestore.rules`. Phase 7A made them stricter than this first version.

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
    match /photos/{id} {
      allow read: if true;
      allow create, update: if can('content') && request.resource.data.data.size() < 400000;
      allow delete: if can('content');
    }
    match /comments/{id} {
      allow create: if request.resource.data.keys().hasOnly(['name','message','createdAt','status'])
        && request.resource.data.name is string
        && request.resource.data.name.size() > 0
        && request.resource.data.name.size() <= 60
        && request.resource.data.message is string
        && request.resource.data.message.size() > 0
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

## 7. Photos and app files
**Photos**
1. An admin with `content` picks a photo on `/admin/content`.
2. The browser shrinks it and saves it in `photos/`.

**Apps**
1. The APK or EXE is attached to a release on github.com (needs write access to the repository).
2. An admin with `apps` pastes the file's link on `/admin/apps`.
3. The site reads the size and SHA-256 checksum from GitHub and saves the listing in `apps/`.
4. Visitors download from `/downloads`.

Removing a listing on the website does not delete the file on GitHub.

## 8. Secret codes
Encrypt in the browser (Web Crypto, AES-GCM, key derived from a master password) before saving. Never store the master password. If you forget it, the data cannot be recovered. Keep bank and account passwords in a password manager.

Admins need the master password, as well as `private` permission, to read the codes. Removing an admin does not make them forget it, so change the master password and re-encrypt the codes afterwards.

## 9. Build phases
- [x] **1. Setup:** repo, React app, Firebase project, Vercel deploy.
- [x] **2. Public site:** all public pages, mobile layout.
- [x] **3. Login and editor:** Google sign-in, security rules, access manager, starting admins, content editing.
- [x] **4. Files:** photos in Firestore, app links from GitHub Releases, downloads page.
- [x] **4A. Photo editing:** captions, rotate, replace, reorder.
- [x] **5. Comments:** form, App Check for spam, inbox.
- [x] **6. Personal tools:** notes, codes, to-dos, calendar, offline sync, installable PWA.
- [x] **7. Extras:** "Add to Google Calendar" button on events (Google Calendar then sends the reminders), latest GitHub repositories and YouTube uploads on Home, both editable by admins. No API keys or sign-in scopes; full two-way calendar sync was not chosen.
- [x] **7A. Codes and rules hardening** (report items S2, S3, S4, S6, S7, S9): the codes page locks itself, encrypted backup and restore, stronger master passwords, rules that check what admins save, and an error message instead of a blank page. Admins can still add and edit all public content, including photos, from the website.
- [x] **7B. Easier and safer to use** (report items S5, U1, U2, L1, L3): larger buttons and links, the Enter button clear of the bottom bar on small phones, no sideways scrolling on the Content page, a warning before unsaved admin changes are lost, and protective headers.
- [x] **8. UI improvements:** see section 12.
- [x] **8A. Colourful redesign** (report items U3, U4, U5, U6, U7, L2, L4):
  - Colourful and playful look in the blue and cyan of the YouTube banner, with a rounded heading font and gentle movement (off for visitors who ask for less motion).
  - Home leads with a photo, introduction, main buttons and up to 3 featured projects. Admins can change all of them.
  - Project cards with large pictures, tags as labels and link buttons.
  - Pages open at once with saved or built-in text; the comment form no longer gets stuck; one-row admin menu on phones; red Delete buttons; spaced cards; "About" and "Contact".
- [x] **8B. Icons and videos**:
  - **Videos:** Home showed one video player instead of the 4 most viewed, because YouTube refused the key. Fixed 30 December 2026 in Google Cloud: each allowed website had been saved with `- ` in front of it, so none matched.
  - **Social buttons:** add icons to GitHub, LinkedIn, YouTube, Instagram, Facebook and X on Home and Contact. The icon is chosen from the link's address, so links that admins add or change get the right one, with a general link icon for other sites.
  - **More icons:** main menu, About and Contact bar, Home buttons, repository cards, project links, Downloads (Android and Windows), and the admin menu and buttons.
  - Keep the text next to each icon, hide icons from screen readers, and serve them from this site so the security headers stay unchanged. Check light and dark mode and 320 px phones.
- [x] **9. Google Search:** see section 13.

## 10. Done when
- A signed-out visitor can browse, download and comment, but cannot read the inbox or private data.
- A Google account that is not on the list is refused.
- All three starting admins can open the private notes.
- Only the owner can change access, and a removed permission is refused.
- A note saved on the phone appears on the laptop.
- A published APK and EXE download correctly.

## 11. Test report: security, UI and layout

**Date:** 28 December 2026. **Browser:** Microsoft Edge 159. **Code:** commit `e3ce59c`. The findings describe that commit; later fixes are listed under Progress.

**How it was tested**
- **Live site and database:** page requests and read-only database requests. Nothing was written.
- **Public pages:** a production build of this code showing the live content, at 1440, 768, 390 and 320 px wide. Dark mode was checked at 1440 and 390 px.
- **Admin pages and security rules:** a separate copy with made-up data on local Firebase emulators, at 1280, 390 and 320 px wide, light mode only.

**Not tested:** real Google sign-in, photo upload and editing, publishing an app through the form, installing on a real phone, and other browsers. The local rules match the repository; the rules published in Firebase were only checked with signed-out reads.

**Totals:** 1 critical, 3 high, 10 medium, 9 low.

### Progress
- **Phase 7A** (completed 29 December 2026): S2, S3, S4, S6, S7 and S9, plus the `src/content.js` clean-up. The rule changes take effect only after `firestore.rules` is published in Firebase.
- **Phase 7B** (completed 29 December 2026): S5, U1, U2, L1 and L3. The headers take effect after the next deploy.
- **Phase 8** (completed 29 December 2026): section 12. It also covers U6 in part: Home now leads with the site name and has a background.
- **Phase 8A** (completed 29 December 2026): U3, U4, U5, U6, U7, L2 and L4. For U4, pages no longer wait for the database; the admin code is still sent to every visitor, because it is small next to Firebase itself.
- **Phase 9** (completed 30 December 2026): U8 and the code part of section 13. Search Console steps come after deploying. Previews of shared links use the built-in text, because preview sites do not run scripts; Google sees what admins save.
- **Still open:** S1 (App Check), S8 and S10.
- **Phase 8B** (completed 30 December 2026): icons, and the YouTube key's website list corrected in Google Cloud. The 4 most viewed videos now appear on the live site.
- **Remaining limits:** someone with `private` can still delete codes or replace the vault record, so download a backup regularly. The rules check that lists are lists, but not each item inside them.

### Fix first
1. A1: bring the live site back.
2. S1: turn on App Check.
3. S2 and S3: protect the codes page.
4. L1 and U1: stop the bottom bar hiding content, and make buttons easier to tap.

### Availability

| ID | Severity | Finding | Fix |
|---|---|---|---|
| A1 | Critical | The live site is down. Every address returns `503 DEPLOYMENT_PAUSED` from Vercel. | Open the project in the Vercel dashboard, read the reason for the pause and resume it. If a free limit was reached, check Usage first. |

### Security

| ID | Severity | Finding | Fix |
|---|---|---|---|
| S1 | High | App Check is not enforced: the live database answered requests that had no App Check token. In the emulator, a signed-out script posted 200 comments of 1,000 characters in about 1 second. A flood could use up the 20,000 daily writes and the 1 GiB of storage. | Finish the App Check steps in `README.md`, including **Enforce**. `VITE_RECAPTCHA_SITE_KEY` is missing from `.env.local`; check Vercel too. |
| S2 | High | The codes page never locks itself. After a simulated 2 hours the secret was still on screen, and a copied code was still on the clipboard. | In `Codes.jsx`, lock after about 5 minutes without activity and when the tab has been hidden for a while. Hide shown codes after 30 seconds and try to clear the clipboard after a minute. |
| S3 | High | Anyone with `private` can delete `private/shared/vault/meta`. The codes then cannot be opened, even with the right password, and there is no backup. | In the rules, block deletion of that document and check its fields. Add an "Export encrypted backup" button that includes it. |
| S4 | Medium | The master password check only counts characters: `aaaaaaaaaaaa` was accepted. | Refuse repeated and common passwords, and suggest four or more random words. |
| S5 | Medium | No protective headers are set in `vercel.json`, and the local build opened inside another page's frame. This allows clickjacking and leaves no second barrier against injected scripts. | Add `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` and a `Content-Security-Policy`. Try the policy in report-only mode first, as sign-in, reCAPTCHA, YouTube and GitHub all need to be allowed. |
| S6 | Medium | The rules do not check what admins save. An `apps` admin could list `http://evil.example/x.exe`, skipping the GitHub check in the form. A `content` admin could save a remote image address as a photo, or add 900 KB of extra data to one. | In the rules, limit fields, types and sizes. Require app links to start with `https://github.com/` and photos with `data:image/jpeg;base64,`. |
| S7 | Medium | One badly formed record blanks a whole page. Text in place of the `links` list emptied the public site; a bad date emptied the admin inbox. | Add the checks from S6, let inbox admins change only `status`, and add a React error boundary with a "Reload" message. |
| S8 | Low | After access was removed, a page that was already open kept its old notes and menu until it was reloaded. New notes were correctly refused. | Listen for changes to the user's own access record and clear the page when it changes. |
| S9 | Low | The owner check accepts any sign-in method with a verified email, not only Google. | Keep only Google enabled in Firebase, and also require `sign_in_provider == 'google.com'` in the rules. |
| S10 | Low | Git history shows the commit author's email address, although this plan keeps real addresses out of the public repository. | Use GitHub's private `noreply` address for future commits. |

**Passed**
- Signed-out live reads of users, comments, notes, codes and the vault record were all refused.
- Accounts not on the list were refused, and admins could not raise their own permissions or go beyond them.
- HTML and script in a comment were shown as plain text and did not run.
- Codes and their names were stored encrypted, with nothing readable in the database.
- Signing out removed the offline copy of private notes.
- `npm audit` found 0 known vulnerabilities, and no API keys or private keys were found in git history.
- The Trip Sync download works, and its size and checksum match GitHub.

### UI

| ID | Severity | Finding | Fix |
|---|---|---|---|
| U1 | Medium | Many controls are too small to tap easily: Edit, Delete, Remove and Sign out are 21 px high, checkboxes are 13 px, and social and project links are 21 px high. | Give buttons and links a minimum height of 44 px, and checkboxes at least 24 px. Add one shared style for secondary buttons. |
| U2 | Medium | Unsaved writing is lost without warning. A half-written note disappeared after switching to To-dos and back. | Keep drafts in memory while signed in, or warn before leaving. |
| U3 | Medium | If the connection drops, the comment form stays on "Sending…" with the button disabled (checked for 8 seconds). | Check for a connection before sending, and show a clear message after about 10 seconds. Avoid sending twice, as Firestore may still deliver the first one. |
| U4 | Medium | Pages wait for the database before showing anything but "Loading…". Headings usually took 1 to 3.5 seconds, and twice about 6.5 seconds, when the built-in text is used. All admin code is also sent to every visitor (981 KB, 297 KB compressed). | Show the header and built-in or cached text at once, then update it. Load admin pages only when opened. |
| U5 | Low | Delete and Edit look the same, and default grey buttons sit beside styled blue ones. | Style Delete as a warning and use one button design throughout. |
| U6 | Low | The Home page opens with the word "Home" and a paragraph. It has no photo or featured project, and social links come last. | Lead with the name, a photo, one main action and two or three featured projects. |
| U7 | Low | "About us" and "Contact us" describe one person. | Use "About" and "Contact". |
| U8 | Low | Shared links have no description or preview image, and the "Page not found" page has no title of its own. | Add description and Open Graph tags to `index.html`, and a title for unknown pages. |

### Layout

| ID | Severity | Finding | Fix |
|---|---|---|---|
| L1 | Medium | On a 320 x 568 screen the fixed bottom bar covers part of the **Enter** button on the first page. | Reduce the `20vh` top space on `.intro` for short screens, and add bottom space for the bar. |
| L2 | Medium | On phones the two menus and the account line push admin page titles 286 px down (310 px on small phones), about a third of the screen. | Put the admin menu on one sideways-scrolling row and shorten the account line. |
| L3 | Low | At 320 px, `/admin/content` scrolls sideways by 6 px because the file pickers are too wide. | Add `min-width: 0; max-width: 100%` to inputs, and `min-width: 0` to labels and fieldsets. |
| L4 | Low | Cards touch each other on the Inbox, Apps and Access pages. | Add the existing `stack` class to those cards. |

**Passed**
- No public page scrolled sideways at any tested width.
- Dark mode is readable. The automated contrast warnings were false alarms caused by the browser's default dark background.
- After one visit, pages opened offline.

### Housekeeping
- `Agents.md` describes a different project (TripSync), which could mislead coding agents. Replace it with instructions for this site.
- The phases in section 9 are still unticked, although git history records them all as completed.
- `src/content.js` has `githubUser` and `youtubeChannel` copied into the "This website" project by mistake. Remove them from that entry.

## 12. UI improvements (Phase 8)

**Goal:** make the website look attractive on phones and laptops.

**Sign-in**
- Add a **Sign in** button on every page. After signing in, it shows who is signed in, with **Sign out**.
- Record each sign-in (name, email, date and time) and show the list to admins, so the owner knows who has been signing in. This includes accounts that are refused access.
- Needs a new collection and security rules: a user can add only their own entry, and only admins can read the list.
- Tell visitors on the sign-in button or page that sign-ins are recorded.

**YouTube videos**
- Show 4 videos as cards with thumbnails, favouring the most viewed.
- **Decided:** the most viewed are picked automatically with a free YouTube Data API key, which the owner creates. Admins can pin videos of their choice; pinned videos come first. Without a key, or if YouTube refuses it, the existing video player is shown.
- The result is kept in the visitor's browser for a day, to stay within the free 10,000 units a day.

**Background and look**
- Use the images from the YouTube channel banner as page backgrounds.
- Keep text readable over the images in light and dark mode, and keep the images small so pages load quickly.

**Admin editing:** admins can change the 4 videos and add, replace or remove the background images from the website.

## 13. Google Search indexing (Phase 9)

**Goal:** Google crawls the website and it appears in Google Search.

- Add `robots.txt` and `sitemap.xml` for the public pages.
- Keep `/admin` out of search results (`noindex`).
- Give each public page its own title and description, and add preview tags for shared links.
- Verify the site in Google Search Console (free), submit the sitemap and request indexing.
- Check with the URL Inspection tool that Google sees the real page content, especially once App Check is enforced.

Google decides whether and when to list a page, so indexing can take days or weeks and is not guaranteed.
