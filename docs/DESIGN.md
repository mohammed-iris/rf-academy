# RF Academy: design

RF Academy becomes Iris's illustrated, interactive RF notebook. It reads like an encyclopedia you can zoom into:
start at the whole radio spectrum, then dive into a band, a use of that band, a channel inside that use, and finally
the symbols that travel on the channel. Every page is a notebook entry, and entries link to each other.

## The zoom

| Level | What it shows | Examples |
|---|---|---|
| 1. Spectrum | The full range from VLF to EHF on one log axis, with bands and uses laid on it | Home page |
| 2. Band | One ITU band or a well-known slice of it | VHF (30–300 MHz), UHF, SHF, Ku, Ka |
| 3. Use | A service that lives in the band | FM broadcast, 2 m amateur, Wi-Fi 5 GHz, microwave backhaul, GEO satellite |
| 4. Channel | One named channel and its neighbours | Marine ch 16 (156.800 MHz), Wi-Fi ch 36, FRS ch 1 |
| 5. Symbol | What one symbol looks like on air | FM deviation, QPSK, 1024-QAM, one OFDM symbol |

Some entries sit across levels: hardware and concepts such as the rubber duck antenna, a dish, the Fresnel zone, or
SNR. They link to the bands and uses where they matter, and those link back.

Zooming is spatial: the spectrum ruler stays on screen as a breadcrumb, and moving down a level is a smooth zoom on
the same axis, not a page jump. The URL hash names the entry (`#rubber-duck-antenna`), so any entry can be linked.

## Learning path (second way in)

Besides zooming by frequency, the home page offers a "Learning path": the same entries ordered as a curriculum.
Iris shared the [RFtechnik](https://www.youtube.com/@RFtechnik) channel as a reference for this order and for its
intuition-first, real-systems style. Its public outline has six stages, which we use as the path's skeleton (our own
wording and entries, no copied content or branding):

1. Fundamentals: electricity, circuits, signals, electromagnetic theory
2. Analog RF: noise, filters, oscillators, modulation
3. EM and microwave: transmission lines, Smith chart, antennas
4. RF system design: LNAs, PAs, mixers, PLLs, link budgets
5. Digital communication and measurement: QAM, OFDM, VNAs, spectrum analysers
6. Real applications: Wi-Fi, LTE, 5G, microwave and satellite links

Each entry has a `path: [stage, order]` field in its front matter. Concepts and hardware entries (antenna, Smith
chart, filter) mostly live here; band, use and channel entries mostly live on the spectrum.

## Every entry has the same five parts

1. **Plain explanation.** Two or three short paragraphs a curious non-engineer can follow. No jargon without a link.
2. **Animation.** Realistic and cinematic: physically correct motion and proportions, depth, light, slow camera
   moves, and the radio field drawn as it really behaves (for an antenna: current on the conductor, the near field,
   the radiating wavefront, the doughnut pattern). Plays slowly by default, with pause and a speed control.
   Respects `prefers-reduced-motion` (shows a still frame).
3. **Equation with sliders.** The one equation that explains the entry, typeset, with a slider for each input. The
   animation and the result update as the sliders move. Out-of-range or physically impossible values are flagged.
4. **Real-world values.** A table of typical numbers with low and high values and what each extreme means, as the
   current lessons already do. Each value names its source or says "typical".
5. **My notes.** Iris's own Markdown, written and edited in Obsidian. Shown on the page as rendered Markdown.

Below those: "Links" (entries this one links to) and "Linked from" (backlinks), as in Obsidian.

## Content lives in an Obsidian vault

The repository's `notebook/` folder is an Obsidian vault. One Markdown file per entry:

```markdown
---
id: rubber-duck-antenna
title: Rubber duck antenna
path: [3, 4]              # learning-path stage and order
level: hardware            # spectrum | band | use | channel | symbol | hardware | concept
range: [136e6, 520e6]      # Hz, places the entry on the spectrum ruler
animation: rubber-duck     # names a module in src/animations/
equation: short-monopole   # names a module in src/equations/
links: ["[[VHF]]", "[[UHF]]", "[[2 m amateur band]]", "[[Quarter-wave whip]]"]
---

## Explanation
...

## Real-world values
| Value | Typical | Low | High |
|---|---|---|---|

## My notes
Anything Iris writes. The app never edits this section.
```

- Wikilinks (`[[UHF]]`) become in-app links; Obsidian's graph view and backlinks work unchanged.
- The app reads the vault at build time (Vite `import.meta.glob`), so `npm run dev` reloads as soon as a note is
  saved in Obsidian, and the single-file build still opens offline.
- Code (animations, equations) lives in `src/`; words and numbers live in the vault. Claude may add or correct entry
  text, but never rewrites "My notes".

## Look and feel

- Dark, instrument-like, lit like a lab bench at night: deep blue-black ground, one bright signal colour per band,
  fine grid lines like an oscilloscope graticule.
- Type: sans only (IBM Plex Sans), tabular figures for numbers, real maths typesetting for equations.
- App layout in layers: icon rail, navigation sidebar (bands, hardware and concepts, recent), the entry canvas, and a
  right inspector (outline, properties, links, backlinks), like Obsidian. Raised cards float on the canvas.
  On a phone the sidebar becomes a menu and the inspector is dropped.
- Desktop first, but every entry must read on a phone (animation on top, sliders below).

## Animation views (from the rubber duck mock-up)

An entry's animation can offer several views of the same physics, switched with one "View" button. The duck
mock-up (`docs/mockups/rubber-duck-antenna.html`) defines the pattern every antenna entry should follow:

1. **Field and pattern:** 3D perspective (drag to orbit, slow auto-rotate) with the doughnut pattern and wavefront
   shells leaving the antenna. A camera button switches to a flat side view.
2. **Pattern only** and 3. **Antenna only:** for reading one thing at a time.
4. **Single wave:** one ray with E and B at right angles; a direction slider (angle from the axis) shows the
   amplitude falling as sin θ.
5. **All pieces added:** the antenna cut into pieces, each piece's wave as an arrow added head to tail, and the
   resulting polar pattern compared with a tiny antenna. Shows why long antennas change the pattern.
6. **Electron view:** one electron shaken along the wire, its field lines kinked by each shake; inset of electrons
   swaying inside the copper.

Iris's questions while reviewing these became her note "How an antenna radiates"; the real entry's plain
explanation should answer them in the same order (crests vs loss, one ray, every direction, every piece, electrons
barely move, frequency vs amplitude, why length relates to wavelength).

## Where the vault lives

Iris's own Obsidian vault is on her laptop (Google Drive), with RF notes in `Learn/RF Comm/`. Open question: should
the app read entries from a `notebook/` folder in this repo, or from a folder inside her vault (synced or symlinked
at build time)? Default until decided: `notebook/` in the repo, with "My notes" kept short and linking to her
vault note by name.

## Technology

- Keep the current stack: TypeScript, Vite, Vitest, Docker on port 9810, single-file offline build.
- Animations: Canvas 2D for scopes and plots (as now), WebGL (likely three.js) for 3D scenes that need depth and
  light. To decide during the first animation.
- Physics stays in pure, tested functions (`src/rf.ts` pattern); animations only draw what those functions return.
- Equations: KaTeX, bundled so the offline build keeps working.

## What happens to the current lessons

The Wi-Fi, microwave and satellite lessons become "use" entries (Wi-Fi 5 GHz, microwave backhaul, GEO satellite).
Their link maths, scenarios, scopes and constellation diagrams are kept and moved into the entry layout.

## First milestones

1. Mock-ups of the spectrum home page and the rubber duck antenna entry, reviewed by Iris. (No app code before.)
2. Vault loader, entry layout and wikilink routing, with the rubber duck as the first full entry.
3. Spectrum home page with zoom to band level.
4. Port the three existing lessons.
5. Fill bands, uses and channels outward from what Iris uses most.
