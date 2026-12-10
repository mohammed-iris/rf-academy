// A camera in real 3D space around a half-wave dipole fed by coax: the electrons in the copper, the wave guided
// inside the cable, and the radiated wave as surfaces of constant phase spreading outward. three.js (WebGL).
//
// Physics (λ = 1 scene unit; time slowed so one cycle takes PERIOD seconds):
// - Antenna current: standing wave I(y,t) = cos(ky)·cos(ωt) on |y| ≤ λ/4 (largest at the feed, zero at the tips).
// - Charge from continuity, ∂ρ/∂t = −∂I/∂y: ρ(y,t) = sin(ky)·sin(ωt). The tips charge up alternately.
// - Electron displacement along the wire: ξ = ∫v dt with v ∝ −I, so ξ ∝ −cos(ky)·sin(ωt). Real displacement at
//   2.4 GHz is about 10⁻¹⁵ m; here it is magnified to be seen, and the page says so.
// - Cable: TEM wave in the gap, radial E and circular H, travelling toward the antenna at v = VF·c:
//   V(x,t) ∝ cos(ωt − kx/VF).
// - Space: far-field E ∝ sinθ·cos(ωt − kr)/r, along θ; H along φ, in phase. Crest surfaces are spheres
//   kr − ωt = mπ, drawn with brightness ∝ sinθ/r: the doughnut is not drawn, it emerges.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type Focus = "cable" | "antenna" | "space";
/** Colour palettes: e = electric field (and positive charge), h = magnetic field (and crowded electrons),
 *  n = the opposite half of each electric crest. Each pair differs in lightness too, for colour-blind readers. */
export const PALETTES = {
  ember: { label: "Ember and ice", e: "#ffa24a", h: "#4cc2e8", n: "#7a5a3a" },
  crimson: { label: "Crimson and cyan", e: "#ff4d6d", h: "#38e0ff", n: "#7a3442" },
  gold: { label: "Gold and violet", e: "#ffd166", h: "#a78bfa", n: "#7a6a3a" },
} as const;
export type Palette = keyof typeof PALETTES;
const TAU = Math.PI * 2, K = TAU, PERIOD = 3, VF = 0.66, ARM = 0.25, WIRE_R = 0.006;
const CABLE = { r1: 0.012, r2: 0.04, x0: -1.6 }; // core and shield radii (enlarged to be seen), cable start

export function dipole3d(host: HTMLElement, cols: { e: string; h: string; ink: string; bg: string; mut: string }) {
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
  const SEG = 40, arms: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    const g = new THREE.CylinderGeometry(WIRE_R, WIRE_R, ARM - 0.01, 16, SEG, true);
    g.translate(0, s * (0.005 + (ARM - 0.01) / 2), 0);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    const m = new THREE.Mesh(g, copper.clone()); (m.material as THREE.MeshStandardMaterial).vertexColors = true;
    arms.push(m); scene.add(m);
  }

  // ---- electrons: a cloud inside each arm and in the cable core ----
  const N = 1400, base = new Float32Array(N * 3), where = new Uint8Array(N); // 0 antenna, 1 cable core
  for (let i = 0; i < N; i++) {
    const inCable = i % 3 === 0, a = Math.random() * TAU, rr = Math.sqrt(Math.random());
    if (inCable) { where[i] = 1; base.set([CABLE.x0 + Math.random() * (-CABLE.x0 - 0.02), rr * CABLE.r1 * 0.9 * Math.cos(a), rr * CABLE.r1 * 0.9 * Math.sin(a)], i * 3); }
    else { const y = (Math.random() < 0.5 ? 1 : -1) * (0.006 + Math.random() * (ARM - 0.012)); base.set([rr * WIRE_R * 0.85 * Math.cos(a), y, rr * WIRE_R * 0.85 * Math.sin(a)], i * 3); }
  }
  const epos = new Float32Array(N * 3);
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute("position", new THREE.BufferAttribute(epos, 3));
  const electrons = new THREE.Points(egeo, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.0045, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false }));
  scene.add(electrons);

  // ---- coax cable: copper core, cut-away shield, field in the gap ----
  const len = -CABLE.x0, coax = new THREE.Group(); scene.add(coax);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r1, CABLE.r1, len, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8843f, metalness: 0.8, roughness: 0.35, transparent: true, opacity: 0.3 }));
  core.rotation.z = Math.PI / 2; core.position.x = CABLE.x0 / 2; coax.add(core);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(CABLE.r2, CABLE.r2, len, 40, 1, true, 0, Math.PI * 1.35), new THREE.MeshStandardMaterial({ color: 0x8d9aa5, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
  shield.rotation.z = Math.PI / 2; shield.position.x = CABLE.x0 / 2; coax.add(shield);
  // radial E spokes and H rings in the gap, at stations along the cable
  const ST = 44, SP = 8, spokePos = new Float32Array(ST * SP * 6), spokeCol = new Float32Array(ST * SP * 6);
  const spokes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 }));
  spokes.geometry.setAttribute("position", new THREE.BufferAttribute(spokePos, 3)); spokes.geometry.setAttribute("color", new THREE.BufferAttribute(spokeCol, 3));
  coax.add(spokes);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < ST; i += 2) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry((CABLE.r1 + CABLE.r2) / 2, 0.0016, 6, 40), new THREE.MeshBasicMaterial({ color: H, transparent: true, opacity: 0.5 }));
    ring.rotation.y = Math.PI / 2; ring.position.x = CABLE.x0 + ((i + 0.5) / ST) * len; ring.userData.x = ring.position.x; coax.add(ring); rings.push(ring);
  }

  // ---- radiated wave: crest spheres, brightness ∝ sinθ / r (the doughnut emerges) ----
  const clipA = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), clipB = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const shellMat = (sign: number) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, clippingPlanes: [clipA, clipB], clipIntersection: true,
    uniforms: { col: { value: sign > 0 ? E : INK }, rad: { value: 1 }, amp: { value: 1 } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){ vP = position; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vD = length(mvPosition.xyz);
      gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 col; uniform float rad; uniform float amp; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){
        #include <clipping_planes_fragment>
        float s = length(vP.xz) / max(length(vP), 1e-4);          // sin(theta), theta from the wire (y axis)
        float a = amp * s * min(1.0, 0.7 / rad) * smoothstep(0.12, 0.35, rad);   // field strength: sin(theta) / r
        float rim = 0.35 + 0.65 * pow(1.0 - abs(dot(vN, vV)), 2.0);              // edges read as a surface
        float near = smoothstep(0.08, 0.7, vD);                                    // surfaces right by the camera step aside
        gl_FragColor = vec4(col, clamp(a * rim, 0.0, 1.0) * 0.8 * near);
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
  };
  let view: Focus = "antenna";
  function focus(f: Focus) { view = f; const [p, at] = FOCUS[f]; goal = { p: new THREE.Vector3(...p), at: new THREE.Vector3(...at) }; }
  function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

  function step(dt: number) {
    t += dt;
    const wt = (TAU * t) / PERIOD, cw = Math.cos(wt), sw = Math.sin(wt);
    // antenna charge tint: orange where electrons are missing (+), blue where they crowd (−)
    for (const m of arms) {
      const p = m.geometry.attributes.position as THREE.BufferAttribute, c = m.geometry.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const rho = Math.sin(K * p.getY(i)) * sw, col = rho >= 0 ? E : H, a = Math.min(1, Math.abs(rho)); c.setXYZ(i, 0.3 + (col.r - 0.3) * a, 0.3 + (col.g - 0.3) * a, 0.3 + (col.b - 0.3) * a); }
      c.needsUpdate = true; (m.material as THREE.MeshStandardMaterial).opacity = 0.55;
    }
    // electrons: magnified displacement along the conductor
    for (let i = 0; i < N; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      if (where[i] === 0) { const d = -0.012 * Math.cos(K * y) * sw; let ny = y + d; if (Math.abs(ny) > ARM - 0.003) ny = Math.sign(ny) * (ARM - 0.003); if (Math.abs(ny) < 0.006) ny = Math.sign(y) * 0.006; epos.set([x, ny, z], i * 3); }
      else { const d = -0.012 * Math.sin(wt - (K * x) / VF); epos.set([x + d, y, z], i * 3); }
    }
    egeo.attributes.position.needsUpdate = true; electrons.visible = show.electrons;
    // cable: radial E spokes, length and sign follow V(x,t); H rings brighten with the current in phase
    let o = 0;
    for (let i = 0; i < ST; i++) {
      const x = CABLE.x0 + ((i + 0.5) / ST) * len, v = Math.cos(wt - (K * x) / VF), col = v >= 0 ? E : INK;
      for (let j = 0; j < SP; j++) {
        const a = (j / SP) * TAU, cy = Math.cos(a), cz = Math.sin(a), r0 = CABLE.r1 + 0.002, r1 = r0 + (CABLE.r2 - CABLE.r1 - 0.004) * Math.abs(v);
        spokePos.set([x, r0 * cy, r0 * cz, x, r1 * cy, r1 * cz], o * 6); spokeCol.set([col.r, col.g, col.b, col.r, col.g, col.b], o * 6); o++;
      }
    }
    spokes.geometry.attributes.position.needsUpdate = true; spokes.geometry.attributes.color.needsUpdate = true;
    for (const r of rings) { const v = Math.cos(wt - (K * r.userData.x) / VF); (r.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.75 * Math.abs(v); }
    coax.visible = show.cable;
    // crest spheres: kr − ωt = mπ  →  r = (m + ωt/π)/2·λ, sign alternates with m
    const shift = ((wt / Math.PI) % 2 + 2) % 2;
    shells.forEach((s, m) => {
      const r = (m + shift) / 2; s.scale.setScalar(r);
      const mat = s.material as THREE.ShaderMaterial; mat.uniforms.rad.value = r;
      const pos = m % 2 === 0; // cos(kr − ωt) = (−1)^m
      mat.uniforms.col.value = pos ? E : INK;
      mat.uniforms.amp.value = view === "cable" ? 0.18 : view === "antenna" ? 0.4 : 1; // close views: the shells step back
      s.visible = show.shells && r > 0.12 && r < 5;
      mat.clipIntersection = true; mat.clippingPlanes = show.cut ? [clipA, clipB] : [];
    });
    // arrows on the crest nearest 1.2 λ along +x: E along θ (vertical there), H along φ, travel along r
    const mA = Math.round(2 * 1.2 - shift), rA = (mA + shift) / 2, pos = new THREE.Vector3(rA, 0, 0), sgn = mA % 2 === 0 ? -1 : 1; // E = E_θ θ̂, θ̂ = −ŷ on the equator
    // E × H points outward, along the direction of travel
    aim(aE, pos, new THREE.Vector3(0, sgn, 0)); aim(aH, pos, new THREE.Vector3(0, 0, sgn)); aim(aT, pos, new THREE.Vector3(1, 0, 0));
    arrowAt.copy(pos); arrowSign = sgn;
    [aE, aH, aT].forEach((a) => (a.visible = show.shells && view !== "cable"));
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
    return { wt, cw };
  }
  controls.addEventListener("start", () => { goal = null; });
  const arrowAt = new THREE.Vector3(1.2, 0, 0); let arrowSign = 1;
  const vec = (x: number, y: number, z: number) => () => new THREE.Vector3(x, y, z);
  tag("Electric field E (between core and shield)", "e", vec(-0.5, CABLE.r2 + 0.01, 0), () => show.cable && view === "cable");
  tag("Magnetic field H (rings round the core)", "h", vec(-0.3, -CABLE.r2 - 0.012, 0), () => show.cable && view === "cable");
  tag("Electrons in the core", "", vec(-0.75, 0, CABLE.r1), () => show.electrons && view === "cable");
  tag("Shield (cut away)", "", vec(-1.0, CABLE.r2 * 0.7, -CABLE.r2 * 0.7), () => show.cable && view === "cable");
  tag("Antenna: electrons slosh along it", "", vec(0, ARM + 0.02, 0), () => view !== "space");
  tag("Feed point", "", vec(0, -0.03, 0), () => view === "antenna");
  tag("E", "e", () => arrowAt.clone().add(new THREE.Vector3(0, 0.2 * arrowSign, 0)), () => show.shells && view !== "cable");
  tag("H", "h", () => arrowAt.clone().add(new THREE.Vector3(0, 0, 0.2 * arrowSign)), () => show.shells && view !== "cable");
  tag("travel", "", () => arrowAt.clone().add(new THREE.Vector3(0.22, 0, 0)), () => show.shells && view !== "cable");
  tag("Wave crest", "e", () => new THREE.Vector3(0, 1.0, 0.9), () => show.shells && view === "space");
  resize();
  return {
    step, resize, focus,
    set(k: keyof typeof show, v: boolean) { show[k] = v; },
    /** E along the +x ray at distance r (far-field shape, for the graph overlay). */
    eAlongRay: (r: number) => Math.cos(K * r - (TAU * t) / PERIOD) * Math.min(1, 0.35 / Math.max(r, 0.05)),
    setPalette(pl: Palette) {
      const P = PALETTES[pl]; E.set(P.e); H.set(P.h); INK.set(P.n);
      for (const r2 of rings) (r2.material as THREE.MeshBasicMaterial).color.copy(H);
      (aE.userData.mat as THREE.MeshBasicMaterial).color.copy(E); (aH.userData.mat as THREE.MeshBasicMaterial).color.copy(H);
      const box = host.parentElement ?? host; box.style.setProperty("--d3e", P.e); box.style.setProperty("--d3h", P.h);
    },
    destroy() { controls.dispose(); renderer.dispose(); renderer.domElement.remove(); tagBox.remove(); },
  };
}
