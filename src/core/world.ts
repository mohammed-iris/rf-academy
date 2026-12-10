// The core scene: one radio → cable → antenna → space world, drawn the same way everywhere, with one legend.
// Chapters, the bench and Atlas entries look at it through "lenses" (camera, layers, time scale).
//
// What is drawn, and from what (all in src/, tested):
// - Antenna current: a half-wave dipole's steady standing wave I(y,t) = sin(k(h − |y|))·cos ωt, and the charge
//   passed Q = ∫I dt. (The switch-on simulation can feed the same history instead.)
// - Electric field E: field lines = contour lines of the flux function ψ from src/fieldlines.ts (retarded, exact
//   for the given current). Arrowheads show the direction; closer lines mean a stronger field.
// - Magnetic field H: B_φ from the same history (retarded Biot–Savart). Loops around the wire; brightness shows the
//   strength, arrowheads the direction (right-hand rule).
// - Power: S = E × H from the two. Arrows show where energy flows now; the violet glow is its average over a cycle.
// - Charge: + and − signs on the wire, from λ = −∂Q/∂y. Electrons: round balls, displaced by −Q (magnified).
// - Cable: matched coax, travelling TEM wave V = cos(ωt − βx), E radial, H around the core, S along the gap.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { FieldLines } from "../fieldlines";

export const COLOURS = { e: "#ff9a3c", h: "#38c8f0", s: "#b77dff", charge: "#e8edf2", electron: "#d9dee4", metal: "#b87d4b" } as const;
export type Lens = "electron" | "antenna" | "space" | "cable" | "chain";
export const LENSES: { id: Lens; label: string; where: string }[] = [
  { id: "electron", label: "Inside the wire", where: "Chapter 1" },
  { id: "antenna", label: "The antenna", where: "Chapters 2–3" },
  { id: "space", label: "The space around", where: "Chapter 3" },
  { id: "cable", label: "The cable", where: "Chapter 4" },
  { id: "chain", label: "Whole chain", where: "Bench" },
];
export interface Layers { e: boolean; h: boolean; s: boolean; glow: boolean; charge: boolean; electrons: boolean; cable: boolean; space: boolean }

const TAU = Math.PI * 2, K = TAU, ARM = 0.25, SPP = 100, DT = 1 / SPP, CABLE = { x0: -0.9, r1: 0.012, r2: 0.04, vf: 0.66 };
const GRID = { rhoMax: 1.2, yMax: 1.0, step: 0.025 };

export function world(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  host.append(renderer.domElement);
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.005, 60);
  camera.position.set(0.5, 0.25, 1.6);
  const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true;
  scene.add(new THREE.AmbientLight(0xffffff, 0.6)); const sun = new THREE.DirectionalLight(0xffffff, 1); sun.position.set(2, 3, 2); scene.add(sun);
  const C = { e: new THREE.Color(COLOURS.e), h: new THREE.Color(COLOURS.h), s: new THREE.Color(COLOURS.s), bg: new THREE.Color(getComputedStyle(host).getPropertyValue("--bg").trim() || "#0b1418") };
  const grid = new THREE.PolarGridHelper(3, 16, 10, 64, 0x2a3a44, 0x2a3a44); (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.35; grid.position.y = -0.7; scene.add(grid);

  // ---- conductors ----
  const metal = new THREE.MeshStandardMaterial({ color: COLOURS.metal, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.4, depthWrite: false }); // see-through, so the electrons inside show
  for (const s of [1, -1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, ARM - 0.008, 18), metal); a.position.y = s * (0.004 + (ARM - 0.008) / 2); scene.add(a); }
  const cable = new THREE.Group(); scene.add(cable);
  const len = -CABLE.x0;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r1, CABLE.r1, len, 16), metal); core.rotation.z = Math.PI / 2; core.position.x = CABLE.x0 / 2; cable.add(core);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r2, CABLE.r2, len, 40, 1, true, 0, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: 0x8d9aa5, metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.35 }));
  shield.rotation.z = Math.PI / 2; shield.position.x = CABLE.x0 / 2; cable.add(shield);

  // ---- sprites: round electrons, + and − signs ----
  const spriteTex = (draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = c.height = 64; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const ballTex = spriteTex((g) => { const gr = g.createRadialGradient(26, 24, 4, 32, 32, 30); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.55, COLOURS.electron); gr.addColorStop(1, "rgba(120,130,140,0)"); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill(); });
  const signTex = (plus: boolean) => spriteTex((g) => { g.strokeStyle = COLOURS.charge; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(14, 32); g.lineTo(50, 32); if (plus) { g.moveTo(32, 14); g.lineTo(32, 50); } g.stroke(); });
  const NE = 420, ebase = new Float32Array(NE * 3), epos = new Float32Array(NE * 3), ekind = new Uint8Array(NE);
  for (let i = 0; i < NE; i++) {
    const a = Math.random() * TAU, r = Math.sqrt(Math.random());
    if (i % 3 === 0) { ekind[i] = 1; ebase.set([CABLE.x0 + Math.random() * len, r * CABLE.r1 * 0.8 * Math.cos(a), r * CABLE.r1 * 0.8 * Math.sin(a)], i * 3); }
    else ebase.set([r * 0.005 * Math.cos(a), (Math.random() < 0.5 ? 1 : -1) * (0.006 + Math.random() * (ARM - 0.012)), r * 0.005 * Math.sin(a)], i * 3);
  }
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute("position", new THREE.BufferAttribute(epos, 3));
  const electrons = new THREE.Points(egeo, new THREE.PointsMaterial({ map: ballTex, size: 0.011, sizeAttenuation: true, transparent: true, depthWrite: false, alphaTest: 0.05 }));
  scene.add(electrons);
  const signs: THREE.Sprite[] = [], plusTex = signTex(true), minusTex = signTex(false);
  for (const s of [1, -1]) for (let k = 0; k < 9; k++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: plusTex, transparent: true, depthWrite: false })); const u = ((k + 0.5) / 9) * ARM;
    sp.position.set(0.016, s * u, 0); sp.scale.setScalar(0.014); sp.userData = { u, s }; scene.add(sp); signs.push(sp);
  }

  // ---- electric field lines (contours of ψ), with arrowheads ----
  const fl = new FieldLines(Array.from({ length: Math.round(ARM / DT) }, (_, j) => (j + 0.5) * DT), DT, DT, GRID, 0.006);
  const eLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: C.e, transparent: true, opacity: 0.9 }));
  eLines.frustumCulled = false; scene.add(eLines);
  const cone = new THREE.ConeGeometry(0.011, 0.03, 10); cone.translate(0, 0.015, 0);
  const NA = 160, eHeads = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: C.e }), NA); eHeads.frustumCulled = false; scene.add(eHeads);
  // ---- magnetic loops ----
  const RINGS: [number, number][] = []; for (const y of [-0.45, -0.25, -0.08, 0.08, 0.25, 0.45]) for (const r of [0.07, 0.16, 0.28, 0.44, 0.64]) RINGS.push([r, y]);
  const hRings = RINGS.map(([r, y]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0022 + r * 0.004, 6, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.h, transparent: true, depthWrite: false })); m.position.y = y; scene.add(m); return m; });
  const hHeads = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: 0xffffff }), RINGS.length); hHeads.frustumCulled = false; scene.add(hHeads);
  // ---- power: arrows now, glow for the average ----
  const SP: [number, number][] = []; for (let j = 4; j < 81; j += 8) for (let i = 4; i < 49; i += 7) SP.push([i, j]);
  const arrow = new THREE.CylinderGeometry(0.004, 0.004, 1, 6); arrow.translate(0, 0.5, 0);
  const sShafts = new THREE.InstancedMesh(arrow, new THREE.MeshBasicMaterial({ color: C.s }), SP.length * 2), sHeads = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: C.s }), SP.length * 2);
  sShafts.frustumCulled = sHeads.frustumCulled = false; scene.add(sShafts, sHeads);
  const avg = new Float32Array(fl.nr * fl.ny), glowData = new Uint8Array(fl.nr * fl.ny * 4);
  const glowTex = new THREE.DataTexture(glowData, fl.nr, fl.ny, THREE.RGBAFormat); glowTex.magFilter = THREE.LinearFilter; glowTex.minFilter = THREE.LinearFilter;
  const glow = new THREE.Group(); scene.add(glow);
  for (const side of [1, -1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(GRID.rhoMax, 2 * GRID.yMax), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.position.set((side * GRID.rhoMax) / 2, 0, -0.001); if (side < 0) m.scale.x = -1; glow.add(m);
  }
  // ---- cable: radial E spokes, H rings, S along the gap ----
  const ST = 30, spokes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: C.e })), spPos = new Float32Array(ST * 8 * 6);
  spokes.geometry.setAttribute("position", new THREE.BufferAttribute(spPos, 3)); cable.add(spokes);
  const NSC = 10, cS = new THREE.InstancedMesh(arrow, new THREE.MeshBasicMaterial({ color: C.s }), NSC), cSh = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: C.s }), NSC);
  cable.add(cS, cSh);
  const cRings = new THREE.InstancedMesh(new THREE.TorusGeometry((CABLE.r1 + CABLE.r2) / 2, 0.0018, 6, 40).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), ST); cable.add(cRings);

  // ---- state ----
  let t = 0, tPushed = -DT, layers: Layers = { e: true, h: true, s: true, glow: true, charge: true, electrons: true, cable: true, space: true };
  let goal: { p: THREE.Vector3; at: THREE.Vector3 } | null = null, lens: Lens = "antenna";
  const levels: number[] = []; const NL = 8;
  const I = (u: number, tt: number) => Math.sin(K * (ARM - u)) * Math.cos(TAU * tt), Q = (u: number, tt: number) => (Math.sin(K * (ARM - u)) * Math.sin(TAU * tt)) / TAU;
  const cellsI = new Float32Array(Math.round(ARM / DT)), cellsQ = new Float32Array(cellsI.length);
  function pushUntil(tt: number) {
    if (tPushed < tt - 4) tPushed = tt - 4; // the history only needs the last few cycles
    while (tPushed + DT <= tt + 1e-9) {
      tPushed += DT;
      for (let j = 0; j < cellsI.length; j++) { const u = (j + 0.5) * DT; cellsI[j] = I(u, tPushed); cellsQ[j] = Q(u, tPushed); }
      fl.push(cellsI, cellsQ, tPushed);
    }
  }
  // reference scales from the steady field, so that brightness and line counts mean the same at every moment
  pushUntil(3); let psiRef = 0, hRef = 0, sRef = 0;
  for (let k = 0; k < 8; k++) {
    fl.compute(3 - k / 16);
    for (let p = 0; p < fl.psi.length; p++) psiRef = Math.max(psiRef, Math.abs(fl.psi[p]) * (p % fl.nr > 6 ? 1 : 0));
    const ri = Math.round(0.28 / GRID.step), rj = Math.round((0 + GRID.yMax) / GRID.step); hRef = Math.max(hRef, Math.abs(fl.field(ri, rj).h));
    const si = Math.round(0.6 / GRID.step), sj = rj, f = fl.field(si, sj); sRef = Math.max(sRef, Math.abs(f.ey * f.h));
  }
  for (let k = 1; k <= NL; k++) levels.push((psiRef * k) / (NL + 1), (-psiRef * k) / (NL + 1));
  tPushed = -DT; fl.reset();

  const FOCUS: Record<Lens, [[number, number, number], [number, number, number]]> = {
    electron: [[0.07, 0.2, 0.1], [0, 0.17, 0]], antenna: [[0.55, 0.22, 1.25], [0, 0, 0]], space: [[1.6, 0.9, 2.6], [0, 0, 0]],
    cable: [[-0.35, 0.12, 0.3], [-0.3, 0, 0]], chain: [[-0.2, 0.7, 2.6], [-0.3, 0, 0]],
  };
  const PRESET: Record<Lens, Partial<Layers>> = {
    electron: { e: false, h: false, s: false, glow: false, charge: true, electrons: true, cable: false, space: false },
    antenna: { e: true, h: true, s: false, glow: false, charge: true, electrons: true, cable: true, space: true },
    space: { e: true, h: false, s: true, glow: true, charge: false, electrons: false, cable: true, space: true },
    cable: { e: true, h: true, s: true, glow: false, charge: false, electrons: true, cable: true, space: false },
    chain: { e: true, h: true, s: true, glow: true, charge: true, electrons: true, cable: true, space: true },
  };
  function setLens(l: Lens) { lens = l; layers = { ...layers, ...PRESET[l] }; const [p, at] = FOCUS[l]; goal = { p: new THREE.Vector3(...p), at: new THREE.Vector3(...at) }; }
  controls.addEventListener("start", () => { goal = null; });
  setLens("antenna");

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const place = (mesh: THREE.InstancedMesh, k: number, pos: THREE.Vector3, dir: THREE.Vector3, scale: number, c?: THREE.Color) => {
    q4.setFromUnitVectors(up, dir.clone().normalize()); s3.setScalar(scale); m4.compose(pos, q4, s3); mesh.setMatrixAt(k, m4); if (c) mesh.setColorAt(k, c);
  };
  const fade = (c: THREE.Color, a: number) => col.copy(C.bg).lerp(c, Math.max(0, Math.min(1, a)));

  function step(dtSec: number, speed = 0.33) {
    t += dtSec * speed; pushUntil(t); fl.compute(t);
    const wt = TAU * t;
    // E lines and arrowheads
    eLines.visible = eHeads.visible = layers.e && layers.space;
    if (layers.e && layers.space) {
      const seg = fl.contours(levels), ns = seg.length / 5, pos = new Float32Array(ns * 12);
      for (let i = 0; i < ns; i++) { const [r0, y0, r1, y1] = [seg[i * 5], seg[i * 5 + 1], seg[i * 5 + 2], seg[i * 5 + 3]]; pos.set([r0, y0, 0, r1, y1, 0, -r0, y0, 0, -r1, y1, 0], i * 12); }
      eLines.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3)); eLines.geometry.setDrawRange(0, ns * 4);
      let k = 0; const every = Math.max(1, Math.floor(ns / (NA / 2)));
      for (let i = 0; i < ns && k < NA - 1; i += every) {
        const rm = (seg[i * 5] + seg[i * 5 + 2]) / 2, ym = (seg[i * 5 + 1] + seg[i * 5 + 3]) / 2;
        if (rm < 0.05) continue;
        const f = fl.field(Math.round(rm / GRID.step), Math.round((ym + GRID.yMax) / GRID.step));
        place(eHeads, k++, v3.set(rm, ym, 0), new THREE.Vector3(f.er, f.ey, 0), 1);
        place(eHeads, k++, v3.set(-rm, ym, 0), new THREE.Vector3(-f.er, f.ey, 0), 1);
      }
      eHeads.count = k; eHeads.instanceMatrix.needsUpdate = true;
    }
    // H loops: brightness ∝ |B|, arrowhead on the front of each loop along φ̂ (right-hand rule about +y)
    const hOn = layers.h && layers.space; hHeads.visible = hOn;
    RINGS.forEach(([r, y], k) => {
      hRings[k].visible = hOn; if (!hOn) return;
      const b = fl.field(Math.round(r / GRID.step), Math.round((y + GRID.yMax) / GRID.step)).h, a = Math.min(1, Math.abs(b) / hRef);
      (hRings[k].material as THREE.MeshBasicMaterial).opacity = 0.06 + 0.9 * a;
      place(hHeads, k, v3.set(0, y, r), new THREE.Vector3(Math.sign(b) || 1, 0, 0), a > 0.08 ? 0.8 : 0.001, fade(C.h, a));
    });
    hHeads.instanceMatrix.needsUpdate = true; if (hHeads.instanceColor) hHeads.instanceColor.needsUpdate = true;
    // power: S = E × H in the plane (S_ρ = −E_y H_φ, S_y = E_ρ H_φ)
    sShafts.visible = sHeads.visible = layers.s && layers.space;
    for (let n = 0, k = 0; n < SP.length; n++) {
      const [i, j] = SP[n], f = fl.field(i, j), sr = -f.ey * f.h, sy = f.er * f.h, mag = Math.hypot(sr, sy), L = Math.min(0.14, (0.1 * mag) / sRef);
      const rho = i * GRID.step, y = -GRID.yMax + j * GRID.step;
      for (const side of [1, -1]) {
        const d = new THREE.Vector3(side * sr, sy, 0);
        if (L < 0.01 || d.lengthSq() === 0) { place(sShafts, k, v3.set(0, -50, 0), up, 0.001); place(sHeads, k++, v3.set(0, -50, 0), up, 0.001); continue; }
        q4.setFromUnitVectors(up, d.clone().normalize()); m4.compose(v3.set(side * rho, y, 0.002), q4, s3.set(1, L, 1)); sShafts.setMatrixAt(k, m4);
        place(sHeads, k++, v3.set(side * rho, y, 0.002).add(d.clone().normalize().multiplyScalar(L)), d, 0.9);
      }
    }
    sShafts.instanceMatrix.needsUpdate = sHeads.instanceMatrix.needsUpdate = true;
    // average power glow: running mean of |S| over about a cycle
    glow.visible = layers.glow && layers.space;
    if (glow.visible) {
      const w = Math.min(1, (dtSec * speed) / 1);
      for (let j = 0; j < fl.ny; j++) for (let i = 0; i < fl.nr; i++) {
        const p = j * fl.nr + i, f = fl.field(i, j); avg[p] += (Math.abs(f.ey * f.h) + Math.abs(f.er * f.h) - avg[p]) * w;
        const edge = Math.min(1, (fl.nr - 1 - i) / 6, j / 6, (fl.ny - 1 - j) / 6); // fade out at the edge of the computed region
        const a = Math.min(1, (avg[p] / sRef) * 0.6) * edge; glowData.set([183, 125, 255, Math.round(a * 170)], p * 4); // brightness ∝ average power
      }
      glowTex.needsUpdate = true;
    }
    // charges and electrons
    for (const sp of signs) {
      const lam = sp.userData.s * Math.cos(K * (ARM - sp.userData.u)) * Math.sin(wt); // λ = −∂Q/∂y
      (sp.material as THREE.SpriteMaterial).map = lam >= 0 ? plusTex : minusTex; (sp.material as THREE.SpriteMaterial).opacity = Math.min(1, Math.abs(lam) * 1.3); sp.visible = layers.charge;
    }
    for (let i = 0; i < NE; i++) {
      const x = ebase[i * 3], y = ebase[i * 3 + 1], z = ebase[i * 3 + 2];
      if (ekind[i]) epos.set([x - 0.02 * Math.sin(wt - (K * x) / CABLE.vf), y, z], i * 3); // the charge passed in a travelling wave
      else { const d = -0.02 * TAU * Q(Math.abs(y), t); epos.set([x, Math.max(-ARM, Math.min(ARM, y + d)), z], i * 3); }
    }
    egeo.attributes.position.needsUpdate = true; electrons.visible = layers.electrons;
    // cable: matched, so a pure travelling wave; E radial, H around the core, in phase
    cable.visible = layers.cable; let o = 0;
    for (let i = 0; i < ST; i++) {
      const x = CABLE.x0 + ((i + 0.5) / ST) * len, v = Math.cos(wt - (K * x) / CABLE.vf), r0 = CABLE.r1 + 0.002, r1 = r0 + (CABLE.r2 - CABLE.r1 - 0.004) * Math.abs(v), sg = Math.sign(v);
      for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, cy = Math.cos(a), cz = Math.sin(a); spPos.set(sg > 0 ? [x, r0 * cy, r0 * cz, x, r1 * cy, r1 * cz] : [x, r1 * cy, r1 * cz, x, r0 * cy, r0 * cz], o); o += 6; }
      m4.compose(v3.set(x, 0, 0), q4.identity(), s3.setScalar(1)); cRings.setMatrixAt(i, m4); cRings.setColorAt(i, fade(C.h, Math.abs(v)));
    }
    // power in the cable flows in the gap between core and shield, toward the antenna: S ∝ V² for a travelling wave
    for (let i = 0; i < NSC; i++) {
      const x = CABLE.x0 + ((i + 0.3) / NSC) * len, v = Math.cos(wt - (K * x) / CABLE.vf), L = 0.06 * v * v, yz = (CABLE.r1 + CABLE.r2) / 2;
      q4.setFromUnitVectors(up, new THREE.Vector3(1, 0, 0)); m4.compose(v3.set(x, yz, 0), q4, s3.set(0.8, Math.max(0.001, L), 0.8)); cS.setMatrixAt(i, m4);
      place(cSh, i, v3.set(x + L, yz, 0), new THREE.Vector3(1, 0, 0), L > 0.005 ? 0.6 : 0.001);
    }
    cS.instanceMatrix.needsUpdate = cSh.instanceMatrix.needsUpdate = true; cS.visible = cSh.visible = layers.s;
    spokes.geometry.attributes.position.needsUpdate = true; cRings.instanceMatrix.needsUpdate = true; if (cRings.instanceColor) cRings.instanceColor.needsUpdate = true;
    spokes.visible = layers.e; cRings.visible = layers.h;
    if (goal) { camera.position.lerp(goal.p, 0.06); controls.target.lerp(goal.at, 0.06); if (camera.position.distanceTo(goal.p) < 0.002) goal = null; }
    controls.update(); renderer.render(scene, camera);
  }
  function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize();
  return {
    step, resize, setLens,
    get lens() { return lens; }, get layers() { return layers; },
    setLayer(k: keyof Layers, v: boolean) { layers[k] = v; },
    destroy() { controls.dispose(); renderer.dispose(); renderer.domElement.remove(); },
  };
}

/** The one legend, used by every figure that shows the core scene. */
export function legendHTML() {
  const row = (c: string, name: string, how: string) => `<div class="cw-leg-row"><i style="background:${c}"></i><b>${name}</b><span>${how}</span></div>`;
  return `<div class="cw-legend">${row(COLOURS.e, "Electric field E", "lines show direction (arrowheads); closer lines = stronger")}${row(COLOURS.h, "Magnetic field H", "loops around the wire; brighter = stronger; arrow by the right-hand rule")}${row(COLOURS.s, "Power S = E × H", "arrows: where energy flows now · glow: average over a cycle")}${row(COLOURS.charge, "Charge", "+ and − on the wire, more opaque = more charge")}${row(COLOURS.electron, "Electrons", "balls in the metal; motion magnified")}</div>`;
}
