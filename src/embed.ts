// External tool embeds: free calculators from rftools.io (https://rftools.io/embed/docs/).
// Pure URL building, so it is testable. A frame is only created when the reader asks for it (see views/lab.ts),
// so the offline single-file build makes no network request on its own.
export const RFTOOLS_ROOT = "https://rftools.io/";
export const RFTOOLS_EMBED = "https://rftools.io/embed/rf-link-budget/";
export const RFTOOLS_PAGE = "https://rftools.io/calculators/rf/rf-link-budget/";

/** The calculators the Lab points to. `path` is the page under /calculators/; the embed slug is its last part. */
export interface Calc { id: string; group: "link" | "lines" | "antennas" | "signal" | "convert"; path: string; title: string; text: string; atlas: string[] }
export const CALC_GROUPS: Record<Calc["group"], string> = { link: "Links and power", lines: "Lines and matching", antennas: "Antennas", signal: "Signal and noise", convert: "Converters" };
export const CALCS: Calc[] = [
  { id: "rf-link-budget", group: "link", path: "rf/rf-link-budget", title: "RF link budget", text: "Transmit power, gains, losses, frequency and distance in; EIRP, path loss, received power, margin and range out.", atlas: ["Wi-Fi 2.4 GHz", "Wi-Fi 5 GHz", "GPS"] },
  { id: "free-space-path-loss", group: "link", path: "rf/free-space-path-loss", title: "Free-space path loss", text: "Path loss in dB from frequency and distance, by the Friis formula.", atlas: ["Satellite TV (Ku)", "Point-to-point microwave"] },
  { id: "eirp-calculator", group: "link", path: "antenna/eirp-calculator", title: "EIRP and ERP", text: "EIRP from power, cable loss and antenna gain, with FCC and ETSI limit checks. Limits vary by country.", atlas: ["Wi-Fi 2.4 GHz", "Antenna"] },
  { id: "vswr-return-loss", group: "lines", path: "rf/vswr-return-loss", title: "VSWR and return loss", text: "Convert between VSWR, return loss, reflection coefficient and mismatch loss.", atlas: ["Antenna", "Power amplifier"] },
  { id: "smith-chart", group: "lines", path: "rf/smith-chart", title: "Smith chart", text: "Enter R + jX and see the reflection coefficient, VSWR and losses on a live chart.", atlas: ["Antenna"] },
  { id: "coax-loss", group: "lines", path: "rf/coax-loss", title: "Coax cable loss", text: "Pick a cable, a frequency and a length; get the loss in dB and the power at the load.", atlas: ["Transmitter", "Antenna"] },
  { id: "coax-impedance", group: "lines", path: "rf/coax-impedance", title: "Coax impedance", text: "Characteristic impedance, capacitance and inductance from the conductor dimensions.", atlas: ["Antenna"] },
  { id: "dipole-antenna", group: "antennas", path: "antenna/dipole-antenna", title: "Dipole antenna", text: "Half- and quarter-wave lengths from frequency and velocity factor, with gain and feed resistance.", atlas: ["Dipole antenna", "Monopole antenna"] },
  { id: "patch-antenna", group: "antennas", path: "antenna/patch-antenna", title: "Patch antenna", text: "Patch width and length from frequency, substrate and height.", atlas: ["Microstrip antenna", "Wi-Fi 2.4 GHz"] },
  { id: "antenna-beamwidth", group: "antennas", path: "antenna/antenna-beamwidth", title: "Antenna beamwidth", text: "Half-power beamwidth, gain and effective area for dishes, horns and apertures.", atlas: ["Parabolic antenna", "Satellite TV (Ku)"] },
  { id: "snr-calculator", group: "signal", path: "signal/snr-calculator", title: "SNR and sensitivity", text: "Signal-to-noise ratio, noise floor, receiver sensitivity and dynamic range.", atlas: ["Low-noise amplifier", "OFDM"] },
  { id: "noise-figure-cascade", group: "signal", path: "rf/noise-figure-cascade", title: "Cascaded noise figure", text: "Noise figure and IIP3 of a chain of stages, with each stage's share.", atlas: ["Low-noise amplifier", "Superheterodyne receiver"] },
  { id: "radar-range-equation", group: "signal", path: "rf/radar-range-equation", title: "Radar range", text: "Detection range and SNR from power, gain, frequency, target size and noise.", atlas: ["X-band radar"] },
  { id: "wavelength-frequency", group: "convert", path: "rf/wavelength-frequency", title: "Wavelength and frequency", text: "λ = c/f in free space or a dielectric, with half- and quarter-wave lengths.", atlas: ["Radio spectrum", "Antenna"] },
  { id: "db-converter", group: "convert", path: "rf/db-converter", title: "dBm, watts and volts", text: "dBm to watts, milliwatts, dBW, dBµV and Vrms for any impedance.", atlas: ["Transmitter", "Receiver"] },
];
export const calcById = (id: string) => CALCS.find((c) => c.id === id);
export const calcPage = (c: Calc) => `${RFTOOLS_ROOT}calculators/${c.path}/`;

/** Six hex digits from any computed "rgb(r, g, b)" colour, as the embed's e_accent wants (no #). */
export function hex6(css: string): string | null {
  const m = css.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return m ? [m[1], m[2], m[3]].map((x) => Math.min(255, Number(x)).toString(16).padStart(2, "0")).join("") : null;
}

/** Embed address. Theme is light or dark; accent is six hex digits or null; id picks the calculator. Parameters per rftools.io/embed/docs. */
export function embedUrl(theme: "light" | "dark", accent: string | null, id = "rf-link-budget"): string {
  const q = new URLSearchParams({ e_theme: theme, e_via: "iframe", e_font: "system", e_radius: "8" });
  if (accent && /^[0-9a-f]{6}$/i.test(accent)) q.set("e_accent", accent.toLowerCase());
  return `${RFTOOLS_ROOT}embed/${id}/?${q}`;
}
