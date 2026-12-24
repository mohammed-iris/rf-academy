# CLAUDE.md

RF Academy is Iris's illustrated, interactive RF notebook. Read `docs/DESIGN.md` before changing anything.

## Commands

```sh
npm ci
npm run dev        # http://localhost:9810
npm run typecheck
npm test           # vitest
npm run build      # dist/rf-academy.html, one file that opens offline
docker compose up -d --build
```

CI runs typecheck, tests and build on every push and PR. `.github/workflows/pages.yml` deploys to GitHub Pages on push to main
(the app at the root; `scripts/redirects.mjs` forwards old `/mockups/` addresses). Docker is kept for local use.

## Layout

- `src/units.ts`, `src/rf.ts`, `src/mcs.ts`: pure RF maths. No DOM. Every formula has a reference-value test in `tests/`.
- `src/draw.ts`: canvas drawing only; it draws what the maths returns.
- `src/antenna.ts`: antenna maths (short monopole, pieces adding up). Tested like `rf.ts`.
- `src/chain.ts`: Transmit Chain Bench maths (band lookup, carrier presets, line match and VSWR, dipole and monopole
  pattern, gain and feed resistance, antenna suitability, link budget). Tested in `tests/chain.test.ts`.
- `src/radar.ts`: AESA radar maths (array factor, range equation, detection chance, near-face field, range profile,
  range-Doppler map, what separates two targets). Tested in `tests/radar.test.ts` and `tests/fft.test.ts`. Drives `#lab/radar` (`src/views/radar.ts`, scoped styles in `src/views/radar.css`).
- `src/fft.ts`: FFT and the spectrum of a tone in noise (radar FFT graph). Tested in `tests/fft.test.ts`.
- `src/switchon.ts`: switch-on simulation (time-domain cable + antenna line). Tested in `tests/switchon.test.ts`.
  Drives the chapter 4 "Switching on" figure (`src/views/switchfig.ts`); its steps live in that chapter's
  "## Switching on" section.
- `src/core/world.ts`: the core scene (radio, cable, half-wave dipole, fields) every animation is moving onto, with
  lenses, one legend (`legendHTML`, `legendStrip`) and drivers (`steadyDriver`, or a simulation feeding history).
  Colours: E orange, H cyan, power violet; 2D graphs use other colours. Chapter 4 uses it (`core: true` front matter).
- `src/core/charges.ts`: exact fields of moving point charges (Liénard–Wiechert) and their field lines; drives the
  chapter 1 figure "From one electron to many" (`src/views/chargefig.ts`, steps in that chapter's section).
- `src/vault.ts`: parses entries (front matter, `## ` sections, `[[wikilinks]]`, backlinks). Pure and tested.
  `src/notebook.ts` loads `notebook/**/*.md` at build time.
- `src/main.ts`: app shell and hash routes. The header, sidebar and path are the main site's (`src/site.ts`; the original is
  `src/layouts/Base.astro` in the `mohammed-iris.github.io` repository, with the design and writing rules in its `docs/HANDBOOK.md`).
  There is no home page here: the bare address, `#home` and `#lab` open the main site's Radio section. Routes: `#story/<n>` and
  `#story/<n>/try|more`, `#roadmap`, `#atlas/<tab>`, `#spectrum`, `#band-vhf`, `#<entry id>`, `#wifi|microwave|satellite`, `#antennas`,
  `#lab/<id>`, `#lab/chain` and its stages. Moved addresses are handled in `moved()`. The main site links to these routes: keep them working.
- `src/addresses.ts`: the published path, title and description of every page (`/rf-academy/aesa-radar/` opens `#lab/radar`). Search
  engines ignore `#`, so a new page needs a line here; hash addresses keep working and turn into the path. Text under a simulation is
  in `pages/<name>.md`. `src/published.ts` and `scripts/pages.mjs` write one HTML file per page and the sitemap (`npm run pages`).
  Add new paths to `scripts/rf-academy-routes.txt` in the main site too.
- `src/experiments.ts`: the catalogue behind the sidebar, the search and the frames. Standalone pages live in `experiments/` or
  `docs/mockups/`; `src/views/experiment.ts` shows them in a frame with the shared fonts (`src/fonts.ts`) and palette and the bundled
  three.js r128. To add one: put the file there, add one line to the catalogue and its file name to the glob in `experiment.ts`
  (`dark: true` if it draws on dark only). Replaced pages go in `ARCHIVE` with the address that took over.
- `src/views/story.ts`: the story on one page. The chapter strip stays put and the chapter slides in under it; Read, Try it and
  Sources are parts of a chapter and appear only when they have content.
- `src/views/atlas.ts`: tabs, items and pages appear once they have a source; nothing says "coming soon" or "not fetched".
- `src/views/`: spectrum home, entry page, the first-version lessons. `src/animations/`: one module per animation,
  named by an entry's `animation:` front matter.
- `src/lessons.ts`, `src/draw.ts`: first-version lessons, shown under the shell until they become entries.
- Control panels (bench side column, story "Try it" figures) use Tweakpane with `@tweakpane/plugin-essentials`, themed
  through the `--tp-*` variables in `src/style.css`. Build new controls with it rather than hand-made sliders.
- `notebook/`: the entries, one Markdown file each (Obsidian-compatible). `notebook/story/` holds the story chapters
  (`level: story`, sections Question, Opening, After, Takeaway, The number, References; `see` and `seeTitle` link a chapter to its tool).

## Rules

- Never edit the "## My notes" section of a notebook entry. It is Iris's.
- Keep words and numbers in the vault, code in `src/`. Link entries with `[[wikilinks]]`.
- Real-world values say where they come from, or say "typical". Power limits and band plans vary by country: say so.
- Animations must be physically right first, cinematic second, and respect `prefers-reduced-motion`.
- Every animation is computed from the physics and maths behind it (a formula or a simulation in `src/`, with a test),
  never drawn freehand to look right. The page says what model it uses and what it simplifies.
- Keep three things visually distinct, in every animation, with one legend:
  electric field E (direction and intensity), magnetic field H (direction and intensity), and power or wave strength
  (energy flow, the Poynting vector S = E × H, or its time average). Never reuse their colours for anything else.
- Perspective (3D) view is the preferred default for every animation; orthogonal views and slicers are extras.
- Relate every figure to a real case: not "millions to billions per second" but "a 2.4 GHz Wi-Fi antenna: 2.4 billion
  times a second, waves 12.5 cm long". Prefer cases Iris meets (Wi-Fi, FM radio, mobile, radar, satellite).
- Never use the word "kink" (in copy, labels or docs). Say the field line bends, or a ripple travels outward.
- No runtime network requests: the single-file build must work offline. Bundle any library.
- Keep dependencies few; add one only when it does real work (e.g. KaTeX, three.js).
- No welcome text, tours, placeholders, or instructions for obvious controls. Question titles only where the question is the lesson.
- Mock up new page types for Iris's review before writing app code for them.
- Iris prefers brief answers.
