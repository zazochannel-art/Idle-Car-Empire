// Makes the speaking voice of scripts/story-video.mjs sing: every chunk of words is spoken on its own,
// then cut into pitch periods and laid out again on the notes (TD-PSOLA), so the vowel of each
// syllable lands on its beat. `size` above 1 makes the singer smaller, like a child.

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;

/** Loudness and pitch every 5 ms; pitch is 0 where there is no voice. */
export function track(x, rate) {
  const hop = Math.round(rate * 0.005);
  const win = Math.round(rate * 0.03);
  const lo = Math.floor(rate / 480);
  const hi = Math.ceil(rate / 75);
  const n = Math.max(1, Math.floor(x.length / hop));
  const loud = new Float32Array(n);
  const pitch = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const from = Math.max(0, i * hop - (win >> 1));
    let e = 0;
    for (let j = from; j < from + win && j < x.length; j++) e += x[j] * x[j];
    loud[i] = Math.sqrt(e / win);
  }
  const top = loud.reduce((a, b) => Math.max(a, b), 0);
  const score = new Float32Array(hi + 1);
  for (let i = 0; i < n; i++) {
    const from = Math.max(0, i * hop - (win >> 1));
    if (loud[i] < top * 0.06 || from + win + hi >= x.length) continue;
    let best = 0;
    for (let lag = lo; lag <= hi; lag++) {
      let ab = 0;
      let aa = 1e-9;
      let bb = 1e-9;
      for (let j = from; j < from + win; j += 2) {
        ab += x[j] * x[j + lag];
        aa += x[j] * x[j];
        bb += x[j + lag] * x[j + lag];
      }
      score[lag] = ab / Math.sqrt(aa * bb);
      best = Math.max(best, score[lag]);
    }
    if (best < 0.6) continue;
    // the shortest period that is nearly as good: not an octave too low
    let lag = lo;
    while (lag < hi && !(score[lag] > best * 0.9 && score[lag] >= score[lag + 1] && (lag === lo || score[lag] >= score[lag - 1]))) lag++;
    pitch[i] = rate / lag;
  }
  // an octave too high is a mistake; low is how a spoken word ends
  const mid = median([...pitch].filter(Boolean));
  for (let i = 0; i < n; i++) if (pitch[i] > mid * 1.7) pitch[i] /= 2;
  return { hop, loud, pitch, top, mid };
}

function trim(x, rate) {
  const { hop, loud, top } = track(x, rate);
  let a = 0;
  let b = loud.length - 1;
  while (a < b && loud[a] < top * 0.03) a++;
  while (b > a && loud[b] < top * 0.03) b--;
  return x.slice(Math.max(0, (a - 2) * hop), Math.min(x.length, (b + 3) * hop));
}

/** Where the vowel of each of the `count` syllables starts, in samples. */
function vowels(x, rate, count) {
  const { hop, loud, pitch } = track(x, rate);
  const n = loud.length;
  const soft = loud.map((_, i) => {
    let sum = 0;
    for (let j = -4; j <= 4; j++) sum += (loud[Math.min(n - 1, Math.max(0, i + j))] ?? 0) * (pitch[Math.min(n - 1, Math.max(0, i + j))] ? 1 : 0.35);
    return sum / 9;
  });
  // cut at the quietest places, so that each part still holds a loud vowel
  const least = Math.max(6, Math.floor((n / count) * 0.45));
  const peak = (a, b) => soft.slice(a, b).reduce((m, v) => Math.max(m, v), 0);
  let best = null;
  const search = (cuts) => {
    if (cuts.length === count - 1) {
      const edges = [0, ...cuts, n];
      const tops = edges.slice(1).map((e, i) => peak(edges[i], e));
      const dips = cuts.reduce((s, c, i) => s + soft[c] / Math.min(tops[i], tops[i + 1]), 0);
      const weak = tops.reduce((s, v) => s + Math.max(0, 0.45 - v / Math.max(...tops)) * 2, 0);
      if (!best || dips + weak < best.cost) best = { cost: dips + weak, edges };
      return;
    }
    const from = (cuts.at(-1) ?? 0) + least;
    for (let c = from; c <= n - least * (count - 1 - cuts.length); c += count > 3 ? 2 : 1) search([...cuts, c]);
  };
  search([]);
  const { edges } = best;
  return edges.slice(1).map((e, i) => {
    const top = peak(edges[i], e);
    let j = edges[i];
    while (j < e - 1 && soft[j] < top * 0.6) j++;
    // the vowel lasts while there is a voice
    let v = j;
    for (let q = j, quiet = 0; q < e && quiet < 4; q++) {
      if (pitch[q] && soft[q] > top * 0.3) {
        v = q;
        quiet = 0;
      } else quiet++;
    }
    return { on: j * hop, end: Math.max(v, j + 4) * hop };
  });
}

/** One spoken chunk on its notes: `notes` are { at, long, hz } in seconds. Returns where it starts too. */
export function singChunk(spoken, rate, notes, size = 1.12) {
  const x = trim(spoken, rate);
  const { hop, pitch, mid } = track(x, rate);
  const parts = vowels(x, rate, notes.length);
  const lead = Math.min(parts[0].on / rate / size, 0.16);
  const start = notes[0].at - lead;
  const last = notes.at(-1);
  // time map, output seconds to input seconds: vowels stretch, consonants keep their speed
  const points = [[0, parts[0].on / rate - lead * size]];
  parts.forEach((p, i) => {
    const on = p.on / rate;
    const next = parts[i + 1] ? parts[i + 1].on / rate : x.length / rate;
    const from = notes[i].at - start;
    const to = (notes[i + 1] ? notes[i + 1].at : last.at + last.long) - start;
    const room = (to - from) * size;
    const natural = next - on;
    points.push([from, on]);
    if (room > natural) {
      // hold the middle of the vowel
      const vowel = Math.max(0.02, Math.min(p.end / rate, next) - on);
      const a = on + vowel * 0.25;
      const b = on + vowel * 0.6;
      points.push([from + (a - on) / size, a], [to - (next - b) / size, b]);
    }
    points.push([to, next]);
  });
  const source = (t) => {
    let i = 0;
    while (i + 2 < points.length && points[i + 1][0] <= t) i++;
    const [[t0, u0], [t1, u1]] = [points[i], points[i + 1]];
    return u0 + (t1 > t0 ? ((t - t0) / (t1 - t0)) * (u1 - u0) : 0);
  };
  const hz = (t) => {
    const now = t + start;
    let i = 0;
    while (i + 1 < notes.length && notes[i + 1].at - 0.03 <= now) i++;
    const glide = i ? Math.min(1, (now - notes[i].at + 0.03) / 0.06) : 1;
    const base = i ? notes[i - 1].hz * (notes[i].hz / notes[i - 1].hz) ** glide : notes[0].hz * 2 ** ((-0.6 / 12) * Math.max(0, 1 - Math.max(0, now - notes[0].at) / 0.07));
    const held = now - notes[i].at;
    return base * 2 ** (((held > 0.3 ? Math.min(1, (held - 0.3) * 4) : 0) * 0.28 * Math.sin(held * 2 * Math.PI * 5.5)) / 12);
  };
  // pitch marks on the peaks of the wave
  const marks = [];
  const at = (s) => pitch[Math.min(pitch.length - 1, Math.max(0, Math.round(s / hop)))];
  for (let s = 0; s < x.length; ) {
    const f = at(s);
    if (!f) {
      marks.push({ s, period: Math.round(rate * 0.006), voiced: false });
      s += Math.round(rate * 0.006);
      continue;
    }
    const period = rate / f;
    const prev = marks.at(-1);
    const guess = prev?.voiced ? prev.s + period : s + period / 2;
    const reach = prev?.voiced ? period * 0.18 : period / 2;
    let best = Math.round(guess);
    for (let j = Math.round(guess - reach); j <= guess + reach; j++) if ((x[j] ?? -9) > (x[best] ?? -9)) best = j;
    marks.push({ s: best, period: Math.round(period), voiced: true });
    s = best + Math.round(period * 0.6);
  }
  const seconds = points.at(-1)[0];
  const long = new Float32Array(Math.ceil((seconds * size + 0.05) * rate));
  let m = 0;
  let seed = 1;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let o = 0; o < seconds * size * rate; ) {
    const t = o / rate / size;
    const u = source(t) * rate;
    while (m + 1 < marks.length && Math.abs(marks[m + 1].s - u) <= Math.abs(marks[m].s - u)) m++;
    while (m > 0 && Math.abs(marks[m - 1].s - u) < Math.abs(marks[m].s - u)) m--;
    const k = marks[m];
    // uneven steps where there is no voice, or the hiss would hum
    const step = k.voiced ? (rate / hz(t)) * size : k.period * (0.55 + 0.9 * noise());
    const half = k.voiced ? Math.round(Math.min(k.period, step * 1.6)) : k.period;
    const gain = k.voiced ? Math.min(1.3, Math.sqrt(step / k.period)) : 1;
    const stray = k.voiced ? 0 : Math.round((noise() - 0.5) * k.period);
    for (let j = -half; j <= half; j++) {
      const to = Math.round(o) + j;
      if (to >= 0 && to < long.length) long[to] += (x[k.s + j + stray] ?? 0) * gain * (0.5 + 0.5 * Math.cos((Math.PI * j) / half));
    }
    o += step;
  }
  const out = new Float32Array(Math.floor(long.length / size) - 1);
  for (let i = 0; i < out.length; i++) {
    const p = i * size;
    const j = Math.floor(p);
    out[i] = long[j] + (long[j + 1] - long[j]) * (p - j);
  }
  // even loudness from word to word, soft edges
  const { loud, top } = track(out, rate);
  const level = Math.sqrt([...loud].filter((v) => v > top * 0.3).reduce((s, v, _, l) => s + (v * v) / l.length, 0)) || 1;
  const fade = Math.round(rate * 0.035);
  const end = Math.min(out.length, Math.round(seconds * rate));
  for (let i = 0; i < out.length; i++) out[i] *= (0.16 / level) * Math.min(1, i / (rate * 0.004)) * Math.min(1, Math.max(0, (end - i) / fade));
  return { start, wave: out, from: mid };
}
