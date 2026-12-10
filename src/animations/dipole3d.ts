// A camera in real 3D space around a half-wave dipole fed by coax: the electrons in the copper, the wave guided
// inside the cable, and the radiated wave as surfaces of constant phase spreading outward. three.js (WebGL).
//
// Physics (λ = 1 scene unit; time slowed so one cycle takes PERIOD seconds):
// - Antenna of total length L (default λ/2), arms |y| ≤ h = L/2. Standing current I(y,t) = sin(k(h − |y|))·cos(ωt):
//   zero at the tips; for L = λ/2 this is cos(ky), largest at the feed.
// - Charge from continuity, ∂ρ/∂t = −∂I/∂y: ρ(y,t) = sign(y)·cos(k(h − |y|))·sin(ωt). The tips charge up alternately.
// - Electron displacement along the wire: ξ = ∫v dt with v ∝ −I, so ξ ∝ −sin(k(h − |y|))·sin(ωt). Real displacement
//   at 2.4 GHz is about 10⁻¹⁵ m; here it is magnified to be seen, and the page says so.
// - Cable: TEM wave in the gap, radial E and circular H. Forward wave toward the antenna at v = VF·c plus the wave
//   reflected by the load, Γ = |Γ|e^{jφ}, with d the distance back from the antenna and β = k/VF:
//   V ∝ cos(ωt + βd) + |Γ|cos(ωt − βd + φ),  I ∝ cos(ωt + βd) − |Γ|cos(ωt − βd + φ).
//   The antenna then receives (1 − |Γ|²) of the power, so its current and the radiated field scale by √(1 − |Γ|²).
// - Space: far-field E ∝ F(θ)·cos(ωt − kr)/r along θ, F(θ) = [cos(πL·cosθ) − cos(πL)]/sinθ (L in wavelengths);
//   H along φ, in phase. Crest surfaces are spheres kr − ωt = mπ, drawn with brightness ∝ |F(θ)|/r and colour by the
//   sign of F: the doughnut, and for longer antennas the lobes, are not drawn, they emerge.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { dipolePattern } from "../chain";

export type Focus = "cable" | "antenna" | "space" | "line";
/** Colour palettes: e = electric field (and positive charge), h = magnetic field (and crowded electrons),
 *  n = the opposite half of each electric crest. Each pair differs in lightness too, for colour-blind readers. */
export const PALETTES = {
  ember: { label: "Ember and ice", e: "#ffa24a", h: "#4cc2e8", n: "#7a5a3a" },
  crimson: { label: "Crimson and cyan", e: "#ff4d6d", h: "#38e0ff", n: "#7a3442" },
  gold: { label: "Gold and violet", e: "#ffd166", h: "#a78bfa", n: "#7a6a3a" },
} as const;
export type Palette = keyof typeof PALETTES;
/** An outside simulation driving the scene (switch-on): all values normalised to about ±1. */
export interface Drive {
  /** cycles since switch-on */
  time(): number;
  /** cable at x (scene units, −1.6 at the radio, 0 at the feed): voltage, current, electron displacement */
  cable(x: number): { v: number; i: number; q: number };
  /** antenna at distance u from the feed along an arm: voltage between the arms, current, electron displacement */
  ant(u: number): { v: number; i: number; q: number };
  /** strength of the radiated wave now at distance r, 0 to 1 (it left the antenna r cycles ago) */
  shell(r: number): number;
  /** phase of the steady antenna current, so the crests sit where the current puts them */
  phase: number;
}
const TAU = Math.PI * 2, K = TAU, PERIOD = 3, VF = 0.66, WIRE_R = 0.006, BETA = K / VF;
const CABLE = { r1: 0.012, r2: 0.04 }; // core and shield radii (enlarged to be seen)

export function dipole3d(host: HTMLElement, cols: { e: string; h: string; ink: string; bg: string; mut: string }, opts: { cableLen?: number } = {}) {
  const X0 = -(opts.cableLen ?? 1.6); // where the cable starts (the radio end)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.localClippingEnabled = true;
  host.append(renderer.domElement);
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.005, 60);
  camera.position.set(1.4, 0.7, 1.9);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.minDistance = 0.08; controls.maxDistance = 12;
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(2, 3, 2); scene.add(sun);
  const E = new THREE.Color(cols.e), H = new THREE.Color(cols.h), INK = new THREE.Color(PALETTES.ember.n), MUT = new THREE.Color(cols.mut), WHITE = new THREE.Color(cols.ink);

  // floor grid for depth
  const grid = new THREE.PolarGridHelper(4, 16, 8, 64, MUT, MUT);
  (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.18;
  grid.position.y = -0.9; scene.add(grid);

  // ---- the antenna: two copper arms with a feed gap, tinted by charge ----
  const copper = new THREE.MeshStandardMaterial({ color: 0xc8843f, metalness: 0.8, roughness: 0.35, transparent: true, opacity: 0.35 });
  let L = 0.5, arm = 0.25, iNorm = 1, fMax = 1, f90 = 1; // length in λ, one arm, current and pattern normalisers
  const arms: THREE.Mesh[] = [];
  const armGeo = (s: number) => {
    const g = new THREE.CylinderGeometry(WIRE_R, WIRE_R, arm - 0.01, 16, Math.max(24, Math.round(arm * 160)), true);
    g.translate(0, s * (0.005 + (arm - 0.01) / 2), 0);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  };
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(armGeo(s), copper.clone()); (m.material as THREE.MeshStandardMaterial).vertexColors = true;
    m.userData.s = s; arms.push(m); scene.add(m);
  }
  // electric field between the arms, shown when a simulation drives the scene: arcs from each point on one arm to the
  // matching point on the other (the near field of the charges), coloured by which arm is positive, brighter with the
  // voltage between them. Four planes around the wire.
  const INK2 = new THREE.Color();
  const BG = new THREE.Color(cols.bg), ARC_U = [0.12, 0.26, 0.4, 0.55, 0.7, 0.85], ARC_PH = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2], ARC_N = 20;
  const arcPos = new Float32Array(ARC_U.length * ARC_PH.length * (ARC_N - 1) * 6), arcCol = new Float32Array(arcPos.length);
  const eArcs = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 }));
  eArcs.geometry.setAttribute("position", new THREE.BufferAttribute(arcPos, 3)); eArcs.geometry.setAttribute("color", new THREE.BufferAttribute(arcCol, 3));
  eArcs.visible = false; scene.add(eArcs);
  let arcArm = -1;
  function buildArcs() {
    let o = 0;
    for (const uf of ARC_U) for (const ph of ARC_PH) {
      const u = uf * arm, wd = 0.45 * u + 0.012;
      for (let k = 0; k < ARC_N - 1; k++) for (const kk of [k, k + 1]) {
        const s = 1 - (2 * kk) / (ARC_N - 1), rr = wd * Math.sqrt(Math.max(0, 1 - s * s));
        arcPos.set([rr * Math.cos(ph), u * s, rr * Math.sin(ph)], o); o += 3;
      }
    }
    eArcs.geometry.attributes.position.needsUpdate = true; eArcs.geometry.computeBoundingSphere(); arcArm = arm;
  }
  // computed field lines handed in from outside (switch-on figure): plain segments with a colour per vertex
  let ovPos = new Float32Array(3 * 4096), ovCol = new Float32Array(3 * 4096), overlayOn = false;
  const overlay = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
  overlay.geometry.setAttribute("position", new THREE.BufferAttribute(ovPos, 3)); overlay.geometry.setAttribute("color", new THREE.BufferAttribute(ovCol, 3));
  overlay.geometry.setDrawRange(0, 0); overlay.frustumCulled = false; overlay.renderOrder = 3; scene.add(overlay);
  // magnetic rings around the arms, shown when a simulation drives the scene: brightness follows the current there
  const armRings: THREE.Mesh[] = [];
  for (const s of [1, -1]) for (let k = 0; k < 10; k++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(WIRE_R * 2.4, 0.0012, 6, 32), new THREE.MeshBasicMaterial({ color: H, transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2; ring.userData.u = (k + 0.5) / 10; ring.userData.s = s; ring.visible = false; scene.add(ring); armRings.push(ring);
  }

  // ---- electrons: a cloud inside each arm and in the cable core ----
  const N = 1400, base = new Float32Array(N * 3), where = new Uint8Array(N); // 0 antenna, 1 cable core
  for (let i = 0; i < N; i++) {
    const inCable = i % 3 === 0, a = Math.random() * TAU, rr = Math.sqrt(Math.random());
    if (inCable) { where[i] = 1; base.set([X0 + Math.random() * (-X0 - 0.02), rr * CABLE.r1 * 0.9 * Math.cos(a), rr * CABLE.r1 * 0.9 * Math.sin(a)], i * 3); }
    else { const u = (Math.random() < 0.5 ? 1 : -1) * Math.random(); base.set([rr * WIRE_R * 0.85 * Math.cos(a), u, rr * WIRE_R * 0.85 * Math.sin(a)], i * 3); } // u: signed fraction along an arm
  }
  const epos = new Float32Array(N * 3);
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute("position", new THREE.BufferAttribute(epos, 3));
  const electrons = new THREE.Points(egeo, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.0045, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false }));
  scene.add(electrons);

  // ---- coax cable: copper core, cut-away shield, field in the gap ----
  const len = -X0, coax = new THREE.Group(); scene.add(coax);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r1, CABLE.r1, len, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8843f, metalness: 0.8, roughness: 0.35, transparent: true, opacity: 0.3 }));
  core.rotation.z = Math.PI / 2; core.position.x = X0 / 2; coax.add(core);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r2, CABLE.r2, len, 40, 1, true, 0, Math.PI * 1.35), new THREE.MeshStandardMaterial({ color: 0x8d9aa5, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
  shield.rotation.z = Math.PI / 2; shield.position.x = X0 / 2; coax.add(shield);
  // radial E spokes and H rings in the gap, at stations along the cable
  const ST = 44, SP = 8, spokePos = new Float32Array(ST * SP * 6), spokeCol = new Float32Array(ST * SP * 6);
  const spokes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 }));
  spokes.geometry.setAttribute("position", new THREE.BufferAttribute(spokePos, 3)); spokes.geometry.setAttribute("color", new THREE.BufferAttribute(spokeCol, 3));
  coax.add(spokes);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < ST; i += 2) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry((CABLE.r1 + CABLE.r2) / 2, 0.0016, 6, 40), new THREE.MeshBasicMaterial({ color: H, transparent: true, opacity: 0.5 }));
    ring.rotation.y = Math.PI / 2; ring.position.x = X0 + ((i + 0.5) / ST) * len; ring.userData.x = ring.position.x; coax.add(ring); rings.push(ring);
  }
  // the radio at the far end of the cable, shown when a simulation drives the scene
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.12), new THREE.MeshStandardMaterial({ color: 0x3a4650, metalness: 0.3, roughness: 0.6 }));
  radio.position.set(X0 - 0.06, 0, 0); radio.visible = false; scene.add(radio);
  let drive: Drive | null = null, thick = 1, armK = 1;
  // standing-wave envelope over the cable: the largest voltage each point ever reaches, |1 + Γe^{−j2βd}|
  let gam = 0, gph = 0, feed = 1; // |Γ|, its phase, and √(1 − |Γ|²): the share of field that reaches the antenna
  const EN = 240, envPos = new Float32Array(EN * 3 * 2);
  const env = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: WHITE, transparent: true, opacity: 0.7 }));
  env.geometry.setAttribute("position", new THREE.BufferAttribute(envPos, 3)); coax.add(env);
  const envAt = (d: number) => Math.hypot(1 + gam * Math.cos(gph - 2 * BETA * d), gam * Math.sin(gph - 2 * BETA * d));
  function buildEnvelope() {
    for (let i = 0; i < EN; i++) {
      const x = X0 + (i / (EN - 1)) * len, y = CABLE.r2 + 0.008 + (0.03 * envAt(-x)) / (1 + gam);
      // two line pieces per point: the curve on top, and a short tick down to the shield every few points
      envPos.set([x, y, 0, x, i % 6 === 0 ? CABLE.r2 + 0.004 : y, 0], i * 6);
    }
    env.geometry.attributes.position.needsUpdate = true;
  }
  // join neighbours: rebuild as a strip of segments
  const envIdx: number[] = []; for (let i = 0; i < EN - 1; i++) envIdx.push(2 * i, 2 * i + 2); for (let i = 0; i < EN; i += 6) envIdx.push(2 * i, 2 * i + 1);
  env.geometry.setIndex(envIdx); buildEnvelope();

  // ---- radiated wave: crest spheres, brightness ∝ sinθ / r (the doughnut emerges) ----
  const clipA = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), clipB = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const shellMat = (sign: number) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, clippingPlanes: [clipA, clipB], clipIntersection: true,
    uniforms: { col: { value: sign > 0 ? E : INK }, col2: { value: sign > 0 ? INK : E }, rad: { value: 1 }, amp: { value: 1 }, len: { value: 0.5 }, fmax: { value: 1 }, r0: { value: 0.12 } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){ vP = position; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vD = length(mvPosition.xyz);
      gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 col; uniform vec3 col2; uniform float rad; uniform float amp; uniform float len; uniform float fmax; uniform float r0;
      varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){
        #include <clipping_planes_fragment>
        float r = max(length(vP), 1e-4), c = vP.y / r, s = length(vP.xz) / r;   // cos and sin of theta, theta from the wire
        float F = (cos(3.14159265 * len * c) - cos(3.14159265 * len)) / max(s, 1e-3) / fmax;  // dipole pattern, signed
        float a = amp * abs(F) * min(1.0, 0.7 / rad) * smoothstep(r0, r0 + 0.23, rad);   // field strength: |F(theta)| / r
        float rim = 0.35 + 0.65 * pow(1.0 - abs(dot(vN, vV)), 2.0);              // edges read as a surface
        float near = smoothstep(0.08, 0.7, vD);                                    // surfaces right by the camera step aside
        gl_FragColor = vec4(F >= 0.0 ? col : col2, clamp(a * rim, 0.0, 1.0) * 0.8 * near);
      }`,
  });
  const SH = 10, shells: THREE.Mesh[] = [];
  const sphere = new THREE.SphereGeometry(1, 64, 40);
  for (let m = 0; m < SH; m++) { const s = new THREE.Mesh(sphere, shellMat(m % 2 ? -1 : 1)); s.renderOrder = 2; shells.push(s); scene.add(s); }
  // E, H and travel arrows riding the first bright crest along +x
  const arrow = (c: THREE.Color) => {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 10), m); shaft.position.y = 0.07;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 14), m); head.position.y = 0.16;
    g.add(shaft, head); g.userData.mat = m; scene.add(g); return g;
  };
  const aim = (g: THREE.Group, at: THREE.Vector3, dir: THREE.Vector3) => { g.position.copy(at); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); };
  const aE = arrow(E), aH = arrow(H), aT = arrow(WHITE);

  // labels: HTML tags pinned to points in the scene
  const tagBox = document.createElement("div"); tagBox.className = "d3-tags"; host.append(tagBox);
  const tags: { el: HTMLElement; at: () => THREE.Vector3; on: () => boolean }[] = [];
  const tag = (text: string, cls: string, at: () => THREE.Vector3, on: () => boolean) => { const el = document.createElement("span"); el.className = `d3-tag ${cls}`; el.textContent = text; tagBox.append(el); tags.push({ el, at, on }); };

  // ---- state, camera moves, render loop ----
  let t = 0, show = { electrons: true, cable: true, shells: true, cut: true }, goal: { p: THREE.Vector3; at: THREE.Vector3 } | null = null;
  const FOCUS: Record<Focus, [number[], number[]]> = {
    cable: [[-0.55, 0.12, 0.22], [-0.45, 0, 0]],
    antenna: [[0.35, 0.18, 0.55], [0, 0, 0]],
    space: [[2.6, 1.5, 3.4], [0, 0, 0]],
    line: [[X0 / 2 + 0.06, 0.12, 0.3 - X0 * 1.1], [X0 / 2 + 0.06, -0.08, 0]], // the whole cable, radio to antenna, from the side
  };
  let view: Focus = "antenna";
  function focus(f: Focus) { view = f; const [p, at] = FOCUS[f], k = f === "antenna" ? Math.max(1, L * 2.2) : f === "space" ? Math.max(1, L * 0.9) : 1; goal = { p: new THREE.Vector3(...p).multiplyScalar(k), at: new THREE.Vector3(...at) }; }
  const vAt = (x: number, wt: number) => { const d = -x; return (Math.cos(wt + BETA * d) + gam * Math.cos(wt - BETA * d + gph)) / (1 + gam); };
  function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

  function step(dt: number) {
    t += dt;
    const D = drive, wt = D ? TAU * D.time() : (TAU * t) / PERIOD, cw = Math.cos(wt), sw = Math.sin(wt);
    // seen whole, the cable is a thin thread: draw it thicker (radius only) in that view
    // drawn thicker the further the camera is (driven scenes only), so the fields stay visible from afar
    const camD = camera.position.distanceTo(controls.target), clampN = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
    thick += ((D ? clampN(camD * 2.1, 1, 2.5) : 1) - thick) * 0.08; coax.scale.set(1, thick, thick); radio.scale.setScalar(Math.max(1, thick * 0.8));
    // the antenna wire drawn thicker too when a simulation drives it, so the current can be watched along it
    armK += ((D ? clampN(camD * 3.3, 1.5, 4) : 1) - armK) * 0.08;
    INK2.copy(INK).lerp(H, 0.35); // the negative half of the near field, a little cooler so it reads against the dark for (const m of arms) m.scale.set(armK, 1, armK);
    for (const r of armRings) {
      r.visible = !!D && show.cable; if (!D) continue;
      const u = r.userData.u * arm; r.position.set(0, r.userData.s * u, 0); r.scale.setScalar(armK);
      (r.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.85 * Math.min(1, Math.abs(D.ant(u).i));
    }
    eArcs.visible = !!D && show.cable && !overlayOn; overlay.visible = overlayOn && show.cable;
    if (D && show.cable && !overlayOn) {
      if (arcArm !== arm) buildArcs();
      let o = 0;
      for (const uf of ARC_U) {
        const v = D.ant(uf * arm).v, a = Math.min(1, Math.abs(v)) * 0.7, c = v >= 0 ? E : INK2;
        const r = BG.r + (c.r - BG.r) * a, g = BG.g + (c.g - BG.g) * a, b = BG.b + (c.b - BG.b) * a;
        for (let k = 0; k < ARC_PH.length * (ARC_N - 1) * 2; k++) { arcCol.set([r, g, b], o); o += 3; }
      }
      eArcs.geometry.attributes.color.needsUpdate = true;
    }
    // antenna charge tint: orange where electrons are missing (+), blue where they crowd (−)
    for (const m of arms) {
      const p = m.geometry.attributes.position as THREE.BufferAttribute, c = m.geometry.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), rho = D ? Math.sign(y) * D.ant(Math.abs(y)).v : Math.sign(y) * Math.cos(K * (arm - Math.abs(y))) * sw * feed, col = rho >= 0 ? E : H, a = Math.min(1, Math.abs(rho)); c.setXYZ(i, 0.3 + (col.r - 0.3) * a, 0.3 + (col.g - 0.3) * a, 0.3 + (col.b - 0.3) * a); }
      c.needsUpdate = true; (m.material as THREE.MeshStandardMaterial).opacity = 0.55;
    }
    // electrons: magnified displacement along the conductor
    for (let i = 0; i < N; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      if (where[i] === 0) {
        const y0 = Math.sign(y) * (0.006 + Math.abs(y) * (arm - 0.012)), d = D ? -0.012 * D.ant(Math.abs(y0)).q : (-0.012 * feed * Math.sin(K * (arm - Math.abs(y0))) * sw) / iNorm;
        let ny = y0 + d; if (Math.abs(ny) > arm - 0.003) ny = Math.sign(ny) * (arm - 0.003); if (Math.abs(ny) < 0.006) ny = Math.sign(y0) * 0.006; epos.set([x * armK, ny, z * armK], i * 3);
      } else if (!show.cable) epos.set([0, -50, 0], i * 3); // cable hidden: its electrons go with it
      else if (D) epos.set([x - 0.012 * D.cable(x).q, y * thick, z * thick], i * 3);
      else { const dd = -x, d = (-0.012 * (Math.sin(wt + BETA * dd) - gam * Math.sin(wt - BETA * dd + gph))) / (1 + gam); epos.set([x + d, y, z], i * 3); }
    }
    egeo.attributes.position.needsUpdate = true; electrons.visible = show.electrons;
    // cable: radial E spokes, length and sign follow V(x,t); H rings brighten with the current in phase
    let o = 0;
    for (let i = 0; i < ST; i++) {
      const x = X0 + ((i + 0.5) / ST) * len, v = D ? Math.max(-1, Math.min(1, D.cable(x).v)) : vAt(x, wt), col = v >= 0 ? E : INK;
      for (let j = 0; j < SP; j++) {
        const a = (j / SP) * TAU, cy = Math.cos(a), cz = Math.sin(a), r0 = CABLE.r1 + 0.002, r1 = r0 + (CABLE.r2 - CABLE.r1 - 0.004) * Math.abs(v);
        spokePos.set([x, r0 * cy, r0 * cz, x, r1 * cy, r1 * cz], o * 6); spokeCol.set([col.r, col.g, col.b, col.r, col.g, col.b], o * 6); o++;
      }
    }
    spokes.geometry.attributes.position.needsUpdate = true; spokes.geometry.attributes.color.needsUpdate = true;
    for (const r of rings) { const d = -r.userData.x, cur = D ? Math.min(1, Math.abs(D.cable(r.userData.x).i)) : (Math.cos(wt + BETA * d) - gam * Math.cos(wt - BETA * d + gph)) / (1 + gam); (r.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.75 * Math.abs(cur); }
    coax.visible = show.cable; env.visible = !D && gam > 0.004; radio.visible = !!D && show.cable;
    // crest spheres: kr − ωt = mπ  →  r = (m + ωt/π)/2·λ, sign alternates with m
    const wc = D ? wt - D.phase : wt, shift = ((wc / Math.PI) % 2 + 2) % 2; // crests follow the antenna current
    shells.forEach((s, m) => {
      const r = (m + shift) / 2; s.scale.setScalar(r);
      const mat = s.material as THREE.ShaderMaterial; mat.uniforms.rad.value = r;
      const pos = m % 2 === 0; // cos(kr − ωt) = (−1)^m
      mat.uniforms.col.value = pos ? E : INK; mat.uniforms.col2.value = pos ? INK : E;
      mat.uniforms.len.value = L; mat.uniforms.fmax.value = fMax; mat.uniforms.r0.value = Math.max(0.12, arm * 0.9); // far field only beyond the wire
      mat.uniforms.amp.value = (D ? D.shell(r) : feed) * (view === "cable" ? 0.18 : view === "antenna" ? 0.28 : view === "line" ? 0.2 : 1); // close views: the shells step back
      s.visible = show.shells && r > 0.12 && r < 5;
      mat.clipIntersection = true; mat.clippingPlanes = show.cut ? [clipA, clipB] : [];
    });
    // arrows on the crest nearest 1.2 λ along +x: E along θ (vertical there), H along φ, travel along r
    const rr0 = Math.max(1.2, arm + 0.5), mA = Math.round(2 * rr0 - shift), rA = (mA + shift) / 2, pos = new THREE.Vector3(rA, 0, 0), sgn = (mA % 2 === 0 ? -1 : 1) * Math.sign(f90 || 1); // E = E_θ θ̂, θ̂ = −ŷ on the equator
    // E × H points outward, along the direction of travel
    aim(aE, pos, new THREE.Vector3(0, sgn, 0)); aim(aH, pos, new THREE.Vector3(0, 0, sgn)); aim(aT, pos, new THREE.Vector3(1, 0, 0));
    arrowAt.copy(pos); arrowSign = sgn;
    const strength = Math.abs(f90) * (D ? D.shell(rA) : feed);
    const aOn = show.shells && view !== "cable" && strength > 0.12; // no arrows where the wave is (nearly) zero
    [aE, aH].forEach((a) => a.scale.setScalar(Math.max(0.35, strength)));
    [aE, aH, aT].forEach((a) => (a.visible = aOn));
    if (goal) { camera.position.lerp(goal.p, 0.06); controls.target.lerp(goal.at, 0.06); if (camera.position.distanceTo(goal.p) < 0.003) goal = null; }
    controls.update();
    renderer.render(scene, camera);
    // place the labels
    const w = host.clientWidth, h = host.clientHeight, v = new THREE.Vector3();
    for (const t of tags) {
      const on = t.on(); v.copy(t.at()).project(camera);
      const vis = on && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      t.el.style.display = vis ? "" : "none";
      if (vis) t.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    }
    if (callAt) {
      v.copy(callAt()).project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
      call.style.display = vis ? "" : "none";
      if (vis) { const px = ((v.x + 1) / 2) * w, py = ((1 - v.y) / 2) * h; call.style.transform = `translate(${px}px, ${py}px)`; call.classList.toggle("left", px > w * 0.62); }
    } else call.style.display = "none";
    return { wt, cw };
  }
  controls.addEventListener("start", () => { goal = null; });
  // a pointer bubble pinned to one point in the scene
  const call = document.createElement("div"); call.className = "d3-call"; call.innerHTML = "<i></i><b></b>"; call.style.display = "none"; tagBox.append(call);
  let callAt: (() => THREE.Vector3) | null = null;
  const arrowAt = new THREE.Vector3(1.2, 0, 0); let arrowSign = 1;
  const aShow = () => aE.visible;
  const vec = (x: number, y: number, z: number) => () => new THREE.Vector3(x, y, z);
  tag("Electric field E (between core and shield)", "e", vec(X0 * 0.31, CABLE.r2 + 0.01, 0), () => show.cable && view === "cable");
  tag("Magnetic field H (rings round the core)", "h", vec(X0 * 0.19, -CABLE.r2 - 0.012, 0), () => show.cable && view === "cable");
  tag("Electrons in the core", "", vec(X0 * 0.47, 0, CABLE.r1), () => show.electrons && view === "cable");
  tag("Shield (cut away)", "", vec(X0 * 0.62, CABLE.r2 * 0.7, -CABLE.r2 * 0.7), () => show.cable && view === "cable");
  tag("Antenna: electrons slosh along it", "", () => new THREE.Vector3(0, arm + 0.02, 0), () => view !== "space" && !drive);
  tag("Standing-wave envelope: quiet spots every half wavelength", "", vec(X0 * 0.56, CABLE.r2 + 0.05, 0), () => show.cable && view === "cable" && gam > 0.004);
  tag("Feed point", "", vec(0, -0.03, 0), () => view === "antenna" || (!!drive && view === "cable"));
  tag("Radio", "", vec(X0 - 0.06, 0.07, 0), () => !!drive && show.cable);
  tag("E", "e", () => arrowAt.clone().add(new THREE.Vector3(0, 0.2 * arrowSign, 0)), aShow);
  tag("H", "h", () => arrowAt.clone().add(new THREE.Vector3(0, 0, 0.2 * arrowSign)), aShow);
  tag("travel", "", () => arrowAt.clone().add(new THREE.Vector3(0.22, 0, 0)), aShow);
  tag("Wave crest", "e", () => new THREE.Vector3(0, 1.0, 0.9), () => show.shells && view === "space");
  resize();
  return {
    step, resize, focus,
    set(k: keyof typeof show, v: boolean) { show[k] = v; },
    /** E along the +x ray at distance r (far-field shape, for the graph overlay). */
    /** Let a simulation drive the scene, or null to go back to the steady-state formulas. */
    setDrive(d: Drive | null) { drive = d; },
    /** Draw field lines computed outside: segments (x, y, z pairs) and a sign per segment (+1 bright, −1 dimmer). Null to remove. */
    setOverlay(segs: Float32Array | null, signs?: Int8Array) {
      overlayOn = !!segs; if (!segs) { overlay.geometry.setDrawRange(0, 0); return; }
      const nv = segs.length / 3;
      if (segs.length > ovPos.length) {
        ovPos = new Float32Array(segs.length * 2); ovCol = new Float32Array(segs.length * 2);
        overlay.geometry.setAttribute("position", new THREE.BufferAttribute(ovPos, 3)); overlay.geometry.setAttribute("color", new THREE.BufferAttribute(ovCol, 3));
      }
      ovPos.set(segs);
      for (let v = 0; v < nv; v++) { const sg = signs ? signs[v >> 1] : 1, k = sg > 0 ? 1 : 0.55; ovCol[v * 3] = E.r * k; ovCol[v * 3 + 1] = E.g * k; ovCol[v * 3 + 2] = E.b * k; }
      overlay.geometry.attributes.position.needsUpdate = true; overlay.geometry.attributes.color.needsUpdate = true; overlay.geometry.setDrawRange(0, nv);
    },
    /** Point at something in the scene with a bubble, or null to remove it. */
    setCallout(text: string | null, at?: () => THREE.Vector3) { callAt = text && at ? at : null; call.querySelector("b")!.textContent = text ?? ""; },
    /** Glide the camera to a position, looking at a point (scene units). */
    goTo(p: [number, number, number], at: [number, number, number]) { goal = { p: new THREE.Vector3(...p), at: new THREE.Vector3(...at) }; },
    /** Thickness factors in use (cable, antenna), so pointers can sit on the surface. */
    get scales() { return { cable: thick, arm: armK, x0: X0, arm0: arm }; },
    eAlongRay: (r: number) => feed * f90 * Math.cos(K * r - (TAU * t) / PERIOD) * Math.min(1, 0.35 / Math.max(r, 0.05)),
    /** Total antenna length in wavelengths (0.05 to 2.5): rebuilds the wire and the pattern. */
    setLength(lWl: number) {
      L = Math.min(2.5, Math.max(0.05, lWl)); arm = L / 2;
      iNorm = K * arm < Math.PI / 2 ? Math.sin(K * arm) : 1;
      fMax = 0; for (let i = 1; i < 720; i++) fMax = Math.max(fMax, Math.abs(dipolePattern((i * Math.PI) / 720, L)));
      f90 = dipolePattern(Math.PI / 2, L) / (fMax || 1);
      for (const m of arms) { m.geometry.dispose(); m.geometry = armGeo(m.userData.s); }
      if (view !== "cable") focus(view);
    },
    /** Reflection at the antenna, Γ = gamma·e^{j·phase}: sets the standing wave on the cable and the power that gets through. */
    setLoad(gamma: number, phase: number) { gam = Math.min(1, Math.max(0, gamma)); gph = phase; feed = Math.sqrt(Math.max(0, 1 - gam * gam)); buildEnvelope(); },
    /** The current clock phase ωt, so 2D graphs can follow the 3D scene. */
    phase: () => (TAU * t) / PERIOD,
    setPalette(pl: Palette) {
      const P = PALETTES[pl]; E.set(P.e); H.set(P.h); INK.set(P.n);
      for (const r2 of [...rings, ...armRings]) (r2.material as THREE.MeshBasicMaterial).color.copy(H);
      (aE.userData.mat as THREE.MeshBasicMaterial).color.copy(E); (aH.userData.mat as THREE.MeshBasicMaterial).color.copy(H);
      const box = host.parentElement ?? host; box.style.setProperty("--d3e", P.e); box.style.setProperty("--d3h", P.h);
    },
    destroy() { controls.dispose(); renderer.dispose(); renderer.domElement.remove(); tagBox.remove(); },
  };
}
