# The Wedding Hub

Read the relevant approved documents before editing. Use `docs/PRD.md` for
scope, `docs/SYSTEM_DESIGN.md` for architecture, `docs/DATABASE_DESIGN.md`
for models and `docs/API_DESIGN.md` for endpoint contracts. Flag unresolved
conflicts and preserve these documents unless asked to update them.

- Use Next.js App Router, TypeScript, npm and Tailwind CSS.
- Keep routes in `src/app`. Add modules under `src/modules` with their first feature.
- Keep handlers thin, enforce wedding isolation on the server and never commit secrets.
- Run `npm run lint`, `npm run typecheck`, `npm run build` and relevant tests.
  Check UI changes in a local browser at desktop and phone widths. Report any
  failures or unverified steps. Use `npm.cmd` if PowerShell blocks `npm.ps1`.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
