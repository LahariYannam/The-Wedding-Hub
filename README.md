# The Wedding Hub

A place for families to plan an Indian wedding together. This first milestone
includes the shared layout and a responsive homepage at `/`.

## Run locally

For a fresh setup, use Node.js 22.18 or later in the 22.x line and npm.
Two ESLint dependencies warn on 22.16, although the checks pass on that version.
Open a terminal at the repository root. No environment variables or database
are needed.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:3000](http://localhost:3000) or the local address printed by
Next.js. Press Ctrl+C to stop the server. On macOS or Linux, use `npm` in
place of `npm.cmd`.

## Edit the homepage

- `src/app/layout.tsx` wraps the page, loads global CSS and sets the browser title.
- `src/app/page.tsx` renders the homepage and chooses the lake illustration for the screen orientation.
- `src/app/globals.css` defines the Tailwind theme and responsive styles.
- `next.config.ts` connects Tailwind CSS 4 to Turbopack.

## Verify changes

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

Check the homepage at desktop and phone widths. Keep `package-lock.json` in
version control. Next.js generates `next-env.d.ts` locally.

## Approved design documents

The documents use the earlier name **Make My Marriage**.

- [Product requirements](docs/PRD.md)
- [System architecture](docs/SYSTEM_DESIGN.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [REST API contracts](docs/API_DESIGN.md)

<details>
<summary>Homepage artwork and prompts</summary>

The illustrations were created with the built-in image generator. The text
and lotus emblem are separate elements in `src/app/page.tsx`.

**[Landscape](src/app/lake.png)**

> Landscape 16:10 watercolor illustration for Indian wedding stationery. Paint an ivory sky with huge untouched central space for separate lettering, framing it with slender cascading bougainvillea in the upper corners. Across the bottom quarter, a romantic Udaipur lake at dawn, tiny flower boat on the water, hazy rosy hills, delicate domed lakeside palaces to the right, arched chhatri pavilion to the left, lush pink lotuses at the bottom edges. Fine Indian miniature detailing, soft hand-painted washes, warm ivory paper, berry pink, plum, muted sage and antique gold. Asymmetric, airy, refined. Full bleed, flat artwork, no text, borders or mockup.

**[Portrait](src/app/lake-portrait.png)** used the landscape as its reference.

> Recompose this same Indian wedding stationery watercolor for a tall 9:16 phone screen. Keep the berry bougainvillea in both top corners, pale warm ivory paper, and detailed lake scene with the boat, chhatri, palaces and lotus flowers along the bottom. Leave the middle completely open between 18% and 63% of the height for separate lettering. Full bleed. No text or borders.

</details>
