# The Wedding Hub project status

Last updated 2026-12-25 · Branch `dev` · Phase 1 — Foundation

Development sign-up is blocked by a MongoDB Atlas connection failure.
Next, check the cluster and the project's IP access list, run
`npm.cmd run db:check` and retry sign-up. Once access is restored,
configure Resend and verify one real reset before closing Feature 02.

## Feature tracker

| ID | Feature | Status | Scope |
| --- | --- | --- | --- |
| 00 | Project scaffold | Complete | Next.js App Router, TypeScript, Tailwind CSS and npm scripts (`7836b0a`) |
| 01 | Public homepage | Complete | Responsive homepage at `/` with interactive samples (`af59f5a`) |
| 02 | Authentication | Blocked | Sign-up and sessions work on a temporary database. Development Atlas access and live email verification pending |
| 03 | Wedding creation | Planned | Set up a wedding and its details |
| 04 | Wedding dashboard | Planned | Show the signed-in team's wedding data |
| 05 | Wedding members | Planned | Invite the planning team and manage roles |
| 06 | Events | Planned | Manage the wedding schedule and venues |
| 07 | Tasks | Planned | Assign work and track completion |
| 08 | Guests and RSVPs | Planned | Manage invitations, household replies and reminders |

The sequence after Feature 02 is proposed. [PRD section 16](PRD.md#16-product-release-strategy)
covers the full roadmap, including expenses, vendors, wedding websites,
livestreams, galleries and production readiness.

## What works today

- The homepage includes navigation, a hero and sample dashboard, planning
  steps, feature highlights, a guest invitation, FAQs, a final call to action
  and a footer.
- Visitors can add a sample event, check off tasks, preview a wedding website
  and submit or edit a household RSVP. Reloading resets the samples.
- **Start planning** opens `/signup`. The form submits to `POST /api/auth/signup`.
  The app hashes the password with Argon2id and creates an account and a
  seven-day session together. Wedding setup is planned for Feature 03.
- **Sign in** opens `/login`. Both sign-up and sign-in lead to `/account`.
  Signed-in visitors see **My account** and **Sign out** on the homepage.
  Signing out revokes just the current session and clears its cookie.
- **Forgot password?** opens `/forgot-password`. Configured requests return the
  same confirmation for known and unknown addresses. The server sends a
  single-use Resend link to the account address. The link opens `/reset-password`
  and expires after 30 minutes. Changing the password revokes that account’s
  sessions and outstanding reset links together.
- `GET /api/auth/me` returns the current user and their own wedding and
  membership when present. The homepage plan remains a sample.
- Shared Zod schemas cover sign-up, login and password recovery. New passwords
  allow 15–128 Unicode characters including spaces. Email comparisons ignore
  surrounding whitespace and case while preserving the original spelling.
- The server has a reusable Mongoose connection and models for users,
  sessions and password reset tokens. The homepage works without a database.

## Verification and open items

- On December 25 the development connection failed during the TLS handshake
  on all three Atlas servers. The cluster status and allowed IP addresses
  remain unverified. See [database troubleshooting](../README.md#connect-a-development-database).
  Sign-up now returns HTTP 503 on connection failure. Database diagnostics
  stay on the server. No connection settings or Atlas permissions changed.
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
- The development Atlas connection previously passed a read-only ping and permission check.
  Restrict the app user to the development database before release.
  Follow the [setup steps](../README.md#connect-a-development-database) for
  `MONGODB_URI` and `AUTH_SECRET`. Keep both values private.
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
- **Open**. Set `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY` and `RESEND_FROM_EMAIL`
  using the [recovery setup](../README.md#set-up-password-recovery).
  Live email delivery remains unverified. Missing configuration shows an
  outage before any account lookup. Once configured, the forgot-password
  API prioritizes the generic response in API design section 15. A later
  delivery failure invalidates its link and logs a generic server error.
- Follow the [PRD](PRD.md), [system design](SYSTEM_DESIGN.md),
  [database design](DATABASE_DESIGN.md) and [API contracts](API_DESIGN.md).
  These approved documents use the earlier project name **Make My Marriage**.
