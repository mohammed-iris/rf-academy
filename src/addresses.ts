// Page addresses on the published site. Search engines ignore everything after "#", so each page has a path of its own:
// /rf-academy/aesa-radar/ opens the route "#lab/radar". Hash addresses keep working and turn into the path.
// Pure data, used by the app (src/main.ts) and by the page builder (scripts/pages.mjs). `text` names a file in pages/.
import type { SectionId } from "./site";

export const SITE = "https://mohammediris.com", BASE = "/rf-academy/";
export interface Address { route: string; path: string; name: string; title: string; about: string; section: SectionId; kind: "Story" | "Simulation" | "Notes" | "Reference" | "Study plan"; text?: string }
type Row = [route: string, path: string, name: string, title: string, about: string, text?: string];
const rows = (section: SectionId, kind: Address["kind"], list: Row[]): Address[] => list.map(([route, path, name, title, about, text]) => ({ route, path, name, title, about, section, kind, text }));

export const ADDRESSES: Address[] = [
  ...rows("radio", "Story", [
    ["story/1", "story/one-electron", "One electron", "How one electron makes a radio wave", "Shake a single electron and its field cannot change everywhere at once. The ripple that travels outward is a radio wave."],
    ["story/2", "story/many-electrons", "Many electrons", "How a wire becomes an antenna", "Electrons in a wire move less than the width of an atomic nucleus, yet together they send a radio wave across a city."],
    ["story/3", "story/size-matters", "Size matters", "Why antenna length matches wavelength", "Why a Wi-Fi antenna is about 6 cm long and an AM radio mast is taller than a building: resonance at half a wavelength."],
    ["story/4", "story/getting-the-power-there", "Getting the power there", "How coaxial cable carries radio power", "Power travels in the fields between the core and the shield. Feed lines, impedance, reflection and VSWR."],
    ["story/5", "story/the-spectrum", "The spectrum", "The radio spectrum: frequency and wavelength", "FM radio, Wi-Fi, radar and satellites use the same waves at different frequencies. How wavelength decides what each can do."],
    ["story/6", "story/teaching-the-wave-to-speak", "Teaching the wave to speak", "How modulation works: AM, FM, QAM and OFDM", "How changes in strength, frequency and phase let a radio wave carry a voice or a video."],
    ["story/7", "story/the-journey", "The journey", "Radio path loss, walls and the ionosphere", "Why Wi-Fi fades in the next room while AM radio crosses a country at night."],
    ["story/8", "story/the-listener", "The listener", "Noise floor and SNR: how a receiver hears", "How a phone reads a Wi-Fi signal of 60 picowatts out of thermal noise."],
    ["story/9", "story/back-to-your-phone", "Back to your phone", "How a phone reaches a tower", "One phone call followed from the antenna in the hand to a tower two kilometres away."],
  ]),
  ...rows("radio", "Study plan", [
    ["roadmap", "rf-engineer-roadmap", "RF engineer roadmap", "RF engineer roadmap: 10 modules, 61 topics", "A study plan for RF engineering, from decibels to radar, built from the Harvey Mudd, Georgia Tech and MIT syllabi.", "rf-engineer-roadmap"],
  ]),
  ...rows("radio", "Reference", [
    ["atlas", "spectrum-atlas", "Spectrum atlas", "Radio spectrum atlas, 3 kHz to 300 GHz", "Radio bands, services, transmitter and receiver blocks and antennas, with sources."],
    ["spectrum", "radio-bands", "Bands", "Radio bands from VLF to EHF", "The eight ITU radio bands from 3 kHz to 300 GHz, with wavelengths and typical uses."],
    ["wifi", "wifi", "Wi-Fi", "Wi-Fi signal calculator: RSSI, SNR and data rate", "Indoor Wi-Fi with walls, channel width, neighbours and the weak reply from the client."],
    ["microwave", "microwave-link", "Microwave", "Microwave link calculator: fade margin and rain", "A point-to-point microwave hop with dishes, rain, Fresnel clearance and adaptive modulation."],
    ["satellite", "satellite-link", "Satellite", "Satellite link calculator: GEO and LEO", "A ground terminal to ground terminal link through a GEO or LEO satellite, in Ku or Ka band."],
    ["antennas", "antennas", "Antennas", "From coax to dipole: how antennas work", "How energy gets from the cable into the air, what a wrong length does, and what is inside a 2.4 GHz rubber duck."],
  ]),
  ...rows("radio", "Simulation", [
    ["lab/radiating-electron", "radiating-electron", "Radiating electron", "Radiating electron simulation in 3D", "Electric and magnetic fields of one oscillating charge, in 3D and in section.", "radiating-electron"],
    ["lab/antenna-length", "antenna-length", "Antenna length", "Antenna length simulator: dipole and monopole", "Radiation pattern, gain and feed resistance of a dipole or monopole against its length.", "antenna-length"],
    ["lab/standing-waves", "standing-waves", "Standing waves", "Standing wave and VSWR simulator", "Reflection, VSWR and return loss on a feed line, for any antenna impedance.", "standing-waves"],
    ["lab/link-budget", "wifi-link-budget", "Wi-Fi link budget", "Wi-Fi link budget calculator", "Transmit power to noise floor and SNR for 2.4, 5 and 6 GHz Wi-Fi, step by step.", "wifi-link-budget"],
    ["lab/chain", "transmit-chain", "Transmit chain", "Radio transmit chain simulator in 3D", "Signal, feed line, antenna and path on one 3D bench, with VSWR, EIRP and link margin.", "transmit-chain"],
    ["lab/electron-ripples", "electron-ripples", "Electron ripples", "Electron ripples: radiation in four views", "Ripples around one shaking electron, in four 3D views with a field probe.", "electron-ripples"],
    ["lab/from-one-electron", "electron-to-antenna", "Electron to antenna", "From an electron to a half-wave antenna", "Fields from a single electron up to a half-wave antenna.", "electron-to-antenna"],
  ]),
  ...rows("radio", "Notes", [
    ["lab/fields", "electric-and-magnetic-fields", "Electric and magnetic fields", "Electric and magnetic fields in a radio wave", "Sources of each field, and how the two link into a wave."],
    ["rubber-duck-antenna", "rubber-duck-antenna", "Rubber duck antenna", "How a rubber duck antenna works", "The loaded short monopole of a handheld radio: how it radiates and what its short length costs."],
    ["standing-waves", "vswr", "Standing waves and VSWR", "VSWR explained: return loss and mismatch", "Why a mismatched antenna reflects power, with VSWR, return loss and mismatch loss tables."],
  ]),
  ...rows("radar", "Simulation", [
    ["lab/radar", "aesa-radar", "AESA radar", "AESA radar simulator: beam steering and Doppler", "A 10 GHz phased array against one or two jets, with range and Doppler processing.", "aesa-radar"],
    ["lab/radar-trainer", "surface-radar-trainer", "Surface radar trainer", "Surface radar trainer: PPI, CFAR and tracking", "A live PPI with sea clutter, rain, CFAR detection and tracking.", "surface-radar-trainer"],
    ["lab/matched-filter", "matched-filter", "Matched filter", "Matched filter simulation for radar", "Correlating a 20 µs chirp against overlapping echoes, sample by sample.", "matched-filter"],
    ["lab/fmcw", "fmcw-radar", "FMCW radar", "FMCW radar simulator: beat frequency and FFT", "Two echoes of a 250 MHz sweep mixed with the transmitted signal, and the FFT that turns their beats into range.", "fmcw-radar"],
  ]),
  ...rows("radar", "Notes", [
    ["lab/chirp", "pulse-compression", "Chirp and pulse compression", "Chirp and pulse compression explained", "How a chirp gives a long radar pulse the range resolution of a short one, with a worked example."],
    ["lab/pulsed-fmcw", "pulsed-and-fmcw-radar", "Pulsed and FMCW radar", "Pulsed vs FMCW radar: diagrams and equations", "Pulsed and FMCW radar compared: timing, energy, receiver, range, resolution, speed and blind range, with a worked example."],
  ]),
];

const ROUTE = new Map(ADDRESSES.map((a) => [a.route, a])), PATH = new Map(ADDRESSES.map((a) => [a.path, a]));
export const urlOf = (a: Address) => `${BASE}${a.path}/`;
/** The route a published path opens, or nothing for the bare address and for pages that are not published. */
export const routeOfPath = (pathname: string) => (pathname.startsWith(BASE) ? PATH.get(pathname.slice(BASE.length).replace(/\/(index\.html)?$/, ""))?.route : undefined);
/** The published page a route belongs to. A part of a page (a chapter's figure, an atlas tab) belongs to that page. */
export function addressOf(route: string): { page: Address; exact: boolean } | undefined {
  const same = ROUTE.get(route);
  if (same) return { page: same, exact: true };
  const parent = route.startsWith("band-") ? "spectrum" : /^lab\/(signal|feed|antenna|path)$/.test(route) ? "lab/chain" : /^story\/\d+/.exec(route)?.[0] ?? (route.startsWith("atlas/") ? "atlas" : "");
  const page = ROUTE.get(parent);
  return page && { page, exact: false };
}
