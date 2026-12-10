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
import { dipolePattern } from "../chain";

export const COLOURS = { e: "#ff9a3c", h: "#38c8f0", s: "#b77dff", charge: "#e8edf2", electron: "#d9dee4", metal: "#b87d4b" } as const;
export type Lens = "electron" | "antenna" | "space" | "cable" | "chain" | "line";
/**
 * What drives the scene. All values are normalised so the settled current at the feed has amplitude 1, and the wave
 * the radio sends into the cable has amplitude 1 (so the cable voltage swings up to 2 with a full reflection).
 * - sample(t, I, Q): current and charge passed in each arm cell at time t (analytic drivers). Drivers without it
 *   (a simulation) push their history with world.feed() as they step.
 * - cable(x, t): voltage, current and charge passed at x along the cable (x from −length at the radio to 0 at the feed).
 * - ant(u, t): current and charge passed at distance u from the feed along an arm.
 */
export interface Driver {
  dt: number; cells: number;
  sample?: (t: number, I: Float32Array, Q: Float32Array) => void;
  cable: (x: number, t: number) => { v: number; i: number; q: number };
  ant: (u: number, t: number) => { i: number; q: number };
}
/** The settled half-wave dipole on a cable that ends in reflection Γ = gamma·e^{j·phase} (0: matched). */
export function steadyDriver(gamma = 0, phase = 0, dt = 1 / 100, vf = 0.66, arm = 0.25): Driver {
  // for other lengths the current I = sin(k(h − |y|))·cos ωt is scaled so its largest value along the arm is 1
  const cells = Math.round(arm / dt), feed = Math.sqrt(Math.max(0, 1 - gamma * gamma)), beta = K / vf, norm = K * arm < Math.PI / 2 ? Math.sin(K * arm) : 1;
  const I = (u: number, t: number) => (feed * Math.sin(K * (arm - u)) * Math.cos(TAU * t)) / norm, Q = (u: number, t: number) => (feed * Math.sin(K * (arm - u)) * Math.sin(TAU * t)) / TAU / norm;
  return {
    dt, cells,
    sample(t, Ia, Qa) { for (let j = 0; j < cells; j++) { const u = (j + 0.5) * dt; Ia[j] = I(u, t); Qa[j] = Q(u, t); } },
    cable(x, t) { const d = -x, w = TAU * t; return { v: Math.cos(w + beta * d) + gamma * Math.cos(w - beta * d + phase), i: Math.cos(w + beta * d) - gamma * Math.cos(w - beta * d + phase), q: (Math.sin(w + beta * d) - gamma * Math.sin(w - beta * d + phase)) / TAU }; },
    ant: (u, t) => ({ i: I(u, t), q: Q(u, t) }),
  };
}
export const LENSES: { id: Lens; label: string; where: string }[] = [
  { id: "line", label: "Radio to antenna", where: "Chapter 4" },
  { id: "electron", label: "Inside the wire", where: "Chapter 1" },
  { id: "antenna", label: "The antenna", where: "Chapters 2–3" },
  { id: "space", label: "The space around", where: "Chapter 3" },
  { id: "cable", label: "The cable", where: "Chapter 4" },
  { id: "chain", label: "Whole chain", where: "Bench" },
];
export interface Layers { e: boolean; h: boolean; s: boolean; glow: boolean; charge: boolean; electrons: boolean; cable: boolean; space: boolean; pattern: boolean; patternMesh: boolean; eShell: boolean }

const TAU = Math.PI * 2, K = TAU, CABLE = { r1: 0.012, r2: 0.04 };

export function world(host: HTMLElement, opts: { driver?: Driver; cableLen?: number; vf?: number; maxArm?: number } = {}) {
  let driver = opts.driver ?? steadyDriver(), arm = driver.cells * driver.dt;
  const big = (opts.maxArm ?? 0.25) > 0.4, GRID = { rhoMax: big ? 1.5 : 1.2, yMax: Math.max(1, (opts.maxArm ?? 0.25) + 0.35), step: big ? 0.035 : 0.025 };
  const DT = driver.dt, X0 = -(opts.cableLen ?? 0.9), VF = opts.vf ?? 0.66;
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
  const armGeo = () => new THREE.CylinderGeometry(0.006, 0.006, arm - 0.008, 18);
  const arms = [1, -1].map((s) => { const a = new THREE.Mesh(armGeo(), metal); a.position.y = s * (0.004 + (arm - 0.008) / 2); a.userData.s = s; scene.add(a); return a; });
  const cable = new THREE.Group(); scene.add(cable);
  const len = -X0;
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.12), new THREE.MeshStandardMaterial({ color: 0x3a4650, metalness: 0.3, roughness: 0.6 }));
  radio.position.set(X0 - 0.06, 0, 0); cable.add(radio);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r1, CABLE.r1, len, 16), metal); core.rotation.z = Math.PI / 2; core.position.x = X0 / 2; cable.add(core);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r2, CABLE.r2, len, 40, 1, true, 0, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: 0x8d9aa5, metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.35 }));
  shield.rotation.z = Math.PI / 2; shield.position.x = X0 / 2; cable.add(shield);

  // ---- sprites: round electrons, + and − signs ----
  const spriteTex = (draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = c.height = 64; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const ballTex = spriteTex((g) => { const gr = g.createRadialGradient(26, 24, 4, 32, 32, 30); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.55, COLOURS.electron); gr.addColorStop(1, "rgba(120,130,140,0)"); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill(); });
  const signTex = (plus: boolean) => spriteTex((g) => { g.strokeStyle = COLOURS.charge; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(14, 32); g.lineTo(50, 32); if (plus) { g.moveTo(32, 14); g.lineTo(32, 50); } g.stroke(); });
  const NE = 420, ebase = new Float32Array(NE * 3), epos = new Float32Array(NE * 3), ekind = new Uint8Array(NE);
  for (let i = 0; i < NE; i++) {
    const a = Math.random() * TAU, r = Math.sqrt(Math.random());
    if (i % 3 === 0) { ekind[i] = 1; ebase.set([X0 + Math.random() * len, r * CABLE.r1 * 0.8 * Math.cos(a), r * CABLE.r1 * 0.8 * Math.sin(a)], i * 3); }
    else ebase.set([r * 0.005 * Math.cos(a), (Math.random() < 0.5 ? 1 : -1) * Math.random(), r * 0.005 * Math.sin(a)], i * 3); // y: signed fraction of an arm
  }
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute("position", new THREE.BufferAttribute(epos, 3));
  const electrons = new THREE.Points(egeo, new THREE.PointsMaterial({ map: ballTex, size: 0.011, sizeAttenuation: true, transparent: true, depthWrite: false, alphaTest: 0.05 }));
  scene.add(electrons);
  const signs: THREE.Sprite[] = [], plusTex = signTex(true), minusTex = signTex(false);
  for (const s of [1, -1]) for (let k = 0; k < 9; k++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: plusTex, transparent: true, depthWrite: false })); const u = (k + 0.5) / 9; // fraction of the arm
    sp.scale.setScalar(0.014); sp.userData = { u, s }; scene.add(sp); signs.push(sp);
  }

  // ---- electric field lines (contours of ψ), with arrowheads ----
  const makeFl = (cells: number) => new FieldLines(Array.from({ length: cells }, (_, j) => (j + 0.5) * DT), DT, DT, GRID, 0.006);
  let fl = makeFl(Math.round(0.25 / DT)); // first the half-wave reference, for the scales below
  const eLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: C.e, transparent: true, opacity: 0.9 }));
  eLines.frustumCulled = false; scene.add(eLines);
  // E shells: the field is the same all round the wire, so each E line lies on a surface of revolution (constant flux ψ).
  // Sweeping each line half a turn behind the slice shows those surfaces; brighter orange where E is stronger.
  const SH = 12; // steps in the half turn
  const shellMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  const shell = new THREE.Mesh(new THREE.BufferGeometry(), shellMat); shell.frustumCulled = false; shell.visible = false; scene.add(shell);
  let shellCap = 0, shPos = new Float32Array(0), shNor = new Float32Array(0), shCol = new Float32Array(0);
  function shellAlloc(n: number) {
    if (n <= shellCap) return; shellCap = Math.ceil(n * 1.5); const nv = shellCap * 2 * (SH + 1);
    shPos = new Float32Array(nv * 3); shNor = new Float32Array(nv * 3); shCol = new Float32Array(nv * 3);
    const idx = new Uint32Array(shellCap * SH * 6);
    for (let g = 0, w = 0; g < shellCap; g++) { const b = g * 2 * (SH + 1); for (let m = 0; m < SH; m++) { const a0 = b + m * 2, a1 = a0 + 2; idx.set([a0, a0 + 1, a1, a1, a0 + 1, a1 + 1], w); w += 6; } }
    const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setAttribute("position", new THREE.BufferAttribute(shPos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(shNor, 3)); geo.setAttribute("color", new THREE.BufferAttribute(shCol, 3));
    shell.geometry.dispose(); shell.geometry = geo;
  }
  const eCol = new THREE.Color(C.e), eDim = new THREE.Color(C.e).multiplyScalar(0.25);
  const cone = new THREE.ConeGeometry(0.011, 0.03, 10); cone.translate(0, 0.015, 0);
  // anchor points for E arrowheads, as fractions of the grid width and of the height around the antenna
  const ANCH: [number, number][] = []; for (const r of [0.2, 0.5, 0.82]) for (const y of [-0.75, 0, 0.75]) ANCH.push([r, y]);
  const aState = ANCH.map(() => ({ r: 0, y: 0, vis: 0 }));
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

  // ---- radiation pattern: far-field |E(θ)| of the wire (src/chain.ts dipolePattern), as a surface of revolution ----
  // a see-through violet skin with a light mesh on it: the textbook doughnut (dipole) or half doughnut (monopole)
  const patMat = new THREE.MeshBasicMaterial({ color: C.s, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  // the mesh: lines of latitude every 5° and longitude every 10°, no triangle diagonals, so it reads like a globe
  const patWire = new THREE.LineBasicMaterial({ color: C.s, transparent: true, opacity: 0.5, depthWrite: false });
  const patSkin = new THREE.Mesh(new THREE.BufferGeometry(), patMat), patMesh = new THREE.LineSegments(new THREE.BufferGeometry(), patWire);
  patSkin.visible = patMesh.visible = false; scene.add(patSkin, patMesh);
  // ---- ground: a monopole over a conducting plane has the field of a dipole twice as tall, above the plane only ----
  const groundDisc = new THREE.Mesh(new THREE.CircleGeometry(GRID.rhoMax * 1.1, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8d9aa5, metalness: 0.5, roughness: 0.6, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  groundDisc.visible = false; scene.add(groundDisc);
  const above = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  let ground = false;
  // ---- state ----
  let t = 0, tPushed = -1e9, layers: Layers = { e: true, h: true, s: true, glow: true, charge: true, electrons: true, cable: true, space: true, pattern: false, patternMesh: false, eShell: false };
  let goal: { p: THREE.Vector3; at: THREE.Vector3 } | null = null, lens: Lens = "antenna";
  const levels: number[] = []; const NL = 8;
  let cellsI = new Float32Array(Math.round(0.25 / DT)), cellsQ = new Float32Array(cellsI.length);
  function pushUntil(tt: number, d: Driver = driver) {
    if (!d.sample) return; // a simulation feeds its own history
    if (tPushed < tt - 4) tPushed = tt - 4; // the history only needs the last few cycles
    while (tPushed + DT <= tt + 1e-9) { tPushed += DT; d.sample(tPushed, cellsI, cellsQ); fl.push(cellsI, cellsQ, tPushed); }
  }
  // reference scales from the settled, matched field, so that brightness and line counts mean the same everywhere
  const refD = steadyDriver(0, 0, DT, VF); pushUntil(3, refD); let psiRef = 0, hRef = 0, sRef = 0, eRef = 0;
  for (let k = 0; k < 8; k++) {
    fl.compute(3 - k / 16);
    for (let p = 0; p < fl.psi.length; p++) psiRef = Math.max(psiRef, Math.abs(fl.psi[p]) * (p % fl.nr > 6 ? 1 : 0));
    const ri = Math.round(0.28 / GRID.step), rj = Math.round((0 + GRID.yMax) / GRID.step); hRef = Math.max(hRef, Math.abs(fl.field(ri, rj).h));
    const si = Math.round(0.6 / GRID.step), sj = rj, f = fl.field(si, sj); sRef = Math.max(sRef, Math.abs(f.ey * f.h)); eRef = Math.max(eRef, Math.hypot(f.er, f.ey));
  }
  for (let k = 1; k <= NL; k++) levels.push((psiRef * k) / (NL + 1), (-psiRef * k) / (NL + 1));
  tPushed = -1e9; fl.reset();
  if (driver.cells !== cellsI.length) { fl = makeFl(driver.cells); cellsI = new Float32Array(driver.cells); cellsQ = new Float32Array(driver.cells); }

  const FOCUS: Record<Lens, [[number, number, number], [number, number, number]]> = {
    electron: [[0.07, 0.2, 0.1], [0, 0.17, 0]], antenna: [[0.55, 0.22, 1.25], [0, 0, 0]], space: [[1.6, 0.9, 2.6], [0, 0, 0]],
    cable: [[-0.35, 0.12, 0.3], [-0.3, 0, 0]], chain: [[-0.2, 0.7, 2.6], [-0.3, 0, 0]],
    line: [[X0 / 2 + 0.06, 0.12, 0.3 - X0 * 1.1], [X0 / 2 + 0.06, -0.06, 0]],
  };
  const PRESET: Record<Lens, Partial<Layers>> = {
    electron: { e: false, h: false, s: false, glow: false, charge: true, electrons: true, cable: false, space: false },
    antenna: { e: true, h: true, s: false, glow: false, charge: true, electrons: true, cable: true, space: true },
    space: { e: true, h: false, s: true, glow: true, charge: false, electrons: false, cable: true, space: true },
    cable: { e: true, h: true, s: true, glow: false, charge: false, electrons: true, cable: true, space: false },
    chain: { e: true, h: true, s: true, glow: true, charge: true, electrons: true, cable: true, space: true },
    line: { e: true, h: true, s: true, glow: false, charge: true, electrons: true, cable: true, space: true },
  };
  function setLens(l: Lens) { lens = l; layers = { ...layers, ...PRESET[l] }; const [p, at] = FOCUS[l], k = l === "antenna" || l === "space" ? Math.max(1, arm * 3.4) : 1; goal = { p: new THREE.Vector3(...p).multiplyScalar(k), at: new THREE.Vector3(...at) }; }
  controls.addEventListener("start", () => { goal = null; });
  setLens("antenna");

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const place = (mesh: THREE.InstancedMesh, k: number, pos: THREE.Vector3, dir: THREE.Vector3, scale: number, c?: THREE.Color) => {
    q4.setFromUnitVectors(up, dir.clone().normalize()); s3.setScalar(scale); m4.compose(pos, q4, s3); mesh.setMatrixAt(k, m4); if (c) mesh.setColorAt(k, c);
  };
  const fade = (c: THREE.Color, a: number) => col.copy(c).multiplyScalar(0.3 + 0.7 * Math.max(0, Math.min(1, a))); // dimmer, never black

  let hs = 1, lastGlow = 0, thick = 1, armK = 1, callAt: (() => THREE.Vector3) | null = null;
  const call = document.createElement("div"); call.className = "d3-call"; call.innerHTML = "<i></i><b></b>"; call.style.display = "none";
  const tagBox = document.createElement("div"); tagBox.className = "d3-tags"; tagBox.append(call); host.append(tagBox);
  function step(dtSec: number, speed = 0.33) { t += dtSec * speed; render(t); }
  /** Draw the scene at time t (cycles since the start). */
  function render(tNow: number) {
    t = tNow; pushUntil(t); fl.compute(Math.max(0, t));
    // drawn thicker the further the camera is, so cable and wire fields stay visible from afar (radius only)
    const camD = camera.position.distanceTo(controls.target), cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
    thick += (cl(camD * 2.1, 1, 2.5) - thick) * 0.08; armK += (cl(camD * 3.3, 1, 4) - armK) * 0.08;
    cable.scale.set(1, thick, thick); for (const a of arms) a.scale.set(armK, 1, armK);
    hs = cl(camD / 1.4, 0.22, 1.4); // arrowheads keep about the same size on screen however close the camera is
    // E lines and arrowheads
    eLines.visible = eHeads.visible = layers.e && layers.space; shell.visible = layers.eShell && layers.space;
    const segAll = (layers.e || layers.eShell) && layers.space ? fl.contours(levels) : [];
    if (shell.visible) {
      const seg = segAll, ns = seg.length / 5; shellAlloc(ns); let g = 0; const c = new THREE.Color();
      for (let i = 0; i < ns; i++) {
        const r0 = seg[i * 5], y0 = seg[i * 5 + 1], r1 = seg[i * 5 + 2], y1 = seg[i * 5 + 3];
        if ((ground && (y0 < 0 || y1 < 0)) || Math.floor(seg[i * 5 + 4] / 2) % 3) continue; // every third E line gets a shell, so they don't stack into a wall
        const f = fl.field(Math.round((r0 + r1) / 2 / GRID.step), Math.round(((y0 + y1) / 2 + GRID.yMax) / GRID.step));
        c.copy(eDim).lerp(eCol, cl(Math.sqrt(Math.hypot(f.er, f.ey) / (eRef || 1)), 0, 1));
        const dr = r1 - r0, dy = y1 - y0, b = g * 2 * (SH + 1);
        for (let m = 0; m <= SH; m++) {
          const ph = Math.PI + (m / SH) * Math.PI, cp = Math.cos(ph), sp = Math.sin(ph), v = (b + m * 2) * 3; // φ from π to 2π: the half behind the slice (z < 0)
          // normal = tangent along the line × direction round the axis
          const nx = -dy * cp, ny = dr, nz = -dy * sp, nl = Math.hypot(nx, ny, nz) || 1;
          shPos.set([r0 * cp, y0, r0 * sp, r1 * cp, y1, r1 * sp], v);
          shNor.set([nx / nl, ny / nl, nz / nl, nx / nl, ny / nl, nz / nl], v);
          shCol.set([c.r, c.g, c.b, c.r, c.g, c.b], v);
        }
        g++;
      }
      const geo = shell.geometry; (["position", "normal", "color"] as const).forEach((k) => (geo.getAttribute(k).needsUpdate = true)); geo.setDrawRange(0, g * SH * 6);
    }
    if (layers.e && layers.space) {
      const seg = segAll, ns = seg.length / 5, pos = new Float32Array(ns * 12);
      let o = 0;
      for (let i = 0; i < ns; i++) { const [r0, y0, r1, y1] = [seg[i * 5], seg[i * 5 + 1], seg[i * 5 + 2], seg[i * 5 + 3]]; if (ground && (y0 < 0 || y1 < 0)) continue; pos.set([r0, y0, 0, r1, y1, 0, -r0, y0, 0, -r1, y1, 0], o); o += 12; }
      eLines.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3)); eLines.geometry.setDrawRange(0, o / 3);
      // Arrowheads: a few fixed anchor points, each showing the arrow of the nearest field line. Each one glides to
      // its new place and fades in or out rather than jumping, so about 18 arrows move smoothly with the lines.
      const span = Math.max(arm, 0.25);
      for (let a = 0; a < ANCH.length; a++) {
        const ar = ANCH[a][0] * GRID.rhoMax, ay = ANCH[a][1] * Math.min(GRID.yMax - 0.1, span + 0.3);
        let best = -1, bd = 0.15 * 0.15;
        if (!(ground && ay < 0)) for (let i = 0; i < ns; i++) {
          const rm = (seg[i * 5] + seg[i * 5 + 2]) / 2, ym = (seg[i * 5 + 1] + seg[i * 5 + 3]) / 2, d = (rm - ar) ** 2 + (ym - ay) ** 2;
          if (d < bd && rm > 0.05 && !(ground && ym < 0)) { bd = d; best = i; }
        }
        const st = aState[a];
        if (best >= 0) {
          const rm = (seg[best * 5] + seg[best * 5 + 2]) / 2, ym = (seg[best * 5 + 1] + seg[best * 5 + 3]) / 2;
          if (st.vis < 0.05 || Math.hypot(rm - st.r, ym - st.y) > 0.12) { st.r = rm; st.y = ym; } // a new line: start there
          else { st.r += (rm - st.r) * 0.25; st.y += (ym - st.y) * 0.25; }
          st.vis += (1 - st.vis) * 0.15;
        } else st.vis *= 0.85;
        const f = fl.field(Math.round(st.r / GRID.step), Math.round((st.y + GRID.yMax) / GRID.step)), sc = st.vis > 0.03 ? hs * st.vis : 0.0001;
        place(eHeads, 2 * a, v3.set(st.r, st.y, 0), new THREE.Vector3(f.er, f.ey || 1e-9, 0), sc);
        place(eHeads, 2 * a + 1, v3.set(-st.r, st.y, 0), new THREE.Vector3(-f.er, f.ey || 1e-9, 0), sc);
      }
      const k = ANCH.length * 2;
      eHeads.count = k; eHeads.instanceMatrix.needsUpdate = true;
    }
    // H loops: brightness ∝ |B|, arrowhead on the front of each loop along φ̂ (right-hand rule about +y)
    const hOn = layers.h && layers.space; hHeads.visible = hOn;
    RINGS.forEach(([r, y], k) => {
      hRings[k].visible = hOn && !(ground && y < 0); if (!hRings[k].visible) { place(hHeads, k, v3.set(0, -50, 0), up, 0.001); return; }
      const b = fl.field(Math.round(r / GRID.step), Math.round((y + GRID.yMax) / GRID.step)).h, a = Math.min(1, Math.abs(b) / hRef);
      (hRings[k].material as THREE.MeshBasicMaterial).opacity = 0.9 * a;
      place(hHeads, k, v3.set(0, y, r), new THREE.Vector3(Math.sign(b) || 1, 0, 0), a > 0.08 ? 0.8 * hs : 0.001, fade(C.h, a));
    });
    hHeads.instanceMatrix.needsUpdate = true; if (hHeads.instanceColor) hHeads.instanceColor.needsUpdate = true;
    // power: S = E × H in the plane (S_ρ = −E_y H_φ, S_y = E_ρ H_φ)
    sShafts.visible = sHeads.visible = layers.s && layers.space;
    for (let n = 0, k = 0; n < SP.length; n++) {
      const [i, j] = SP[n], f = fl.field(i, j), sr = -f.ey * f.h, sy = f.er * f.h, mag = Math.hypot(sr, sy), L = Math.min(0.14, (0.1 * mag) / sRef);
      const rho = i * GRID.step, y = -GRID.yMax + j * GRID.step;
      for (const side of [1, -1]) {
        const d = new THREE.Vector3(side * sr, sy, 0);
        if (L < 0.01 || d.lengthSq() === 0 || (ground && y < 0)) { place(sShafts, k, v3.set(0, -50, 0), up, 0.001); place(sHeads, k++, v3.set(0, -50, 0), up, 0.001); continue; }
        q4.setFromUnitVectors(up, d.clone().normalize()); m4.compose(v3.set(side * rho, y, 0.002), q4, s3.set(hs, L, hs)); sShafts.setMatrixAt(k, m4);
        place(sHeads, k++, v3.set(side * rho, y, 0.002).add(d.clone().normalize().multiplyScalar(L)), d, 0.9 * hs);
      }
    }
    sShafts.instanceMatrix.needsUpdate = sHeads.instanceMatrix.needsUpdate = true;
    // average power glow: running mean of |S| over about a cycle
    glow.visible = layers.glow && layers.space;
    if (glow.visible) {
      const w = Math.min(1, Math.abs(t - lastGlow)); lastGlow = t; // running mean over about one cycle
      for (let j = 0; j < fl.ny; j++) for (let i = 0; i < fl.nr; i++) {
        const p = j * fl.nr + i, f = fl.field(i, j); avg[p] += (Math.abs(f.ey * f.h) + Math.abs(f.er * f.h) - avg[p]) * w;
        const edge = Math.min(1, (fl.nr - 1 - i) / 6, j / 6, (fl.ny - 1 - j) / 6); // fade out at the edge of the computed region
        const a = Math.min(1, (avg[p] / sRef) * 0.6) * edge; glowData.set([183, 125, 255, Math.round(a * 170)], p * 4); // brightness ∝ average power
      }
      glowTex.needsUpdate = true;
    }
    patSkin.visible = layers.pattern; patMesh.visible = layers.patternMesh;
    // charges and electrons
    for (const sp of signs) {
      const u = sp.userData.u * arm, du = 0.01, lam = sp.userData.s * -(driver.ant(Math.min(arm - 0.001, u + du), t).q - driver.ant(Math.max(0.001, u - du), t).q) / (2 * du); // λ = −∂Q/∂y
      (sp.material as THREE.SpriteMaterial).map = lam >= 0 ? plusTex : minusTex; (sp.material as THREE.SpriteMaterial).opacity = Math.min(1, Math.abs(lam) * 1.3); sp.visible = layers.charge && !(ground && sp.userData.s < 0);
      sp.position.set(0.016 * armK, sp.userData.s * u, 0);
    }
    for (let i = 0; i < NE; i++) {
      const x = ebase[i * 3], y = ebase[i * 3 + 1], z = ebase[i * 3 + 2];
      if (ekind[i]) { const cx = x - 0.02 * TAU * driver.cable(x, t).q; epos.set(ground ? [-y * thick, cx, z * thick] : [cx, y * thick, z * thick], i * 3); } // moved by the charge passed (cable turned down over ground)
      else { const y0 = Math.sign(y) * (0.006 + Math.abs(y) * (arm - 0.012)), d = -0.02 * TAU * driver.ant(Math.abs(y0), t).q; epos.set(ground && y < 0 ? [0, -50, 0] : [x * armK, Math.max(-arm, Math.min(arm, y0 + d)), z * armK], i * 3); }
    }
    egeo.attributes.position.needsUpdate = true; electrons.visible = layers.electrons;
    // cable: matched, so a pure travelling wave; E radial, H around the core, in phase
    cable.visible = layers.cable; let o = 0;
    for (let i = 0; i < ST; i++) {
      const x = X0 + ((i + 0.5) / ST) * len, c = driver.cable(x, t), v = Math.max(-1, Math.min(1, c.v / 2)), r0 = CABLE.r1 + 0.002, r1 = r0 + (CABLE.r2 - CABLE.r1 - 0.004) * Math.abs(v), sg = Math.sign(v);
      for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, cy = Math.cos(a), cz = Math.sin(a); spPos.set(sg > 0 ? [x, r0 * cy, r0 * cz, x, r1 * cy, r1 * cz] : [x, r1 * cy, r1 * cz, x, r0 * cy, r0 * cz], o); o += 6; }
      const ai = Math.min(1, Math.abs(c.i) / 2); // no field, no ring: hidden rather than drawn dark
      m4.compose(v3.set(x, 0, 0), q4.identity(), s3.setScalar(ai > 0.04 ? 1 : 0.0001)); cRings.setMatrixAt(i, m4); cRings.setColorAt(i, col.copy(C.h).multiplyScalar(0.3 + 0.7 * ai));
    }
    // power in the cable flows in the gap between core and shield: S ∝ V·I, toward the antenna when positive
    for (let i = 0; i < NSC; i++) {
      const x = X0 + ((i + 0.3) / NSC) * len, c = driver.cable(x, t), p = (c.v * c.i) / 4, L = 0.24 * Math.abs(p), dir = new THREE.Vector3(Math.sign(p) || 1, 0, 0), yz = (CABLE.r1 + CABLE.r2) / 2;
      q4.setFromUnitVectors(up, dir); m4.compose(v3.set(x, yz, 0), q4, L > 0.005 ? s3.set(0.8, L, 0.8) : s3.setScalar(0.0001)); cS.setMatrixAt(i, m4);
      place(cSh, i, v3.set(x + dir.x * L, yz, 0), dir, L > 0.005 ? 0.6 : 0.001);
    }
    cS.instanceMatrix.needsUpdate = cSh.instanceMatrix.needsUpdate = true; cS.visible = cSh.visible = layers.s;
    spokes.geometry.attributes.position.needsUpdate = true; cRings.instanceMatrix.needsUpdate = true; if (cRings.instanceColor) cRings.instanceColor.needsUpdate = true;
    spokes.visible = layers.e; cRings.visible = layers.h;
    if (goal) { camera.position.lerp(goal.p, 0.06); controls.target.lerp(goal.at, 0.06); if (camera.position.distanceTo(goal.p) < 0.002) goal = null; }
    controls.update(); renderer.render(scene, camera);
    if (callAt) {
      v3.copy(callAt()).project(camera); const w = host.clientWidth, h = host.clientHeight, vis = v3.z < 1 && Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02;
      call.style.display = vis ? "" : "none";
      if (vis) { const px = ((v3.x + 1) / 2) * w, py = ((1 - v3.y) / 2) * h; call.style.transform = `translate(${px}px, ${py}px)`; call.classList.toggle("left", px > w * 0.62); }
    } else call.style.display = "none";
  }
  function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize();
  const api = {
    step, render, resize, setLens,
    /** Swap what drives the scene (same time step). Analytic drivers refill the history as if long settled. */
    setDriver(d: Driver) { driver = d; fl.reset(); tPushed = -1e9; },
    /** A simulation hands over each step's antenna current and charge passed (one arm, feed to tip). */
    feed(I: ArrayLike<number>, Q: ArrayLike<number>, tt: number) { fl.push(I, Q, tt); },
    reset() { fl.reset(); tPushed = -1e9; },
    goTo(p: [number, number, number], at: [number, number, number]) { goal = { p: new THREE.Vector3(...p), at: new THREE.Vector3(...at) }; },
    setCallout(text: string | null, at?: () => THREE.Vector3) { callAt = text && at ? at : null; call.querySelector("b")!.textContent = text ?? ""; },
    get scales() { return { cable: thick, arm: armK, x0: X0, arm0: arm }; },
    /** A new antenna length (one arm, in wavelengths), with its driver. Rebuilds the wire and the field grid. */
    setArm(d: Driver) {
      driver = d; arm = d.cells * d.dt;
      for (const a of arms) { a.geometry.dispose(); a.geometry = armGeo(); a.position.y = a.userData.s * (0.004 + (arm - 0.008) / 2); }
      fl = makeFl(d.cells); cellsI = new Float32Array(d.cells); cellsQ = new Float32Array(d.cells); tPushed = -1e9; avg.fill(0);
      if (lens === "antenna" || lens === "space") { const [p, at] = FOCUS[lens]; goal = { p: new THREE.Vector3(...p).multiplyScalar(Math.max(1, arm * 3.4)), at: new THREE.Vector3(...at) }; } // camera only; the layers stay as chosen
    },
    /** Show the far-field pattern of a straight wire of total length lWl (wavelengths), scaled to radius rMax. */
    setPattern(lWl: number, rMax = Math.min(GRID.rhoMax * 0.75, 0.3 + arm * 1.3)) { // sized to sit around the antenna, inside the view
      let fm = 0; for (let i = 1; i < 180; i++) fm = Math.max(fm, Math.abs(dipolePattern((i * Math.PI) / 180, lWl)));
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 180; i++) { const th = (i * Math.PI) / 180, r = (Math.abs(dipolePattern(th, lWl)) / (fm || 1)) * rMax; pts.push(new THREE.Vector2(r * Math.sin(th), r * Math.cos(th))); }
      patSkin.geometry.dispose(); patSkin.geometry = new THREE.LatheGeometry(pts, 64);
      const L: number[] = [], NM = 36;
      for (let i = 5; i < 180; i += 5) { const p = pts[i]; for (let m = 0; m < NM; m++) { const a0 = (m / NM) * TAU, a1 = ((m + 1) / NM) * TAU; L.push(p.x * Math.sin(a0), p.y, p.x * Math.cos(a0), p.x * Math.sin(a1), p.y, p.x * Math.cos(a1)); } }
      for (let m = 0; m < NM; m++) { const a = (m / NM) * TAU; for (let i = 0; i < 180; i++) { const p = pts[i], q = pts[i + 1]; L.push(p.x * Math.sin(a), p.y, p.x * Math.cos(a), q.x * Math.sin(a), q.y, q.x * Math.cos(a)); } }
      patMesh.geometry.dispose(); patMesh.geometry = new THREE.BufferGeometry(); patMesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute(L, 3));
    },
    /** Monopole over a ground plane: draw only what is above the plane, and bring the cable up from below. */
    setGround(on: boolean) {
      ground = on; groundDisc.visible = on; grid.visible = !on; arms[1].visible = !on;
      cable.rotation.z = on ? Math.PI / 2 : 0; // the cable's x axis turns to point down
      patMat.clippingPlanes = patWire.clippingPlanes = on ? above : []; (glow.children as THREE.Mesh[]).forEach((m) => { (m.material as THREE.Material).clippingPlanes = on ? above : []; });
      renderer.localClippingEnabled = on;
    },
    /** Move the camera closer (f > 1) or further (f < 1) along its line of sight. */
    zoomBy(f: number) { const d = camera.position.clone().sub(controls.target).divideScalar(f); goal = { p: controls.target.clone().add(d), at: controls.target.clone() }; },
    get distance() { return camera.position.distanceTo(controls.target); },
    get camera() { return camera; }, get host() { return host; },
    get lens() { return lens; }, get layers() { return layers; },
    setLayer(k: keyof Layers, v: boolean) { layers[k] = v; },
    destroy() { controls.dispose(); renderer.dispose(); renderer.domElement.remove(); tagBox.remove(); },
  };
  api.setPattern(2 * arm);
  return api;
}

/** The one legend, used by every figure that shows the core scene. */
export function legendHTML() {
  const row = (c: string, name: string, how: string) => `<div class="cw-leg-row"><i style="background:${c}"></i><b>${name}</b><span>${how}</span></div>`;
  return `<div class="cw-legend">${row(COLOURS.e, "Electric field E", "lines show direction (arrowheads); closer lines = stronger")}${row(COLOURS.h, "Magnetic field H", "loops around the wire; brighter = stronger; arrow by the right-hand rule")}${row(COLOURS.s, "Power S = E × H", "arrows: where energy flows now · glow: average over a cycle")}${row(COLOURS.charge, "Charge", "+ and − on the wire, more opaque = more charge")}${row(COLOURS.electron, "Electrons", "balls in the metal; motion magnified")}</div>`;
}

/** A one-line version of the legend for the top of a figure. */
export function legendStrip() {
  const k = (c: string, t: string) => `<span><i style="background:${c}"></i>${t}</span>`;
  return `<div class="cw-strip">${k(COLOURS.e, "electric field E")}${k(COLOURS.h, "magnetic field H")}${k(COLOURS.s, "power S")}<span><b>+ −</b> charge</span><span><i class="ball"></i>electrons</span></div>`;
}
