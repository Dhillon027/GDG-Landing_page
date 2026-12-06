# GDG on Campus: Chapter Landing Page 

A fast, responsive, mobile-first landing page for a Google Developer Groups on Campus chapter.
Built with **Next.js (App Router) + TypeScript + Tailwind CSS v4**, exported as static files.

Sections: Hero, About / What We Do, Events (Upcoming & Past), Projects, Team, FAQ, Footer / Socials.

## Quick start

You need **Node.js 20.9 or newer** (the LTS version is best) and **Git**.

### Windows (PowerShell)

1. Install Node.js and Git (skip any you already have), then close and reopen PowerShell:

   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Git.Git
   ```

   No `winget`? Download the installers from https://nodejs.org and https://git-scm.com instead.

2. Check they work:

   ```powershell
   node -v
   npm -v
   git --version
   ```

3. Get the code and install dependencies:

   ```powershell
   git clone https://github.com/Dhillon027/GDG-Landing_page.git
   cd GDG-Landing_page
   npm install
   ```

4. Start the dev server, then open http://localhost:3000 in your browser (press `Ctrl + C` to stop):

   ```powershell
   npm run dev
   ```

5. Build the production site (outputs static files to the `out` folder) and preview it locally:

   ```powershell
   npm run build
   npx serve out
   ```

**Troubleshooting on Windows**

- *"running scripts is disabled on this system"*: PowerShell is blocking `npm.ps1`. Run this once, then retry:

  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
  ```

  (Or use Command Prompt / `cmd` instead of PowerShell; the same commands work there.)
- *"'node' is not recognized"*: close and reopen the terminal after installing Node.js.
- *Port 3000 already in use*: run `npm run dev -- -p 3001` and open http://localhost:3001.
- If `npm install` fails part-way, delete the `node_modules` folder (`Remove-Item -Recurse -Force node_modules`) and run `npm install` again.

### macOS / Linux

```bash
git clone https://github.com/Dhillon027/GDG-Landing_page.git
cd GDG-Landing_page
npm install
npm run dev      # http://localhost:3000
npm run build    # static site in ./out (host on GitHub Pages, Firebase, Netlify, Vercel)
```

## Editing content (no code changes needed )

The site ships with empty content: every section shows a "coming soon" state until you fill it in.
Sample files showing the exact format are in `content-examples/` (copy entries from there).
While running `npm run dev`, each empty section also tells you which file to edit.

All text lives in `src/content/*.json`:

| File | What it controls |
|---|---|
| `site.json` | Chapter name, college, nav, hero text and stats, socials, footer |
| `about.json` | "What we do" intro and the four pillars |
| `events.json` | All events. Upcoming vs past is decided by date automatically |
| `projects.json` | Project cards (tags, repo link, live demo, optional image) |
| `team.json` | Team groups and members (add `"photo": "/team/name.jpg"` and put the image in `public/team/`) |
| `faq.json` | Questions and answers |

Events: use ISO dates with timezone, e.g. `"2027-01-23T10:00:00+05:30"`. Because the site is static,
rebuild after an event ends (or schedule a daily rebuild in CI) to move it into "Past events".

## Project structure

```
src/
  app/                 layout (navbar, footer, fonts, SEO) and the home page
  components/
    ui/                reusable building blocks: Section, Container, Button, Tag, Avatar, Logo, SocialLinks
    sections/          one component per landing page section
  config/
    sections.ts        order and on/off switch for each section
    features.ts        feature flags for Newsletter, Blog, Member Portal
  content/             JSON content (the "CMS")
  features/            planned add-ons (newsletter signup is stubbed here)
  lib/content.ts       the only place that reads content. Swap to a CMS here
  types/content.ts     content types shared by JSON and any future CMS
```

## Brand

Dark theme. Colors are defined once as Tailwind theme tokens in `src/app/globals.css`
(Google Blue `#4285F4`, Red `#EA4335`, Yellow `#FBBC04`, Green `#34A853` on a near-black base).
Change `--color-bg`, `--color-surface` and `--color-card` there to adjust the darkness.
Typography is Google Sans via `next/font`. Replace the placeholder bracket mark in
`src/components/ui/Logo.tsx` with the official chapter logo from your GDG on Campus brand kit.

## Theme and animations

- **Dark / light mode**: the sun/moon button in the navbar switches themes and remembers the choice
  (localStorage). Dark is the default. Both palettes are the `--t-*` variables at the top of
  `src/app/globals.css`.
- **Motion** (all vanilla JS in `src/lib/client-scripts.ts`, no extra libraries):
  - `data-reveal` (`""`, `"left"`, `"right"`, `"zoom"`) fades an element in when it scrolls into view;
    `data-stagger` on a parent staggers its revealed children.
  - `data-spotlight` adds a cursor-following glow; `data-tilt="6"` adds a 3D tilt (max degrees).
  - Hero: word-by-word headline entrance, floating logo, parallax on scroll.
  - A Google-colored scroll progress bar sits at the top of the page.
  - Background "fluid distortion": a small WebGL2 fluid simulation (`src/lib/fluid-script.ts`).
    Moving the pointer stirs Google-coloured dye that swirls and fades out; nothing runs while the
    pointer is still. Tune it with the constants at the top of that file (`CURL`, `DYE_DISSIPATION`,
    `SPLAT_RADIUS`, ...).
- Everything respects `prefers-reduced-motion`, and the page stays fully readable without JavaScript.

## Adding features later

- **Newsletter**: set `features.newsletter = true` in `src/config/features.ts` and point
  `NewsletterSignup`'s `action` at your provider (Buttondown, Mailchimp, Google Form, Firebase).
- **Blog**: add `src/app/blog/page.tsx` and `src/app/blog/[slug]/page.tsx`, keep posts in
  `src/content/blog/`, add a `getPosts()` to `lib/content.ts`, then set `features.blog = true`
  (the nav link appears automatically).
- **Member Portal**: add routes under `src/app/portal/`, add auth (Firebase Auth / NextAuth),
  remove `output: "export"` from `next.config.ts` and deploy to a Node host. Set `features.memberPortal = true`.
- **Headless CMS**: change the function bodies in `src/lib/content.ts` to fetch from the CMS and
  return the same types. Components stay untouched.
- **New section**: create `src/components/sections/MySection.tsx` using `<Section>`, then add it to
  `src/config/sections.ts`.

## Deploying to GitHub Pages

Build with `npm run build` and publish the `out/` folder (e.g. with the
`actions/upload-pages-artifact` + `actions/deploy-pages` workflow). If the site is served from a
sub-path (`username.github.io/repo`), set `basePath: "/repo"` in `next.config.ts`.
