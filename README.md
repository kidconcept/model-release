# Kidconcept Field Release
Minimal adult documentary appearance release PWA. No server or build step.

## Deployment
1. Sign into GitHub as kidconcept. Create a new public repository named model-release (or private if your GitHub plan supports Pages).
2. Upload the contents of this folder to the root of the main branch (including .nojekyll).
3. Open Settings > Pages > Build and deployment > Deploy from a branch > main / (root) > Save.
4. Use the URL GitHub displays. If danvallentyne.com is the account-level Pages custom domain, it should be https://danvallentyne.com/model-release/. Otherwise use the URL shown by GitHub. Do not add a CNAME or modify existing site or DNS.
5. On Android Chrome visit the deployed HTTPS URL, wait for “Offline ready”, then choose Install app or Chrome menu > Add to Home screen. Switch to airplane mode, reopen, create a test release and copy its contact details from Saved forms.

## Use
Set production details once in Settings; they are stored locally. Date defaults to today unless overridden. Enter the participant’s name and an email address or phone number, review the terms, confirm consent, then sign. The confirmation screen shows the stored production details. Save stores the signed release on this device. New releases retain production and location across restarts, and terms during the current session. Saved forms displays each participant's contact details. Export contacts copies names and email addresses to the clipboard, one tab-separated row per release, newest first. Phone-only records are included with a blank email. JSON backup contains all records and signatures for archival purposes (no import UI in v1).

## Privacy and limits
No uploads, analytics, external resources, or accounts. Data lives in IndexedDB; JSON backups are downloaded to the device. The browser may clear or evict local data. Keep secure backups, use a locked device, and do not commit participant files to GitHub. Local records are not encrypted by the application. If hosting on the same origin as an existing website, other same-origin scripts could technically access browser storage, so only use a trusted site. The app service worker is scoped to its own project directory; it does not control the main website. PDF pages are high-resolution raster pages (not selectable text). This is an adult-only draft release, not legal advice; have terms reviewed for the relevant jurisdiction and distribution. No automatic cloud backup, record editing, or minor releases.
