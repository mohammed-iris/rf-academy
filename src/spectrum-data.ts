// ITU bands and well-known uses for the spectrum ruler. Notebook entries with a `range` are added on top.
// Ranges are typical allocations; exact band plans vary by country.
export interface Band { name: string; lo: number; hi: number; colour: string; about: string; wave: string }
export interface Use { name: string; lo: number; hi: number; href?: string }

export const BANDS: Band[] = [
  { name: "VLF", lo: 3e3, hi: 3e4, colour: "#b07a3a", about: "Submarine comms, time signals", wave: "10–100 km" },
  { name: "LF", lo: 3e4, hi: 3e5, colour: "#c2873d", about: "Navigation beacons, longwave broadcast", wave: "1–10 km" },
  { name: "MF", lo: 3e5, hi: 3e6, colour: "#cf9a46", about: "AM broadcast, maritime", wave: "100 m–1 km" },
  { name: "HF", lo: 3e6, hi: 3e7, colour: "#c9ad4f", about: "Shortwave, amateur DX via the ionosphere", wave: "10–100 m" },
  { name: "VHF", lo: 3e7, hi: 3e8, colour: "#62b38f", about: "FM radio, airband, marine, 2 m", wave: "1–10 m" },
  { name: "UHF", lo: 3e8, hi: 3e9, colour: "#3fa6b5", about: "TV, phones, GPS, Wi-Fi 2.4", wave: "10 cm–1 m" },
  { name: "SHF", lo: 3e9, hi: 3e10, colour: "#4d86c9", about: "Wi-Fi 5/6, backhaul, satellite Ku", wave: "1–10 cm" },
  { name: "EHF", lo: 3e10, hi: 3e11, colour: "#7d6bd0", about: "Ka, E-band, 5G mmWave, radar", wave: "1–10 mm" },
];

export const USES: Use[] = [
  { name: "Time signals", lo: 4e4, hi: 7.75e4 },
  { name: "AM broadcast", lo: 531e3, hi: 1.7e6 },
  { name: "Shortwave broadcast", lo: 2.3e6, hi: 26.1e6 },
  { name: "HF amateur", lo: 1.8e6, hi: 29.7e6 },
  { name: "FM broadcast", lo: 87.5e6, hi: 108e6 },
  { name: "Airband", lo: 118e6, hi: 137e6 },
  { name: "2 m amateur", lo: 144e6, hi: 148e6 },
  { name: "Marine VHF", lo: 156e6, hi: 162.025e6 },
  { name: "DAB", lo: 174e6, hi: 240e6 },
  { name: "70 cm amateur", lo: 430e6, hi: 440e6 },
  { name: "PMR446", lo: 446e6, hi: 446.2e6 },
  { name: "Mobile low band", lo: 700e6, hi: 960e6 },
  { name: "GPS L1", lo: 1574.4e6, hi: 1576.4e6 },
  { name: "Wi-Fi 2.4 GHz", lo: 2.4e9, hi: 2.4835e9 },
  { name: "Wi-Fi 5 GHz", lo: 5.15e9, hi: 5.85e9, href: "#wifi" },
  { name: "Wi-Fi 6 GHz", lo: 5.925e9, hi: 7.125e9 },
  { name: "Microwave backhaul", lo: 6e9, hi: 42e9, href: "#microwave" },
  { name: "Ku satellite", lo: 10.7e9, hi: 14.5e9, href: "#satellite" },
  { name: "Ka satellite", lo: 17.7e9, hi: 31e9 },
  { name: "E-band", lo: 71e9, hi: 86e9 },
];
