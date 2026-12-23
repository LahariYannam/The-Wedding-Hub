# The Wedding Hub project status

Last updated 2026-12-23 · Branch `dev` · Phase 1 — Foundation

Feature 02 is in progress. The desktop and mobile designs are approved.
Step 2.7 adds sign-in, sign-out and the current account. Step 2.8 is
password recovery, including reset emails and expiring links.

## Feature tracker

| ID | Feature | Status | Scope |
| --- | --- | --- | --- |
| 00 | Project scaffold | Complete | Next.js App Router, TypeScript, Tailwind CSS and npm scripts (`7836b0a`) |
| 01 | Public homepage | Complete | Responsive homepage at `/` with interactive samples (`af59f5a`) |
| 02 | Authentication | In progress | Sign-up, sign-in, sign-out and sessions complete. Password recovery pending |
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
- `GET /api/auth/me` returns the current user and their own wedding and
  membership when present. The homepage plan remains a sample.
- Shared Zod schemas cover sign-up, login and password recovery. New passwords
  allow 15–128 Unicode characters including spaces. Email comparisons ignore
  surrounding whitespace and case while preserving the original spelling.
- The server has a reusable Mongoose connection and models for users,
  sessions and password reset tokens. The homepage works without a database.

## Verification and open items

- Feature 01 passed lint, type checking and the production build. Chrome checks
  covered desktop and phone widths, enlarged text, keyboard navigation,
  dialog focus, the mobile menu and RSVP edits. See the [verification steps](../README.md#verify-changes).
- Safari and Firefox remain unverified. The homepage has no automated UI tests yet.
- Step 2.5 passed lint, type checking, the production build and 9 unit tests.
  One integration test on a temporary MongoDB server verified the database
  ping, connection reuse, unique emails and tokens, expiry indexes and
  protection of stored hashes. The homepage returned HTTP 200 without a database.
- The development Atlas connection passed a read-only ping and permission check.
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
- **Forgot password?** currently explains that reset emails are unavailable.
  Step 2.8 will implement password recovery before authentication is released.
- Follow the [PRD](PRD.md), [system design](SYSTEM_DESIGN.md),
  [database design](DATABASE_DESIGN.md) and [API contracts](API_DESIGN.md).
  These approved documents use the earlier project name **Make My Marriage**.
