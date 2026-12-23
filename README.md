# The Wedding Hub

A shared wedding plan for couples, families and friends. The public homepage
at `/` includes a sample dashboard, household invitation and wedding website.
The demos reset on reload. Sign-up and sign-in are coming soon.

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
- `src/app/page.tsx` renders the navigation and hero and brings the homepage sections together.
- `src/modules/homepage/` contains the homepage sections, sample content and interactive previews.
- `src/app/globals.css` defines the Tailwind theme and responsive styles.
- `next.config.ts` connects Tailwind CSS 4 to Turbopack.

## Verify changes

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

Check the homepage at desktop and phone widths. At 320px wide, increase the
browser's default font size to 24px and 32px. Sign in and the menu button
should stay visible without horizontal scrolling.

Open the mobile menu, Tab to a link and click the menu button. The menu
should close on the first click. In the account notice and website preview,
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
