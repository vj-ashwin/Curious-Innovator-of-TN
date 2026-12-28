\# AGENTS.md

\## Rule for this website (Curious Innovator of TN)

Keep in mind that I will be able to make changes in the website as an admin, like I can add photos and edit photos. Every phase must let admins add and edit them, and any other public content, from the website itself.



Instructions for AI coding agents working on \*\*TripSync\*\* in the repository

`vj-ashwin/Maps\_Merger` (branch `main`). The repo name is historical; the product is TripSync.



\## 1. Read first



Before writing code, read:



1\. \[`PLAN.md`](./PLAN.md) — scope, architecture, data model, security rules, free-tier budget, risks.

2\. \[`PROMPT.md`](./PROMPT.md) — the master prompt and one prompt per phase.

3\. \[`README.md`](./README.md) — setup, structure, commands, troubleshooting.



`PLAN.md` and `PROMPT.md` are the \*\*source of truth\*\*.

\## 5. Operating rules



1\. \*\*One phase at a time.\*\* Do only the phase the user asked for. Do not start Phase N+1.

2\. \*\*Stop after each phase.\*\* Report what was built, how to test it on a real phone, and every

&#x20;  manual step (Firebase console, SHA-1, permissions). Then wait for explicit approval.

3\. \*\*Plan before coding.\*\* List the files to create/change, then implement. Keep the plan short.

4\. \*\*Ask, do not guess.\*\* Stop for values only the user can provide: package name (already set),

&#x20;  SHA-1, `google-services.json`, Firebase project IDs, device/Android version when debugging.

5\. \*\*No scope creep.\*\* Deferred items stay out: iOS, web, Play Store, Google Maps SDK, billing,

&#x20;  private chats, in-app routing, OCR of documents, etc.

6\. \*\*Leave the repo buildable.\*\* At the end of a phase, `assembleDebug` must succeed on a machine

&#x20;  with the SDK and `google-services.json`, and the phase flow must be manually testable.

7\. \*\*Escalate before architectural changes\*\* not covered by `PLAN.md`: new dependencies that

&#x20;  define a boundary (routing/voice/DI/map providers), changing the database schema or rules

&#x20;  model, adding a new cloud service, changing the package name, or adding new OAuth scopes.

8\. \*\*`PROMPT.md` is read-only.\*\* `PLAN.md` changes only as described in section 1.



\### Approval and commit workflow (every phase)



1\. Code only the current phase.

2\. Report \*\*what was built\*\* and \*\*what to test locally\*\*, including manual steps. Then stop.

3\. Do not commit until the user has tested locally and approved. Then commit as

&#x20;  `Phase X completed`.

4\. Improvements the user asks for become sub-phases `XA`, `XB`, `XC`, and so on. If they are

&#x20;  requested along with approval of Phase X, commit `Phase X completed` first.

5\. Record each improvement in `PLAN.md` before coding it.

6\. Each sub-phase follows steps 1 to 3 and is committed as `Phase XA completed`.



Never commit secrets or unrelated files. Do not push unless the user asks.



\## 14. Stop and ask



Escalate to the user before:



\- Changing the package name, application ID, or min/target/compile SDK.

\- Adding a paid service, enabling Firebase billing, or enabling any Google Cloud API.

\- Swapping the map tile provider, geocoder, or adding a routing/voice SDK.

\- Changing the Realtime Database schema, the join mechanism, or the security-rule model.

\- Adding a new permission beyond location, background location, and notifications.

\- Adding an architectural dependency (WebRTC stack, DI framework, media library).

\- Editing `PROMPT.md` (the answer is no), or `PLAN.md` for anything but a requested improvement.



Already approved for Phase 2A: the `/userRooms` node, word codes, Firebase Hosting (static join

page only) and ZXing `core`.



Already approved for Phases 3B and 3C: OpenFreeMap offline downloads within its limits, SMS through

the phone's SMS app (never `SEND\_SMS`), and EOX Sentinel-2 satellite tiles. Phase 3D is a

user-approved exception to constraint 2: Maps SDK for Android

with the user's key from `local.properties`, billing on a project separate from Firebase. No other

Google Maps API.



\## 15. Manual steps owned by the user



An agent cannot do these. Ask for them instead of guessing:



