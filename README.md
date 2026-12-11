# Diego Yirath — Artist Website

The website of Diego Yirath, a musician in Fort Worth, Texas, built by LightStorm Design.
It follows the Soleil template (`lightstormdesign/Soleil-Website-`): the same page
architecture, worker and site editor, re-themed to Diego's North Star world. Home is a
scroll world that runs on Burnell's parallax engine (`lightstormdesign/burnellwebsite`),
with Sierra Marin's interaction model (`lightstormdesign/sierra-marin-website`): scroll
a click (desktop) or tap (phones) plays the intro, which rests dark and soft under the
hero until the first scroll wakes the world.

The stack is React 19 (CRA + craco), Tailwind CSS and Framer Motion, served by a
Cloudflare Worker with static assets.

- **Content:** `frontend/src/data/site.js` holds every link, date and bio line from
  Diego's intake form (`docs/diego-intake.md`, mapped with `docs/MAPPING_KEY.md`). The
  site editor (`/edit`) edits `frontend/src/content/*.json`.
- **Palette:** in the `:root` block of `frontend/src/index.css`. The `--sm-*` names are
  kept from the template with new values: deep night, starlight gold, warm white, smoky
  blue-grey, dusty rose, aurora teal and violet. `tailwind.config.js` remaps `black` to `#05070d`.
- **Fonts:** Bellefair (display and wordmark), Cormorant Garamond (reading), Jost (labels
  and UI), Pinyon Script (`.font-script`, for the "Follow the North Star" lines).
- **Motif:** the North Star compass plus golden spirals (`SacredGeometryField.jsx`,
  `NorthStarMark.jsx`). The nav icons are hand-drawn gold line drawings
  (`NavIcons.jsx`).
- **Home:** see `docs/SCROLL_WORLD_PLAYBOOK.md`. Phones have their own 9:16 portal, clip,
  landing frame and camera (`docs/MOBILE_ADDENDUM.md`, `docs/MOBILE_TRANSITION.md`).
- **Assets:** see `docs/ASSET_MANIFEST.md`. Masters are on the `source-archive` branch.
- **Skateboarding ideas** (waiting on Diego's picks): `docs/skate-ideas.html` and
  `docs/skate-ideas.jpg`.

## Getting started

```bash
cd frontend
yarn install
yarn start      # dev server
CI=true yarn build   # production build -> frontend/build (as Cloudflare builds it)
```

Add `?t=6` to the Home URL to jump the intro to 6 seconds (useful for testing).

## Deploying (Cloudflare Workers)

In Cloudflare, go to Workers & Pages → Create → Import a repository, and use:

- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`
- **Root directory:** `/` (the repo root, where `wrangler.jsonc` lives)

Pushes to `main` deploy to production (Cloudflare project `diego-yirath-website`, production branch `main`). Other branches get preview URLs.
`wrangler.jsonc` serves `frontend/build` with a single-page-app fallback, so `/about`,
`/epk` and the other routes work when the page is refreshed.

Worker variables and secrets (Settings → Variables and Secrets):

| Name | Type | What |
|---|---|---|
| `RESEND_API_KEY` | secret | Sends the form emails (resend.com) |
| `TURNSTILE_SECRET` | secret | Optional spam check on forms (Cloudflare Turnstile) |
| `ADMIN_KEY` | secret | Password for `/admin` (the FAMS list export) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | secret | Site-editor (`/edit`) sign-in |
| `FORM_FROM`, `CONTACT_TO`, `BOOKING_TO` | variable | Already set in `wrangler.jsonc`. `FORM_FROM` must be on a domain verified in Resend |

The FAMS list needs a D1 database: Storage & Databases → D1 → Create, name it
`diego-fams`, then uncomment the `d1_databases` binding in `wrangler.jsonc` with its id
and redeploy. Until then, sign-ups fall back to emailing Diego.

Then add the custom domain under the worker's Settings → Domains & Routes.

Before telling anyone a change is live, check the commit's check runs
(`api.github.com/repos/lightstormdesign/diego/commits/<sha>/check-runs`): `success`
means it deployed. Builds can stall without failing.

## Branches

- `claude/clever-noether-u0bykw`: the build.
- `source-archive`: masters (videos, layer PNGs, masks, photos). GitHub made it the
  default branch because it was pushed first. Once `main` exists, make `main` the
  default branch (Settings → Branches).
