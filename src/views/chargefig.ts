// "From one electron to many" (story chapter 1): the exact fields of point charges (src/core/charges.ts), in the core
// scene's style and legend. Steps live in the chapter's "## From one electron to many" section.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { marked } from "marked";
import { Pane } from "tweakpane";
import * as Essentials from "@tweakpane/plugin-essentials";
import type { ButtonGridApi } from "@tweakpane/plugin-essentials";
import { contours, chargeLevels, fluxGrid, ion, isRest, jolt, shaker, type FluxGrid, type Mover } from "../core/charges";
import { eShells } from "../core/shells";
import { COLOURS, legendStrip } from "../core/world";
import { loop, still } from "./format";

const TAU = Math.PI * 2, PERIOD = 3, N_PAIRS = 16, ARM = 0.25;
const GRID = { rho: 1.5, y: 1.5, step: 0.025 };

export function chargeFigure(steps: string[]) {
  return `<figure class="rc-fig rc-labfig rc-switch rc-charges">
    <div class="rc-fighead"><span class="rc-k hot">Watch it happen</span><b>From one electron to many</b><span>Five steps from a still electron to an antenna. Every line is computed from where the charges were when the news left them.</span></div>
    <div class="rc-labbody"><div class="rc-stage rc-3d"><div class="rc-gl" aria-label="3D view of the electric field lines of an electron, then an electron and its ion, then many electrons in a wire. Drag to turn, scroll to zoom."></div>${legendStrip()}<div class="rc-stagenav"><button class="rc-btn sm" data-back>Back</button><button class="rc-btn sm" data-play>Pause</button><button class="rc-btn hot sm" data-next>Next step</button></div></div>
      <div class="rc-side"><div class="rc-now" aria-live="polite"><p data-now>${marked.parseInline(steps[0] ?? "", { async: false }) as string}</p></div><div class="rc-pane"></div></div></div>
    <div class="rc-steps"><span class="rc-k">All steps</span><ol>${steps.map((s, i) => `<li data-step="${i}"><a href="#" data-go="${i}">${marked.parseInline(s, { async: false }) as string}</a></li>`).join("")}</ol></div>
    <div class="rc-try"><p class="rc-real">The fields are the Liénard–Wiechert fields of each charge, computed from where it was when the news now arriving left it (src/core/charges.ts, tested: Coulomb's law at rest, Purcell's straight lines when gliding, a 1/r ripple that is zero along the shaking, and cancellation for an electron with its ion). Field lines are drawn in three planes through the line of motion and spaced so each carries the same flux. Time is slowed: one shake takes 3 s; at 2.4 GHz it takes 0.42 ns. The electron's swing is magnified to 0.05 wavelengths (top speed 0.3 c) so the ripples show.</p></div></figure>`;
}

export function mountCharges(fig: HTMLElement): () => void {
  const host = fig.querySelector<HTMLElement>(".rc-gl")!;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); host.append(renderer.domElement);
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.01, 60); camera.position.set(1.5, 0.6, 2.6);
  const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true;
  scene.add(new THREE.AmbientLight(0xffffff, 0.7)); const sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(2, 3, 2); scene.add(sun);
  const grid = new THREE.PolarGridHelper(2, 16, 8, 64, 0x2a3a44, 0x2a3a44); (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.3; grid.position.y = -1.2; scene.add(grid);
  const C = { e: new THREE.Color(COLOURS.e), h: new THREE.Color(COLOURS.h), s: new THREE.Color(COLOURS.s) };

  // charges: electrons as balls, ions as + signs; the wire for the last step
  const ballGeo = new THREE.SphereGeometry(1, 20, 14), ballMat = new THREE.MeshStandardMaterial({ color: COLOURS.electron, roughness: 0.35, metalness: 0.1 });
  const plusTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!; g.strokeStyle = COLOURS.charge; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.moveTo(12, 32); g.lineTo(52, 32); g.moveTo(32, 12); g.lineTo(32, 52); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const balls: THREE.Mesh[] = [], pluses: THREE.Sprite[] = [];
  for (let i = 0; i < N_PAIRS; i++) {
    const b = new THREE.Mesh(ballGeo, ballMat); b.visible = false; scene.add(b); balls.push(b);
    const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: plusTex, transparent: true, depthWrite: false })); p.visible = false; scene.add(p); pluses.push(p);
  }
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2 * ARM, 16), new THREE.MeshStandardMaterial({ color: COLOURS.metal, transparent: true, opacity: 0.35, depthWrite: false })); scene.add(wire);

  // field drawing: E lines (three planes, both sides), arrowheads, H loops, power arrows
  const ePlanes = [0, Math.PI / 3, (2 * Math.PI) / 3];
  const eLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: C.e, transparent: true, opacity: 0.85 })); eLines.frustumCulled = false; scene.add(eLines);
  // E shells: each E line swept half a turn behind the slice (src/core/shells.ts); every third line
  const shells = eShells(C.e); scene.add(shells.mesh);
  const cone = new THREE.ConeGeometry(0.014, 0.04, 10); cone.translate(0, 0.02, 0);
  const ANCH: [number, number][] = []; for (const r of [0.3, 0.7, 1.15]) for (const y of [-0.9, -0.3, 0.3, 0.9]) ANCH.push([r, y]);
  const aState = ANCH.map(() => ({ r: 0, y: 0, vis: 0 }));
  const NA = 90, eHeads = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: C.e }), NA); eHeads.frustumCulled = false; scene.add(eHeads);
  const RINGS: [number, number][] = []; for (const y of [-0.9, -0.5, -0.2, 0.2, 0.5, 0.9]) for (const r of [0.3, 0.6, 0.95, 1.3]) RINGS.push([r, y]);
  const hRings = RINGS.map(([r, y]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.003 + r * 0.003, 6, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.h, transparent: true, depthWrite: false })); m.position.y = y; scene.add(m); return m; });
  const hHeads = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: C.h }), RINGS.length); hHeads.frustumCulled = false; scene.add(hHeads);
  const SP: [number, number][] = []; for (let j = 6; j < 121; j += 10) for (let i = 6; i < 61; i += 9) SP.push([i, j]);
  const shaft = new THREE.CylinderGeometry(0.005, 0.005, 1, 6); shaft.translate(0, 0.5, 0);
  const sShafts = new THREE.InstancedMesh(shaft, new THREE.MeshBasicMaterial({ color: C.s }), SP.length), sHeads = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: C.s }), SP.length);
  sShafts.frustumCulled = sHeads.frustumCulled = false; scene.add(sShafts, sHeads);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const place = (mesh: THREE.InstancedMesh, k: number, pos: THREE.Vector3, dir: THREE.Vector3, scale: number) => { q4.setFromUnitVectors(up, dir.clone().normalize()); m4.compose(pos, q4, s3.setScalar(scale)); mesh.setMatrixAt(k, m4); };

  // ---- the five steps ----
  type Stage = { movers: Mover[]; levels: number[] | "auto"; shown: number; wire: boolean; cam: [number, number, number] };
  const pairsY = Array.from({ length: N_PAIRS }, (_, j) => -ARM + ((j + 0.5) / N_PAIRS) * 2 * ARM);
  function stage(n: number): Stage {
    const e = -1, lv = chargeLevels(e, 24);
    if (n === 0) return { movers: [ion(e, 0)], levels: lv, shown: 1, wire: false, cam: [1.4, 0.5, 2.4] };
    if (n === 1) return { movers: [jolt(e, -0.05, 0.1, 0.6, 0.3)], levels: lv, shown: 1, wire: false, cam: [1.6, 0.6, 2.8] }; // top speed 0.26 c
    if (n === 2) return { movers: [shaker(e, 0, 0.05)], levels: lv, shown: 1, wire: false, cam: [1.6, 0.6, 2.8] };
    // never alone: a positive ion slides in along the axis and stops just above the still electron (top speed 0.45 c)
    if (n === 3) return { movers: [ion(e, 0), jolt(1, 1.25, -1.15, 4, 0.5)], levels: chargeLevels(1, 24), shown: 1, wire: false, cam: [1.8, 0.7, 3.2] };
    if (n === 4) return { movers: [ion(1, 0), shaker(e, 0, 0.05)], levels: chargeLevels(1, 24), shown: 1, wire: false, cam: [1.6, 0.6, 2.8] };
    // many electrons along a half-wave wire, each with its ion; the swing follows the current, cos(ky) (chapter 2)
    const ms: Mover[] = [];
    pairsY.forEach((y) => { ms.push(ion(1 / N_PAIRS, y), shaker(-1 / N_PAIRS, y, 0.05 * Math.cos(TAU * y))); });
    return { movers: ms, levels: "auto", shown: N_PAIRS, wire: true, cam: [1.7, 0.7, 3.0] };
  }
  const items = [...fig.querySelectorAll<HTMLElement>(".rc-steps li")], now = fig.querySelector<HTMLElement>("[data-now]")!;
  let n = 0, st = stage(0), t = 0, G: FluxGrid | undefined, levels: number[] = [], hRef = 1, sRef = 1, lastT = -1, goal: { p: THREE.Vector3; at: THREE.Vector3 } | null = null;
  // reference strengths for this step, from a few samples once it has settled, so brightness means the same all step
  function calibrate() {
    let hm = 1e-9, sm = 1e-9; const phis: number[] = [];
    for (const tt of [3.1, 3.35, 3.6, 3.85]) {
      const g = fieldsAt(tt);
      for (let p = 0; p < g.phi.length; p += 7) { const i = p % g.nr; if (i * g.step < 0.4) continue; hm = Math.max(hm, Math.abs(g.bz[p])); sm = Math.max(sm, Math.abs(g.bz[p]) * Math.hypot(g.er[p], g.ey[p])); phis.push(Math.abs(g.phi[p])); }
    }
    hRef = hm * 0.6; sRef = sm * 0.6;
    if (st.levels === "auto") { phis.sort((a, b) => a - b); const L0 = phis[Math.floor(phis.length * 0.97)] || 1; levels = []; for (let k = 1; k <= 9; k++) levels.push((L0 * k) / 9, (-L0 * k) / 9); }
    else levels = st.levels;
  }
  // Fields add, so charges at rest (the ions) are computed once per step and only the moving ones each frame.
  // The wire step has 16 moving electrons, so its grid is coarser (lines stay smooth; the cost drops by half).
  const T0 = still.matches ? 1.2 : 0; // reduced motion: start paused on a moment with ripples already out
  let base: FluxGrid | null = null, moving: Mover[] = [], step = GRID.step;
  function prep() {
    step = st.wire ? 0.035 : GRID.step;
    const rest = st.movers.filter((m) => isRest(m)); moving = st.movers.filter((m) => !isRest(m));
    base = rest.length && moving.length ? fluxGrid(rest, 0, GRID.rho, GRID.y, step) : null;
    if (!moving.length) moving = rest;
  }
  function fieldsAt(tt: number, into?: FluxGrid): FluxGrid {
    const g = fluxGrid(moving, tt, GRID.rho, GRID.y, step, into);
    if (base) for (let p = 0; p < g.phi.length; p++) { g.phi[p] += base.phi[p]; g.er[p] += base.er[p]; g.ey[p] += base.ey[p]; }
    return g;
  }
  function show(k: number) {
    n = Math.max(0, Math.min(items.length - 1, k)); st = stage(n); prep(); aState.forEach((a) => (a.vis = 0)); t = T0; lastT = -1; calibrate();
    now.innerHTML = items[n].querySelector("a")!.innerHTML;
    items.forEach((li, i) => { li.classList.toggle("now", i === n); li.classList.toggle("done", i < n); });
    fig.querySelector<HTMLButtonElement>("[data-next]")!.textContent = n === items.length - 1 ? "Start again" : "Next step";
    goal = { p: new THREE.Vector3(...st.cam), at: new THREE.Vector3(0, 0, 0) };
  }
  controls.addEventListener("start", () => { goal = null; });
  fig.querySelector("[data-next]")!.addEventListener("click", () => show(n === items.length - 1 ? 0 : n + 1));
  fig.querySelector("[data-back]")!.addEventListener("click", () => show(n - 1));
  fig.querySelectorAll<HTMLAnchorElement>("[data-go]").forEach((a) => a.addEventListener("click", (ev) => { ev.preventDefault(); show(Number(a.dataset.go)); }));

  // ---- controls ----
  const pane = new Pane({ container: fig.querySelector<HTMLElement>(".rc-pane")! }); pane.registerPlugin(Essentials);
  const ui = { speed: 0.5, e: true, shells: false, h: true, s: true, charges: true, floor: true, planes: true };
  const run = pane.addFolder({ title: "Play" });
  (run.addBlade({ view: "buttongrid", size: [2, 1], cells: (x: number) => ({ title: ["Again", "Pause / play"][x] }) }) as ButtonGridApi).on("click", (ev) => { if (ev.index[0] === 0) { t = T0; lastT = -1; } else setPlaying(!playing); });
  run.addBinding(ui, "speed", { label: "speed", min: 0.05, max: 1.5, step: 0.05, format: (v) => `${v.toFixed(2)}×` });
  const view = pane.addFolder({ title: "Layers" });
  view.addBinding(ui, "e", { label: "electric field E" }); view.addBinding(ui, "shells", { label: "E shells (3D)" }); view.addBinding(ui, "h", { label: "magnetic field H" }); view.addBinding(ui, "s", { label: "power flow S" }); view.addBinding(ui, "charges", { label: "charges and electrons" }); view.addBinding(ui, "floor", { label: "floor grid" }); view.addBinding(ui, "planes", { label: "three planes" });
  view.on("change", () => { lastT = -1; }); // redraw now, even when paused
  // reduced motion: start paused rather than frozen; Play, Next and Back still work
  const playBtn = fig.querySelector<HTMLButtonElement>("[data-play]")!;
  let playing = false;
  const setPlaying = (on: boolean) => { playing = on; playBtn.textContent = on ? "Pause" : "Play"; playBtn.classList.toggle("hot", !on); };
  setPlaying(!still.matches);
  playBtn.addEventListener("click", () => setPlaying(!playing));

  function draw() {
    if (t !== lastT) {
      lastT = t; G = fieldsAt(t, G);
      if (ui.shells) {
        const sg = contours(G, levels), g = G, E = (i: number) => { const p = Math.round(((sg[i * 5 + 1] + sg[i * 5 + 3]) / 2 + GRID.y) / g.step) * g.nr + Math.round((sg[i * 5] + sg[i * 5 + 2]) / 2 / g.step); return Math.hypot(g.er[p] ?? 0, g.ey[p] ?? 0); };
        const mags: number[] = []; for (let i = 0; i < sg.length / 5; i += 7) mags.push(E(i)); mags.sort((a, b) => a - b); const e90 = mags[Math.floor(mags.length * 0.9)] || 1; // brightness against the strong part of this step's field
        shells.update(sg, (i) => sg[i * 5 + 4] % 3 === 0, (i) => Math.sqrt(E(i) / e90));
      }
      const seg = contours(G, levels), ns = seg.length / 5, planes = ui.planes && !st.wire ? ePlanes : [0], pos = new Float32Array(ns * planes.length * 12);
      let o = 0;
      for (let i = 0; i < ns; i++) {
        const r0 = seg[i * 5], y0 = seg[i * 5 + 1], r1 = seg[i * 5 + 2], y1 = seg[i * 5 + 3];
        for (const ph of planes) { const c = Math.cos(ph), s = Math.sin(ph); pos.set([r0 * c, y0, r0 * s, r1 * c, y1, r1 * s, -r0 * c, y0, -r0 * s, -r1 * c, y1, -r1 * s], o); o += 12; }
      }
      eLines.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3)); eLines.geometry.setDrawRange(0, o / 3);
      // arrowheads along the lines in the front plane, pointing along E
      // a few fixed anchors, each showing the arrow of the nearest line; arrows glide and fade instead of jumping
      const cam = camera.position.distanceTo(controls.target), hs = Math.max(0.3, Math.min(1.4, cam / 2.6));
      ANCH.forEach(([ar, ay], a) => {
        let best = -1, bd = 0.18 * 0.18;
        for (let i = 0; i < ns; i++) { const rm = (seg[i * 5] + seg[i * 5 + 2]) / 2, ym = (seg[i * 5 + 1] + seg[i * 5 + 3]) / 2, d = (rm - ar) ** 2 + (ym - ay) ** 2; if (d < bd && rm > 0.06) { bd = d; best = i; } }
        const st = aState[a];
        if (best >= 0) {
          const rm = (seg[best * 5] + seg[best * 5 + 2]) / 2, ym = (seg[best * 5 + 1] + seg[best * 5 + 3]) / 2;
          if (st.vis < 0.05 || Math.hypot(rm - st.r, ym - st.y) > 0.15) { st.r = rm; st.y = ym; } else { st.r += (rm - st.r) * 0.25; st.y += (ym - st.y) * 0.25; }
          st.vis += (1 - st.vis) * 0.15;
        } else st.vis *= 0.85;
        const p = Math.round((st.y + GRID.y) / G!.step) * G!.nr + Math.round(st.r / G!.step), er = G!.er[p] ?? 0, ey = (G!.ey[p] ?? 0) || 1e-9, sc = st.vis > 0.03 ? hs * st.vis : 0.0001;
        place(eHeads, 2 * a, v3.set(st.r, st.y, 0), new THREE.Vector3(er, ey, 0), sc); place(eHeads, 2 * a + 1, v3.set(-st.r, st.y, 0), new THREE.Vector3(-er, ey, 0), sc);
      });
      const k = ANCH.length * 2;
      eHeads.count = k; eHeads.instanceMatrix.needsUpdate = true;
      // magnetic loops round the line of motion: brightness ∝ |B|, arrow on the right-hand side along ±z
      RINGS.forEach(([r, y], q) => {
        const p = Math.round((y + GRID.y) / G!.step) * G!.nr + Math.round(r / G!.step), b = G!.bz[p], a = Math.min(1, Math.abs(b) / hRef);
        (hRings[q].material as THREE.MeshBasicMaterial).opacity = 0.9 * a; hRings[q].visible = ui.h;
        place(hHeads, q, v3.set(r, y, 0), new THREE.Vector3(0, 0, Math.sign(b) || 1), a > 0.1 && ui.h ? 0.9 * hs : 0.0001);
      });
      hHeads.instanceMatrix.needsUpdate = true;
      // power S = E × B in the front plane: (E_y B_z, −E_ρ B_z)
      SP.forEach(([i, j], q) => {
        const p = j * G!.nr + i, sx = G!.ey[p] * G!.bz[p], sy = -G!.er[p] * G!.bz[p], mag = Math.hypot(sx, sy), L = Math.min(0.16, (0.12 * mag) / sRef);
        const at = v3.set(i * G!.step, -GRID.y + j * G!.step, 0.002), d = new THREE.Vector3(sx, sy, 0);
        if (!ui.s || L < 0.012 || mag === 0) { m4.compose(at, q4.identity(), s3.setScalar(0.0001)); sShafts.setMatrixAt(q, m4); sHeads.setMatrixAt(q, m4); return; }
        q4.setFromUnitVectors(up, d.clone().normalize()); m4.compose(at, q4, s3.set(hs, L, hs)); sShafts.setMatrixAt(q, m4);
        place(sHeads, q, at.clone().add(d.clone().normalize().multiplyScalar(L)), d, 0.9 * hs);
      });
      sShafts.instanceMatrix.needsUpdate = sHeads.instanceMatrix.needsUpdate = true;
    }
    eLines.visible = eHeads.visible = ui.e; shells.mesh.visible = ui.shells; grid.visible = ui.floor; hHeads.visible = ui.h;
    // where the charges are now
    const electrons = st.movers.filter((m) => m.q < 0), ions = st.movers.filter((m) => m.q > 0);
    balls.forEach((b, i) => { const m = electrons[i]; b.visible = !!m && ui.charges; if (m) { b.position.set(0, m.y(t), 0); b.scale.setScalar(st.wire ? 0.012 : 0.03); } });
    pluses.forEach((p, i) => { const m = ions[i]; p.visible = !!m && ui.charges; if (m) { p.position.set(st.wire ? 0.03 : 0.06, m.y(t), 0); p.scale.setScalar(st.wire ? 0.025 : 0.05); } });
    wire.visible = st.wire;
    if (goal) { camera.position.lerp(goal.p, 0.06); controls.target.lerp(goal.at, 0.06); if (camera.position.distanceTo(goal.p) < 0.003) goal = null; }
    controls.update(); renderer.render(scene, camera);
  }
  function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize(); show(0);
  addEventListener("resize", resize);
  const end = () => { pane.dispose(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); removeEventListener("resize", resize); };
  // dt is capped at 0.25 s, not 0.1, so a slow device still sees the ripples move at the right pace
  const stop = loop((dt) => { const r = fig.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; if (playing) t += (Math.min(dt, 0.25) * ui.speed) / PERIOD; draw(); });
  return () => { stop(); end(); };
}
