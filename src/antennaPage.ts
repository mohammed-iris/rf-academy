// Antennas page: wavelength, current on a dipole, mismatch when the length is wrong, and a 2.4 GHz rubber duck.
import { wavelength } from "./units";

/** Resonant half-wave dipole length in cm (about 5% shorter than free-space half a wavelength). */
export const dipoleCm = (ghz: number) => wavelength(ghz * 1000) * 50 * 0.95;

/** Rough thin-dipole model near resonance (ratio 0.85 to 1.1 of resonant length) on a 50 ohm feed. */
export function mismatch(ratio: number) {
  const r = 72 * ratio * ratio, x = -(1 - ratio) * 900;
  const gamma = Math.hypot(r - 50, x) / Math.hypot(r + 50, x);
  return { gamma, vswr: (1 + gamma) / (1 - gamma), reflected: gamma * gamma, lossDb: -10 * Math.log10(1 - gamma * gamma) };
}

const COAX = `<svg viewBox="0 0 680 300" role="img" aria-label="Coax feeding a half-wave dipole">
<path class="metal" d="M60 138H420V40M60 162H420V260"/><path class="wave" d="M70 150H405"/><path class="swing" style="transform-origin:420px 150px" d="M420 40Q540 150 420 260"/>
<g class="jiggle"><circle cx="420" cy="70" r="4"/><circle cx="420" cy="105" r="4"/><circle cx="420" cy="195" r="4"/><circle cx="420" cy="230" r="4"/></g>
<text x="60" y="120">Radio side</text><text x="230" y="195" text-anchor="middle">Energy moves as a field</text><text x="500" y="48">Tips: current zero,</text><text x="500" y="64">voltage highest</text><text x="500" y="154">Centre: current highest</text><text x="500" y="260">Total length about λ/2</text><text x="230" y="270" text-anchor="middle">Green dots: electrons only jiggle</text></svg>`;

const DUCK = `<svg viewBox="0 0 680 420" role="img" aria-label="Cutaway of a 2.4 GHz sleeve dipole">
<rect class="shell" x="165" y="40" width="70" height="320" rx="30"/><rect x="182" y="360" width="36" height="34" rx="3" fill="#ba7517"/>
<path class="metal thin" d="M194 360V200M206 360V200"/><path class="wave" d="M200 358V202"/><path class="core" d="M200 200V80"/><path class="sleeve" d="M194 200H184V320M206 200H216V320"/>
<path class="swing" style="transform-origin:200px 200px" d="M200 80Q290 200 200 320"/><path class="lead" d="M205 110H330M218 260H330M200 340H330M218 378H330"/>
<text x="340" y="106">Top half: bare coax core, about 3 cm (λ/4)</text><text x="340" y="256">Bottom half: metal sleeve, about 3 cm,</text><text x="340" y="274">joined to the shield at the top only</text><text x="340" y="344">Thin coax inside the sleeve</text><text x="340" y="382">SMA connector to the AP</text><text x="150" y="204" text-anchor="end">Feed point</text><text x="150" y="80" text-anchor="end">Green: current</text></svg>`;

const PAGE = `<h1>Antennas</h1><p class="lede">How energy gets from the cable into the air.</p>
<h2>From coax to dipole</h2>
<p>The antenna's <b>length</b> follows the wavelength, not its mounting height. Electrons do not travel from the radio to the antenna: they move back and forth a tiny amount while the energy travels as an electromagnetic wave between the coax core and shield.</p>
<div class="afig">${COAX}</div>
<h2>Is it a standing wave?</h2>
<ul><li><b>On the antenna: yes.</b> The outgoing wave adds to its reflection from the open ends. Current swings every half cycle, zero at the tips and highest at the centre. Energy keeps leaving as radiation, so it is not a perfectly pure standing wave.</li>
<li><b>In the coax: ideally no.</b> With a matched antenna the wave only travels toward it. A mismatch sends some back, giving a partial standing wave, which VSWR measures.</li></ul>
<h2>What if the length is wrong?</h2>
<div class="grid"><div class="ctl"><label for="len">Length, % of resonant <span id="len-o"></span></label><input id="len" type="range" min="85" max="110" value="100"><small>Short looks capacitive; long looks inductive.</small></div>
<div class="ctl"><label for="band">Band</label><select id="band"><option value="2.44">2.4 GHz</option><option value="5.5">5 GHz</option><option value="6.5">6 GHz</option></select><small id="cm"></small></div></div>
<div class="stats" id="ant-stats"></div>
<div class="cap">Voltage envelope along the coax: flat means a travelling wave only, ripples mean a standing wave.</div>
<div class="afig"><svg viewBox="0 0 680 120" role="img" aria-label="Voltage envelope along the coax"><path id="env" class="env"/></svg></div>
<p class="cap">Approximate thin-dipole model on 50 Ω. At half the proper length most power reflects unless a matching coil is added.</p>
<h2>2.4 GHz rubber duck (sleeve dipole)</h2>
<div class="afig">${DUCK}</div>
<ul><li>At 2.44 GHz the wavelength is about 12.3 cm, so the working part is about 6 cm. The rest is connector, hinge and plastic.</li>
<li>The wave climbs the coax to the middle, then drives the core above and the sleeve below.</li>
<li>Current peaks at the feed point and falls to zero at both ends.</li>
<li>The sleeve also chokes current that would run back down the outside of the cable.</li>
<li>The pattern is a doughnut: strongest to the sides, weak off the tip, about 2 dBi.</li></ul>
<h2>Best practices</h2>
<ul><li>Keep the stick vertical to cover the same floor.</li><li>Longer 5 dBi sticks usually stack elements and flatten the doughnut: more reach sideways, less to floors above and below.</li><li>Use the antenna made for the band, and check VSWR after changing cables or connectors.</li></ul>`;

export function antennaPage(root: HTMLElement) {
  root.innerHTML = PAGE; // fixed text from this file, no user input
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const len = $<HTMLInputElement>("#len"), band = $<HTMLSelectElement>("#band");
  const update = () => {
    const ratio = Number(len.value) / 100, m = mismatch(ratio), ghz = Number(band.value);
    $("#len-o").textContent = `${len.value} %`;
    $("#cm").textContent = `This length: ${(dipoleCm(ghz) * ratio).toFixed(1)} cm end to end.`;
    $("#ant-stats").innerHTML = [["VSWR", `${m.vswr.toFixed(1)} : 1`], ["Power reflected", `${(m.reflected * 100).toFixed(0)} %`], ["Mismatch loss", `${m.lossDb.toFixed(2)} dB`]]
      .map(([k, v]) => `<div class="stat ${m.vswr < 1.8 ? "good" : m.vswr < 3 ? "warn" : "bad"}">${k}<b>${v}</b></div>`).join("");
    let d = "";
    for (let x = 0; x <= 680; x += 4) { const v = Math.sqrt(1 + m.gamma ** 2 + 2 * m.gamma * Math.cos(x / 35)); d += `${x ? "L" : "M"}${x} ${(110 - v * 50).toFixed(1)}`; }
    $("#env").setAttribute("d", d);
  };
  len.oninput = band.oninput = update;
  update();
}
