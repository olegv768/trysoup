# The new trysoup.dev

A static site that presents a company and every one of its projects, read at run time from `./site.json`.
A home page groups the projects by what a visitor can do with them today; each project has its own page at `#/projects/<id>`.

![The home page: the headline, and the projects drawn as the parts of one motherboard, lit in their status colours](docs/home.jpg)

| Dark theme | A project page | On a phone |
| --- | --- | --- |
| ![The home page in the dark theme](docs/home-dark.jpg) | ![The Soup CLI project page](docs/project.jpg) | ![The home page at 360 px](docs/home-phone.jpg) |

## Build

Needs Node.js 20.19 or newer (22 LTS recommended, see `.nvmrc`).

```sh
npm ci && npm run build
```

The site is in `dist/`, with `index.html` and `site.json` at its root. To also pack it as the release archive:

```sh
npm run release        # build, then dist.zip with index.html at the root of the archive
```

## Run it the way it is judged

```sh
npm run preview                                                   # dist/ on http://127.0.0.1:8000/
node scripts/serve.mjs dist 8000 --data fixtures/site.stress.json # the same, with other data as site.json
```

`scripts/serve.mjs` is a plain static server: no rewrites, no compression, bound to 127.0.0.1.

## Checks

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests of the data layer, links, filters and routing (Vitest) |
| `npm run check` | Builds, then replays the jury's automatic gate in the installed Chrome on every data set in `fixtures/` |
| `npm run check:browsers` | The same in Chrome, Firefox and WebKit (once: `npx playwright install firefox webkit`) |
| `npm run lighthouse` | Lighthouse, mobile preset, Performance and Accessibility on the home page and a project page |
| `npm run gen:data` | Regenerates the awkward data sets in `fixtures/` |

The gate checks, at 360, 412, 768, 1440 and 1920 px: the company and every project name on the home page, every
data field on each project page, no JavaScript errors, no request outside 127.0.0.1, HTML and `javascript:` links
in the data shown as text, no sideways scroll, no text cut off or drawn over other text, no empty boxes, and the
size limits.

## Code

```
src/data/        site.json in, one predictable shape out: normalize.ts, safe-url.ts, status.ts, filter.ts, board.ts
src/views/       the home page, the project page, not found, loading and error
src/components/  the hero's project index and motherboard, cards, rows, search and filters, links, install command
src/styles/      design tokens (light and dark), base rules, then one file per part of the page;
                 src/index.css only imports them in order
tests/           the gate in Playwright, its own self-check, and dist.zip unpacked and served as the jury does
scripts/         build helpers: zip, static server, data generator, Lighthouse, screenshots
fixtures/        the kit's data and the generated awkward sets
```

All data passes through `normalizeSite` once. Missing, `null`, `""` and `[]` become the same "absent", so a view only
asks whether a field is there. Every link from the data goes through one URL check that lets through `http`, `https`
and `mailto`; anything else is shown as plain text. Nothing from the data is rendered as HTML.

Fonts: General Sans (ITF Free Font License) and Geist Mono (SIL Open Font License), self-hosted; their licences are in
`src/assets/fonts/`.

## Notes

**Who it is for.** A visitor who is not an engineer. In ten seconds they should know what the company does, what each
project is for and which ones they can use today. Engineers find install commands, numbers and links one click deeper.

**Main decisions.**
- Projects are grouped by what a visitor can do today: ready, beta, being built, other, archived. The first screen draws
  them as parts of one motherboard, chosen by data (featured: processor; security: memory; unfinished: see-through
  chip); scrolling seats each part, then the board lights in status colours.
- Light and dark themes, one accent for actions, one colour per status, motion that can be paused and stops under
  reduced motion.
- Home cards shorten only unusually long texts, so 40 projects stay scannable; each project page shows every field.
- Preact and Vite: React's component model at a fraction of the JavaScript. The first load is under 200 KB.
- The jury's gate runs as a test on deliberately hostile data: 1 to 40 projects, right-to-left text, HTML, broken links
  and images, parent cycles.

**What I would change next.** Images hosted elsewhere are shown as links, because the page may not request anything
outside its own server. Next: screenshots for each project, language tags for non-English text, and a short
plain-words line per project written with the team.

**AI tools.** An AI coding assistant wrote part of the code and tests from my instructions; the decisions were mine:
stack, data layer, what stayed, the final look. I built a checking bot for every judging criterion: AI reviewers for
clarity, design, robustness, performance and code, plus a gate replaying the jury's checks in three browsers. I tested
it all by hand, swapping site.json for the stress set and my own hostile sets, until it held.
