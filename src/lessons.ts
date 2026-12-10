// Content and wiring for the three lessons: controls, scenarios, definitions, best practices.
import { microwave, satellite, wifi, AX_TONES } from "./rf";

export type Values = Record<string, number | string>;
export interface Control { id: string; label: string; unit?: string; min?: number; max?: number; step?: number; options?: (string | number)[]; low?: string; high?: string }
export interface Stat { label: string; value: string; state?: "good" | "warn" | "bad" }
export interface View { stats: Stat[]; snr: number; bits: number; levelDbm: number; noiseDbm: number; widthMHz: number; spanMHz: number; centre: string; ofdm: boolean; interferer: number; up: boolean; rain: number; obstacle: number; relative?: boolean; apsk?: boolean }
export interface Lesson { title: string; sub: string; controls: Control[]; start: Values; scenarios: [string, string, Values][]; terms: [string, string, string, string][]; practices: string[]; changes?: [string, string, string][]; run(v: Values): View }

const mbps = (b: number) => `${(b / 1e6).toFixed(b >= 1e8 ? 0 : 1)} Mbps`;
const db = (x: number) => `${x.toFixed(1)} dB`;
const grade = (margin: number): Stat["state"] => (margin < 0 ? "bad" : margin < 10 ? "warn" : "good");
const n = (v: Values, k: string) => Number(v[k]);

export const LESSONS: Record<string, Lesson> = {
  wifi: {
    title: "Wi-Fi", sub: "Indoor 802.11ax: walls, channel width, neighbours, and the weak reply from the client.",
    controls: [
      { id: "ghz", label: "Band", unit: "GHz", options: [2.4, 5, 6] },
      { id: "widthMHz", label: "Channel width", unit: "MHz", options: Object.keys(AX_TONES).map(Number), low: "Less speed, more free channels", high: "More speed, +3 dB noise per doubling" },
      { id: "apDbm", label: "AP power", unit: "dBm", min: 5, max: 30, low: "Small cells", high: "Client hears AP but cannot answer" },
      { id: "clientDbm", label: "Client power", unit: "dBm", min: 0, max: 20, low: "Uplink fails first", high: "Drains battery" },
      { id: "metres", label: "Distance", unit: "m", min: 1, max: 80 },
      { id: "walls", label: "Walls", min: 0, max: 5 },
      { id: "wallType", label: "Wall type", options: ["drywall", "concrete"] },
      { id: "streams", label: "Spatial streams", min: 1, max: 4, low: "Phone class", high: "Needs matching client antennas" },
      { id: "neighbours", label: "Co-channel neighbours", min: 0, max: 5, low: "Airtime is yours", high: "Airtime is shared" },
    ],
    start: { ghz: 5, widthMHz: 80, apDbm: 20, clientDbm: 14, metres: 8, walls: 1, wallType: "drywall", streams: 2, neighbours: 0 },
    scenarios: [
      ["Same room", "Strong signal, high QAM. This is the best case on a datasheet.", { metres: 3, walls: 0 }],
      ["Concrete villa", "Concrete costs far more than drywall. Add APs per area instead of adding power.", { metres: 12, walls: 2, wallType: "concrete", ghz: 5 }],
      ["Crowded apartments", "Signal is fine but five neighbours share the channel. Try a narrower, cleaner channel.", { neighbours: 5, metres: 6, walls: 1 }],
      ["Loud AP, quiet phone", "Full bars, no service: the AP reaches the phone, the phone cannot reach the AP.", { apDbm: 30, clientDbm: 5, metres: 30, walls: 3, wallType: "concrete" }],
    ],
    terms: [
      ["RSSI", "Signal level at the receiver", "Below about -75 dBm: slow or dropping", "Above about -50 dBm: excellent"],
      ["SNR", "Signal above the noise floor", "Under 15 dB: only low rates", "Over 30 dB: 256-QAM and up"],
      ["Channel width", "Slice of spectrum used", "20 MHz: robust, reusable", "160 MHz: fast, short range, few channels"],
      ["Spatial streams", "Parallel data paths (MIMO)", "1: phones, IoT", "4: needs a capable client"],
      ["MCS", "Modulation plus coding rate", "QPSK 1/2: long range", "1024-QAM 5/6: very close range"],
    ],
    practices: [
      "Design for the weakest client's uplink, then match AP power to it.",
      "Use 20 or 40 MHz in dense sites; keep 80 and 160 MHz for clean spectrum.",
      "On 2.4 GHz use channels 1, 6 and 11 (or the local non-overlapping plan).",
      "Survey on site. Wall losses here are typical values, and power limits vary by country.",
    ],
    run(v) {
      const r = wifi({ ghz: n(v, "ghz") as 2.4, widthMHz: n(v, "widthMHz"), apDbm: n(v, "apDbm"), clientDbm: n(v, "clientDbm"), metres: n(v, "metres"), walls: n(v, "walls"), wallType: v.wallType as "drywall", streams: n(v, "streams"), neighbours: n(v, "neighbours") });
      const weakest = Math.min(r.snr, r.upSnr);
      return { stats: [
        { label: "Downlink RSSI", value: `${r.down.toFixed(0)} dBm`, state: grade(r.snr - 15) },
        { label: "Uplink SNR (client to AP)", value: db(r.upSnr), state: grade(r.upSnr - 5) },
        { label: "Modulation", value: r.mcs?.name ?? "No link", state: grade(weakest - 5) },
        { label: "PHY rate", value: mbps(r.phy) },
        { label: "Realistic throughput", value: mbps(r.real) },
      ], snr: r.snr, bits: r.mcs?.bits ?? 2, levelDbm: r.down, noiseDbm: r.noise, widthMHz: n(v, "widthMHz"), spanMHz: 200, centre: `${v.ghz} GHz`, ofdm: true, interferer: n(v, "neighbours"), up: r.mcs !== null, rain: 0, obstacle: n(v, "walls") };
    },
  },
  microwave: {
    title: "Microwave", sub: "Point-to-point hop: dishes, rain, Fresnel clearance and adaptive modulation.",
    controls: [
      { id: "ghz", label: "Band", unit: "GHz", options: [6, 11, 18, 23, 38] },
      { id: "km", label: "Distance", unit: "km", min: 1, max: 50 },
      { id: "txDbm", label: "Tx power", unit: "dBm", min: -5, max: 30, low: "Little fade margin", high: "May overload a short hop or break licence limits" },
      { id: "dishM", label: "Dish size", unit: "m", min: 0.3, max: 1.8, step: 0.3, low: "Low gain, easy to align", high: "High gain, narrow beam, more wind load" },
      { id: "widthMHz", label: "Channel width", unit: "MHz", options: [7, 14, 28, 56, 112] },
      { id: "rain", label: "Rain", unit: "mm/h", min: 0, max: 100 },
      { id: "clearance", label: "Fresnel clearance", unit: "× radius", min: -1, max: 1, step: 0.1, low: "Below 0: line of sight blocked", high: "0.6 or more: clear" },
    ],
    start: { ghz: 18, km: 10, txDbm: 18, dishM: 0.6, widthMHz: 28, rain: 0, clearance: 1 },
    scenarios: [
      ["Clear day", "Plenty of margin, so adaptive modulation runs high.", { rain: 0, clearance: 1, ghz: 18, km: 10 }],
      ["Cloudburst", "18 GHz fades hard. Compare 6 GHz, bigger dishes or a shorter hop.", { rain: 80, ghz: 18, km: 10 }],
      ["New building in path", "The obstacle sits on the line of sight. Raise the antennas to restore clearance.", { clearance: -0.4, rain: 0 }],
      ["Long hop over water", "Use a low band and large dishes. Real designs also need diversity for reflections.", { ghz: 6, km: 45, dishM: 1.8, txDbm: 27 }],
    ],
    terms: [
      ["Fade margin", "Spare signal above the minimum (QPSK)", "Under 10 dB: outages in rain", "30 dB or more: robust"],
      ["Fresnel zone", "Football-shaped volume around the beam", "Under 0.6 clear: extra loss", "Fully clear: free-space behaviour"],
      ["Antenna gain", "How much a dish focuses power", "Small dish: wide beam", "Large dish: narrow beam, careful alignment"],
      ["Frequency", "Carrier of the link", "6 GHz: long hops, little rain loss", "38 GHz: short hops, heavy rain loss"],
      ["Adaptive modulation", "QAM steps with signal quality", "QPSK: survives fades", "4096-QAM: maximum capacity, fragile"],
    ],
    changes: [
      ["Tx power +3 dB", "Signal rises 3 dB, noise floor stays", "Voltage about 1.4×, tighter dots"],
      ["Distance doubled", "Signal drops 6 dB (free space)", "Voltage halves"],
      ["Dish diameter doubled", "Signal rises 12 dB (6 dB per end)", "Voltage about 4×"],
      ["Bandwidth doubled", "Wider signal, noise in channel +3 dB", "Faster symbols, double capacity"],
      ["Higher QAM", "Almost no change", "Dots closer together, errors start sooner"],
    ],
    practices: [
      "Keep at least 60% of the first Fresnel zone clear, checked along the whole path.",
      "Choose the band from distance and rain climate first, capacity second.",
      "Set a required availability and size the fade margin for it with a planning tool.",
      "Align on measured RSL against the predicted value; a big gap often means a side lobe.",
    ],
    run(v) {
      const r = microwave({ ghz: n(v, "ghz"), km: n(v, "km"), txDbm: n(v, "txDbm"), dishM: n(v, "dishM"), widthMHz: n(v, "widthMHz"), rain: n(v, "rain"), clearance: n(v, "clearance") });
      return { stats: [
        { label: "Received level", value: `${r.rx.toFixed(1)} dBm`, state: grade(r.margin) },
        { label: "Fade margin", value: db(r.margin), state: grade(r.margin) },
        { label: "Modulation", value: r.mcs?.name ?? "Link down", state: r.mcs ? "good" : "bad" },
        { label: "Capacity", value: mbps(r.rate) },
        { label: "Rain / obstacle loss", value: `${r.rainDb.toFixed(1)} / ${r.block.toFixed(1)} dB` },
        { label: "Fresnel radius, mid-path", value: `${r.fresnel.toFixed(1)} m` },
      ], snr: r.snr, bits: r.mcs?.bits ?? 2, levelDbm: r.rx, noiseDbm: r.noise, widthMHz: n(v, "widthMHz"), spanMHz: 150, centre: `${v.ghz} GHz`, ofdm: false, interferer: 0, up: r.mcs !== null, rain: n(v, "rain"), obstacle: n(v, "clearance") };
    },
  },
  satellite: {
    title: "Satellite", sub: "Ground terminal to ground terminal through a GEO or LEO relay.",
    controls: [
      { id: "orbit", label: "Orbit", options: ["GEO", "LEO"] },
      { id: "band", label: "Band", options: ["Ku", "Ka"] },
      { id: "elevation", label: "Elevation angle", unit: "°", min: 10, max: 90, low: "Long path through weather, easily blocked", high: "Shortest path" },
      { id: "dishM", label: "Dish size", unit: "m", min: 0.45, max: 2.4, step: 0.05, low: "Portable, weak link", high: "Strong link, harder to point" },
      { id: "bucW", label: "Transmit power (BUC)", unit: "W", min: 1, max: 16, low: "Weak uplink", high: "Cost, heat, interference limits" },
      { id: "rain", label: "Rain", unit: "mm/h", min: 0, max: 100 },
    ],
    start: { orbit: "GEO", band: "Ku", elevation: 55, dishM: 1.2, bucW: 4, rain: 0 },
    scenarios: [
      ["GEO fixed site", "Always visible, but about a quarter of a second one way.", { orbit: "GEO", elevation: 55, rain: 0 }],
      ["LEO overhead", "Short path and low delay, only while the satellite is in view.", { orbit: "LEO", elevation: 80, rain: 0 }],
      ["LEO near horizon", "The same satellite, much farther away and through more air.", { orbit: "LEO", elevation: 10 }],
      ["Ka in a storm", "Ka gives more bandwidth and pays for it in rain.", { band: "Ka", orbit: "GEO", rain: 60 }],
    ],
    terms: [
      ["Uplink / downlink", "To the satellite / from the satellite", "The weaker one limits the end-to-end link", "Both strong: higher MODCOD"],
      ["EIRP", "Transmit power plus antenna gain", "Small dish, small BUC", "Large dish: more reach"],
      ["G/T", "Receiver sensitivity figure", "Small or noisy receiver", "Large dish, quiet amplifier"],
      ["Elevation", "Angle of the satellite above the horizon", "Low: blockage and rain", "High: clean path"],
      ["MODCOD", "Modulation plus coding (DVB-S2 style)", "QPSK 1/4: works near the noise", "32APSK: needs a strong link"],
    ],
    practices: [
      "Check the full view toward the satellite, including cranes and future buildings.",
      "Keep rain margin on Ku, and more on Ka; use adaptive coding.",
      "Peak the dish and set polarisation with the operator before transmitting.",
      "Use LEO for delay-sensitive traffic and plan for handovers or gaps.",
    ],
    run(v) {
      const r = satellite({ orbit: v.orbit as "GEO", band: v.band as "Ku", elevation: n(v, "elevation"), dishM: n(v, "dishM"), bucW: n(v, "bucW"), rain: n(v, "rain") });
      const margin = r.snr + 2.4;
      return { stats: [
        { label: "Uplink SNR", value: db(r.upSnr) },
        { label: "Downlink SNR", value: db(r.downSnr) },
        { label: "Modulation", value: r.mcs?.name ?? "Link down", state: grade(margin - (r.mcs ? 0 : 20)) },
        { label: "Capacity", value: mbps(r.rate), state: r.mcs ? "good" : "bad" },
        { label: "One-way delay", value: `${r.delayMs.toFixed(0)} ms` },
        { label: "Slant range", value: `${Math.round(r.range).toLocaleString("en")} km` },
      ], snr: r.snr, bits: r.mcs?.bits ?? 2, levelDbm: r.snr - 100, noiseDbm: -100, widthMHz: v.band === "Ku" ? 5 : 10, spanMHz: 25, centre: v.band === "Ku" ? "14 GHz" : "30 GHz", ofdm: false, interferer: 0, up: r.mcs !== null, rain: n(v, "rain"), obstacle: v.orbit === "LEO" ? 1 : 0, relative: true, apsk: true };
    },
  },
};
