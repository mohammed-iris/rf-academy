// Home: the whole spectrum on one log ruler, with bands, uses and notebook entries; click a band to zoom.
import { vault } from "../notebook";
import { BANDS, USES, type Use } from "../spectrum-data";
import { el, esc, fmtHz, fmtWave, loop, still } from "./format";

const L = Math.log10, FULL: [number, number] = [L(3e3), L(3e11)];

export function spectrumView(main: HTMLElement, insp: HTMLElement, band?: string): () => void {
  const uses: (Use & { entry?: boolean })[] = [
    ...USES,
    ...vault.entries.filter((e) => Array.isArray(e.meta.range)).map((e) => { const [lo, hi] = e.meta.range as number[]; return { name: e.title, lo, hi, href: `#${e.id}`, entry: true }; }),
  ];
  main.innerHTML = `<div class="page"><h1>The radio spectrum, 3 kHz to 300 GHz</h1>
    <p class="lede">Every entry in the notebook sits somewhere on this ruler. Click a band to zoom in, then a use to open its entry. Waves get shorter to the right: a VLF wave is longer than a city, an EHF wave is shorter than a grain of rice.</p>
    <div class="fig ruler"><svg role="img" aria-label="Log-scale radio spectrum with ITU bands and uses"></svg></div>
    <div class="hint"><span class="readout">Hover anywhere for frequency and wavelength.</span><a class="btn out" href="#spectrum" hidden>Zoom out to the full spectrum</a></div>
    <h2>Bands</h2><div class="cards">${BANDS.map((b) => `<a class="card" href="#band-${b.name.toLowerCase()}"><span class="sw" style="background:${b.colour}"></span><b>${b.name}</b><span class="r">${fmtHz(b.lo)} to ${fmtHz(b.hi)} · ${b.wave}</span><p>${b.about}</p></a>`).join("")}</div>
    <p class="cap">Typical allocations. Band plans and power limits vary by country.</p></div>`;
  const fig = main.querySelector<HTMLElement>(".fig")!, svg = fig.querySelector("svg")!, readout = main.querySelector(".readout")!;
  const sel = BANDS.find((b) => b.name.toLowerCase() === band);
  (main.querySelector(".out") as HTMLElement).hidden = !sel;
  let dom: [number, number] = FULL, from = FULL, to: [number, number] = sel ? [L(sel.lo) - 0.12, L(sel.hi) + 0.12] : FULL, t0 = performance.now(), phase = 0;
  if (still.matches) dom = to;

  const shown = sel ?? BANDS[4];
  const inBand = uses.filter((u) => u.lo < shown.hi && u.hi > shown.lo);
  insp.innerHTML = `<h3>${sel ? "Selected band" : "Band"}</h3><div class="card2"><h4><span class="pill" style="background:${shown.colour}">${shown.name}</span></h4>
    <dl><dt>Range</dt><dd>${fmtHz(shown.lo)} to ${fmtHz(shown.hi)}</dd><dt>Wavelength</dt><dd>${shown.wave}</dd></dl><p>${shown.about}</p></div>
    <h3>Uses in this band</h3><div class="card2 l">${inBand.map((u) => (u.href ? `<a href="${esc(u.href)}">${esc(u.name)}</a>` : `<span class="na">${esc(u.name)}</span>`)).join("")}</div>
    <h3>Notebook</h3><div class="card2"><dl><dt>Entries</dt><dd>${vault.entries.length}</dd><dt>Links between entries</dt><dd>${vault.entries.reduce((n, e) => n + e.links.filter((l) => vault.resolve(l)).length, 0)}</dd></dl></div>`;

  function lanes(X: (f: number) => number) {
    const ends: number[] = [];
    return uses.map((u) => { const a = X(u.lo), w = Math.max(X(u.hi) - a, u.name.length * 7 + 14); let i = 0; while (ends[i] != null && ends[i] > a - 6) i++; ends[i] = a + w; return i; });
  }
  function draw() {
    const W = fig.clientWidth, H = fig.clientHeight, small = W < 560, pad = small ? 14 : 28;
    const X = (f: number) => pad + ((L(f) - dom[0]) / (dom[1] - dom[0])) * (W - 2 * pad);
    const axisY = H - 70, bandY = axisY - 44, waveY = small ? 80 : 96;
    let s = "";
    for (let i = 1; i < 10; i++) s += `<line x1="${(W * i) / 10}" x2="${(W * i) / 10}" y1="0" y2="${H}" stroke="var(--grid)"/>`;
    for (let i = 1; i < 6; i++) s += `<line x1="0" x2="${W}" y1="${(H * i) / 6}" y2="${(H * i) / 6}" stroke="var(--grid)"/>`;
    let p = "", ph = phase;
    for (let x = 0; x <= W; x += 2) {
      const f = 10 ** (dom[0] + ((x - pad) / (W - 2 * pad)) * (dom[1] - dom[0])), k = 0.035 + (0.33 * (L(f) - 3.5)) / 8;
      ph += k * 2; p += `${x ? "L" : "M"}${x},${(waveY + Math.sin(ph) * (small ? 16 : 24) * (0.55 + 0.45 * Math.sin((x / W) * Math.PI))).toFixed(1)}`;
    }
    s += `<path d="${p}" fill="none" stroke="var(--trace)" stroke-width="2" opacity=".9" style="filter:drop-shadow(0 0 6px var(--trace))"/>`;
    for (const b of BANDS) {
      const a = Math.max(X(b.lo), 0), e = Math.min(X(b.hi), W);
      if (e <= 0 || a >= W) continue;
      s += `<a href="#band-${b.name.toLowerCase()}"><rect x="${a}" y="${bandY}" width="${e - a}" height="34" fill="${b.colour}" opacity="${sel && sel !== b ? 0.35 : 0.9}" rx="3"/>${e - a > 34 ? `<text x="${(a + e) / 2}" y="${bandY + 22}" text-anchor="middle" font-size="14" font-weight="600" fill="#0b1418">${b.name}</text>` : ""}</a>`;
    }
    const ln = lanes(X), top = waveY + (small ? 40 : 56), step = small ? 24 : 28, max = Math.floor((bandY - 12 - top) / step);
    uses.forEach((u, i) => {
      if (ln[i] >= max) return;
      const a = X(u.lo), b = Math.max(X(u.hi), a + 4);
      if (b < 0 || a > W) return;
      const y = top + ln[i] * step, c = u.entry ? "var(--hot)" : "var(--ink)";
      const mark = `<line x1="${a}" x2="${a}" y1="${y + 8}" y2="${bandY}" stroke="${c}" opacity=".18"/><rect x="${a}" y="${y}" width="${b - a}" height="8" rx="2" fill="${u.entry ? "none" : "var(--trace)"}" stroke="${c}"${u.entry ? ' stroke-dasharray="4 3"' : ""} opacity=".85"/><text x="${a}" y="${y - 3}" font-size="${small ? 12 : 13}" fill="${c}">${esc(u.name)}</text>`;
      s += u.href ? `<a href="${esc(u.href)}">${mark}</a>` : mark;
    });
    s += `<line x1="0" x2="${W}" y1="${axisY}" y2="${axisY}" stroke="var(--mut)"/>`;
    const span = dom[1] - dom[0], ticks: number[] = [];
    for (let d = Math.ceil(dom[0] - 1e-9) - 1; d <= Math.floor(dom[1] + 1e-9); d++) for (const m of span < 2.5 ? [1, 2, 3, 5] : W > 820 ? [1, 3] : [1]) ticks.push(m * 10 ** d);
    ticks.filter((f) => L(f) >= dom[0] && L(f) <= dom[1] && (span < 2.5 || W > 820 || Math.round(L(f)) % 2 === 0)).forEach((f) => {
      const x = X(f);
      s += `<line x1="${x}" x2="${x}" y1="${axisY}" y2="${axisY + 6}" stroke="var(--mut)"/><text x="${x}" y="${axisY + 22}" font-size="13" text-anchor="middle" fill="var(--ink)">${fmtHz(f)}</text><text x="${x}" y="${axisY + 40}" font-size="12" text-anchor="middle" fill="var(--mut)">${fmtWave(f)}</text>`;
    });
    s += `<text x="${pad}" y="${H - 8}" font-size="12" fill="var(--mut)">frequency / wavelength, log scale</text>`;
    svg.innerHTML = s;
  }
  fig.addEventListener("pointermove", (e) => {
    const r = fig.getBoundingClientRect(), pad = r.width < 560 ? 14 : 28, f = 10 ** (dom[0] + ((e.clientX - r.left - pad) / (r.width - 2 * pad)) * (dom[1] - dom[0]));
    const b = BANDS.find((b) => f >= b.lo && f < b.hi);
    readout.textContent = `${fmtHz(f)} · wavelength ${fmtWave(f)}${b ? ` · ${b.name}` : ""}`;
  });
  const ro = new ResizeObserver(draw); ro.observe(fig);
  const stop = still.matches ? () => {} : loop((dt) => {
    const k = Math.min(1, (performance.now() - t0) / 900), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
    dom = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
    phase -= dt * 3; draw();
  });
  return () => { stop(); ro.disconnect(); };
}
