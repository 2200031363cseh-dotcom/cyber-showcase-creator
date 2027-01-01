// The robot's throat. Plain machine speech goes in, and the voice from behind the glass comes out: a second voice an octave below,
// metal in the mouth, a growl in the chest, and more fire the angrier it gets. The recorded lines were made the same way.
import { MATCH } from './match.js';
const LEVEL = { whisper: 0, cold: .25, angry: .7, rage: 1 };
function biquad(x, b0, b1, b2, a0, a1, a2) { b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; const y = new Float32Array(x.length); let p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + b1 * p + b2 * q - a1 * r - a2 * s; q = p; p = v; s = r; r = o; y[i] = o; } return y; }
const lp = (x, sr, f, q = .707) => { const w = 2 * Math.PI * Math.min(f, sr * .47) / sr, c = Math.cos(w), a = Math.sin(w) / 2 / q; return biquad(x, (1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a); };
const hp = (x, sr, f, q = .707) => { const w = 2 * Math.PI * f / sr, c = Math.cos(w), a = Math.sin(w) / 2 / q; return biquad(x, (1 + c) / 2, -1 - c, (1 + c) / 2, 1 + a, -2 * c, 1 - a); };
const bell = (x, sr, f, g, q) => { const A = 10 ** (g / 40), w = 2 * Math.PI * f / sr, a = Math.sin(w) / 2 / q, c = Math.cos(w); return biquad(x, 1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A); };
const loud = (x, p = .95) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); const g = p / m; for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
function follow(x, sr, up, down) { const y = new Float32Array(x.length), a = Math.exp(-1 / (up * sr)), d = Math.exp(-1 / (down * sr)); let s = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); s = v + (s - v) * (v > s ? a : d); y[i] = s; } return y; }
// Stretching the sound makes the whole body bigger: lower pitch, longer throat.
export function stretch(x, k) { const n = Math.floor(x.length * k), y = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i / k, j = Math.floor(p), f = p - j, a = x[j - 1] || 0, b = x[j] || 0, c = x[j + 1] || 0, d = x[j + 2] || 0; y[i] = b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); } return y; }
function fir(x, h) { const n = x.length, m = h.length, y = new Float32Array(n), c = m >> 1; for (let i = 0; i < n; i++) { let s = 0; const from = Math.max(0, i + c - n + 1), to = Math.min(m, i + c + 1); for (let j = from; j < to; j++) s += h[j] * x[i + c - j]; y[i] = s; } return y; }
export function throat(main, low, sr, mood = 'cold', plain = false) {
  const k = LEVEL[mood] ?? .25, n = main.length; main = loud(Float32Array.from(main)); const two = new Float32Array(n); two.set(low.subarray(0, n)); loud(two);
  const env = follow(main, sr, .003, .02), d = Math.round(.0053 * sr), ring = new Float32Array(n), comb = new Float32Array(n), chest = new Float32Array(n); let seed = 7;
  for (let i = 0; i < n; i++) { const t = i / sr, v = main[i]; ring[i] = v * Math.sign(Math.sin(326.7 * t)) * .5 + v * Math.sin(194.8 * t) * .5; comb[i] = v + .7 * (main[i - d] || 0) + .4 * (main[i - 2 * d] || 0); seed = seed * 16807 % 2147483647; chest[i] = seed / 1073741824 - 1; }
  const gr = lp(hp(chest, sr, 70), sr, 900), lo = lp(hp(two, sr, 40), sr, 1500), ri = lp(hp(ring, sr, 250), sr, 5200); let x = new Float32Array(n), ph = 0;
  for (let i = 0; i < n; i++) { ph += 2 * Math.PI * (27 + 5 * Math.sin(7 * i / sr)) / sr; x[i] = main[i] * .62 + comb[i] * .22 + lo[i] * (.42 + .18 * k) + ri[i] * (.16 + .14 * k) + gr[i] * env[i] * (.5 + .5 * Math.sign(Math.sin(ph))) * (.35 + 2.6 * k * k); }
  loud(x); if (!plain && MATCH) x = loud(fir(x, MATCH)); const dr = 1.3 + 4.2 * k ** 1.3, th = Math.tanh(dr), hot = hp(x, sr, 700); for (let i = 0; i < n; i++) { hot[i] = Math.tanh(hot[i] * dr * 2) * .35 * k; x[i] = Math.tanh(x[i] * dr) / th; } const air = lp(hp(hot, sr, 900), sr, 6500); for (let i = 0; i < n; i++) x[i] += air[i];
  if (mood === 'whisper') { for (let i = 0; i < n; i++) x[i] = x[i] * .70 + chest[i] * env[i] * .15; x = lp(x, sr, 5200); }
  x = hp(bell(bell(bell(x, sr, 115, 3.5, .8), sr, 2500, 3.5, .7), sr, 420, -2.5, .9), sr, 42); const e = follow(x, sr, .004, .09), T = .2; for (let i = 0; i < n; i++) if (e[i] > T) x[i] *= (T * (e[i] / T) ** (1 / 3.5)) / e[i]; return loud(x, .82);
}
