// The music and the sounds of "Finn and the Fallen Star" (story-nova.js). scripts/story-score.py plays the cues.
import { hash } from "./story-kit.js";

/** [cue, first shot, the shot it stops at, seconds into the cue, loudness] */
const PLAN = [
  ["star", "fall", "finn", 0, 1],
  ["home", "finn", "glow", 0, 1],
  ["star", "glow", "nobody", 14, 1],
  ["home", "throw", "stuck", 30, 1],
  ["sail", "stuck", "stir", 0, 1],
  ["whale", "stir", "blow", 0, 1],
  ["rise", "blow", "tummy", 0, 1],
  ["cloud", "tummy", "moon", 0, 1],
  ["moon", "moon", "pale", 0, 1],
  ["race", "pale", "tired", 0, 1],
  // it grows, and is at its fullest when the light reaches the sky
  ["road", "tired", "since", 10, 1],
  ["night", "since", null, 0, 1],
];
const cues = {};
export async function load(a) {
  for (const name of new Set(PLAN.map(([n]) => n))) cues[name] = await a.decodeAudioData(await (await fetch(`film-score/${name}.wav`)).arrayBuffer());
}

/** The film music, softer under the voices, and the sounds of the story. */
export function score(a, dest, timeline, total) {
  const at = Object.fromEntries(timeline.map((s) => [s.id, s.start]));
  const said = Object.fromEntries(timeline.map((s) => [s.id, s.voiceSeconds]));
  const end = a.createDynamicsCompressor();
  end.threshold.value = -12;
  end.ratio.value = 8;
  end.attack.value = 0.004;
  end.release.value = 0.2;
  const master = a.createGain();
  master.gain.value = 0.72;
  end.connect(master).connect(dest);
  const duck = a.createGain();
  duck.connect(end);
  duck.gain.setValueAtTime(0.3, 0);
  timeline.forEach((s, i) => {
    if (!s.voiceSeconds) {
      duck.gain.setTargetAtTime(0.85, s.start, 0.25);
      return;
    }
    duck.gain.setTargetAtTime(["bright", "home"].includes(s.id) ? 0.42 : 0.28, Math.max(0, s.start - 0.05), 0.09);
    const gap = (timeline[i + 1]?.start ?? total) + 0.12 - (s.start + 0.12 + s.voiceSeconds);
    if (gap > 0.7) duck.gain.setTargetAtTime(0.7, s.start + 0.12 + s.voiceSeconds, 0.22);
  });
  for (const [name, from, to, into, level] of PLAN) {
    const buffer = cues[name];
    const start = Math.max(0, at[from] - 0.35);
    const until = to ? at[to] + 0.45 : total;
    // equally loud, whatever the orchestra played
    const d = buffer.getChannelData(0);
    let sum = 0;
    for (let i = 0; i < d.length; i += 7) sum += d[i] * d[i];
    const loud = (0.13 / Math.sqrt(sum / (d.length / 7))) * level;
    const s = a.createBufferSource();
    const v = a.createGain();
    s.buffer = buffer;
    s.loop = true;
    s.loopEnd = buffer.duration - 5;
    v.gain.setValueAtTime(0, start);
    v.gain.linearRampToValueAtTime(loud, start + (start ? 0.8 : 0.1));
    v.gain.setValueAtTime(loud, until - (to ? 0.8 : 2.5));
    v.gain.linearRampToValueAtTime(0, until);
    s.connect(v).connect(duck);
    s.start(start, into);
    s.stop(until);
  }

  const bus = a.createGain();
  bus.gain.value = 0.5;
  bus.connect(end);
  const hiss = a.createBuffer(1, a.sampleRate * 4, a.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = hash(i + 0.5) * 2 - 1;
  /** `levels` are [part of the length, loudness]. */
  const noise = (when, long, type, from, to, ...levels) => {
    const s = a.createBufferSource();
    const f = a.createBiquadFilter();
    const v = a.createGain();
    s.buffer = hiss;
    s.loop = true;
    f.type = type;
    f.Q.value = 0.6;
    f.frequency.setValueAtTime(from, when);
    f.frequency.exponentialRampToValueAtTime(to, when + long);
    v.gain.setValueAtTime(0.0001, when);
    for (const [part, level] of levels) v.gain.linearRampToValueAtTime(level, when + part * long);
    v.gain.linearRampToValueAtTime(0.0001, when + long);
    s.connect(f).connect(v).connect(bus);
    s.start(when, hash(when) * 2);
    s.stop(when + long + 0.05);
  };
  const tone = (f, when, long, level, type = "sine", to = f) => {
    const o = a.createOscillator();
    const v = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, when);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, when + long);
    v.gain.setValueAtTime(0.0001, when);
    v.gain.linearRampToValueAtTime(level, when + Math.min(0.02, long / 4));
    v.gain.exponentialRampToValueAtTime(0.0001, when + long);
    o.connect(v).connect(bus);
    o.start(when);
    o.stop(when + long + 0.02);
  };
  const BELLS = [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637];
  const twinkle = (when, count, over, level = 0.07) => {
    for (let n = 0; n < count; n++) tone(BELLS[Math.floor(hash(n + when) * 8)], when + (n / count) * over, 0.5, level);
  };
  const splash = (when, size) => {
    noise(when, 0.9 * size, "bandpass", 1800, 350, [0.04, 0.8 * Math.min(1.2, size)], [0.4, 0.3]);
    noise(when, 0.5 * size, "lowpass", 500, 90, [0.05, 0.7]);
  };
  const boing = (when, level = 0.3) => tone(170, when, 0.5, level, "triangle", 420);
  const ding = (when, f) => {
    tone(f, when, 1.4, 0.3);
    tone(f * 2, when, 0.8, 0.12);
  };

  // waves, wherever there is a sea; wind, high above
  const sky = [at.land, at.tired];
  for (let w = 0; w < total - 4; w += 3.1) if (w < sky[0] - 3 || w > sky[1]) noise(w, 3.6, "lowpass", 420, 700, [0.45, 0.09]);
  for (let w = sky[0] - 1; w < sky[1] - 2; w += 2.6) noise(w, 3.4, "bandpass", 420, 640, [0.5, 0.07]);

  // the star falls
  tone(2600, at.fall + 0.2, at.splash - at.fall + 0.2, 0.12, "sine", 500);
  twinkle(at.fall + 0.2, 26, at.splash - at.fall, 0.05);
  splash(at.splash + 0.5, 1.3);
  twinkle(at.title + 0.1, 14, 1.2, 0.09);
  ding(at.title + 0.15, 1047);
  for (const n of [0, 1]) tone(700 + n * 250, at.crab + said.crab * 0.5 + n * 0.09, 0.09, 0.14, "square");
  for (let n = 0; n < 5; n++) tone(300 + n * 70, at.glow + 0.6 + n * 0.5, 0.18, 0.16, "sine", 620 + n * 70);
  splash(at.pull + said.pull * 0.75 + 0.2, 0.6);
  twinkle(at.astar, 8, 0.6);
  // she flies up, and comes down again
  tone(300, at.tried + said.tried * 0.7, 0.9, 0.22, "triangle", 1300);
  tone(1300, at.tried + said.tried * 0.7 + 1, 0.95, 0.2, "triangle", 260);
  tone(110, at.tried + said.tried * 0.7 + 2, 0.22, 0.8, "sine", 50);
  boing(at.tried + said.tried * 0.7 + 2.03, 0.2);
  // the whale
  for (let n = 0; n < 9; n++) tone(150 + hash(n) * 120, at.stir + 0.8 + n * 0.32, 0.22, 0.2, "sine", 330 + hash(n + 3) * 200);
  noise(at.rise, 2.6, "lowpass", 140, 520, [0.35, 1], [0.6, 0.5]);
  splash(at.rise + 0.35, 2);
  tone(92, at.rise + 0.5, 2.2, 0.4, "triangle", 150);
  noise(at.blow + said.blow * 0.45, at.land + 0.4 - at.blow - said.blow * 0.45, "bandpass", 700, 1500, [0.06, 0.5], [0.8, 0.3]);
  tone(180, at.blow + said.blow * 0.45, 1.8, 0.2, "triangle", 900);
  // the cloud
  tone(900, at.land + said.land * 0.35, said.land * 0.4, 0.12, "sine", 240);
  boing(at.land + said.land * 0.75, 0.5);
  boing(at.land + said.land * 0.75 + 0.35, 0.2);
  twinkle(at.hug + said.hug * 0.8, 9, 0.9);
  twinkle(at.blush + said.blush * 0.5, 14, 1.6);
  noise(at.moon + 0.3, 3, "bandpass", 300, 900, [0.5, 0.25]);
  ding(at.moon + said.moon * 0.75, 784);
  twinkle(at.below + 0.4, 6, 2, 0.05);
  noise(at.ride - 0.2, at.tired - at.ride + 0.5, "bandpass", 500, 1300, [0.15, 0.55], [0.8, 0.4]);
  // the road of light
  noise(at.up + said.up * 0.1, said.up * 0.35, "bandpass", 500, 1500, [0.85, 0.2]);
  tone(220, at.up + said.up * 0.55, 1.4, 0.25, "triangle", 880);
  twinkle(at.up + said.up * 0.6, 12, 1);
  ding(at.step + said.step * 0.14, 1047);
  ding(at.step + said.step * 0.34, 1175);
  tone(900, at.step + said.step * 0.65, 1.1, 0.18, "triangle", 300);
  twinkle(at.lights + said.lights * 0.35, 50, 3, 0.05);
  for (let n = 0; n < 7; n++) tone(900 + (n % 2) * 260, at.someone + 0.2 + n * 0.28, 0.04, 0.13, "square");
  ding(at.lamp + 0.4, 880);
  noise(at.bright, said.bright * 0.6, "bandpass", 300, 5200, [0.9, 0.55]);
  for (const h of [0, 4, 7, 12, 16, 19, 24]) tone(349.2 * 2 ** (h / 12), at.bright + said.bright * 0.45 + h * 0.012, 2, 0.14, "triangle");
  twinkle(at.climb, 44, 5, 0.06);
  twinkle(at.home, 30, said.home, 0.045);
  ding(at.home + said.home * 0.95, 1047);
  ding(at.home + said.home * 0.95 + 0.12, 1568);
  twinkle(at.home + said.home * 0.95, 20, 1.5, 0.08);
  // he blinks, she blinks, and so does somebody else
  ding(at.blink + 0.12 + said.blink * 0.35, 784);
  ding(at.blink + 0.12 + said.blink * 0.96, 1175);
  ding(at.stop + said.stop + 0.95, 660);
  twinkle(at.end + said.end + 0.5, 12, 1.6);
}
