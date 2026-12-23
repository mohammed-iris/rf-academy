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

/** One steady tone: power, W, and frequency, Hz. */
export interface Tone { w: number; hz: number }

/**
 * Power spectrum of `tones` (each `w` watts at `hz`, random starting phase) in complex Gaussian noise (`noiseW` per sample): `m` samples at `fs`,
 * zero-padded to `size` points and run through the FFT. Scaled so that a tone reads its own power, W, and noise reads
 * noiseW / m. `hann` weights the samples: far lower side lobes, a spike twice as wide, 1.8 dB more noise. Runs from -fs/2 to fs/2; point i is at (i / size - 1/2) fs. `sweeps` spectra are averaged as power.
 */
export function toneSpectrum(o: { tones: Tone[]; noiseW: number; m: number; fs: number; size?: number; sweeps?: number; hann?: boolean }, rnd: () => number = Math.random): Float64Array {
  const { tones, noiseW, m, fs, size = 256, sweeps = 1, hann = false } = o, out = new Float64Array(size);
  const win = Array.from({ length: m }, (_, k) => (hann ? Math.sin((Math.PI * (k + 0.5)) / m) ** 2 : 1)), sum = win.reduce((a, b) => a + b, 0);
  for (let q = 0; q < sweeps; q++) {
    const re = new Float64Array(size), im = new Float64Array(size), start = tones.map(() => 2 * Math.PI * rnd());
    for (let k = 0; k < m; k++) {
      const r = Math.sqrt(-noiseW * Math.log(1 - rnd())), t = 2 * Math.PI * rnd();
      let x = r * Math.cos(t), y = r * Math.sin(t);
      tones.forEach((o, i) => { const p = start[i] + (2 * Math.PI * o.hz * k) / fs, a = Math.sqrt(o.w); x += a * Math.cos(p); y += a * Math.sin(p); });
      re[k] = x * win[k]; im[k] = y * win[k];
    }
    fft(re, im);
    for (let i = 0; i < size; i++) { const j = (i + size / 2) % size; out[i] += (re[j] ** 2 + im[j] ** 2) / (sum * sum * sweeps); }
  }
  return out;
}
