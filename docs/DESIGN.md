# RF Academy: design

> **23 Dec 2026.** RF Academy is now part of the main site and has no home page of its own. The header, sidebar, path, fonts and
> colours are shared (`src/site.ts`, `src/fonts.ts`, `src/style.css`); the rules are in the main site's `docs/HANDBOOK.md`. The
> story is one page, the working roadmap replaced the empty shelves, and the Atlas mind map was removed. Where older sections
> below describe a home page, top tabs, a Lab index or an Atlas map, this note applies instead.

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
6. **Electron view:** one electron shaken along the wire, its field lines bent by each shake; inset of electrons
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

## Transmit Chain Bench (December 2026)

Everything built so far (the electron story, the standing-wave page, the spectrum page, the Antenna Length Lab and
the roadmap) comes together in one software-style workbench that follows the signal from source to receiver.
Mock-up: `docs/mockups/transmit-chain-bench.html` (click a stage). Maths: `src/chain.ts`, tested in
`tests/chain.test.ts`.

### Four stages in a chain bar

| Stage | Plain name / technical name | Side column holds | Live graphs |
|---|---|---|---|
| 1 | Signal / Source | Carrier only (CW) or carrier + modulation; band presets (MW AM, shortwave, FM, UHF PMR, Wi-Fi 2.4 and 5, L-band, X-band); frequency, wavelength, power, phase sliders; which band and use the value falls in; modulation presets with a recommendation per band | Waveform (time), spectrum, symbols (constellation) |
| 2 | Feed Line / Transmission line | Cable presets (RG-58, LMR-400, RG-213, RG-6, 450 Ω ladder); Z₀, length, velocity factor; load R + jX, linked to the antenna | Forward, reflected and envelope as sine waves; ripple strip; travelling / standing / both. VSWR, \|Γ\|, return loss, mismatch loss, line loss, power delivered |
| 3 | Antenna / Radiator | Popular antennas for the chosen band (unsuitable ones greyed with a reason); electrical and physical length with presets; spec sheet: feed impedance, gain, beamwidth, polarisation, bandwidth, lobes | Side (E-plane) and top (H-plane) patterns |
| 4 | Path & Receiver / Link | Environment presets, distance, walls; receiver gain and sensitivity (from the modulation) | Received power against distance with the sensitivity line; free-space loss, received power, link margin |

### Bench-wide features

1. **Chain check:** a status dot between stages and one verdict. Amber or red for a poor match or an unsuitable
   pairing (a medium-wave carrier into a Wi-Fi antenna). Uses `suits()` and `lineMatch()`.
2. **Power budget** strip: Tx → line loss → mismatch loss → antenna gain → EIRP (`link()`).
3. **One shared clock:** a phase scrubber with slow motion drives the signal graph, the feed-line ripple and the
   3D wavefronts together.
4. **Snapshot A / B:** freeze a setup and compare it with another.
5. **Near / far field regions** as a 3D layer.
6. **Path & Receiver** stage (above).
7. **Explain mode:** hovering any value shows a plain sentence and its formula.

### Main 3D view

Shows the wave leaving the antenna: wavefronts (ripples), H-field rings circling the wire, the radiation pattern
as doughnut or lobes, the feed line, and a subtle offset label with the antenna type and length. Layers switch each
on or off. E-field arrows appear only at a point you click (too many arrows confused the picture). Slicers live
inside the view: a vertical rail on the right moves the horizontal cut, a rail along the bottom moves the vertical
cut, each with presets and a small inset of the cut. Zoom adds detail in three levels (calm overview; current arrows
and more rings; λ/4 ticks, current values, the formula, coax and exact probe values). Every animation offers a
perspective view plus orthogonal views and a slicer.

### How the site fits together

- **Spectrum and entries** (existing): the zoomable notebook stays the home page.
- **Story path:** the "Learning path" becomes a beginner story from one electron to a radio link: electron
  (`one-electron`), radiation and the doughnut, antenna length, feed line and VSWR (`standing-waves`), spectrum and
  bands, modulation, path and receiver. Each chapter is an entry whose animation is the bench's engine with most
  controls hidden, and ends with "Open in the bench" carrying its settings.
- **Bench:** `#bench` route, the full workbench above. Atlas entries (Wi-Fi, microwave, satellite) open it with
  their preset loaded.
- **Roadmap:** `docs/mockups/roadmap.html` for now (progress saved in the browser); each topic will link to its
  entry and bench preset.
- Physics is written once in `src/` and shared by entries, story chapters and the bench.

### Status

Built (`#bench`, `src/views/bench.ts`, `src/bench-draw.ts`): the four stages with live
side columns, chain check, power budget, shared clock with speed, snapshot A / B compare, explain mode (hover any
underlined value), the 3D view with layers, top-cut and side-cut rails, zoom detail and click-to-probe.
Limits for now: dipole and monopole physics only (rubber duck modelled as a λ/4 whip; Yagi and patch listed as
coming later); antenna reactance is not modelled when the load is linked; waveforms are illustrative.

### Next milestones

1. Antenna reactance (thin-wire model) so a dipole cut long or short shows its real mismatch.
2. Yagi and patch patterns.
3. Story entries for each chapter, each with "Open in the bench"; roadmap moved into the app with links.

## Radio wing: home, story, bench v2 (December 2026)

Built: `#home` (the opening question and three doors: Story, Atlas, Bench; roadmap link), `#story` (chapter list)
and `#story/1` "One electron" with a perspective field-line animation (one shake, steady glide, keep shaking, one
plane or all directions, side view). Chapters 2 to 9 exist as planned entries with their question and a link to
explore the topic now. Bench v2: the power budget sits on the arrows between stages, the camera follows the stage
being edited (others fade), one toolbar, layers folded, essentials first with "More settings" and "All readouts"
folded, a headline number per stage, compact clock, cut rails only when their layer is on, phone layout with
compact stage tabs. Fonts: serif narration from a local font stack (no downloads), IBM Plex Sans interface.

## Beginner / Engineer (December 2026)

For a curious reader with no radio background, or someone refreshing. The guided 2-minute tour was removed at Iris's
request; old `#lab/tour` links open the transmit chain. Story chapters pulse the first "Try this" button until it is
pressed. The top-bar switch picks Beginner (plain names first with the technical term beside them, "?" on explained
values, advanced settings hidden) or Engineer (everything). The "seen" flags are kept in the browser (`src/seen.ts`).

## 3D scene: cable, antenna, space (December 2026)

`src/animations/dipole3d.ts` (three.js, bundled): a camera flies from inside the coax to the antenna to the space
around it. Shown physically: electrons in the copper sloshing (standing current cos(ky)·cos(ωt), magnified and
labelled so), charge piling up at the tips (continuity), the TEM wave in the cable gap (radial E spokes and H rings
travelling at VF·c), and the radiated wave as crest spheres kr − ωt = mπ whose brightness follows sinθ / r, so the
doughnut appears by itself. Arrows ride one crest (E along θ, H along φ, travel outward) and a small graph shows E
along one ray. Used by story chapters 2 to 4 (front matter `animation: dipole3d`, `camera: cable | antenna | space`).
Limits: the near field is drawn as the far-field spheres (stated on the page); time slowed about 7 billion times.

## Navigation rework (December 2026)

- Top tabs replace the icon rail: **Story**, **Atlas**, **Roadmap**, **Lab**. Each section has its own sidebar (collapsible with the menu
  button; closed by default on Story and Lab, a drawer on phones with the tabs moved to a bottom bar).
- No visible scroll bars anywhere (`scrollbar-width:none`); everything still scrolls. The sidebar fades at its edges.
- The Beginner/Engineer switch is gone. One mode: plain names with the technical name beside them; the rest sits in folded "More settings".
- "The bench" is now the **Radio Lab** (`#lab`). The transmit chain is its first experiment; the sidebar lists ideas for more.
- Atlas opens on an interactive mind map (`src/atlas-tree.ts`: pure data, tested). Solid nodes open pages, dashed ones are planned.
  Curated content will hang on this tree. Roadmap is a frame of four shelves (syllabus, textbooks, certifications, tutorials).
- Monopole over ground: E lines are now cut exactly at the plane (`clipAtGround`), so every line ends on it at a right angle. By image theory
  the field above the plane equals that of the full dipole, whose midplane field has no radial component (tested).

## AESA radar against a jet (December 2026)

Radio Lab experiment at `#lab/radar` (`src/views/radar.ts`, `src/views/radar.css`; maths `src/radar.ts`, tested in
`tests/radar.test.ts`). Two scenes share one array model: the airspace (search, detection, track, one pulse followed out
and back) and the array face (each module's phase, its electrons, and the summed E, H and power). Perspective by default,
with side and top views and a slicer. Iris reviewed the prototype and asked for every control on one screen, so the
controls are tabs of native inputs that lay out in columns, not a Tweakpane column that would scroll.

- Model: 10 GHz, half-wave spacing, up to 32 x 32 modules; array factor summed over rows and columns; radar range
  equation; Swerling 1 detection at a false-alarm probability of 1e-6; 4/3-Earth horizon. Near the face, the spherical
  waves of all modules are added at each point (on the GPU, repeating `fieldAt()`).
- Receiver graphs: range (time domain) and a live FFT (frequency domain, `src/fft.ts`), each with signal, noise and S/N.
  The FFT is of simulated samples: across pulses (Doppler, folded at the 1 kHz pulse rate) or inside one 20 µs echo.
  Below 1,100 px of page width they share one slot with buttons.
- Two jets: scenarios (range, speed, direction, tight formation, own gaps). The radar splits them by range (one 3 km
  box), folded Doppler (one FFT step) or direction (one beam width), else it holds one merged track (`separatedBy()`).
  The range trace is a matched-filter output with random echo phases; the range-Doppler map is one Hann-weighted FFT per box.
  Simplified: once split, each echo is always matched to the right track.
- Left out: clutter, weather, jamming; tracking ignores Doppler folding. Jet and radar site are drawn far larger than life.
- Next: Atlas links from "X-band radar" and "Phased array" once those nodes are curated.

## Radio Lab index (December 2026)

- `#lab` is now an index of everything in the Lab, grouped by topic. The transmit chain moved to `#lab/chain`; its stage links are unchanged.
- The Lab tab has a drop-down with the same groups; the Lab sidebar shows them as a tree, open by default. Groups fold, ☰ hides the column, and the browser remembers both. All three come from `src/experiments.ts`.
- Iris's radio and radar pages made as Claude artifacts were copied into `experiments/`. Changes made to the copies: search metadata removed;
  the two design canvases saved as still pictures of each board; formulas in the chirp notes written as plain text, and its three figures redrawn as SVG from
  the same formulas. Pages that were already in `docs/mockups/` are listed from there, not copied again.
- These pages keep their own look and are bundled as text, so the single-file build still works offline (about 3.2 MB, up from 1.4 MB).

## Matched filter (December 2026)

- `#lab/matched-filter` (`experiments/matched-filter.html`): transmitted pulse, each echo, their sum, the sliding sent pattern, the products and
  the spikes, on one shared time axis. Iris sets pulse width, bandwidth, noise, and up to five echo start times.
- Everything is calculated from complex samples (one every 1 / bandwidth), with the totals at every slide from an FFT.
- Flat view only, at Iris's request: the rows must line up exactly in time.
- The main graph zooms and pans (scroll, pinch, drag, or the "Zoom to spikes" button) down to single numbers; Play and the slide slider then cover
  only the part in view.
- The text at the top says what the matched filter does in radar detection. It does not change with the slide position, at Iris's request.
- The text under it (`pages/matched-filter.md`) runs story, notes (PRI, PRF, duty cycle), calculations, parameter table, from
  Iris's own notes. The table's example is a 150 MHz chirp at a 1 kHz PRF.
  The four-panel figure above the table is written by `node scripts/timing-figure.mjs`, to scale, from the same values.

## FMCW radar (December 2026)

- `#lab/fmcw` (`experiments/fmcw-radar.html`): transmitted chirp, echo A, echo B, their sum, the product with the transmitted signal and the FFT
  output. The five time rows zoom and pan together, the range row on its own.
- The waves are symbolic, at Iris's request: at real scale they fill the rows as solid blocks. Beats, delays, ranges and the FFT output are
  calculated for the real sweep (10.25 to 10.5 GHz in 1 ms); the maths between the `maths` marks is tested in `tests/fmcw.test.ts`.
- No noise, test pattern or close-up view, at Iris's request.
- The text under it (`pages/fmcw-radar.md`) runs story, notes, calculations.
- `#lab/pulsed-fmcw` (`experiments/pulsed-fmcw.md`) compares pulsed and FMCW radar in words, equations, tables and five figures. The figures are
  written by `node scripts/compare-figures.mjs`; change values there, then in the text.

## Controls (December 2026)

One set of controls for every page and every framed lab, following `docs/HANDBOOK.md` in the main site's repository.
Pages use `.btn`, `.btn.sm` and `.chip` in `src/style.css`; framed labs get the same shapes from `CONTROLS` in `src/views/experiment.ts`.

| | Pages | Instruments and labs |
|---|---|---|
| Height | 44 px | 36 px, 44 px by touch |
| Corners | 8 px (`--r1`) | 8 px |
| Text | IBM Plex Sans 14 px, weight 500 | 13 to 14 px |
| Panels, cards, pictures | 12 px (`--r2`) | 12 px |

- `signal` (`--b-ctl`) marks what is on. `trace` colours sliders, ticks, focus and, in labs, the main button: orange, cyan and violet belong to the fields there.
- A slider's `<label>` carries `for`. Its readout is an `<output>`, which would otherwise take the label.
