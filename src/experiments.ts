// The Radio Lab catalogue: one list that feeds the Lab index (#lab), the Lab menu in the top bar and the Lab sidebar.
// Pure data. `page` entries are app routes; `file` entries are standalone pages from experiments/ or docs/mockups/,
// shown at #lab/<id> by src/views/experiment.ts. Add a page: put the file there and one line here (tests check both).

export type Kind = "Simulation" | "Interactive page" | "Notes" | "Earlier version" | "Design";
export interface Experiment { id: string; title: string; text: string; kind: Kind; page?: string; file?: string }
export interface Group { title: string; items: Experiment[] }

export const LAB: Group[] = [
  { title: "Radar", items: [
    { id: "radar", title: "AESA radar and jet", text: "Steer a 10 GHz array of small modules, fly one or two jets past it and see when they are detected.", kind: "Simulation", page: "#lab/radar" },
    { id: "radar-trainer", title: "Surface radar trainer", text: "A live radar scope driven by the radar equation. Change power, antenna, pulse, sea and rain, and watch detections and tracks respond.", kind: "Interactive page", file: "surface-radar-trainer.html" },
    { id: "matched-filter", title: "Matched filter", text: "Slide a 20 µs chirp along a mix of echoes, multiply and add, and watch a spike rise where each echo starts.", kind: "Simulation", file: "matched-filter.html" },
    { id: "chirp", title: "Chirp and pulse compression", text: "How a 20 µs pulse can still separate two jets 10 m apart, with a worked example and questions.", kind: "Notes", file: "chirp.md" },
  ] },
  { title: "Electrons and waves", items: [
    { id: "radiating-electron", title: "Radiating electron", text: "One vibrating electron sends out doughnut-shaped waves. Turn it, slice it and add layers.", kind: "Interactive page", file: "radiating-electron.html" },
    { id: "electron-ripples", title: "Electron ripples", text: "Four 3D views of the ripples around one shaking electron, with a probe you can move.", kind: "Interactive page", file: "electron-ripples.html" },
    { id: "from-one-electron", title: "From one electron", text: "A scroll story from a single electron to a half-wave antenna.", kind: "Interactive page", file: "one-electron.html" },
    { id: "fields", title: "Electric and magnetic fields", text: "What a field is, what creates each one, and how the two link into a wave.", kind: "Notes", file: "fields-notes.md" },
  ] },
  { title: "Cables and antennas", items: [
    { id: "antenna-length", title: "Antenna length lab", text: "Change the length of a dipole or monopole and watch its pattern, gain and feed resistance.", kind: "Interactive page", file: "antenna-length-lab.html" },
    { id: "standing-waves", title: "Standing wave lab", text: "Change the load on a cable and see the reflected wave, VSWR and return loss.", kind: "Interactive page", file: "standing-waves.html" },
    { id: "rubber-duck", title: "Rubber duck antenna", text: "Inside the stubby antenna of a router or handheld radio, from cable to wave.", kind: "Interactive page", file: "rubber-duck-antenna.html" },
  ] },
  { title: "Links and spectrum", items: [
    { id: "chain", title: "Transmit chain", text: "Signal, feed line, antenna and path in one 3D bench. Start from Wi-Fi, FM radio or AM and change anything.", kind: "Simulation", page: "#lab/chain" },
    { id: "link-budget", title: "Wi-Fi link budget", text: "Follow the power from the access point to the client and back, and see what is left over the noise.", kind: "Simulation", page: "#lab/link-budget" },
    { id: "spectrum-page", title: "Radio spectrum", text: "Zoom from the whole radio spectrum down to one band and its uses.", kind: "Interactive page", file: "spectrum.html" },
  ] },
  { title: "Study plan", items: [
    { id: "study-roadmap", title: "RF engineer roadmap", text: "Ten modules from decibels to radar, with topics to tick off and a hands-on task for each.", kind: "Interactive page", file: "roadmap.html" },
  ] },
  { title: "Earlier versions and designs", items: [
    { id: "aesa-first", title: "AESA radar, first version", text: "The original one-jet simulation. The version under Radar has replaced it.", kind: "Earlier version", file: "aesa-first-version.html" },
    { id: "first-lessons", title: "RF Academy, first version", text: "The original Wi-Fi, microwave and satellite lessons.", kind: "Earlier version", file: "first-lessons.html" },
    { id: "chain-mockup", title: "Transmit chain mock-up", text: "The click-through design that became the transmit chain.", kind: "Design", file: "transmit-chain-bench.html" },
    { id: "atlas-mockup", title: "Atlas mock-up", text: "A design for the Atlas as a zoomable map of radio.", kind: "Design", file: "atlas-mockup.html" },
    { id: "lab-mockup", title: "Radio Lab mock-up", text: "A design for the Lab in the same style as the Atlas mock-up.", kind: "Design", file: "lab-mockup.html" },
    { id: "layout-boards", title: "RF Lab layout boards", text: "Pictures of the workbench, section home, story and phone layouts.", kind: "Design", file: "workbench-boards.html" },
    { id: "teaching-boards", title: "RF Lab teaching views", text: "Pictures of the simulator's spectrum, link, symbol, analyzer and field map screens.", kind: "Design", file: "rf-lab-boards.html" },
  ] },
];

export const hrefOf = (x: Experiment) => x.page ?? `#lab/${x.id}`;
export const EXPERIMENTS = LAB.flatMap((g) => g.items);
/** The standalone page behind #lab/<id>, if there is one. */
export const fileExperiment = (id: string) => EXPERIMENTS.find((x) => x.id === id && x.file);
const RENAMED: Record<string, string> = { "atlas-resonant.html": "atlas-mockup.html", "lab-resonant.html": "lab-mockup.html" };
/** Standalone pages link to each other by file name (some by the name they had before they were copied here). */
export const byFile = (name: string) => EXPERIMENTS.find((x) => x.file === (RENAMED[name] ?? name));
