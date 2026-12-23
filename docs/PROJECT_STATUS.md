# The Wedding Hub project status

Last updated 2026-12-23 · Branch `dev` · Phase 1 — Foundation

The public homepage is complete. No feature is currently in progress.
The next proposed step is to agree on the sign-up and sign-in flows for
Feature 02, including where the homepage buttons should take visitors.

## Feature tracker

| ID | Feature | Status | Scope |
| --- | --- | --- | --- |
| 00 | Project scaffold | Complete | Next.js App Router, TypeScript, Tailwind CSS and npm scripts (`7836b0a`) |
| 01 | Public homepage | Complete | Responsive homepage at `/` with interactive samples (`af59f5a`) |
| 02 | Authentication | Planned | Sign-up, sign-in, sessions, sign-out and password recovery |
| 03 | Wedding creation | Planned | Set up a wedding and its details |
| 04 | Wedding dashboard | Planned | Show the signed-in team's wedding data |
| 05 | Wedding members | Planned | Invite the planning team and manage roles |
| 06 | Events | Planned | Manage the wedding schedule and venues |
| 07 | Tasks | Planned | Assign work and track completion |
| 08 | Guests and RSVPs | Planned | Manage invitations, household replies and reminders |

The sequence after Feature 01 is proposed. [PRD section 16](PRD.md#16-product-release-strategy)
covers the full roadmap, including expenses, vendors, wedding websites,
livestreams, galleries and production readiness.

## What works today

- The homepage includes navigation, a hero and sample dashboard, planning
  steps, feature highlights, a guest invitation, FAQs, a final call to action
  and a footer.
- Visitors can add a sample event, check off tasks, preview a wedding website
  and submit or edit a household RSVP. Reloading resets the samples.
- **Start planning** and **Sign in** open an account availability notice.
  Authentication, API routes and database persistence are still pending.

## Verification and open items

- Feature 01 passed lint, type checking and the production build. Chrome checks
  covered desktop and phone widths, enlarged text, keyboard navigation,
  dialog focus, the mobile menu and RSVP edits. See the [verification steps](../README.md#verify-changes).
- Safari and Firefox remain unverified. There is no automated feature test suite yet.
- Before implementing authentication, review the [PRD](PRD.md), [system design](SYSTEM_DESIGN.md),
  [database design](DATABASE_DESIGN.md) and [API contracts](API_DESIGN.md).
  These approved documents use the earlier project name **Make My Marriage**.
