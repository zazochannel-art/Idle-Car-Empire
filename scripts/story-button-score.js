// The music and sounds of story-button.js: the film music of the lighthouse tale (scripts/story-score.py made it),
// laid out again for the penguin, with thumps, splashes and a crack where the picture has them.
import { hash } from "./story-kit.js";

const HITS = { fall1: 0.8, drop: 1.05, splash: 0.55, stuck: 0.75 };
const cues = {};
export async function load(a) {
  for (const name of ["calm", "storm", "hush", "glow"]) cues[name] = await a.decodeAudioData(await (await fetch(`work/score-${name}.wav`)).arrayBuffer());
}

export function score(a, dest, timeline, total) {
  const E = {};
  const V = {};
  for (const s of timeline) {
    E[s.world.step] = s.start;
    V[s.world.step] = s.voiceSeconds;
  }
  const end = a.createDynamicsCompressor();
  end.threshold.value = -10;
  end.ratio.value = 10;
  end.attack.value = 0.003;
  end.release.value = 0.15;
  const master = a.createGain();
  master.gain.value = 0.8;
  end.connect(master).connect(dest);
  // the music steps back while someone speaks
  const duck = a.createGain();
  duck.connect(end);
  duck.gain.setValueAtTime(0.3, 0);
  for (const s of timeline) {
    const from = s.start + 0.05;
    const to = from + s.voiceSeconds;
    duck.gain.setTargetAtTime(0.28, Math.max(0, from - 0.08), 0.05);
    if (s.start + s.seconds - to > 0.15) duck.gain.setTargetAtTime(0.6, to, 0.12);
  }
  const play = (name, at, until, from, fadeIn, fadeOut, level = 1) => {
    const s = a.createBufferSource();
    const v = a.createGain();
    s.buffer = cues[name];
    s.loop = true;
    v.gain.setValueAtTime(0, at);
    v.gain.linearRampToValueAtTime(level, at + fadeIn);
    v.gain.setValueAtTime(level, Math.max(at + fadeIn, until - fadeOut));
    v.gain.linearRampToValueAtTime(0, until);
    s.connect(v).connect(duck);
    s.start(at, from);
    s.stop(until + 0.05);
  };
  play("calm", 0, E.mount + 0.5, 0, 0.05, 1.2);
  play("hush", E.mount, E.shadow + 0.4, 6, 1, 0.8, 1.3);
  play("storm", E.shadow - 0.2, E.shore + 0.6, 4, 0.4, 0.8);
  play("calm", E.shore + 0.2, E.storm + 0.4, 10, 1, 0.6);
  play("storm", E.storm, E.out + 1, 12, 0.6, 1.2, 0.85);
  play("glow", E.out + 0.4, total + 0.2, 8.7, 0.8, 1.6);

  const bus = a.createGain();
  bus.gain.value = 0.55;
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
  const thump = (at, big = 1) => {
    tone(140, at, 0.35, 0.7 * big, "sine", 45);
    noise(at, 0.4, "lowpass", 900, 120, [0.04, 0.6 * big], [0.4, 0.2]);
  };
  const splash = (at, big = 1) => {
    noise(at, 1.1, "bandpass", 2400, 500, [0.05, 0.9 * big], [0.35, 0.4]);
    noise(at, 0.5, "lowpass", 600, 100, [0.03, 0.7 * big]);
  };
  const boing = (at) => tone(180, at, 0.5, 0.45, "triangle", 520);
  const flutter = (at, long) => {
    for (let n = 0; n < long * 9; n++) noise(at + n / 9, 0.08, "bandpass", 1800, 1200, [0.3, 0.2]);
  };

  // wind on the ice, waves, and the sea's hum under the water
  const deepSteps = ["hook", "under", "wow", "fly", "joy", "loop", "shadow", "orca", "chase", "arches", "stuck", "bye", "help", "rescue", "find"];
  for (const s of timeline) {
    const step = s.world.step;
    const at = s.start;
    if (deepSteps.includes(step)) {
      noise(at, s.seconds, "lowpass", 260, 200, [0.15, 0.35], [0.85, 0.35]);
      for (let n = 0; n < s.seconds * 2; n++) tone(600 + hash(at + n) * 900, at + n * 0.5 + hash(n + at) * 0.4, 0.12, 0.05, "sine", 1400 + hash(n) * 600);
    } else {
      const storm = ["storm", "crack", "fall", "gull", "dive", "out"].includes(step);
      noise(at, s.seconds + 0.2, "bandpass", storm ? 500 : 380, storm ? 700 : 420, [0.2, storm ? 0.35 : 0.08], [0.8, storm ? 0.3 : 0.07]);
      if (storm) noise(at, s.seconds + 0.2, "highpass", 2800, 2800, [0.2, 0.1], [0.8, 0.1]);
    }
  }
  thump(E.fall1 + HITS.fall1);
  flutter(E.flap1, Math.min(2.5, V.flap1));
  flutter(E.run2, 1.5);
  noise(E.slide2, 2.4, "bandpass", 1200, 3200, [0.2, 0.45], [0.8, 0.3]);
  noise(E.try3, 3, "bandpass", 300, 900, [0.4, 0.4], [0.9, 0.2]);
  thump(E.drop + HITS.drop, 0.9);
  tone(330, E.launch + (E.arc - E.launch) * 0.55, 0.4, 0.5, "triangle", 990);
  boing(E.land4 + 0.45);
  noise(E.slide5, E.splash - E.slide5, "bandpass", 1000, 4200, [0.3, 0.45], [0.95, 0.6]);
  splash(E.splash + HITS.splash, 1.2);
  thump(E.stuck + HITS.stuck, 1.3);
  noise(E.crack + V.crack * 0.45, 0.35, "highpass", 4500, 1200, [0.02, 1], [0.3, 0.5]);
  thump(E.crack + V.crack * 0.45 + 0.05, 0.6);
  splash(E.fall + 0.6);
  splash(E.shore + 0.05, 0.7);
  splash(E.dive + V.dive * 0.8 + 0.8, 0.9);
  splash(E.out + 0.1, 0.9);
  // little bells for the first breath of the sea world, and for the lights in the sky
  const bells = [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637];
  for (let n = 0; n < 14; n++) tone(bells[n % 8], E.wow + 0.2 + n * 0.12, 0.6, 0.07);
  for (let n = 0; n < 18; n++) tone(bells[Math.floor(hash(n + 30) * 8)], E.aurora + hash(n + 31) * 3, 0.7, 0.05);
  for (const h of [0, 4, 7, 12, 16, 19, 24]) tone(349.2 * 2 ** (h / 12), E.cheer + h * 0.012, 1.8, 0.14, "triangle");
}
