// Lowers the pitch of a voice and keeps its vowels as they are (pitch-synchronous overlap and add):
// every beat of the voice is cut out whole, and the beats are laid out again further apart.
export function lower(x, sr, k) {
  const HOP = Math.round(sr * 0.005), LO = Math.floor(sr / 330), HI = Math.ceil(sr / 90), N = x.length, F = Math.ceil(N / HOP), per = new Float32Array(F);
  /* the length of a beat every 5 ms, 0 where there is no voice */
  let prev = 0;
  for (let f = 0; f < F; f++) {
    const s = f * HOP - HI; if (s < 0 || s + 3 * HI >= N) continue;
    let e = 0; for (let i = s; i < s + 2 * HI; i += 2) e += x[i] * x[i]; if (e / HI < 2e-5) { prev = 0; continue; }
    const q = l => { let r = 0, m = 0; for (let i = s; i < s + 2 * HI - l + HI && i < s + 2 * HI; i += 2) { r += x[i] * x[i + l]; m += x[i] * x[i] + x[i + l] * x[i + l]; } return 2 * r / (m + 1e-9); };
    let b = 0, bl = 0; for (let l = LO; l <= HI; l += 2) { const v = q(l) - (prev && Math.abs(l - prev) > prev * 0.2 ? 0.12 : 0) - l * 0.00012; if (v > b) { b = v; bl = l; } }
    if (bl) { for (const l of [bl - 1, bl + 1]) { const v = q(l) - l * 0.00012; if (v > b) { b = v; bl = l; } } }
    if (b > (prev ? 0.5 : 0.62)) { per[f] = bl; prev = bl; } else prev = 0;
  }
  for (let f = 2; f < F - 2; f++) if (per[f]) { const w = [per[f - 2], per[f - 1], per[f], per[f + 1], per[f + 2]].filter(Boolean).sort((a, b) => a - b); per[f] = w[w.length >> 1]; }
  /* the beats: one mark on the strongest point of each */
  const at = [], len = []; let t = 0; const peak = (c, r) => { let b = c, v = -1; for (let i = Math.max(0, c - r); i <= c + r && i < N; i++) if (x[i] > v) { v = x[i]; b = i; } return b; };
  let on = false;
  while (t < N) { const T = per[Math.min(F - 1, Math.round(t / HOP))]; if (T) { const m = peak(Math.round(t), Math.round(T * (on ? 0.2 : 0.6))); if (!at.length || m > at[at.length - 1] + T * 0.4) { at.push(m); len.push(T); } t = Math.max(m, t - T * 0.3) + T; on = true; } else { at.push(Math.round(t)); len.push(-HOP); t += HOP; on = false; } }
  const y = new Float32Array(N), w = new Float32Array(N);
  const lay = (from, to, T) => { for (let i = -T; i <= T; i++) { const a = from + i, b = to + i; if (a < 0 || a >= N || b < 0 || b >= N) continue; const h = 0.5 + 0.5 * Math.cos(Math.PI * i / T); y[b] += x[a] * h; w[b] += h; } };
  let j = 0, o = at[0] || 0;
  while (o < N && at.length) { while (j < at.length - 1 && Math.abs(at[j + 1] - o) <= Math.abs(at[j] - o)) j++; const T = len[j]; if (T > 0) { lay(at[j], Math.round(o), Math.round(T)); o += T / k; } else { lay(Math.round(o), Math.round(o), HOP); o += HOP; } }
  for (let i = 0; i < N; i++) if (w[i] > 1) y[i] /= w[i];
  return y;
}
