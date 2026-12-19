// When things happen in the story of story-tale.js, its film music (scripts/story-score.py plays it) and its
// sounds.
import { hash } from "./story-kit.js";

/** The moments of the story, from the lengths of the spoken lines. */
export const beats = (timeline) => {
  const E = {};
  for (const s of timeline) E[s.world.step] = s.start;
  E.voice = Object.fromEntries(timeline.map((s) => [s.world.step, s.voiceSeconds]));
  E.hit = E.strike + 0.12;
  E.out = E.strike + E.voice.strike * 0.5;
  E.gather = E.blaze - 1;
  E.lit = E.blaze + 0.25;
  E.total = timeline.at(-1).start + timeline.at(-1).seconds;
  return E;
};
export const FLASHES = (E) => [E.storm + 1.1, E.hit, E.help + 0.5, E.help + 2];

const cues = {};
export async function load(a) {
  for (const name of ["calm", "storm", "hush", "glow"]) cues[name] = await a.decodeAudioData(await (await fetch(`work/score-${name}.wav`)).arrayBuffer());
}

/** The film music, softer under the voices, and the sounds of the story. */
export function score(a, dest, timeline, total) {
  const E = beats(timeline);
  const end = a.createDynamicsCompressor();
  end.threshold.value = -10;
  end.ratio.value = 10;
  end.attack.value = 0.003;
  end.release.value = 0.15;
  const master = a.createGain();
  master.gain.value = 0.8;
  end.connect(master).connect(dest);
  const duck = a.createGain();
  duck.connect(end);
  duck.gain.setValueAtTime(0.3, 0);
  for (const s of timeline) {
    const from = s.start + 0.05;
    const to = from + s.voiceSeconds;
    duck.gain.setTargetAtTime(s.start >= E.blaze ? 0.4 : 0.3, Math.max(0, from - 0.08), 0.05);
    if (s.start + s.seconds - to > 0.15) duck.gain.setTargetAtTime(0.62, to, 0.12);
  }
  const play = (name, at, until, from, fadeIn, fadeOut, level = 1) => {
    const s = a.createBufferSource();
    const v = a.createGain();
    s.buffer = cues[name];
    v.gain.setValueAtTime(0, at);
    v.gain.linearRampToValueAtTime(level, at + fadeIn);
    v.gain.setValueAtTime(level, until - fadeOut);
    v.gain.linearRampToValueAtTime(0, until);
    s.connect(v).connect(duck);
    s.start(at, from);
    s.stop(until);
  };
  play("calm", 0, E.storm + 0.6, 0, 0.05, 0.9);
  play("storm", E.storm - 0.2, E.out + 0.12, 4, 0.5, 0.1);
  play("storm", E.help - 0.15, E.try + 0.5, 12, 0.3, 0.7, 0.75);
  play("hush", E.fly - 0.2, E.gather + 0.5, 10, 0.4, 0.8, 1.5);
  // its first big chord falls on the lamp
  play("glow", E.gather, total + 0.2, 8.7, 0.9, 1.4);

  const bus = a.createGain();
  bus.gain.value = 0.5;
  bus.connect(end);
  const hiss = a.createBuffer(1, a.sampleRate * 4, a.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = hash(i + 0.5) * 2 - 1;
  /** `levels` are [part of the length, loudness]. */
  const noise = (at, long, type, from, to, ...levels) => {
    const s = a.createBufferSource();
    const f = a.createBiquadFilter();
    const v = a.createGain();
    s.buffer = hiss;
    s.loop = true;
    f.type = type;
    f.Q.value = 0.6;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + long);
    v.gain.setValueAtTime(0.0001, at);
    for (const [when, level] of levels) v.gain.linearRampToValueAtTime(level, at + when * long);
    v.gain.linearRampToValueAtTime(0.0001, at + long);
    s.connect(f).connect(v).connect(bus);
    s.start(at, hash(at) * 2);
    s.stop(at + long + 0.05);
  };
  const tone = (f, at, long, level, type = "sine", to = f) => {
    const o = a.createOscillator();
    const v = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + long);
    v.gain.setValueAtTime(0.0001, at);
    v.gain.linearRampToValueAtTime(level, at + 0.008);
    v.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(v).connect(bus);
    o.start(at);
    o.stop(at + long + 0.02);
  };
  // quiet waves all along
  for (let at = 0; at < total - 1; at += 3.1) noise(at, 3.6, "lowpass", 420, 700, [0.45, 0.1]);
  // rain and wind
  const rains = E.storm - 0.2;
  const over = E.blaze + 2.6 - rains;
  noise(rains, over, "highpass", 2600, 2600, [0.08, 0.13], [0.8, 0.11]);
  noise(rains, over, "bandpass", 300, 480, [0.1, 0.26], [0.75, 0.18]);
  for (const at of FLASHES(E)) {
    const hit = at === E.hit;
    if (hit) noise(at, 0.28, "highpass", 3500, 900, [0.02, 0.6], [0.3, 0.35]);
    noise(at + (hit ? 0.03 : 0.25), hit ? 2.4 : 1.8, "lowpass", hit ? 420 : 190, 60, [0.05, hit ? 1.15 : 0.8], [0.35, hit ? 0.8 : 0.4]);
  }
  // the lamp dies, and will not start
  tone(880, E.out, 0.7, 0.35, "triangle", 70);
  for (const at of [0.46, 0.56, 0.7]) tone(1500, E.try + at * E.voice.try, 0.05, 0.2, "square", 500);
  // the firefly's little bells
  const lands = E.voice.fly * 0.72;
  for (let n = 0; n < 12; n++) tone([1568, 1760, 2093, 2349][n % 4] * (1 + (n % 3) * 0.5), E.fly + 0.1 + (n / 12) * lands, 0.35, 0.09);
  tone(2093, E.fly + lands, 0.8, 0.2);
  // one, ten, thousands
  const bells = [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637];
  tone(2093, E.answer + 0.35, 0.9, 0.25);
  for (let n = 0; n < 10; n++) tone(bells[n % 5], E.answer + E.voice.answer * 0.42 + n * 0.045, 0.5, 0.12);
  for (let n = 0; n < 60; n++) tone(bells[Math.floor(hash(n) * 8)], E.answer + E.voice.answer * 0.68 + hash(n + 70) * 1.8, 0.4, 0.055);
  noise(E.gather, 1.3, "bandpass", 400, 5200, [0.9, 0.5]);
  for (const h of [0, 4, 7, 12, 16, 19, 24]) tone(349.2 * 2 ** (h / 12), E.lit + h * 0.012, 1.8, 0.16, "triangle");
  noise(E.lit, 1.2, "lowpass", 900, 80, [0.03, 1], [0.3, 0.4]);
}
