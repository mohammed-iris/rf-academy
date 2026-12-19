// Wi-Fi link budget lesson (#wifi-link-budget): change the link, see EIRP, path loss, signal, noise floor, SNR, MCS and an analyser trace.
import { BANDS, BANDWIDTHS, DEFAULTS, INTERF_OFF, LIMITS, MCS_TABLE, Y_MIN, budget, clampInputs, dbmToMw, fmtDb, fmtDbmLinear, fmtMultiplier, fmtMw, fmtRatio, psd, traceDb, yTop, type BudgetIn } from "../linkbudget";
import { el, loop, still, themeColours } from "./format";
import { RFTOOLS_PAGE, embedUrl, hex6 } from "../embed";

const t = (tag: keyof HTMLElementTagNameMap, cls = "", text = "") => { const e = el(tag, cls); e.textContent = text; return e; };
type Num = keyof typeof LIMITS;
const SLIDERS: { group: string; id: Num; label: string; unit: string }[] = [
  { group: "Transmitter", id: "txDbm", label: "Radio output power", unit: "dBm" }, { group: "Transmitter", id: "cableDb", label: "Cable loss", unit: "dB" },
  { group: "Transmitter", id: "txGainDbi", label: "Tx antenna gain", unit: "dBi" },
  { group: "Path", id: "distM", label: "Distance", unit: "m" }, { group: "Path", id: "wallsDb", label: "Walls and body loss", unit: "dB" },
  { group: "Receiver", id: "rxGainDbi", label: "Rx antenna gain", unit: "dBi" }, { group: "Receiver", id: "nfDb", label: "Noise figure", unit: "dB" },
  { group: "Receiver", id: "interfDbm", label: "In-band interference (total)", unit: "dBm" },
];

export function linkBudgetView(main: HTMLElement): () => void {
  const page = el("div", "page lesson lb");
  main.replaceChildren(page);
  let v: BudgetIn = { ...DEFAULTS };
  const out = new Map<string, HTMLElement>();

  // ---- heading and cards ----
  page.append(t("h1", "", "Wi-Fi link budget: from transmit power to noise floor and SNR"),
    t("p", "lede", "Follow one Wi-Fi signal from the radio to the receiver. Change a number and watch the power shrink by tens of decibels on the way, until it has to stand above the noise. Every power is shown in dBm and in linear units."));
  const cards = el("div", "stats lb-cards"); cards.setAttribute("role", "group"); cards.setAttribute("aria-label", "Summary");
  const card = (id: string, label: string) => { const d = t("div", "stat", label); const b = t("b"), s = t("small"); d.append(b, s); out.set(`${id}-b`, b); out.set(`${id}-s`, s); cards.append(d); return d; };
  card("tx", "Radio power"); card("eirp", "EIRP"); card("rx", "Received signal"); card("noise", "Noise floor"); const snrCard = card("snr", "SNR");
  page.append(cards);

  // ---- controls ----
  const form = el("div", "lb-controls"); form.setAttribute("role", "group"); form.setAttribute("aria-label", "Link parameters");
  const groups = new Map<string, HTMLElement>();
  const field = (group: string, id: string, label: string, input: HTMLElement, valueEl?: HTMLElement) => {
    let g = groups.get(group); if (!g) { g = el("fieldset", "ctl"); g.append(t("legend", "", group)); groups.set(group, g); form.append(g); }
    const lab = t("label", "", label); (lab as HTMLLabelElement).htmlFor = `lb-${id}`; if (valueEl) lab.append(valueEl);
    const box = el("div", "lb-f"); box.append(lab, input); g.append(box);
  };
  const select = (id: string, options: [string, string][], value: string, on: (s: string) => void) => {
    const s = el("select"); s.id = `lb-${id}`; for (const [val, text] of options) s.append(new Option(text, val)); s.value = value;
    s.addEventListener("input", () => { on(s.value); update(); }); return s;
  };
  const fmtVal = (id: Num, x: number) => (id === "interfDbm" && x <= INTERF_OFF ? "off" : `${x} ${SLIDERS.find((s) => s.id === id)!.unit}`);
  const sliders = new Map<Num, HTMLInputElement>();
  const addSlider = (s: (typeof SLIDERS)[number]) => {
    const [lo, hi, st] = LIMITS[s.id], inp = el("input"), val = t("span");
    inp.type = "range"; inp.id = `lb-${s.id}`; inp.min = String(lo); inp.max = String(hi); inp.step = String(st); inp.value = String(v[s.id]);
    inp.addEventListener("input", () => { v = clampInputs({ ...v, [s.id]: Number(inp.value) }); update(); });
    out.set(s.id, val); sliders.set(s.id, inp); field(s.group, s.id, s.label, inp, val);
  };
  for (const s of SLIDERS.filter((x) => x.group === "Transmitter")) addSlider(s);
  field("Path", "band", "Band", select("band", BANDS.map((b) => [String(b.mhz), b.label]), String(v.bandMHz), (x) => (v = clampInputs({ ...v, bandMHz: Number(x) as 5500 }))));
  for (const s of SLIDERS.filter((x) => x.group === "Path")) addSlider(s);
  addSlider(SLIDERS.find((x) => x.id === "rxGainDbi")!);
  field("Receiver", "bw", "Bandwidth", select("bw", BANDWIDTHS.map((b) => [String(b), `${b} MHz`]), String(v.bwMHz), (x) => (v = clampInputs({ ...v, bwMHz: Number(x) as 80 }))));
  addSlider(SLIDERS.find((x) => x.id === "nfDb")!); addSlider(SLIDERS.find((x) => x.id === "interfDbm")!);
  const reset = t("button", "btn", "Reset to defaults"); reset.onclick = () => { v = { ...DEFAULTS }; sync(); update(); };
  page.append(t("h2", "", "Link parameters"), form, reset);

  // ---- spectrum graph ----
  const cv = el("canvas", "lb-cv"); cv.setAttribute("role", "img");
  const hidden = t("p", "lb-sr"); hidden.id = "lb-summary"; cv.setAttribute("aria-describedby", "lb-summary");
  const box = el("div", "lb-graph"); box.append(cv);
  page.append(t("h2", "", "Signal against noise on a spectrum analyser"), box, hidden,
    t("p", "cap", "Levels are power spectral density in dBm per MHz: the received power spread over the channel, against the noise in 1 MHz. The right-hand axis shows the same levels in linear units. The trace jitters like a live analyser; the dashed lines are the exact noise levels."));

  // ---- step table ----
  const tbl = el("table"), tw = t("div", "tbl"); tw.append(tbl);
  page.append(t("h2", "", "Step by step"), tw, t("p", "cap", "Gains and losses show as multipliers on the power. 20 dB of loss divides the power by 100, 3 dB divides it by about 2."));

  // ---- MCS table ----
  const mt = el("table"), mw = t("div", "tbl"); mw.append(mt);
  const mh = mt.insertRow(); for (const h of ["MCS", "Modulation and coding", "Min SNR"]) mh.append(t("th", "", h));
  const mrows = MCS_TABLE.map((r) => { const tr = mt.insertRow(); tr.insertCell().textContent = `MCS ${r.mcs}`; tr.insertCell().textContent = r.name; tr.insertCell().textContent = `${r.snr} dB`; return tr; });
  page.append(t("h2", "", "Which Wi-Fi rate does this SNR support?"), mw,
    t("p", "cap", "Approximate minimum SNR, Wi-Fi 6 style. Real chipsets differ by a few dB, and they also want margin for fading and movement, so treat the highest MCS shown as the best case."));

  // ---- explanatory text ----
  const sec = (title: string, ...paras: string[]) => { const s = el("section", "lb-sec"); s.append(t("h2", "", title), ...paras.map((p) => t("p", "", p))); page.append(s); };
  sec("What EIRP is", "EIRP is the radio power, minus cable loss, plus antenna gain. It is the power an ideal antenna that radiates equally in every direction would need to send to match the peak signal of your real antenna. A 20 dBm (100 mW) radio into a 4 dBi antenna gives 24 dBm, about 251 mW EIRP.",
    "Regulators limit EIRP, not just radio power, and the limits vary by country and band, indoors and outdoors. Check your national regulator (the FCC in the US, the national authority applying ETSI rules in Europe) before you choose a power or an antenna.");
  sec("The noise floor", "Thermal noise is −174 dBm in every hertz at room temperature (290 K). A 20 MHz channel collects 73 dB more, so its floor is −101 dBm; an 80 MHz channel gives −95 dBm. Each doubling of bandwidth adds 3 dB of noise, so going from 20 MHz to 160 MHz costs 9 dB of SNR. The receiver then adds its own noise, the noise figure: with 6 dB, the 80 MHz floor is −89 dBm.");
  sec("Why the numbers look so extreme", "A 100 mW transmitter (20 dBm) against an 80 MHz noise floor of about 1.3 pW (−89 dBm) is 109 dB, roughly 80 billion times smaller. Radios work because the receiver only needs the signal to stand a few dB to a few tens of dB above that floor, and it does not need much absolute power to do it.");
  sec("Limits of this model", "Free-space loss plus a manual allowance for walls and bodies. A flat noise floor. Interference is a single flat power inside the channel. No adjacent-channel leakage, no fading, no multipath and no transmit noise. Real rooms differ; use a site survey for real designs.");

  // ---- external professional tool (loaded only on request, so the offline build makes no network request by itself) ----
  const ext = el("section", "lb-sec lb-ext");
  const extBody = el("div", "lb-ext-body");
  const extLink = el("a"); (extLink as HTMLAnchorElement).href = RFTOOLS_PAGE; extLink.textContent = "RF Link Budget Calculator on rftools.io"; (extLink as HTMLAnchorElement).target = "_blank"; (extLink as HTMLAnchorElement).rel = "noopener";
  const extBtn = t("button", "btn", "Load the calculator here");
  const extNote = t("p", "cap"); extNote.append("External tool, not part of RF Academy: ", extLink, ". It is free, made by rftools.io, and always shows a \u201cPowered by rftools.io\u201d link. Loading it contacts rftools.io, so it needs a connection. This page's own calculator above works offline.");
  extBtn.onclick = () => {
    const probe = themeColours(page, ["trace", "panel"]), bg = (hex6(probe.panel) ?? "ffffff").match(/../g)!.map((x) => parseInt(x, 16)), dark = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) < 128; // follows the site's theme, light or dark
    const fr = el("iframe") as HTMLIFrameElement; fr.src = embedUrl(dark ? "dark" : "light", hex6(probe.trace)); fr.title = "RF Link Budget Calculator (external, rftools.io)"; fr.loading = "lazy"; fr.className = "lb-ext-frame";
    extBody.replaceChildren(fr); extBtn.remove();
  };
  extBody.append(extBtn);
  ext.append(t("h2", "", "Check it against a professional calculator"), t("p", "", "This page keeps the link simple on purpose. If you want receiver sensitivity, fade margin and other line items of a general RF link, a free calculator from rftools.io does the same sum with more inputs. Try the same numbers in both and see where they differ."), extBody, extNote);
  page.append(ext);

  // ---- rendering ----
  function sync() {
    for (const [id, inp] of sliders) inp.value = String(v[id]);
    (form.querySelector("#lb-band") as HTMLSelectElement).value = String(v.bandMHz); (form.querySelector("#lb-bw") as HTMLSelectElement).value = String(v.bwMHz);
  }
  let b = budget(v), p = psd(b, v.bwMHz, v.interfDbm), dirty = true;
  function update() {
    b = budget(v); p = psd(b, v.bwMHz, v.interfDbm); dirty = true;
    for (const s of SLIDERS) out.get(s.id)!.textContent = fmtVal(s.id, v[s.id]);
    const set = (id: string, big: string, small: string) => { out.get(`${id}-b`)!.textContent = big; out.get(`${id}-s`)!.textContent = small; };
    set("tx", fmtDbmLinear(v.txDbm), `${fmtDb(v.txDbm, "dBm")}`); set("eirp", fmtDbmLinear(b.eirp), fmtDb(b.eirp, "dBm"));
    set("rx", fmtDbmLinear(b.rx), fmtDb(b.rx, "dBm")); set("noise", fmtDbmLinear(b.noise), `${fmtDb(b.noise, "dBm")}${b.interferenceOn ? " (with interference)" : ""}`);
    const m = b.mcs < 0 ? "below MCS 0" : `MCS ${b.mcs}, ${MCS_TABLE[b.mcs].name}`;
    set("snr", fmtDb(b.snr), `${fmtRatio(b.snr)} · ${m}`);
    snrCard.className = `stat ${b.mcs < 0 ? "bad" : b.mcs < 4 ? "warn" : "good"}`;
    mrows.forEach((r, n) => { r.classList.toggle("on", n === b.mcs); if (n === b.mcs) r.setAttribute("aria-current", "true"); else r.removeAttribute("aria-current"); });
    // step table
    const steps: [string, string, string, string][] = [
      ["Radio output power", "given", fmtDb(v.txDbm, "dBm"), fmtDbmLinear(v.txDbm)],
      ["Cable loss", "− cable loss", fmtDb(-v.cableDb), fmtMultiplier(-v.cableDb)],
      ["Tx antenna gain", "+ Tx gain", fmtDb(v.txGainDbi, "dBi"), fmtMultiplier(v.txGainDbi)],
      ["EIRP", "radio power − cable loss + Tx gain", fmtDb(b.eirp, "dBm"), fmtDbmLinear(b.eirp)],
      ["Free-space path loss", `20·log10(${v.distM} m) + 20·log10(${v.bandMHz} MHz) − 27.55`, fmtDb(-b.fspl), fmtMultiplier(-b.fspl)],
      ["Walls and body loss", "given", fmtDb(-v.wallsDb), fmtMultiplier(-v.wallsDb)],
      ["Rx antenna gain", "+ Rx gain", fmtDb(v.rxGainDbi, "dBi"), fmtMultiplier(v.rxGainDbi)],
      ["Received signal", "EIRP − FSPL − walls + Rx gain", fmtDb(b.rx, "dBm"), fmtDbmLinear(b.rx)],
      ["Thermal noise", `−174 + 10·log10(${v.bwMHz} MHz in Hz)`, fmtDb(b.thermal, "dBm"), fmtDbmLinear(b.thermal)],
      ["Noise figure", "+ NF", fmtDb(v.nfDb), fmtMultiplier(v.nfDb)],
      ["Receiver noise floor", "thermal + NF", fmtDb(b.noiseFloor, "dBm"), fmtDbmLinear(b.noiseFloor)],
      ...(b.interferenceOn ? [["Interference", "given, total in channel", fmtDb(v.interfDbm, "dBm"), fmtDbmLinear(v.interfDbm)], ["Noise plus interference", "10·log10(10^(N/10) + 10^(I/10))", fmtDb(b.noise, "dBm"), fmtDbmLinear(b.noise)]] as [string, string, string, string][] : []),
      ["SNR", "received signal − noise", fmtDb(b.snr), fmtRatio(b.snr)],
    ];
    tbl.replaceChildren(); const h = tbl.insertRow(); for (const x of ["Step", "Formula", "dB value", "Linear value"]) h.append(t("th", "", x));
    for (const s of steps) { const r = tbl.insertRow(); s.forEach((c, n) => { const td = r.insertCell(); td.textContent = c; if (n >= 2) td.className = "num"; }); if (["EIRP", "Received signal", "Receiver noise floor", "SNR"].includes(s[0])) r.className = "key"; }
    const snrTxt = b.snr <= 1 ? "The signal is buried in noise." : `SNR ${fmtDb(b.snr)}, ${fmtRatio(b.snr)}.`;
    const summary = `Spectrum analyser, ${v.bwMHz} MHz channel. Signal ${p.signal.toFixed(1)} dBm per MHz, noise floor ${p.floorIn.toFixed(1)} dBm per MHz. ${snrTxt} Supports ${m}.`;
    hidden.textContent = summary; cv.setAttribute("aria-label", summary);
  }

  let col: Record<string, string> = {};
  const readColours = () => { col = themeColours(page, ["ink", "mut", "line", "grid", "panel", "trace", "hot", "warn", "bad"]); dirty = true; };
  const dark = matchMedia("(prefers-color-scheme: dark)"); dark.addEventListener("change", readColours);
  const sampleN = 240, jitter = new Float32Array(sampleN * 2); // jitter in dB, redrawn for each frame unless motion is reduced
  const reroll = () => { for (let n = 0; n < jitter.length; n++) jitter[n] = Math.random() * 2 - 1; };

  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight, dpr = devicePixelRatio || 1;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext("2d")!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const narrow = w < 520, L = narrow ? 58 : 60, R = narrow ? 74 : 72, T = 14, B = 44, pw = w - L - R, ph = h - T - B;
    const top = yTop(p), span = 1.8 * v.bwMHz, x0 = -span / 2;
    const X = (f: number) => L + ((f - x0) / span) * pw, Y = (d: number) => T + ((top - d) / (top - Y_MIN)) * ph;
    g.font = `${narrow ? 11 : 12}px system-ui, sans-serif`; g.lineWidth = 1;
    // grid and axes
    g.fillStyle = col.mut; g.strokeStyle = col.grid; g.textBaseline = "middle";
    g.textAlign = "right";
    for (let d = Y_MIN; d <= top; d += 10) { g.beginPath(); g.moveTo(L, Y(d)); g.lineTo(L + pw, Y(d)); g.stroke(); if (d % 20 === 0) g.fillText(String(d), L - 6, Y(d)); }
    g.textAlign = "left";
    for (let d = Math.ceil(Y_MIN / 20) * 20; d <= top; d += 20) g.fillText(fmtMw(dbmToMw(d)).replace(/^1\.00 /, "1 ").replace(/^10\.0 /, "10 "), L + pw + 4, Y(d));
    const tick = v.bwMHz >= 80 ? 20 : v.bwMHz >= 40 ? 10 : 5; g.textAlign = "center"; g.textBaseline = "top";
    for (let f = Math.ceil(x0 / tick) * tick; f <= -x0; f += tick) { g.beginPath(); g.moveTo(X(f), T); g.lineTo(X(f), T + ph); g.stroke(); g.fillText(String(f), X(f), T + ph + 4); }
    g.fillText("Frequency offset from channel centre (MHz)", L + pw / 2, h - 18);
    g.save(); g.translate(10, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = "top"; g.fillText("dBm per MHz", 0, 0); g.restore();
    g.save(); g.translate(w - 10, T + ph / 2); g.rotate(Math.PI / 2); g.textBaseline = "top"; g.fillText("linear, per MHz", 0, 0); g.restore();
    g.strokeStyle = col.line; g.strokeRect(L, T, pw, ph);
    // channel edges
    g.setLineDash([2, 4]); g.beginPath(); for (const e of [-v.bwMHz / 2, v.bwMHz / 2]) { g.moveTo(X(e), T); g.lineTo(X(e), T + ph); } g.stroke();
    // dashed floors
    g.setLineDash([6, 4]); g.lineWidth = 1.5;
    const hline = (d: number, c: string, a = L, z = L + pw) => { g.strokeStyle = c; g.beginPath(); g.moveTo(a, Y(d)); g.lineTo(z, Y(d)); g.stroke(); };
    const thermalPsd = p.noise - v.nfDb;
    hline(thermalPsd, col.mut); hline(p.noise, col.hot);
    if (p.interference !== null) hline(p.interference, col.warn, X(-v.bwMHz / 2), X(v.bwMHz / 2));
    g.setLineDash([]); g.font = `${narrow ? 10 : 11}px system-ui, sans-serif`; g.textAlign = "left"; g.textBaseline = "bottom";
    const tag = (d: number, s: string, c: string, right = false) => { g.fillStyle = c; g.textAlign = right ? "right" : "left"; g.fillText(s, right ? L + pw - 4 : L + 4, Y(d) - 2); };
    tag(thermalPsd, "thermal floor", col.mut); tag(p.noise, "receiver noise floor", col.hot);
    if (p.interference !== null) { g.fillStyle = col.warn; g.textAlign = "center"; g.fillText("interference", X(0), Y(p.interference) - 2); }
    // trace
    g.strokeStyle = col.trace; g.lineWidth = 1.6; g.beginPath();
    for (let n = 0; n < sampleN; n++) {
      const f = x0 + (n / (sampleN - 1)) * span, inside = Math.abs(f) <= v.bwMHz / 2 + 1;
      const d = traceDb(f, v.bwMHz, p) + jitter[n] * (inside ? 0.5 : 1);
      const yy = Math.min(T + ph, Math.max(T, Y(d))); n ? g.lineTo(X(f), yy) : g.moveTo(X(f), yy);
    }
    g.stroke();
    // SNR marker
    const mx = X(v.bwMHz * 0.28), yTopSig = Y(p.signal + 0.4), yFloor = Y(p.floorIn);
    g.fillStyle = col.ink; g.strokeStyle = col.ink; g.lineWidth = 1.5; g.font = `600 ${narrow ? 11 : 13}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    if (b.snr <= 1) { g.fillText("Signal buried in noise", X(0), Math.min(Y(p.floorIn) - 40, T + ph * 0.35)); }
    else {
      g.beginPath(); g.moveTo(mx, yTopSig); g.lineTo(mx, yFloor); g.stroke();
      for (const [yy, s] of [[yTopSig, 1], [yFloor, -1]] as const) { g.beginPath(); g.moveTo(mx - 4, yy + 6 * s); g.lineTo(mx, yy); g.lineTo(mx + 4, yy + 6 * s); g.stroke(); }
      g.textAlign = "left"; g.fillText(`SNR ${b.snr.toFixed(1)} dB (${fmtRatio(b.snr).replace(" : 1", "×")})`, mx + 8, (yTopSig + yFloor) / 2);
    }
  }

  const ro = new ResizeObserver(() => { dirty = true; }); ro.observe(box);
  readColours(); sync(); update(); reroll();
  let acc = 0;
  const stop = loop((dt) => {
    acc += dt;
    if (still.matches) { if (!dirty) return; reroll(); jitter.fill(0); } // reduced motion: steady trace, redrawn only when something changes
    else { if (acc < 0.06) return; reroll(); }
    acc = 0; dirty = false; draw();
  });
  return () => { stop(); ro.disconnect(); dark.removeEventListener("change", readColours); };
}
