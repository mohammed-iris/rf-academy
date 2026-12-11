# Curated content: Atlas and Roadmap

Status: proposal for Iris's review. Nothing in the app reads this yet (no nav or UI code touched).

## The rule

Claude writes **structure** (the tree, the syllabus order, which source answers which node). Every sentence a reader
sees in Atlas or Roadmap comes **verbatim from a source**, with its author, licence and revision beside it.
No paraphrasing, no "my own words". Story chapters stay scripted and are not part of this.

Sources come in two kinds (Iris, 11 Dec: any credible public source is fine, it does not have to be open):

1. **Open text** (Wikipedia, Wikidata, OpenStax...): shown verbatim, under its licence, with a credit line.
2. **Public pointers** (manufacturers, standards bodies, regulators, YouTube, publishers, university pages): shown as a
   card with the page's own title and site name and a link. We reproduce none of the page's content. Every pointer
   is **link-checked** by the pipeline (`src/curate/link.ts`): https only, answers 2xx, has a title, and does not
   redirect to the site's front page. A card that fails is flagged in the report and not shown, so URLs point to real pages.

## What we found out (and what we could not)

This build container's network policy blocks Wikipedia, Wikidata, Open Library and the others, so **nothing here has
been fetched live yet**. The licence facts below are from general knowledge and must be confirmed by the first real
run (the pipeline records the licence each source reports; see "Verification"). Each row says how sure we are.

| Source | Gives | Licence (to confirm) | Build-time access | Use for |
|---|---|---|---|---|
| Wikipedia REST `page/summary` | Lead paragraph, short description, revision id, Wikidata id | CC BY-SA 4.0, attribution + share-alike | No key. Wikimedia wants a descriptive User-Agent with contact info and polite rates | Atlas prose for every node |
| Wikidata `Special:EntityData` | Labels, quantities, links between things | CC0 | No key | Numbers (limits, units), linking nodes to Wikipedia |
| Wikimedia Commons | Diagrams (block diagrams, spectrum charts) | Per file: CC0 to CC BY-SA; read `extmetadata` per file | No key | Optional images, only when the file's licence is read and kept. Not in the proof of concept |
| Open Library | Book facts: title, authors, year, ISBN | Metadata is open (CC0-style); no cover images (varied) | No key | Roadmap textbooks |
| OpenStax | Free textbooks (physics, EM waves) | Mostly CC BY 4.0, check each book | Books are on GitHub and via a CMS API; shape not yet checked | Roadmap, and later text excerpts |
| MIT OpenCourseWare | Course pages and syllabi | CC BY-NC-SA 4.0 (non-commercial) | Data via MIT Learn API; not yet checked | Roadmap courses (pointer + metadata) |
| YouTube | Title, channel, id via oEmbed or RSS | YouTube terms; no text reuse | No key for oEmbed and channel RSS | Roadmap tutorials: metadata and link only; embeds break offline use |
| FCC / NTIA / Ofcom allocation tables | Who may use which band | US government works are public domain; Ofcom Open Government Licence | Downloads | Phase 2: band plan facts |
| ITU Radio Regulations, IEEE standards | Definitions | Copyrighted | n/a | Not ingested. Use only through Wikipedia/Wikidata |
| Certification bodies (ARRL, RSGB, FCC question pools) | Syllabi and pools | Varies | No API | Curated by hand as pointers (name, body, official URL) plus Wikipedia description |

Verdict: **Wikipedia + Wikidata carry Atlas**; **Open Library + OpenStax + MIT OCW + oEmbed carry Roadmap**.
Certifications have no API, so Iris picks them and Wikipedia describes them.

## Data model

Two hand-written trees in `curation/` (JSON, no extra dependency) and one generated snapshot in `src/curated/`.

- `curation/atlas.tree.json`: nodes `{id, kind, name, parent, range?, bindings[], edges[]}`.
  - kinds: `root`, `band`, `use`, `system` (transmitter, receiver), `block` (oscillator, mixer, LNA, PA...), `component` (variants: VCO, TWT, LNB, Yagi...), `concept`.
  - `range` places a band on the spectrum axis (ITU limits are definitions, so they are structure, not prose).
  - `edges`: `needs` (a use needs a component), `variant-of`, `see-also`. This is how "how components vary by carrier and use case" is stored: Wi-Fi *needs* OFDM and a patch antenna, Ku satellite *needs* a dish, an LNB and a TWT.
  - `chains`: ordered block lists that draw the signal path (superheterodyne receiver, transmitter).
- `curation/roadmap.syllabus.json`: `stages > topics > items`; items are textbooks, courses, certifications, videos, tools, each with an `access` level (`open-licensed`, `free`, `free-account`, `paid`) used to sort free and open first. Topics point at Atlas nodes (`atlas: [...]`) so a topic opens its explorer view.
- `binding`: `{adapter, role, ref, expectTitle?, props?}`. "Node `band/vhf` takes its summary from Wikipedia article *Very high frequency* and its numbers from the matching Wikidata item." `expectTitle` stops a wrong or renamed page slipping in.
- `src/curated/<tree>/<id>.json` (generated, committed): `parts[]` with `text`, `tagline`, `facts`, `book`, and an `attribution` block: author, title, source URL, **revision id**, retrieved date, licence (SPDX + URL), `verbatim: true`.

Code: `src/curate/` (adapters, licence allow-list, pipeline), CLI `scripts/curate.ts`, tests `tests/curate.test.ts`.
Tests use synthetic API-shaped fixtures with placeholder words; none of that text is ever written to `src/curated/`.

## Pipeline

1. **Structure** (Claude, reviewed by Iris): edit the tree.
2. **Fetch**: `node scripts/curate.ts atlas --only band/vhf --write`. Sequential, 250 ms apart, retries on 429/5xx, honours `Retry-After`, own User-Agent (set `CURATE_CONTACT`).
3. **Check**: disambiguation pages, empty extracts, title mismatches and unknown licences become a report line, not content.
4. **Snapshot**: records are committed. The app and the single-file build read only the snapshot, so the build is offline and reproducible.
5. **Refresh**: `.github/workflows/curate.yml` (manual) runs the fetch on GitHub's runners and opens a draft PR. The diff shows exactly what upstream changed, with revision ids. Nothing reaches the site unreviewed.

No runtime network requests, which keeps the offline rule in CLAUDE.md.

## Licence and attribution

- Allow-list in `src/curate/licence.ts`; an unknown licence throws.
- Every part keeps its own licence and credit; parts are shown side by side, **never merged** into one text. That keeps CC BY-SA (share-alike) and CC BY-NC-SA (non-commercial) material separate from CC0 data.
- Each Atlas page shows a credit line under the text (`creditLine()`: author, title, revision, URL, licence, retrieved, "used unchanged") and the site has one generated **Credits** page listing every part.
- Consequences to accept: the published app is a collection that includes CC BY-SA text, so the Credits page must be reachable and the text stays under its licence. MIT OCW items are non-commercial: fine for a personal notebook, a problem if the site is ever sold or run with ads.

## Reference layer (links, standards, regulations, videos, textbooks, glossary)

One record type, `reference`, with a `group`: `standard`, `regulation`, `video`, `textbook`, `glossary`, `article`,
`tool`, `product`. A binding of adapter `link` takes a URL and an `expectTitle`; the check above runs on every refresh,
and the Actions workflow can be scheduled to re-check all links and open a PR listing the dead ones. Products are
pointers to the maker's page (name, maker, link), never copied specs. Standards (IEEE 802.11, 3GPP, ITU-R) are
pointers only because the documents are copyrighted. Regulations are pointers to each country's allocation table;
band plans differ by country, so each band shows "check your country's table".

The app shows these in a **Reference** tab and as short "Further reading" lists under any node that binds them.

## Atlas: what the explorer shows

Interaction design waits for a mock-up (CLAUDE.md rule), so this is the content plan only.

- **Spectrum axis** from the `range` of the band nodes, each band opening to its uses.
- **Use view**: the use's sourced summary, plus a radio built from its `needs` edges: transmitter and receiver chains with the blocks lit and the variant components swapped in for that use (MW broadcast vs Wi-Fi vs Ku satellite vs microwave link).
- **Block view**: oscillator, mixer, amplifier... each with its sourced description and every use that varies it.
- The motion, 3D and numbers (wavelength, free-space loss, noise figure) come from our tested maths in `src/`, as for the animations today. That is not content; it is computed from the node's frequency.
- Limit: a "why does satellite use a TWT" explanation is prose. Phase 2 takes it from a **named Wikipedia section** (extra binding `section`), not from us. Until then the matrix shows *which* component, and the component's own sourced text says what it is.

## Roadmap: what it shows

Six stages (the existing RFtechnik-style skeleton) of topics; each topic lists items sorted open-licensed first. Books via Open Library facts (+ OpenStax text where CC BY), courses via OCW metadata, tutorials via oEmbed title/channel and a link, certifications as pointers with Wikipedia descriptions. Progress stays in the browser as today.

## Proof of concept in this PR

- Seed trees: 8 ITU bands, 21 uses, each with a typical frequency range (indicative until the first fetch confirms it), 2 systems, 15 blocks, 12 components, with VHF bound to Wikipedia and its Wikidata item (which Wikidata properties to read is still to choose). Roadmap seed with 8 items.
- Working adapters (Wikipedia, Wikidata, Open Library), pipeline, licence handling, CLI, workflow, 8 tests (all pass with the existing suite).
- **Not done**: a real fetch. Run `node scripts/curate.ts atlas --only band/vhf --write` once the hosts are allowed, or run the `curate` workflow from the Actions tab. All Wikipedia titles and the two ISBNs in the seed are unverified until then; `expectTitle` will flag mistakes.

## Open decisions for Iris

1. Allow `en.wikipedia.org`, `www.wikidata.org`, `openlibrary.org` (later `openstax.org`, `ocw.mit.edu`, `www.youtube.com`) in the session's network settings so the PoC can be run and checked here, or use the Actions workflow instead.
2. Accept CC BY-SA text in the app (Credits page, text kept under its licence)? And MIT OCW's non-commercial terms?
3. Text depth: lead paragraph only (now), or also named article sections (richer, more licence bookkeeping)?
4. Contact string for the Wikimedia User-Agent: repo URL, an email, or none (risk of throttling).
5. Mock-up of the Atlas explorer: `docs/mockups/atlas-explorer.html` (spectrum ruler, uses, 3D radio-blocks view). Approve or redirect it before any app code.

## Reference links (link-only sources)

The Reference sub-tab holds pointers, not copied text: `curation/reference.json` lists `links` with a section
(`textbook`, `course`, `video`, `standard`, `regulation`, `glossary`, `vendor`, `site`), URL, title, publisher, the
Atlas nodes it explains, and `found` (`search` = came from a web search result, `known` = a well-known official page
listed by the curator). Neither value means the link is right.

Only a check makes it so. `node scripts/verify-links.ts --write` (or the `verify-links` workflow, which runs on
GitHub's runners and opens a draft PR) fetches each URL one at a time and stores in `src/curated/reference.json` the
HTTP status, final URL, the page's own `<title>` and the date. Status `ok` or `redirected` = verified; `blocked`
(401/403/429, the site refuses bots), `dead` (404/410) and `error` are reported and must not be shown as verified.
The UI shows a link only when `isVerified(check)` (`src/curate/links.ts`). This build container cannot reach most of
these hosts, so the committed snapshot starts with `checks: []` until the workflow has run.

## Atlas tabs (Iris, 11 Dec; mock-up `docs/mockups/atlas-explorer.html`)

**Spectrum** (bands, services; page tabs Overview, Services, Examples, Vendors, Modulation, Challenges, Compare, Sources),
**Antennas** (types, terms, beam patterns, products, trade-offs, used by), **Radio** (chains, circuit variants,
sub-components, products), **Concepts** (what it is, how it affects, fixes, practical example, ideal vs real),
**Hardware** (cables, connectors, passive and active parts) and **Reference** (videos, textbooks, glossary, standards,
regulations, articles, tools). Where a tab has no source bound yet it says so; it never shows text we wrote.
Minimal animations are computed from our maths (wavelength strip, dipole pattern, VSWR standing wave) and stay still
under reduced motion. Compare is a side-by-side table, not a tool.

## The Atlas in the app (`#atlas/<tab>/<node>`)

Built from the mock-up: `src/views/atlas.ts` (six tabs), `src/views/atlas-ruler.ts` (zoomable log ruler on a canvas),
`src/views/atlas-anim.ts` (three small animations), `src/atlas/data.ts` (joins `curation/atlas.tree.json` to the fetched
records in `src/curated/atlas/` and to the checked links), `src/atlas/spectrum-math.ts` and `src/atlas/waves.ts` (pure
maths, tested in `tests/atlas-math.test.ts`). Node ids use `.` in the hash (`#atlas/spectrum/use.fm-broadcast`).
Every node shows one of three states: sourced text with its credit line, "not fetched yet" (bound to a source but the
curate workflow has not run for it), or "no source bound yet". The old map is at `#atlas/map`.
Reference shows a link as a link only when its check passed; others are listed without a link and say why.
