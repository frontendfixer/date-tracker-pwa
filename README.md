# Since

A single-screen, offline pregnancy and baby age tracker. All dialogs stay inside the same app window. There are no accounts, analytics or remote storage.

## Using Since

- Enter the first day of the last menstrual period (LMP) as `DDMMYY` or use the calendar. Existing six-digit dates are still recognised. This is a date, **not a PIN**.
- Tap the number for days, weeks or calendar months. Tap the percentage or ring for time remaining. Calculations use local calendar days and refresh at midnight and when the app resumes.
- Tap the trimester, size comparison or milestone for details. Add an appointment to see a separate countdown. The appointment is not an alarm.
- Tap the due date to enter a clinician’s estimate, or **Change date** to correct the LMP. Both require confirmation.
- **Baby arrived** switches to age since birth. The ring now tracks progress to the next monthly anniversary. Tap **Change date** to edit the birth date or return to pregnancy tracking.
- Use the top controls to share progress, cycle system/light/dark themes or open settings. **Share progress** renders a 2× PNG of the current tracker locally, including the selected counter, theme, dates and any visible appointment. Review it before sharing or saving. The preview dialog, update prompts and other apps are never captured.

## Dating and development

The default estimate is LMP + 9 calendar months + 7 days (280–283 days, depending on month lengths). The countdown continues as days past due. A clinician-adjusted date defines 40 weeks exactly and recalculates gestational age and milestones without overwriting the LMP. Trimester boundaries are 14 and 28 completed weeks.

Weekly notes and approximate size comparisons are illustrative, not measurements, diagnoses or medically reviewed guidance. For more information see the [NHS pregnancy week-by-week guide](https://www.nhs.uk/start-for-life/pregnancy/week-by-week-guide-to-pregnancy/). Follow your care team’s dating and medical advice.

## Privacy and device features

- Dates are stored in this browser’s local storage. Clearing site data loses them. **Settings → Privacy lock** replaces the plaintext record with AES-256-GCM ciphertext using a PIN-derived key (PBKDF2-SHA256, random salt, 600,000 iterations, fresh IV per save). A long unique PIN is preferable; short PINs are vulnerable to offline guessing. There is no recovery except resetting the data.
- With a PIN, leaving the app locks it. Screen concealment when hidden is best effort; an OS can still capture previews. Discreet mode hides sensitive labels, badge and sharing on the main view, but is not a lock. Theme and reminder preferences are stored separately without encryption.
- Weekly notifications are opt-in. The production service worker stores a timestamp and shows a generic reminder after seven days when the app opens, resumes or reaches local midnight. Browsers supporting Periodic Background Sync may also deliver reminders while closed; timing and delivery are not guaranteed. No push server is used.
- App icon badges, wake lock, file sharing, and focusing an existing installed window depend on browser and OS support. Badges show completed weeks when enabled; locking clears the badge. Image download is available without native sharing.

## Run

```sh
pnpm install
pnpm dev
```

Open the URL Vite prints.

## Test

```sh
pnpm test
```

## Production build

```sh
pnpm build
pnpm preview
```

The build emits a service worker and a web manifest. After the first load the app works offline.

## Updating an installed app

Keep the same HTTPS origin across deployments. The production app checks on launch, when it regains focus or visibility, after reconnection, and every 30 minutes while visible. **Settings → Check for updates** shows the installed version, UTC build time and the most recent successful check in this session. The development server doesn't install a worker.

**Update now** activates the downloaded release and reloads the app. **Later** dismisses the banner for this session; the update is still available in Settings. Closing every app window and browser tab for the site also lets a waiting worker activate. The prompt stays out of edit dialogs. Saved dates and PIN protection survive reloads; unsaved edits do not.

Older versions didn't send the activation message. A one-time service worker bridge lets those installations transition automatically when their browser fetches the new worker. If an old installation is stuck, close all app windows and browser tabs for this site and reopen while online. **Don't clear site data or uninstall the app** to force an update.

## Deploy on Railway

The repo includes a multi-stage `Dockerfile` (Node build, then Caddy serving `dist`). Railway detects it automatically.

1. Create a Railway service from this repository.
2. Leave environment variables empty. Railway injects `PORT`; Caddy listens on it.
3. Generate a domain in the service settings. HTTPS is required for the service worker to install.
4. Deploy. No start command override is needed.

Static assets under `/assets/` are cached immutably. `index.html`, the manifest, and the service worker are served with `Cache-Control: no-cache` so updates can roll out.
