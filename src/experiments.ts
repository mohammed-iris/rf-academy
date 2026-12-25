// The catalogue: one list that feeds the sidebar, the search and the frames. Pure data.
// `page` entries are app routes; `file` entries are standalone pages from experiments/ or docs/mockups/, shown at
// #lab/<id> by src/views/experiment.ts. Add a page: put the file there and one line here (tests check both).
// Groups and titles match the item's entry on the main site.
import type { SectionId } from "./site";

export interface Experiment { id: string; title: string; text: string; page?: string; file?: string; dark?: boolean }
export interface Group { section: SectionId; title: string; items: Experiment[] }

export const LAB: Group[] = [
  { section: "radio", title: "Lab", items: [
    { id: "radiating-electron", title: "Radiating electron", text: "Fields of one oscillating charge, in 3D and in section.", file: "radiating-electron.html" },
    { id: "antenna-length", title: "Antenna length", text: "Dipole and monopole pattern, gain and feed resistance against length.", file: "antenna-length-lab.html" },
    { id: "standing-waves", title: "Standing waves", text: "Reflection, VSWR and return loss on a feed line.", file: "standing-waves.html", dark: true },
    { id: "link-budget", title: "Wi-Fi link budget", text: "Transmit power to SNR, in both directions.", page: "#lab/link-budget" },
    { id: "chain", title: "Transmit chain", text: "Signal, feed line, antenna and path on one 3D bench.", page: "#lab/chain" },
    { id: "electron-ripples", title: "Electron ripples", text: "Ripples around one shaking electron, in four 3D views with a field probe.", file: "electron-ripples.html" },
    { id: "from-one-electron", title: "Electron to antenna", text: "Fields from a single electron up to a half-wave antenna.", file: "one-electron.html" },
  ] },
  { section: "radio", title: "Notes", items: [
    { id: "fields", title: "Electric and magnetic fields", text: "Sources of each field, and how the two link into a wave.", file: "fields-notes.md" },
    { id: "rubber-duck", title: "Rubber duck antenna", text: "Loaded short monopole of a router or handheld radio.", page: "#rubber-duck-antenna" },
  ] },
  { section: "radar", title: "Simulators", items: [
    { id: "radar", title: "AESA radar", text: "10 GHz array against one or two jets, with range and Doppler processing.", page: "#lab/radar" },
    { id: "radar-trainer", title: "Surface radar trainer", text: "Live PPI with sea clutter, rain, CFAR and tracking.", file: "surface-radar-trainer.html", dark: true },
    { id: "matched-filter", title: "Matched filter", text: "Correlating a 20 µs chirp against overlapping echoes.", file: "matched-filter.html", dark: true },
    { id: "fmcw", title: "FMCW radar", text: "Two echoes of a 250 MHz sweep, mixed down to beats and sorted by an FFT.", file: "fmcw-radar.html", dark: true },
  ] },
  { section: "radar", title: "Notes", items: [
    { id: "chirp", title: "Chirp and pulse compression", text: "Range resolution from a long pulse, with a worked example.", file: "chirp.md" },
    { id: "pulsed-fmcw", title: "Pulsed and FMCW radar", text: "The two compared: timing, energy, receivers, equations and limits.", file: "pulsed-fmcw.md" },
  ] },
];

/** The study roadmap has its own route (#roadmap) and sits under Learn. */
export const ROADMAP: Experiment = { id: "study-roadmap", title: "RF engineer roadmap", text: "Ten modules, 61 topics, decibels to radar.", file: "roadmap.html" };

/** Earlier versions and design mock-ups. The files stay in the repository; their old addresses open what replaced them. */
export const ARCHIVE: Record<string, { files: string[]; to: string }> = {
  "aesa-first": { files: ["aesa-first-version.html"], to: "#lab/radar" },
  "first-lessons": { files: ["first-lessons.html"], to: "#wifi" },
  "chain-mockup": { files: ["transmit-chain-bench.html"], to: "#lab/chain" },
  "atlas-mockup": { files: ["atlas-mockup.html", "atlas-explorer.html"], to: "#atlas" },
  "lab-mockup": { files: ["lab-mockup.html"], to: "#lab/chain" },
  "layout-boards": { files: ["workbench-boards.html"], to: "#lab/chain" },
  "teaching-boards": { files: ["rf-lab-boards.html"], to: "#lab/chain" },
  "spectrum-page": { files: ["spectrum.html"], to: "#atlas" },
  "rubber-duck": { files: ["rubber-duck-antenna.html"], to: "#rubber-duck-antenna" },
};

export const hrefOf = (x: Experiment) => x.page ?? (x === ROADMAP ? "#roadmap" : `#lab/${x.id}`);
export const EXPERIMENTS = LAB.flatMap((g) => g.items);
/** The standalone page behind #lab/<id>, if there is one. */
export const fileExperiment = (id: string) => EXPERIMENTS.find((x) => x.id === id && x.file);
export const sectionOf = (id: string): SectionId => LAB.find((g) => g.items.some((x) => x.id === id))?.section ?? "radio";
const RENAMED: Record<string, string> = { "atlas-resonant.html": "atlas-mockup.html", "lab-resonant.html": "lab-mockup.html" };
/** Where a standalone page's file name leads (pages link to each other by file name, some by an older one). */
export function hrefOfFile(name: string): string | undefined {
  const f = RENAMED[name] ?? name, x = [...EXPERIMENTS, ROADMAP].find((e) => e.file === f);
  return x ? hrefOf(x) : Object.values(ARCHIVE).find((a) => a.files.includes(f))?.to;
}
