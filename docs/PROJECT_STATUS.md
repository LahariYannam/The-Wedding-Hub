# The Wedding Hub project status

Last updated 2026-12-23 · Branch `dev` · Phase 1 — Foundation

Feature 02 is in progress. The desktop and mobile authentication designs
are approved. Step 2.5 covers input validation and database access.
Next, verify the development Atlas connection and implement sign-up.

## Feature tracker

| ID | Feature | Status | Scope |
| --- | --- | --- | --- |
| 00 | Project scaffold | Complete | Next.js App Router, TypeScript, Tailwind CSS and npm scripts (`7836b0a`) |
| 01 | Public homepage | Complete | Responsive homepage at `/` with interactive samples (`af59f5a`) |
| 02 | Authentication | In progress | Designs approved, input schemas and database foundation added |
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
- **Start planning** and **Sign in** still open an availability notice.
  The account screens and API routes have not been built.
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
- Live Atlas access is pending. Follow the [database setup steps](../README.md#connect-a-development-database)
  and run `npm.cmd run db:check` with a private development URI.
- Step 2.6 will connect **Start planning** to sign-up, hash passwords, enforce
  unique email addresses, and start a server-side session. Sign-in, sign-out,
  rate limits and password recovery must be covered before releasing authentication.
- Follow the [PRD](PRD.md), [system design](SYSTEM_DESIGN.md),
  [database design](DATABASE_DESIGN.md) and [API contracts](API_DESIGN.md).
  These approved documents use the earlier project name **Make My Marriage**.
