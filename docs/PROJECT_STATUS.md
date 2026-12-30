# The Wedding Hub project status

Last updated 2026-12-30 · Branch `dev` · Phase 1 — Foundation

Features 03 and 03.1 are complete. Development now uses a persistent
local database by default. Next, plan Feature 04, the wedding dashboard,
using the signed-in member’s wedding data.

## Feature tracker

| ID | Feature | Status | Scope |
| --- | --- | --- | --- |
| 00 | Project scaffold | Complete | Next.js App Router, TypeScript, Tailwind CSS and npm scripts (`7836b0a`) |
| 01 | Public homepage | Complete | Responsive homepage at `/` with interactive samples (`af59f5a`) |
| 02 | Authentication | Complete | Chrome and Atlas account checks passed. Real email recovery verified on an isolated test account |
| 03 | Wedding onboarding | Complete | Two-step setup, preview, wedding creation and first Admin membership |
| 03.1 | Edit wedding details | Complete | Prefilled editor, live preview, save, discard and conflict handling |
| 04 | Wedding dashboard | Planned | Show the signed-in team's wedding data |
| 05 | Wedding members | Planned | Invite the planning team and manage roles |
| 06 | Events | Planned | Manage the wedding schedule and venues |
| 07 | Tasks | Planned | Assign work and track completion |
| 08 | Guests and RSVPs | Planned | Manage invitations, household replies and reminders |

The sequence after Feature 03 is proposed. [PRD section 16](PRD.md#16-product-release-strategy)
covers the full roadmap, including expenses, vendors, wedding websites,
livestreams, galleries and production readiness.

## What works today

- [Local development](../README.md#connect-a-development-database) starts
  Next.js and an authenticated, single-member MongoDB replica set together
  with `npm run dev`. Data and keys persist outside the repository.
  Create a separate local account. `npm run dev:atlas` still uses the
  development Atlas environment. Production configuration is unchanged.
- The homepage includes navigation, a hero and sample dashboard, planning
  steps, feature highlights, a guest invitation, FAQs, a final call to action
  and a footer.
- Visitors can add a sample event, check off tasks, preview a wedding website
  and submit or edit a household RSVP. Reloading resets the samples.
- **Start planning** opens `/signup`. The form submits to `POST /api/auth/signup`.
  The app hashes the password with Argon2id and creates an account and a
  seven-day session together.
- **Sign in** opens `/login`. Both sign-up and sign-in lead to `/account`.
  Signed-in visitors see **My account** and **Sign out** on the homepage.
  Signing out revokes the current session and clears its cookie. Other tabs
  sharing that session on the same origin refresh through BroadcastChannel.
  A separate browser profile or device keeps its own session.
- **Forgot password?** opens `/forgot-password`. Configured requests return the
  same confirmation for known and unknown addresses. The server sends a
  single-use Resend link to the account address. The link opens `/reset-password`
  and expires after 30 minutes. Changing the password revokes that account’s
  sessions and outstanding reset links together. If another account is still
  signed in on this browser, the sign-in link offers to keep that session
  or explicitly sign out and continue.
- `GET /api/auth/me` returns the current user and their own wedding and
  membership when present. The homepage plan remains a sample.
- On `/account`, users without a wedding enter both names, date, location
  and time zone. They can preview the details, customize the suggested
  title and add a description. Back keeps their entries within the form.
  A failed or timed-out save allows a retry. A stale form cannot save a
  draft to a different account after a browser session change.
- `POST /api/wedding` creates one wedding and its Admin membership together.
  `GET /api/wedding` returns the signed-in member's wedding. Returning
  members see the saved details.
- Admins and Managers can [edit wedding details](../README.md#edit-wedding-details)
  on `/account`. The form sends only changed fields to `PATCH /api/wedding`.
  Names, date, location, time zone, title and description are editable.
  The wedding ID, website address, gallery link and membership stay intact.
  Other tabs refresh after a save. An open editor keeps its draft and
  prevents a stale save. Cover uploads, invitations and the planning
  dashboard remain future work.
- Shared Zod schemas cover sign-up, login and password recovery. New passwords
  allow 15–128 Unicode characters including spaces. Email comparisons ignore
  surrounding whitespace and case while preserving the original spelling.
- The server has a reusable Mongoose connection and models for users,
  sessions and password reset tokens. All six authentication endpoints return
  HTTP 503 for database connection failures without changing the session
  cookie. The homepage works without a database.

## Verification and open items

- On December 30, Chrome verified local sign-up, wedding creation,
  Admin membership, editing, sign-out and returning sign-in after a
  full restart. The saved edit survived. Temporary records were removed.
  Both the local and Atlas pings passed. Atlas access had failed earlier
  with a TLS alert and is now optional for development.
  Lint, type checking, the production build, 30 unit tests and 20 database
  integration checks passed. `npm run test:local` exercises authentication,
  restricted access, transactions, port conflicts and persistence in a
  separate temporary directory.
- On December 30, lint, type checking, the production build, 30 unit
  tests, 20 database checks and nine Chrome scenarios passed. The editing
  checks used a disposable MongoDB replica set. They covered both roles,
  revoked membership, protected fields, isolation, simultaneous updates,
  keyboard focus, discard confirmation, validation, interrupted saves,
  retries, two tabs, refresh and clearing optional fields.
  The editor fit seven widths from 320px to 1366px. Physical devices,
  Safari, Firefox and editing on Atlas remain unverified.
- On December 29, Chrome and development Atlas verified sign-up, both
  onboarding steps, the saved wedding and Admin membership, a second tab,
  reload, sign-out and returning sign-in. The temporary account, wedding,
  membership and sessions were removed and their removal verified.
  All three views fit eight widths from 320px to 1440px. Additional checks
  covered doubled text, maximum-length entries and keyboard focus after
  a 30-second timeout. Retrying the save succeeded.
- All six [Chrome onboarding scenarios](../README.md#verify-changes)
  passed with a disposable MongoDB replica set. They cover keyboard validation, Back,
  preview, multilingual names, date preservation, lost responses, outages,
  session changes and two tabs. Lint, type checking, production build,
  28 unit tests and 17 database integration checks passed. Phone checks
  used Chrome emulation. Physical devices, Safari and Firefox remain unverified.
- On December 29, Next.js blocked development resources on the configured
  `127.0.0.1` address. Adding that address to `allowedDevOrigins` restored
  script requests and the development WebSocket. The user confirmed
  password reveal, sign-up and sign-in in Chrome. The login, signup and
  reset pages each loaded all 21 scripts with the local Origin header.
  Foreign sign-in and sign-up requests still returned 403. The development
  Atlas ping, lint, type checking, production build, 26 unit tests and 15
  integration tests passed.
- On December 29, the password field on sign-in, sign-up and reset gained
  a dedicated **Show** / **Hide** button beside the input. Lint, type
  checking, the production build, 25 unit tests and 15 integration tests
  passed. Temporary React DOM tests verified repeated clicks with dummy
  values, including after hydration. The value stayed intact and no form
  was submitted. The original issue did not reproduce in simulation.
- On December 29, opening the sign-in page on `localhost:3000` while the
  configured address used `127.0.0.1:3000` caused HTTP 403 before credential
  validation. In development, the homepage, auth and account pages now
  redirect between those local names on the same port to use the configured
  address. The running app preserved the query string and accepted a request
  for field validation there. Mismatched API requests still returned 403.
  Lint, type checking, build, 25 unit tests and 15 integration tests passed.
  A later check confirmed the local sign-in page loaded at the configured
  address.
- On December 29, lint, type checking, the production build, 23 unit tests
  and 15 integration tests passed. Two concurrent creates produced one
  wedding. A failed membership insert rolled back and a retry succeeded.
  Local HTTP checks against the production build verified sign-up, the
  onboarding form, saved details, returning sign-in and a separate account
  using a disposable database. A simulated form check covered Back, preview
  changes and retries after a failed save.
- The [onboarding walkthrough](../README.md#try-wedding-onboarding) covers
  both steps and what to expect after saving.
- On December 29, the development Atlas connection recovered after the IP
  access list check. `npm.cmd run db:check` passed. The running app also
  queried the sessions collection through `GET /api/auth/me` and returned
  the expected 401 for a nonexistent session. No user credentials were
  submitted during these checks.
- API design sections 17 and 108 require a stable gallery link. Database
  design sections 19 and 20 specify hash-only storage. Onboarding derives
  the token from the wedding ID and `AUTH_SECRET` with a gallery-specific
  label, stores only its digest and keeps sharing off. Before enabling
  sharing, plan key rotation so existing links survive a secret change.
- On December 28, lint, type checking, the production build, 20 unit tests
  and 12 integration tests passed. Tests cover database outages on all six
  auth endpoints and a password reset while a different user is signed in.
- The production build showed the account choice only when a session was
  active after a reset. With a disposable database and two simulated tabs
  using BroadcastChannel, both sign-out actions triggered one refresh in
  the other tab. Its `/account` request redirected to `/login`. An independent
  session stayed signed in. Chrome was unavailable for a fresh desktop
  and phone check of the new account choice. Earlier Chrome checks below
  covered normal sign-out across tabs.
- On December 27 the Atlas ping passed after correcting the local connection
  settings and allowing the current IP. The app user has read/write access
  only to the development database. See [database troubleshooting](../README.md#connect-a-development-database).
- Chrome Guest mode verified two sign-ups, returning sign-ins, sign-out
  across tabs, refresh, redirects after sign-out, duplicate email and wrong
  password handling. All 32 local API and page checks passed, including
  independent sessions. The test accounts and sessions were removed.
- Both recovery pages loaded locally. Lint, type checking and the production
  build passed. All 19 unit tests and 11 integration tests passed with
  simulated email delivery.
- Atlas access failed again during recovery setup. After adding the current
  IP, the development ping passed. A request for an unregistered address
  returned HTTP 200 with the generic confirmation and no session cookie.
- The isolated app sent one real reset through Resend to the account owner's
  inbox. The emailed link was used, the previous session was revoked and
  a new sign-in succeeded. This test used a disposable MongoDB replica set
  so no existing account password changed.
- Lint, type checking, the production build, 19 unit tests and 11 integration
  tests passed. With a disposable database offline, the production signup
  API returned 503 without a cookie. When the database came online, retrying
  created the account and a working session without restarting the app.
  A duplicate attempt returned 409. Browser access was unavailable to check
  the revised error message on desktop and phone.
- Feature 01 passed lint, type checking and the production build. Chrome checks
  covered desktop and phone widths, enlarged text, keyboard navigation,
  dialog focus, the mobile menu and RSVP edits. See the [verification steps](../README.md#verify-changes).
- Safari and Firefox remain unverified. The homepage has no automated UI tests yet.
- Step 2.5 passed lint, type checking, the production build and 9 unit tests.
  One integration test on a temporary MongoDB server verified the database
  ping, connection reuse, unique emails and tokens, expiry indexes and
  protection of stored hashes. The homepage returned HTTP 200 without a database.
- Step 2.6 passed lint, type checking, production build, 12 unit tests and
  4 integration tests. A temporary MongoDB replica set verified concurrent
  registration, session expiry, transaction rollback and rate limits.
  Chrome checks covered desktop and mobile sign-up, validation, keyboard
  focus, duplicate email feedback and reloading with a session. All test
  accounts were confined to the temporary database.
- Step 2.7 passed lint, type checking, production build, 15 unit tests and
  7 integration tests. These cover same-origin checks, login throttling,
  generic credential errors, cookie expiry, session revocation, independent
  device sessions and membership isolation. Chrome checks at six widths
  covered responsive layouts. At desktop and phone widths, sign-up,
  invalid credentials, login, reload, two-tab session changes, sign-out
  and retry after a network failure passed against a temporary database.
  A transient Atlas connection error cleared on retry. The live database
  passed the read-only ping without changing connection settings.
- Step 2.8 passed lint, type checking, production build, 18 unit tests and
  11 integration tests. A disposable MongoDB replica set and simulated
  delivery covered rate limits, expiry, concurrent redemption, rollback,
  isolation and email failures. Chrome checks at six widths covered both
  forms. At desktop and phone widths, keyboard focus, retry, link reuse,
  sign-out across tabs and signing in with the new password passed.
- **Before public release**, verify a sending domain in Resend, configure
  a sender on that domain and set the deployed HTTPS origin. The test sender
  only delivers to the Resend account address. See the
  [recovery setup](../README.md#set-up-password-recovery). The forgot-password
  API prioritizes the generic response in API design section 15. A later
  delivery failure invalidates its link and logs a generic server error.
- Follow the [PRD](PRD.md), [system design](SYSTEM_DESIGN.md),
  [database design](DATABASE_DESIGN.md) and [API contracts](API_DESIGN.md).
  These approved documents use the earlier project name **Make My Marriage**.
