# The Wedding Hub

A shared wedding plan for couples, families and friends. The public homepage
at `/` includes a sample dashboard, household invitation and wedding website.
The demos reset on reload. **Start planning** opens `/signup` and
**Sign in** opens `/login`. Accounts persist in the configured database. See
[project status](docs/PROJECT_STATUS.md) for the latest milestone.

## Run locally

For a fresh setup, use Node.js 22.18 or later in the 22.x line and npm.
Two ESLint dependencies warn on 22.16, although the checks pass on that version.
Open a terminal at the repository root. The homepage, unit tests and build
work without a database or credentials.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [The Wedding Hub](http://127.0.0.1:3000). The first run may download
the MongoDB binary. Start with **Create account** using test details.
Local accounts and weddings are separate from Atlas and survive restarts.
Press Ctrl+C to stop both servers. On macOS or Linux, use `npm` in place of
`npm.cmd`.

## Connect a development database

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start a private local MongoDB replica set, then Next.js |
| `npm.cmd run db:check` | Ping that local database from a second terminal while dev is running |
| `npm.cmd run dev:atlas` | Start Next.js with the separate development Atlas settings in `.env.local` |
| `npm.cmd run db:check:atlas` | Ping the database configured in `.env.local` |

### Local development

The default command uses the project's existing MongoDB binary manager.
It runs a single authenticated WiredTiger replica member on
`127.0.0.1:27018` for signup, password recovery and wedding transactions.
The application user has read/write access only to `the-wedding-hub-local`.
A separate session key is generated on first use. No Atlas account or IP
access entry is needed for local development. Email delivery still needs
Resend and internet access.

Keep the entire private data directory together, including its keys.
On Windows it is `%LOCALAPPDATA%\The-Wedding-Hub`. On other systems it is
`~/.the-wedding-hub`. It lives outside Git and persists across dependency
installs and builds. Do not share the files or commit them. To back up
local test data, stop the app first and protect the copy like the original.

The launcher supplies the local URI and signing key to the dev process.
It leaves `.env.local` unchanged and stops if local startup fails. If
port 27018 is busy, check for an existing dev terminal. If a connection
check fails, check that the terminal shows the database is ready.
Use `npm.cmd run test:local` to verify persistence, permissions and port
handling with a separate temporary directory.

### Optional Atlas development

Stop the local dev server before switching. Keep production separate.
The production build and `npm.cmd start` use their configured environment
and never start the development database.

1. In your [Atlas project](https://www.mongodb.com/docs/atlas/driver-connection/),
   allow only your current IP and give a user read/write access to a
   development database such as `the-wedding-hub-dev`.
2. If the project root has no `.env.local`, copy [.env.example](.env.example)
   to `.env.local`. Git ignores it. Keep real credentials out of Git and chat.
3. Choose **Connect → Drivers** in Atlas and set `MONGODB_URI`. Encode
   special characters in the database credentials. Include the database
   name before the query string.
4. Set `AUTH_SECRET` to a private 32-byte hex key. Keep it stable and
   separate from production. Use the exact local address in
   `NEXT_PUBLIC_APP_URL`, normally `http://127.0.0.1:3000`.
5. Run `npm.cmd run db:check:atlas`, then `npm.cmd run dev:atlas`.
   If Atlas is unreachable, check the cluster and **Database & Network
   Access → IP Access List**. A [temporary IP entry](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
   can expire. API writes still require the configured origin.

Generate a new Atlas development signing key only if it is missing.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## Try sign-up, sign-in and sign-out

1. Open [the sign-up page](http://127.0.0.1:3000/signup) from **Start planning**.
   Submitting creates a real development account. Use an email you control and
   a unique test password of 15–128 characters. No verification email is sent.
2. Refresh [My account](http://127.0.0.1:3000/account) to verify your session.
   The homepage now offers **My account** and **Sign out**. The sample
   plan remains a demo. Your account shows wedding setup or your saved wedding.
3. Sign out and revisit `/account`. You should land on `/login`. Try
   an incorrect password, then sign in using the original password and
   the same email in a different case.
4. In one browser profile, open the homepage in one tab and `/account`
   in another. Sign out on the homepage. It should show **Sign in** and
   the other tab should return to `/login` without a manual reload.
   A separate browser profile signed in to the same account keeps its own
   session.

`POST /api/auth/signup` and `POST /api/auth/login` accept same-origin JSON.
Passwords use Argon2id. Each successful request starts a seven-day session.
The database holds an HMAC-SHA-256 digest of the token. The browser gets
an HttpOnly cookie with SameSite=Lax and Secure in production.
`POST /api/auth/logout` revokes the current session and clears its cookie.
`GET /api/auth/me` returns the current user and their wedding membership,
if one exists. It returns 401 for missing, expired or revoked sessions.

After validation, shared fixed windows in `rate_limits` count attempts,
including successes. Sign-up allows 60 per minute overall and 5 per
normalized email per 15 minutes. Sign-in has separate limits of 120 and
10 respectively. Counters use keyed digests and expire automatically.

## Try wedding onboarding

After sign-up or sign-in, `/account` checks the current user's membership.
Use a fresh development account for this check. Creating a wedding saves
it to the configured database and each user can belong to only one wedding.

1. Enter both names, a calendar date and a city or location. Confirm the
   time zone, which initially uses `Asia/Kolkata`. Choose **Continue**.
2. Check the suggested title and preview. Edit the title, add an optional
   description and use **Back** to check the first step. Your entries should
   still be there when you continue. Refreshing discards an unsaved draft.
3. Select **Create wedding**. You should see your saved details and Admin
   role. Refresh and sign in again to confirm that setup stays complete.
4. Check both steps on desktop and phone, including keyboard navigation,
   empty fields and a retry after a network failure. An open second tab on
   the same origin should also show the wedding once creation succeeds.

`POST /api/wedding` saves the wedding and Admin membership in one transaction.
The database must support transactions, as it does for sign-up. Concurrent
submissions return one success and a conflict. `GET /api/wedding` uses the
signed-in user's membership. The website and gallery start disabled.

The form sends the account ID it opened with in `X-Expected-User-Id`.
If the browser has switched accounts, the server responds with HTTP 409
(`ACCOUNT_CHANGED`) and the page reloads the current account. The server
always takes the wedding owner from the authenticated session.
If a save takes over 30 seconds, the form keeps the draft and offers a retry.
A retry after a successful save displays the existing wedding.

## Edit wedding details

On `/account`, choose **Edit wedding details** as an Admin or Manager.
The form opens with the saved names, date, time zone, location, title and
description. A suggested title follows name changes. A custom title stays
as entered. Clear the title to show the couple’s names on the preview.

Choose **Save changes** to update the current wedding. **Cancel** or
Escape asks before discarding unsaved changes. If another tab saves first,
copy any text you want to keep, close the draft and reopen the editor to
review the current details. The old draft cannot overwrite the new save.

`PATCH /api/wedding` accepts a nonempty subset of editable fields.
The server resolves the wedding through the signed-in user’s membership.
The editor sends `X-Expected-User-Id` and the `X-Wedding-Version` returned
by the account page or `GET /api/wedding`. A stale version returns HTTP 409
(`CONFLICT`). A successful edit keeps the wedding ID, website address,
gallery link and memberships intact.

## Set up password recovery

Keep the database and authentication settings in `.env.local`. Add the three
names from [.env.example](.env.example) and restart the server.

- Set `NEXT_PUBLIC_APP_URL` to the exact origin you use in the browser, such
  as `http://127.0.0.1:3000`. Use your HTTPS origin for deployment. Do not
  include a path. The app checks this origin on all authentication requests.
- Create a [Resend API key](https://resend.com/api-keys) with
  [Sending access](https://resend.com/docs/dashboard/api-keys/permissions).
  Paste it after `RESEND_API_KEY=` in the local file. Keep it private.
- For a local test, set `RESEND_FROM_EMAIL="The Wedding Hub <onboarding@resend.dev>"`.
  The [Resend test sender](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)
  can only reach the email address on your Resend account. To reach other
  users, verify your own sending domain and use an address on that domain.
  Keep click tracking off for reset links.

Use a development account you control with the same address as your Resend
account. If needed, create it first and sign out. Choose **Sign in** and
then **Forgot password?**. Submit the address once. The confirmation is
identical for registered and unknown addresses and does not prove delivery.
Check your inbox and spam folder for **Reset your Wedding Hub password**.
If the message is missing, check the sender and delivery status in Resend
before trying again. Missing settings show a temporary outage for everyone.

Open the link on the computer running the app and save a new password.
The page removes the secret from the address bar. If you refresh, reopen
the link from the email.
Each link works once for 30 minutes. Changing the password invalidates all
of that account’s reset links and sessions. Verify that the old password
fails, the new password works and opening the same link again cannot save
another password.

To check account switching, open the reset email for one test user in a
browser signed in as a second test user. After the reset, select **Sign in**.
**Keep using this account** should preserve the second user's session.
**Sign out and continue** should end that session across the browser's tabs
and open the sign-in form.

`POST /api/auth/forgot-password` allows 30 requests per minute overall and
3 per normalized email every 15 minutes. `POST /api/auth/reset-password`
allows 60 per minute overall and 5 per token every 15 minutes. The server
stores only keyed token digests. Keep reset links private.

## Edit the homepage

- `src/app/layout.tsx` wraps the page, loads global CSS and sets the browser title.
- `src/app/page.tsx` renders the navigation and hero and brings the homepage sections together.
- `src/modules/homepage/` contains the homepage sections, sample content and interactive previews.
- `src/app/globals.css` defines the Tailwind theme and responsive styles.
- `next.config.ts` connects Tailwind CSS 4 to Turbopack.

## Verify changes

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Run `npm.cmd run test:db` separately to check connection reuse, concurrent
sign-up, rollback, login, session expiry, logout, membership isolation,
concurrent wedding creation, duplicate website addresses,
single-use reset links, delivery failure, indexes and rate limiting against
a disposable replica set on `127.0.0.1`. This test simulates email, ignores
your Atlas URI and needs no Resend key. Its first run downloads a
MongoDB binary (about 900 MB on Windows), which can take several minutes.
Subsequent runs use the cache.

To run the onboarding checks in Chrome, stop the local dev server first.
Use a loopback address such as `http://127.0.0.1:3000` for
`NEXT_PUBLIC_APP_URL` and keep it the same for both commands.

```powershell
npm.cmd run build
npm.cmd run test:onboarding
```

This requires Google Chrome and uses the same cached MongoDB binary as
`test:db`. The test starts the production build on the local port with a
disposable database, a fresh authentication key and isolated browser profiles.
It checks setup and editing, keyboard navigation, validation, retry after a
failed or interrupted save, account changes, conflicts across tabs and returning sign-in.
If the port is in use the test stops before submitting any forms.

Check the homepage at desktop and phone widths. At 320px wide, increase the
browser's default font size to 24px and 32px. Sign in and the menu button
should stay visible without horizontal scrolling.

Open the mobile menu, Tab to a link and click the menu button. The menu
should close on the first click. In the website preview,
Tab and Shift+Tab should skip controls behind the dialog. Escape should
return focus to the button that opened it.

Try the FAQs, use the plus button to add a sample event and check off a task.
Reply to the household invitation and follow the dashboard link.
The number of replies should increase from 58 to 59. Editing the same reply
should keep it at 59. Reload to reset the samples.

Keep `package-lock.json` in version control. Next.js generates `next-env.d.ts` locally.

## Approved design documents

The documents use the earlier name **Make My Marriage**.

- [Product requirements](docs/PRD.md)
- [System architecture](docs/SYSTEM_DESIGN.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [REST API contracts](docs/API_DESIGN.md)

<details>
<summary>Homepage artwork and prompts</summary>

The built-in image generator created the
[lakeside wedding illustration](src/modules/homepage/lakeside-wedding.png).
The family illustration and couple photo are from the project's Stitch
assets. The invitation and closing section reuse the scaffold artwork.

**Lakeside wedding prompt**

> A single beautiful fine art watercolor illustration for the right side of an elegant Indian wedding stationery website. Wide landscape 3:2 aspect ratio, edge to edge artwork only, no graphic design or typography. High-end artisan Indian miniature inspired transparent watercolor on warm near-white ivory cotton paper, delicately precise ink and gold detailing on the subjects, expressive spontaneous pool and bloom edges in the landscape, bright, luminous, romantic, modern, painterly.
> The focal point is a large tender adult Indian newlywed couple seen from behind in the right-center, standing close together by a pale stone balustrade overlooking a dreamy Udaipur lake at dawn. The groom is on the left wearing an exquisitely hand-embroidered ivory sherwani and a dusty rose turban with an ivory feather. The bride is on the right, in a deep raspberry-pink lehenga with delicate antique gold motifs, jewelry, a flower-wrapped dark bun and a long translucent flowing berry pink dupatta with a luminous ornate gilt border trailing toward the right. Both have brown skin and gently incline their heads toward one another, seeing just a hint of their soft smiling side profiles. His right arm tenderly holds her waist. Graceful, believable, beautiful proportions. The couple fills about 36% of the image width and 74% of its height, the center of the couple is 63% across, tops of their heads at 23% height, figures cropped at lower skirt at bottom. Leave air above heads.
> A fine distant ivory Rajasthani white lake palace with domes and arches to their left, a tiny boat, shimmery reflections, light dusty mauve hills, a few tiny birds in open cream sky. On far right an intricate sandstone chhatri with beautiful scalloped arch and fine carved pillars. Lush loose sprays of vivid pink bougainvillea cascade from the upper right corner and frame the right edge and the base, some sage leaves and pink petals blowing in the wind. Soft atmospheric distance. The LEFTMOST 25% is entirely unpainted pale warm white paper and the whole left edge of the scenery dissolves softly into empty white paper in flowing washes, with no hard frame. RIGHT EDGE IS FULL BLEED. Keep the sky very light, no yellow cast, rich rose, berry, sage, mauve and champagne accents. Delicate, highly crafted, editorial and celebratory. No text, letters, watermarks, logos, interface, borders, hearts, frames, mockups, photorealism, cartoon or 3D.

**[Landscape](src/app/lake.png)**

> Landscape 16:10 watercolor illustration for Indian wedding stationery. Paint an ivory sky with huge untouched central space for separate lettering, framing it with slender cascading bougainvillea in the upper corners. Across the bottom quarter, a romantic Udaipur lake at dawn, tiny flower boat on the water, hazy rosy hills, delicate domed lakeside palaces to the right, arched chhatri pavilion to the left, lush pink lotuses at the bottom edges. Fine Indian miniature detailing, soft hand-painted washes, warm ivory paper, berry pink, plum, muted sage and antique gold. Asymmetric, airy, refined. Full bleed, flat artwork, no text, borders or mockup.

**[Portrait](src/app/lake-portrait.png)** used the landscape as its reference.

> Recompose this same Indian wedding stationery watercolor for a tall 9:16 phone screen. Keep the berry bougainvillea in both top corners, pale warm ivory paper, and detailed lake scene with the boat, chhatri, palaces and lotus flowers along the bottom. Leave the middle completely open between 18% and 63% of the height for separate lettering. Full bleed. No text or borders.

</details>
