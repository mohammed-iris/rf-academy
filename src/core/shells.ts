import * as THREE from "three";

/**
 * E shells. When the field is the same all round an axis, each E line in the (ρ, y) plane lies on a surface of
 * revolution (a surface of constant flux). Sweeping chosen lines half a turn, behind the z = 0 slice, draws those
 * surfaces: see-through, in the E colour, brighter where the field is stronger.
 * Segments come as [r0, y0, r1, y1, level] × n, as the contour functions return them.
 */
export function eShells(color: THREE.ColorRepresentation, steps = 12) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.frustumCulled = false; mesh.visible = false;
  const bright = new THREE.Color(color), dim = new THREE.Color(color).multiplyScalar(0.25), c = new THREE.Color();
  let cap = 0, pos = new Float32Array(0), col = new Float32Array(0);
  function alloc(n: number) {
    if (n <= cap) return; cap = Math.ceil(n * 1.5); const nv = cap * 2 * (steps + 1);
    pos = new Float32Array(nv * 3); col = new Float32Array(nv * 3);
    const idx = new Uint32Array(cap * steps * 6);
    for (let g = 0, w = 0; g < cap; g++) { const b = g * 2 * (steps + 1); for (let m = 0; m < steps; m++) { const a0 = b + m * 2, a1 = a0 + 2; idx.set([a0, a0 + 1, a1, a1, a0 + 1, a1 + 1], w); w += 6; } }
    const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    mesh.geometry.dispose(); mesh.geometry = geo;
  }
  /** keep(i): draw segment i?  strength(i): 0..1, how strong E is there. */
  function update(seg: ArrayLike<number>, keep: (i: number) => boolean, strength: (i: number) => number) {
    const ns = seg.length / 5; alloc(ns); let g = 0;
    for (let i = 0; i < ns; i++) {
      if (!keep(i)) continue;
      const r0 = seg[i * 5], y0 = seg[i * 5 + 1], r1 = seg[i * 5 + 2], y1 = seg[i * 5 + 3], b = g * 2 * (steps + 1);
      c.copy(dim).lerp(bright, Math.min(1, Math.max(0, strength(i))));
      for (let m = 0; m <= steps; m++) {
        const ph = Math.PI + (m / steps) * Math.PI, cp = Math.cos(ph), sp = Math.sin(ph), v = (b + m * 2) * 3; // φ from π to 2π: behind the slice
        pos.set([r0 * cp, y0, r0 * sp, r1 * cp, y1, r1 * sp], v); col.set([c.r, c.g, c.b, c.r, c.g, c.b], v);
      }
      g++;
    }
    const geo = mesh.geometry; geo.getAttribute("position").needsUpdate = true; geo.getAttribute("color").needsUpdate = true; geo.setDrawRange(0, g * steps * 6);
  }
  return { mesh, update };
}
