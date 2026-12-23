// Radix-2 FFT and noise samples. Pure maths, no DOM.

/** In-place forward FFT; the length must be a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  if (n & (n - 1) || im.length !== n) throw new Error("FFT length must be a power of two");
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len / 2, w = (-2 * Math.PI) / len;
    for (let k = 0; k < half; k++) {
      const c = Math.cos(w * k), s = Math.sin(w * k);
      for (let a = k; a < n; a += len) {
        const b = a + half, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  }
}

/**
 * Power spectrum of a tone (`toneW`, `toneHz`) in complex Gaussian noise (`noiseW` per sample): `m` samples at `fs`,
 * zero-padded to `size` points and run through the FFT. Scaled so that a tone reads its own power, W, and noise reads
 * noiseW / m. Runs from -fs/2 to fs/2; point i is at (i / size - 1/2) fs. `sweeps` spectra are averaged as power.
 */
export function toneSpectrum(o: { toneW: number; toneHz: number; noiseW: number; m: number; fs: number; size?: number; sweeps?: number }, rnd: () => number = Math.random): Float64Array {
  const { toneW, toneHz, noiseW, m, fs, size = 256, sweeps = 1 } = o, out = new Float64Array(size);
  for (let q = 0; q < sweeps; q++) {
    const re = new Float64Array(size), im = new Float64Array(size), start = 2 * Math.PI * rnd();
    for (let k = 0; k < m; k++) {
      const p = start + (2 * Math.PI * toneHz * k) / fs, a = Math.sqrt(toneW);
      const r = Math.sqrt(-noiseW * Math.log(1 - rnd())), t = 2 * Math.PI * rnd();
      re[k] = a * Math.cos(p) + r * Math.cos(t); im[k] = a * Math.sin(p) + r * Math.sin(t);
    }
    fft(re, im);
    for (let i = 0; i < size; i++) { const j = (i + size / 2) % size; out[i] += (re[j] ** 2 + im[j] ** 2) / (m * m * sweeps); }
  }
  return out;
}
