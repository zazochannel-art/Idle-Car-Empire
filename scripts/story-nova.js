// The pictures of "Finn and the Fallen Star" (scripts/story-film.mjs). Every shot of story-nova-lines.mjs has
// its direction in SHOTS below: where the camera goes, and what everybody does. The picture depends only on
// the time it is given.
import * as THREE from "three";
import { clamp, ease, hash, kit, lerp, spring, TAU } from "./story-kit.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cast, GROUND } from "./story-cast.js";
import { blush, bumps, dress, hairOf, lens, lump, puffs, real, realFace, surroundings, tuft } from "./story-real.js";

export { load, score } from "./story-nova-score.js";

const LAMP = GROUND + 6.35;
const DOCK = [1.85, 1.85, 3.9]; // where Nova stands on the island
const PIP = [4.3, 4.4]; // where the boat lies
const SEA = 76; // the open sea, in front of the island
const SKY = 200; // high above everything
const HOUSE = [-2.15, 1.32, 2.15]; // where Crab lives
const mixed = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const sin = Math.sin;

const MOODS = {
  calm: { mouth: "smile" },
  happy: { mouth: "happy", wide: 1, lift: 0.5 },
  soft: { mouth: "smile", worry: 0.35, lift: 0.3 },
  sad: { mouth: "frown", worry: 0.9, lift: 0.2 },
  scared: { mouth: "oh", wide: 0.6, iris: 0.68, worry: 1, lift: 0.6 },
  brrr: { mouth: "grit", iris: 0.68, worry: 1, lift: 0.5 },
  wow: { mouth: "oh", wide: 0.9, lift: 0.9, iris: 0.85 },
  hm: { mouth: "smile", worry: 0.5, lift: 0.7 },
  angry: { mouth: "frown", worry: -1, lift: -0.5, open: [0.72, 0.72] },
  sleep: { open: [0, 0], mouth: "smile" },
  tired: { open: [0.45, 0.45], mouth: "frown", worry: 0.6 },
  dizzy: { open: [0.5, 1], mouth: "grit", worry: 0.6, iris: 0.6 },
};
const HANDS = { rest: [1.75, 2.9, 0.7], worry: [0.62, 2.6, 1.78], open: [1.75, 3.1, 1.05], up: [2.05, 4.9, 0.4], chin: [0.75, 3, 1.8], down: [1.85, 2.2, 0.6] };

const aboard = (x, y, z) => ({ on: "pip", at: [x, y, z] });
/** t: seconds in the shot, k: the part done, v: how long the voice speaks, q: the part spoken, C: the clock. */
const SHOTS = {
  fall: ({ q }) => ({ cam: [[2, 5, 40], [-1, 10, 0], [1, 4.6, 34], [1, 8, 0]], finn: { mood: q > 0.3 ? "wow" : "calm", look: [lerp(-0.8, 0.6, q), 0.8] }, nova: { path: (w) => mixed([-30, 34, -22], [8, 5, 4], ease(w / 2) ** 1.4 * 1.02), b: 1.1, spin: 5, trail: 1, mood: "wow" } }),
  splash: ({ t }) => ({ cam: [[12, 4.4, 24], [3.4, 4, 0], [10.6, 3.8, 21.5], [3.2, 3.6, 0]], finn: { mood: "wow", look: [0.8, -0.5], hands: "up" }, nova: t < 0.5 ? { path: (w) => mixed([-1, 18, -4], [7.4, 0, 6.6], w / 0.5), b: 1.1, spin: 6, trail: 1, mood: "wow" } : null, drops: { at: [7.4, 0, 6.6], since: t - 0.5, size: 1 }, under: ease((t - 0.5) * 2) }),
  title: ({ t }) => ({ cam: [[0, 5, 36], [0, 8.6, 0], [0, 6, 31], [0, 9.3, 0]], title: t, under: 0.6, finn: { mood: "wow", look: [0.8, -0.4] } }),
  finn: ({ t }) => ({ cam: [[-7, 6, 18], [0, 5.6, 0], [-3, 6, 13], [0, 5.4, 0]], finn: { mood: "happy", wave: t > 0.6 && t < 3.4, hop: t > 0.6 && t < 2.2 ? 0.5 : 0 } }),
  friends: ({ t, q }) => ({ cam: [[8.6, 3.4, 13.5], [4, 2, 4], [7.2, 2.9, 11.2], [4, 2.2, 4]], pip: { mood: "happy", hop: q < 0.6 ? 0.6 : 0.1 }, lumi: { at: [lerp(9, 5.3, ease((q - 0.45) * 3)), 3.5 + sin(t * 4) * 0.25, 5.2], mood: "happy" } }),
  crab: ({ q }) => ({ cam: [[-3.6, 2, 8.4], [-2.1, 1.6, 2.1], [-3, 1.8, 6.6], [-2.15, 1.55, 2.1]], crab: { mood: q < 0.5 ? "sleep" : "angry", hop: q > 0.5 && q < 0.62 ? 1 : 0 } }),
  sleep: ({ t }) => ({ cam: [[-1.6, 1.8, 6.2], [-2.15, 1.6, 2.1], [-1.9, 1.7, 5.4], [-2.15, 1.6, 2.1]], crab: { mood: "angry", shout: 1, look: [0.2, sin(t * 2) * 0.2 + 0.6] } }),
  glow: () => ({ cam: [[4, 9, 19], [7.2, 0, 6.4], [5.4, 5.6, 13.5], [7.4, 0, 6.6]], under: 1, pip: { mood: "calm" } }),
  look: ({ t }) => ({ cam: [[3.9, 5.2, 11.6], [0.5, 5.1, 0], [3.3, 5.2, 10], [0.4, 5, 0]], under: 1, finn: { mood: "wow", look: [0.75, -0.6], hands: t > 0.3 ? "up" : "rest", lean: 0.4 } }),
  pull: ({ t, v }) => {
    const out = ease((t - v * 0.75) / 1.1);
    return { cam: [[12.4, 3.2, 15.4], [6.4, 1.1, 6.2], [10.6, 2.4, 12.8], [6.7, 1.1, 6.2]], under: 1 - out, pip: { at: mixed([4.3, 4.4], [5.4, 5.6], ease(t / v)), ry: 0.9, mood: "wow", look: [0.5, -0.2] }, nova: { at: [8.7, lerp(-1.2, 0.75, out), 6.9], b: 0.9, mood: "scared", ry: 0.5 }, drops: { at: [8.7, 0, 6.9], since: t - v * 0.75 - 0.2, size: 0.45 } };
  },
  astar: () => ({ cam: [[9.8, 2, 13.2], [6.6, 1.15, 6.2], [9.2, 1.9, 12.2], [6.6, 1.2, 6.2]], pip: { at: [5.4, 5.6], ry: 0.75, mood: "happy", hop: 0.8, look: [0.6, 0] }, nova: { at: [8.7, 0.75, 6.9], b: 0.9, mood: "scared", shake: 1, ry: 0.3 } }),
  small: () => ({ cam: [[3.8, 2.4, 10], [1.9, 1.9, 3.9], [2.8, 2.2, 8.4], [1.85, 1.9, 3.9]], nova: { at: DOCK, b: 0.85, mood: "brrr", shake: 1, wet: 1, look: [sin(1) * 0.3, 0] } }),
  where: ({ t }) => ({ cam: [[0.5, 2, 8.8], [1.85, 2, 3.9], [0.9, 1.9, 8.1], [1.85, 2, 3.9]], nova: { at: DOCK, b: 0.85, mood: "scared", wet: 1, look: [sin(t * 2.5) * 0.7, 0.8] } }),
  hello: ({ t }) => ({ cam: [[3, 3.6, 11.8], [0.6, 4.7, 0], [2.5, 3.5, 10.6], [0.5, 4.7, 0]], finn: { mood: "soft", look: [0.5, -0.8], lean: 1, hands: "open", wave: t < 1.3 } }),
  name: ({ q }) => ({ cam: [[3.4, 2.2, 8.7], [1.85, 1.95, 3.9], [2.8, 2.1, 7.9], [1.85, 1.95, 3.9]], nova: { at: DOCK, b: 0.8, mood: q < 0.25 ? "soft" : "sad", look: [-0.2, 0.75], rz: ease((q - 0.35) * 4) * 0.3 * (1 - ease((q - 0.8) * 5)) } }),
  weak: ({ t, q }) => ({ cam: [[0.4, 2.9, 11], [2.4, 1.7, 3.6], [1.2, 2.3, 8.4], [2.2, 1.6, 3.6]], nova: { at: DOCK, b: lerp(0.85, 0.42, ease(q * 1.2)) + (q > 0.4 ? (hash(Math.floor(t * 14)) - 0.5) * 0.25 : 0), mood: "scared", look: [0, -0.5] }, pip: { mood: q > 0.5 ? "sad" : "calm", look: [-0.7, 0] }, lumi: { at: [3.1, 2.7, 4], mood: "scared", look: [-0.6, -0.5] } }),
  sunrise: () => ({ cam: [[4, 2.9, 8.8], [2.5, 2.35, 4], [3.6, 2.8, 7.8], [2.5, 2.35, 4]], nova: { at: DOCK, b: 0.45, mood: "sad" }, lumi: { at: [3.3, 2.8, 4.3], mood: "scared" } }),
  how: () => ({ cam: [[-2.4, 2.6, 17], [1.5, 3.9, 1], [-1.4, 2.5, 15.4], [1.5, 3.9, 1]], finn: { mood: "hm", look: [0.1, 0.9], hands: "chin" }, nova: { at: DOCK, b: 0.45, mood: "sad", look: [-0.5, 0.8] }, pip: { mood: "hm", look: [-0.5, 0.6] } }),
  nobody: ({ t }) => {
    const about = sin(t * 2.2) > 0 ? 0.8 : -0.8;
    return { cam: [[1, 3, 17.6], [1, 3.7, 0], [1, 3, 16.8], [1, 3.7, 0]], finn: { mood: "hm", look: [about, -0.5] }, nova: { at: DOCK, b: 0.45, mood: "soft", look: [-about, 0.3] }, pip: { mood: "hm", look: [about, 0] }, lumi: { at: [3, 3.2, 4], mood: "hm", look: [-about, 0] }, crab: { mood: "angry", look: [0.8, 0] } };
  },
  throw: () => ({ cam: [[-1.2, 1.9, 6.6], [-2.1, 1.6, 2.1], [-1.5, 1.8, 5.8], [-2.1, 1.6, 2.1]], crab: { mood: "angry", look: [0.7, 0], shrug: 1 } }),
  tried: ({ t, v }) => {
    const f = clamp((t - v * 0.7) / 2);
    return { cam: [[6, 4.4, 19], [2, 4.6, 2], [5.4, 4.2, 18], [2, 4.6, 2]], finn: { mood: "wow", look: [0.4, lerp(-0.8, 0.8, sin(f * Math.PI))], hands: f > 0 ? "up" : "open" }, nova: { at: [DOCK[0], DOCK[1] + sin(f * Math.PI) * 7.2, DOCK[2]], b: 0.5, mood: f > 0 && f < 1 ? "wow" : "brrr", spin: f > 0.1 && f < 1 ? 5 : 0, squash: f >= 1 ? Math.exp(-(t - v * 0.7 - 2) * 8) : 0 }, pip: { mood: "wow", look: [-0.6, f * 0.8] }, lumi: { at: [3, 3.4, 4], mood: "wow" } };
  },
  ouch: ({ t }) => ({ cam: [[3.1, 2, 8], [1.85, 1.9, 3.9], [2.9, 2, 7.5], [1.85, 1.9, 3.9]], nova: { at: DOCK, b: 0.45, mood: "dizzy", rz: sin(t * 5) * 0.22, look: [sin(t * 9) * 0.5, sin(t * 7) * 0.5] } }),
  idea: () => ({ cam: [[8, 2.4, 11.4], [4.3, 1.5, 4.4], [7.4, 2.2, 10.2], [4.3, 1.5, 4.4]], pip: { mood: "happy", hop: 1, look: [0.2, 0.3] }, lumi: { at: [5.6, 3, 5], mood: "happy" } }),
  stuck: ({ q }) => ({ cam: [[-5, 5, 17], [0, 5.1, 0], [-3, 5.2, 12.6], [0, 5.1, 0]], finn: { mood: q < 0.35 ? "soft" : "sad", look: q < 0.35 ? [0.7, 0] : [0.1, -0.9], hands: q < 0.35 ? "up" : "down", strain: q < 0.35 } }),
  go: () => ({ cam: [[2.4, 5, 11.6], [0.2, 5.1, 0], [1.8, 5.1, 10.2], [0.2, 5.1, 0]], finn: { mood: "soft", look: [0.4, -0.4], hands: "open" } }),

  sail: ({ k }) => ({ cam: [[17, 6, 30], [1, 4.4, 4], [11, 5, 42], [2, 3.6, 12]], pip: { at: mixed([5, 8], [4, 26], k), ry: 0.1, mood: "calm" }, nova: { ...aboard(0, 2.05, 0.5), b: 0.5, mood: "calm" }, lumi: { on: "pip", at: [0.9, 3.4, 0], mood: "calm" }, finn: { mood: "soft", wave: true, look: [0.2, -0.3] }, beam: "pip", power: 1.2 }),
  kind: () => ({ set: "sea", cam: [[3, 2.9, 84.6], [0.1, 1.9, SEA], [2.4, 2.8, 83.4], [0.1, 1.9, SEA]], pip: { mood: "calm", look: [0, 0.5] }, nova: { ...aboard(0, 2.05, 0.6), b: 0.5, mood: "soft", look: [0.2, 0.2] }, lumi: { on: "pip", at: [-1.1, 3.1, 0.2], mood: "calm" } }),
  always: ({ q }) => ({ set: "sea", cam: [[-3.6, 2.1, 84.8], [0, 1.7, SEA], [-3, 2, 83.4], [0, 1.6, SEA]], pip: { mood: q < 0.2 ? "happy" : "soft", look: [0, 0.6] }, nova: { ...aboard(0, 2.05, 0.6), b: 0.5, mood: q > 0.7 ? "wow" : "calm", look: [0, -0.4] }, lumi: { on: "pip", at: [1.1, 3.1, 0.2], mood: "calm" } }),
  stir: ({ k, t }) => ({ set: "sea", cam: [[8, 7, 99], [-0.5, 0.6, 73], [6.4, 5.6, 95], [-1, 0.4, 72]], pip: { at: [3.8, 78], mood: "scared", look: [-0.8, 0], ry: -0.3 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.5, mood: "scared", look: [-0.8, 0] }, lumi: { on: "pip", at: [1, 3.4, 0.2], mood: "scared", look: [-0.8, 0] }, swell: ease(k * 1.3) * 1.1, bubbles: t }),
  rise: ({ t }) => ({ set: "sea", cam: [[4.6, 2.8, 96], [-1.6, 2.4, 72], [4, 3.6, 93], [-1.8, 2.9, 71]], pip: { at: [3.8, 78], mood: "wow", look: [-0.8, 0.5], ry: -0.4, rock: 1 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.5, mood: "wow", look: [-0.8, 0.6] }, lumi: { on: "pip", at: [1, 3.4, 0.2], mood: "wow" }, whale: { y: lerp(-5.5, 1.5, spring(t * 0.55)), mood: "sleep" }, swell: 1.1 * (1 - ease(t / 1.2)), drops: { at: [-4.2, 0.4, 74], since: t - 0.3, size: 2.6 } }),
  woke: ({ q }) => ({ set: "sea", cam: [[2.4, 3, 87.5], [-3.8, 2, 73], [1.4, 2.8, 85.5], [-3.8, 2, 73]], pip: { at: [4.6, 77], mood: "calm", ry: -0.6, look: [-0.7, 0.3] }, nova: { ...aboard(0, 2.05, 0.6), b: 0.5, mood: "soft" }, whale: { mood: q < 0.28 ? "tired" : q < 0.45 ? "wow" : "happy", look: [0.5, 0] } }),
  ask: () => ({ set: "sea", cam: [[5.2, 3.2, 84], [2.6, 2.9, 78], [4.7, 3.1, 82.8], [2.6, 2.9, 78]], pip: { at: [4, 77.4], mood: "soft", ry: -0.5 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.48, mood: "sad", look: [-0.7, 0.2] }, lumi: { at: [3.15, 3.8, 78.9], mood: "soft", look: [-0.5, 0.4], ry: -0.4 }, whale: { mood: "soft", look: [0.7, 0] } }),
  road: () => ({ set: "sea", cam: [[-9.5, 3.2, 86], [-4, 1.9, 73], [-7, 3, 84.4], [-4, 1.9, 73]], whale: { mood: "soft", look: [0.4, 0.6] }, pip: { at: [4.4, 77.4], mood: "calm", ry: -0.5 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "soft" } }),
  high: () => ({ set: "sea", cam: [[7.4, 2.1, 84.6], [4.4, 1.7, 77.4], [7, 2, 83.8], [4.4, 1.7, 77.4]], pip: { at: [4.4, 77.4], mood: "scared", look: [0, 0.9], ry: 0.2 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "sad", look: [0, 0.9] } }),
  hold: ({ q }) => ({ set: "sea", cam: [[0.4, 2.2, 84], [-3.9, 1.8, 73], [-0.6, 2, 82], [-3.9, 1.8, 73]], whale: { mood: "happy", look: [0.2, 0.3], puff: ease((q - 0.6) * 3) } }),
  blow: ({ t, v }) => {
    const h = 15 * ease((t - v * 0.45) / (v * 0.9)) ** 1.3;
    return { set: "sea", cam: [[7, 3, 96], [-3.4, 4.6, 70], [8.4, 3, 99], [-3.4, 11, 70]], whale: { mood: "happy", puff: t < v * 0.45 ? 1 : 0.2, look: [0, 0.9] }, pip: { at: [-4.2, 3.9 + h, 69.2], mood: h > 0.2 ? "wow" : "brrr", ry: 0.3, spin: h > 0.5 ? 1 : 0 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "wow" }, lumi: { on: "pip", at: [0.9, 3.2, 0.2], mood: "wow" }, fountain: h };
  },
  flying: ({ t }) => ({ set: "sea", cam: [[1.6, 37, 80], [-4.2, 39, 69.2], [0, 43, 79], [-4.2, 43.4, 69.2]], pip: { at: [-4.2, 37.6 + t * 1.6, 69.2], mood: "happy", ry: 0.5, spin: 0.5, hop: 0.5 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.5, mood: "happy", look: [0, 0.4] }, lumi: { on: "pip", at: [1, 3.2, 0.3], mood: "happy" }, whale: {}, fountain: 34 + t * 1.6 }),

  land: ({ t, v }) => {
    const f = clamp((t - v * 0.35) / (v * 0.4));
    const hit = t - v * 0.75;
    return { set: "sky", cam: [[4, 206, 27], [0, 203.6, 0], [2.6, 204, 22], [0, 202.4, 0]], halo: 1, cloud: { mood: hit > 0 ? "wow" : "sleep", squash: hit > 0 ? Math.exp(-hit * 3) * Math.cos(hit * 14) : 0 }, pip: { on: "cloud", at: [-0.3, lerp(15, 2.05, f * f), -0.2], mood: "wow" }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "wow" }, lumi: { on: "pip", at: [1, 3.4, 0.2], mood: "wow" } };
  },
  tummy: () => ({ set: "sky", cam: [[4, 203, 15.5], [0.2, 202, 0], [3.2, 202.7, 14], [0.2, 202, 0]], halo: 1, cloud: { mood: "angry", look: [0, 0.8], shake: 0.4 }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "brrr" }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "scared", look: [0, -0.7] }, lumi: { on: "pip", at: [1, 3.2, 0.2], mood: "scared" } }),
  grey: () => ({ set: "sky", cam: [[-9, 205.4, 27], [0, 203, 0], [-6.5, 204.6, 24], [0, 203, 0]], halo: 1.3, cloud: { mood: "angry", open: 1, look: [-0.3, 0] }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "hm" }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "soft" }, lumi: { on: "pip", at: [1, 3.2, 0.2], mood: "calm" } }),
  move: () => ({ set: "sky", cam: [[5, 202.6, 10.4], [1.7, 201.9, 2], [4.4, 202.4, 9.2], [1.7, 201.9, 2]], halo: 1, cloud: { mood: "angry", look: [0.8, 0.1] }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "soft" }, lumi: { at: [3, 202.1, 3.6], mood: "soft", look: [-0.5, 0], ry: -0.5 } }),
  away: ({ q }) => ({ set: "sky", cam: [[0.6, 202, 13.4], [0, 201.7, 0], [0.2, 201.8, 10.8], [0, 201.6, 0]], halo: 1, cloud: { mood: "sad", look: [q < 0.5 ? -0.5 : 0.1, q < 0.5 ? 0 : -0.8], tear: ease((q - 0.7) * 3) }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "sad" } }),
  hug: ({ q }) => {
    const j = ease((q - 0.5) / 0.3);
    return { set: "sky", cam: [[5, 203.4, 14.6], [0.5, 202.2, 0], [3.8, 202.8, 11.6], [0.6, 201.9, 0]], halo: 1, cloud: { mood: j > 0.8 ? "wow" : "sad", look: [j > 0.8 ? 0.9 : 0, j > 0.8 ? 0 : -0.8], squash: j > 0.9 ? 0.06 : 0 }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "soft" }, nova: { at: [lerp(-0.2, 2.25, j), lerp(205.6, 201.75, j) + sin(j * Math.PI) * 1.2, lerp(0.6, 2.55, j)], b: 0.5, mood: j > 0.9 ? "sleep" : "soft", ry: -0.5 * j, rz: 0.2 * j, look: [-0.4, -0.6] }, lumi: { on: "pip", at: [1, 3.2, 0.2], mood: "soft" } };
  },
  soft: () => ({ set: "sky", cam: [[4.6, 202, 8.8], [1.5, 201.7, 2], [4, 202, 7.8], [1.6, 201.7, 2]], halo: 1, cloud: { mood: "soft", look: [0.9, 0] }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "soft" }, nova: { at: [2.4, 201.8, 2.6], b: 0.5, mood: "soft", ry: -0.3, look: [-0.6, 0.2] } }),
  blush: ({ q }) => ({ set: "sky", cam: [[0.5, 202.2, 16], [0, 202, 0], [0.2, 202, 13], [0, 201.9, 0]], halo: 1, cloud: { mood: q > 0.6 ? "happy" : "wow", look: [q > 0.5 ? -0.5 : 0.5, -0.3], pink: ease((q - 0.45) * 2.4) }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "happy" }, nova: { at: [2.4, 201.8, 2.6], b: 0.5, mood: "happy", ry: -0.3 }, lumi: { on: "pip", at: [1, 3.2, 0.2], mood: "happy" } }),
  okay: () => ({ set: "sky", cam: [[-3.2, 202.4, 13], [0, 201.9, 0], [-2.6, 202.2, 11.8], [0, 201.9, 0]], halo: 1, cloud: { mood: "soft", pink: 1, look: [0.4, 0.2] }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "happy" }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "happy" } }),

  moon: ({ q }) => ({ set: "sky", cam: [[0, 203.4, 27], [0, 204, 0], [0, 203.2, 22], [1.2, 206, -12]], halo: 1.2, cloud: { x: lerp(0, -8.6, ease((q - 0.15) * 1.1)), mood: "happy", pink: 1 }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "wow", ry: 0.9 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.45, mood: "wow" }, lumi: { on: "pip", at: [1, 3.2, 0.2], mood: "wow" }, moon: { mood: "soft" } }),
  looked: () => ({ set: "sky", cam: [[0.5, 205, 12], [2, 208.6, -45], [0.5, 205.4, 4], [2, 208.8, -45]], moon: { mood: "soft", look: [-0.3, -0.5] }, cloud: { x: -8.6, pink: 1, mood: "happy" } }),
  saw: ({ q }) => ({ set: "sky", cam: [[-3.6, 204.8, 9.6], [-6, 204.2, 1], [-4.6, 204.5, 7], [-6.1, 204.2, 1]], cloud: { x: -8.6, pink: 1, mood: "soft" }, pip: { on: "cloud", at: [-1, 2.05, -0.4], mood: "soft" }, nova: { at: [-6.1, 204.2, 1.4], b: 0.4, mood: q > 0.75 ? "soft" : "sad", look: [q < 0.4 ? 0.2 : 0.5, q < 0.6 ? -0.8 : 0.4], ry: 0.2 }, moon: { mood: "soft" } }),
  thats: () => ({ set: "sky", cam: [[-2.6, 205, 8.4], [-4.6, 204.8, 1.6], [-3, 204.9, 7.4], [-4.6, 204.8, 1.6]], cloud: { x: -8.6, pink: 1, mood: "wow" }, nova: { at: [-6.1, 204.2, 1.4], b: 0.4, mood: "wow", look: [0.8, 0.3] }, lumi: { at: [-4.3, 204.9, 2], mood: "happy", hop: 1, ry: -0.2 }, moon: { mood: "wow" } }),
  below: () => ({ set: "high", cam: [[10, 74, 50], [0, 3, 0], [5, 58, 40], [0, 3, 0]], power: 1.3 }),
  hisroad: () => ({ set: "sky", cam: [[-3, 206, 2], [2, 208.8, -45], [-2, 206.4, -6], [2, 209, -45]], moon: { mood: "calm", look: [-0.3, -0.4] }, cloud: { x: -8.6, pink: 1 } }),
  pale: ({ t, q }) => ({ set: "sky", dawn: 0.25 + 0.3 * q, cam: [[-1.6, 205.4, 13], [-6, 204, 0], [-3.6, 204.8, 8.6], [-6, 204, 1]], cloud: { x: -8.6, pink: 1, mood: "sad", look: [0.6, 0.4] }, pip: { on: "cloud", at: [-1, 2.05, -0.4], mood: "sad", look: [0.6, 0] }, nova: { at: [-6.1, 204.1, 1.4], b: 0.2 + 0.08 * sin(t * 6), mood: "tired", rz: 0.18 }, lumi: { at: [-5, 205, 1.8], mood: "sad", look: [-0.6, -0.4] }, moon: { mood: "sad" } }),
  hurry: () => ({ set: "sky", dawn: 0.4, cam: [[0.5, 205.4, -8], [2, 208.8, -45], [0.5, 205.6, -11], [2, 208.8, -45]], moon: { mood: "scared", look: [-0.2, -0.4] }, cloud: { x: -30 } }),
  geton: () => ({ set: "sky", dawn: 0.4, cam: [[-5.6, 202.6, 13], [-8.6, 202.2, 0], [-6, 202.4, 11.4], [-8.6, 202.2, 0]], cloud: { x: -8.6, pink: 1, mood: "angry", brave: 1, hop: 0.6 }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "brrr" }, nova: { ...aboard(0, 2.05, 0.6), b: 0.2, mood: "tired" }, lumi: { on: "pip", at: [1, 3.2, 0.2], mood: "brrr" } }),
  ride: ({ t, k }) => ({ set: "sky", dawn: 0.45, rush: t, cam: [[12, 203, 18], [0, 203, 0], [-9, 205, 19], [0, 203, 0]], cloud: { y: sin(t * 2) * 0.5, pink: 1, mood: "angry", brave: 1, rz: lerp(-0.14, 0.14, k), stretch: 1 }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: k < 0.5 ? "brrr" : "happy" }, nova: { ...aboard(0, 2.05, 0.6), b: 0.2, mood: "brrr" }, lumi: { on: "pip", at: [0.5, 2.9, 0.2], mood: "brrr" } }),

  tired: ({ t }) => ({ dawn: 0.3, cam: [[-4, 5.2, 15], [0, 5.2, 0], [-2.6, 5.2, 11.6], [0, 5.1, 0]], lamp: 0.55 + 0.12 * sin(t * 9), finn: { mood: "tired", look: [0, -0.5], hands: "down", nod: 1 } }),
  itsyou: ({ t }) => ({ dawn: 0.32, cam: [[9.4, 6.6, 17], [2.8, 5.2, 0.6], [8.4, 6.2, 15], [2.8, 5.2, 0.6]], lamp: 0.6, finn: { mood: t < 0.5 ? "tired" : "wow", look: [0.9, 0.1] }, cloud: { x: lerp(12, 5, ease(t / 0.8)), y: 3.2, z: 1, s: 0.8, pink: 1, mood: "happy" }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "happy", hop: 0.6, ry: -0.4 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.2, mood: "tired" }, lumi: { on: "pip", at: [1, 3.2, 0.2], mood: "happy" } }),
  me: () => ({ dawn: 0.34, cam: [[4, 5.3, 11.4], [0.7, 5.2, 0], [3.5, 5.3, 10.2], [0.6, 5.2, 0]], lamp: 0.6, finn: { mood: "soft", look: [0.8, 0.1], hands: "chin", shy: 1 } }),
  reason: () => ({ dawn: 0.36, cam: [[6, 5.8, 9], [2.9, 5.3, 2.6], [5.4, 5.7, 8], [2.9, 5.3, 2.6]], lamp: 0.6, cloud: { x: 5.6, y: 3, z: 0.6, s: 0.8, pink: 1, mood: "soft" }, nova: { at: [3, 5.4, 2.8], b: 0.22, mood: "soft", look: [-0.7, 0.2], ry: -0.25 } }),
  up: ({ t, v }) => {
    const on = ease((t - v * 0.55) / 0.7);
    return { dawn: 0.38, cam: [[6, 4.4, 23], [0.6, 6.6, 0], [8, 2.6, 30], [0.6, 11.5, 0]], lamp: 0.6 + 0.5 * on, road: 0.34 * on, beamOff: on, finn: { mood: t < v * 0.5 ? "sleep" : "angry", brave: 1, look: [0, 0.9], breath: ease(t / (v * 0.4)) * (1 - on), hands: on > 0.3 ? "up" : "rest" }, cloud: { x: 6.4, y: 3, z: -0.5, s: 0.8, pink: 1, mood: "wow", look: [-0.7, 0.6] }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "wow", ry: -0.5 }, nova: { ...aboard(0, 2.05, 0.6), b: 0.22, mood: "wow" } };
  },
  step: ({ t, q }) => {
    const y = q < 0.28 ? lerp(10.3, 11.3, ease((q - 0.1) * 6)) : q < 0.55 ? lerp(11.3, 12.4, ease((q - 0.3) * 6)) : lerp(12.4, 10.2, ease((q - 0.6) * 3));
    return { dawn: 0.4, cam: [[5, 10.6, 15], [0, 10.6, 0], [4, 11.2, 13.4], [0, 10.9, 0]], lamp: 1, road: q > 0.55 ? 0.2 + 0.1 * hash(Math.floor(t * 12)) : 0.34, beamOff: 1, finn: { mood: "brrr", look: [0, 0.9], hands: "up" }, nova: { at: [0, y, 1.1], b: 0.24, mood: q < 0.55 ? "soft" : "scared", look: [0, q < 0.55 ? 0.8 : -0.6], rz: sin(t * 5) * 0.1 } };
  },
  help: () => ({ dawn: 0.42, cam: [[3.6, 10.2, 7.6], [1.6, 10, 1.6], [3.2, 10.1, 6.6], [1.6, 10, 1.6]], lamp: 1, road: 0.3, beamOff: 1, finn: { mood: "brrr", look: [0, 0.9], hands: "up" }, lumi: { at: [1.8, 10, 2.2], mood: "angry", brave: 1, b: 2 }, nova: { at: [0, 10.3, 1.1], b: 0.22, mood: "wow", look: [0.7, 0] } }),
  lights: ({ t, v, q }) => ({ dawn: 0.43, cam: [[2, 5, 24], [0, 7.4, 0], [-2, 7, 31], [0, 9.6, 0]], lamp: 1.05, road: 0.34 + 0.3 * ease((q - 0.5) * 2), beamOff: 1, swarm: t - v * 0.35, finn: { mood: "wow", look: [0, 0.6], hands: "up" }, cloud: { x: 7.4, y: 3, z: -1, s: 0.8, pink: 1, mood: "wow" }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "wow", ry: -0.5 }, nova: { at: [0, 10.4, 1.2], b: 0.3, mood: "wow" }, lumi: { at: [1.3, 8.4 + sin(t * 3) * 0.2, 1], mood: "happy", b: 1.6 } }),
  someone: ({ q }) => ({ dawn: 0.44, cam: [[-4.4, 2.4, 10], [-2.4, 1.6, 2.2], [-3.4, 2, 7.8], [-2.2, 1.6, 2.2]], road: 0.6, beamOff: 1, swarm: 9, crab: { x: lerp(-1.9, 0, ease(q * 1.1)), mood: "angry", walk: q < 0.9, lamp: 1 } }),
  lamp: ({ t }) => ({ dawn: 0.45, cam: [[-0.9, 1.9, 6.4], [-2.1, 1.75, 2.1], [-1.3, 1.8, 5.6], [-2.1, 1.75, 2.1]], road: 0.6, beamOff: 1, swarm: 9, crab: { mood: "angry", lamp: 1, raise: ease(t * 2), shout: 0.6, look: [0.5, 0.6] } }),
  bright: ({ t, q }) => ({ dawn: 0.46, cam: [[9, 3, 28], [0.5, 8, 0], [11, 2, 40], [0.5, 17, 0]], lamp: 1.2, road: lerp(0.64, 1.5, ease(q * 1.6)), beamOff: 1, swarm: 9, finn: { mood: "happy", look: [0, 0.9], hands: "up", hop: 0.8 }, crab: { lamp: 1, raise: 1, mood: "angry" }, cloud: { x: 7.4, y: 3, z: -1, s: 0.8, pink: 1, mood: "happy" }, pip: { on: "cloud", at: [-0.3, 2.05, -0.2], mood: "happy", hop: 0.8, ry: -0.5 }, nova: { at: [0, 10.4 + ease(q) * 2.6, 1.4], b: lerp(0.3, 1, q), mood: "happy" }, lumi: { at: [1.6, 8.6 + sin(t * 3) * 0.2, 1], mood: "happy" } }),
  bye: ({ t }) => ({ dawn: 0.47, cam: [[4, 14.6, 10.4], [0, 14.5, 0], [3.4, 15, 9.4], [0, 15.1, 0]], lamp: 1.2, road: 1, beamOff: 1, swarm: 9, finn: { mood: "happy", look: [0, 0.9], hands: "up" }, nova: { at: [0, 14.2 + t * 0.25, 2], b: 0.9, mood: "happy", look: [0, -0.5], rz: sin(t * 6) * 0.14 } }),
  climb: ({ k, t }) => {
    const y = lerp(16, 58, ease(k) * 0.6 + k * 0.4);
    return { dawn: 0.5, cam: [[6, 15, 17], [0, 16.4, 0], [5, 55, 18], [0, 58, 0]], lamp: 1.2, road: 1.1, beamOff: 1, swarm: 9, nova: { at: [0, y, 1.6], b: 1, mood: "happy", look: [0, 0.8], rz: sin(t * 5) * 0.12, trail: 0.6 }, finn: { mood: "happy", hands: "up" } };
  },
  home: ({ t, q }) => ({ set: "sky", dawn: 0.5 + 0.3 * q, cam: [[-1, 204, 14], [-1, 205, -30], [-1, 206, 5], [-0.4, 208.4, -30]], moon: { mood: q > 0.8 ? "happy" : "soft", look: [-0.7, q < 0.6 ? -0.7 : 0] }, nova: { at: [-6.4, lerp(196, 209, ease(q * 1.08)), -12], s: 1.5, b: 1.1 + ease((q - 0.93) * 12) * 0.5, mood: "happy", trail: q < 0.9 ? 0.6 : 0, rz: sin(t * 4) * 0.08 }, sparkle: { at: [-6.4, 209, -12], since: (q - 0.95) * 6 + Math.max(0, q >= 1 ? t * 0.2 : 0) }, cloud: { x: -30 } }),

  since: () => ({ cam: [[-10, 3.4, 25], [2.6, 8, 0], [-8, 3.2, 23], [3, 8.2, 0]], finn: { mood: "calm", look: [0.7, 0.9] }, star: 1 }),
  blink: ({ q }) => {
    const he = Math.abs(q - 0.4) < 0.07;
    const she = Math.abs(q - 1.02) < 0.08;
    return { cam: [[-7, 3.4, 21], [3, 8.2, 0], [-6, 3.4, 19.6], [3.2, 8.4, 0]], lamp: he ? 0.05 : 1, finn: { mood: "happy", look: [0.7, 0.9], wink: he }, star: she ? 0.12 : 1.15, starWink: she };
  },
  friend: ({ q }) => ({ cam: [[-3.6, 4.2, 14], [1, 6.2, 0], [-5.4, 3.4, 21], [2.8, 8.2, 0]], finn: { mood: "soft", look: [0.7, 0.9], hands: q > 0.4 ? "open" : "rest" }, star: 1.1, pip: { mood: "sleep" } }),
  stop: ({ t, v }) => {
    const off = t > v + 0.9 && t < v + 1.15;
    return { cam: [[-3.4, 1.9, 7.6], [-2, 1.6, 2.1], [-3, 1.8, 6.6], [-2, 1.6, 2.1]], crab: { mood: t < v + 0.3 ? "angry" : "calm", lamp: off ? 0.05 : 1, shout: t < v ? 0.7 : 0, look: [0.5, t < v ? 0.3 : 0.9], wink: off }, star: 1 };
  },
  end: ({ t, q }) => ({ cam: [[-4, 4, 24], [1.6, 7.4, 0], [0, 7, 40], [1.6, 11, 0]], finn: { mood: q > 0.5 ? "sleep" : "calm", look: [0.6, 0.8] }, pip: { mood: "sleep" }, crab: { mood: "sleep" }, lumi: { on: "pip", at: [0.2, 2.4, 0.5], mood: "sleep", still: 1 }, star: 1.1, end: t }),
};

export function make(W, H, timeline, words) {
  for (const s of timeline) if (!SHOTS[s.id]) throw new Error("no shot " + s.id);
  const K = kit(W, H, { fog: ["#27317e", 34, 100], glow: ["#a9b8dc", "#232c44", 1] });
  const { renderer, scene, camera, out, g, picture, mesh, ball, tube, group, write, widthOf } = K;
  const hemi = scene.children.find((c) => c.isHemisphereLight);
  const moonlight = scene.children.find((c) => c.isDirectionalLight);
  moonlight.color.set("#b9ccff");
  scene.add(moonlight.target);
  const { halo, glowing, orb, brass, tick, sea, wave, body, bulb, lampGlow, lampLight, warm, setFinn, hands, beamLook, beams, smoke, boat, setBoat, boatLamp, fly, flyBody, tailLook, setFly, wings, flyGlow, flyLight } = cast(K);
  smoke.forEach((p) => (p.visible = false));
  const night = surroundings(renderer, { top: "#0a1430", middle: "#3a4f80", low: "#081322", moon: 26, lamp: 9 });
  const morning = surroundings(renderer, { top: "#3a4a80", middle: "#f0b09a", low: "#1c2a44", moon: 10, lamp: 14 });
  renderer.toneMappingExposure = 1.22;
  const shoot = lens(renderer, scene, camera, W, H);
  const water = sea.geometry.attributes.position;
  const flat = water.array.slice();
  const tone = new THREE.Color();
  const tint = new THREE.Color();
  const mix = (a, b, k) => "#" + tint.set(a).lerp(tone.set(b), clamp(k)).getHexString();

  // ---- Nova
  const nova = group(scene);
  const novaBody = group(nova);
  const tips = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.43 : 0.95;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const outline = new THREE.Shape();
  const between = (i) => mixed(tips[i % 10], tips[(i + 1) % 10], 0.5);
  outline.moveTo(...between(9));
  tips.forEach((p, i) => outline.quadraticCurveTo(...p, ...between(i)));
  const gold = real("star", "#f3b52e", { emissive: "#ff9d1c", roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, bump: 0.02, other: "#d06a14", sheen: 0.5, sheenColor: new THREE.Color("#ffe9a8") });
  const shape = new THREE.ExtrudeGeometry(outline, { depth: 0.1, bevelSize: 0.15, bevelThickness: 0.17, bevelSegments: 12, curveSegments: 20 });
  shape.translate(0, 0, -0.05);
  for (const name of ["uv", "normal"]) shape.deleteAttribute(name);
  const solid = mergeVertices(shape, 1e-4);
  solid.computeVertexNormals();
  mesh(novaBody, solid, gold);
  const novaFace = group(novaBody, 0, 0.05, 0);
  const setNova = realFace(novaFace, { size: 0.15, gap: 0.18, mouthY: -0.26, eyeZ: 0.185, mouthZ: 0.222, iris: "#6a48b8", brow: "#8a4a12", lid: gold, lips: real("star", "#c9662e", { bump: 0.01, other: "#a8441c", roughness: 0.35, clearcoat: 0.5 }) });
  for (const d of [-1, 1]) ball(novaFace, 0.1, 0.07, 0.03, blush("#e0563c", 0.55), d * 0.33, -0.16, 0.205);
  dress(novaBody);
  const novaGlow = glowing(nova, "#ffd56a", 0, 0, -0.1);
  const novaLight = new THREE.PointLight("#ffdc8a", 0, 13, 1.5);
  novaLight.position.set(0, 0.2, 1.1);
  nova.add(novaLight);
  const trail = Array.from({ length: 22 }, () => glowing(scene, "#ffdf8a", 0, 0, 0));
  const under = glowing(scene, "#ffcf5a", 0, 0, 0);
  under.material.depthTest = false;

  // ---- Crab, with a nightcap and a lamp by the bed
  const crab = group(scene);
  const crabBody = group(crab);
  crabBody.scale.setScalar(1.15);
  const red = real("shell", "#b5391c", { roughness: 0.4, bump: 0.016, other: "#6e1a14", clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const belly = real("shell", "#e2b98f", { roughness: 0.55, bump: 0.01, other: "#b5764c" });
  const tipLook = real("shell", "#3a2320", { roughness: 0.3, bump: 0.006, clearcoat: 0.7 });
  orb(crabBody, 0.62, 0.42, 0.46, red, 0, 0, 0);
  orb(crabBody, 0.52, 0.27, 0.41, belly, 0, -0.18, 0.08);
  // thorns along the edge of the shell
  for (let n = 0; n < 15; n++) {
    const a = -1.25 + (n / 14) * 2.5;
    const thorn = mesh(crabBody, new THREE.ConeGeometry(0.032, 0.1, 10), red, Math.sin(a) * 0.61, 0.13 + 0.03 * hash(n), Math.cos(a) * 0.42);
    thorn.rotation.set(Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2);
  }
  for (let n = 0; n < 26; n++) {
    const a = hash(n + 3) * TAU;
    const r = Math.sqrt(hash(n + 9)) * 0.8;
    const size = 0.016 + hash(n + 5) * 0.02;
    ball(crabBody, size, size * 0.7, size, red, Math.cos(a) * r * 0.62, 0.42 * Math.sqrt(1 - r * r) + 0.004, Math.sin(a) * r * 0.46);
  }
  const limb = (parent, points, radii, material) => {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const geometry = new THREE.TubeGeometry(path, 36, 1, 14);
    const at = geometry.attributes.position;
    const middle = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) {
      const k = Math.floor(i / 15) / 36;
      path.getPointAt(k, middle);
      const n = Math.min(radii.length - 2, Math.floor(k * (radii.length - 1)));
      const r = lerp(radii[n], radii[n + 1], k * (radii.length - 1) - n);
      at.setXYZ(i, middle.x + (at.getX(i) - middle.x) * r, middle.y + (at.getY(i) - middle.y) * r, middle.z + (at.getZ(i) - middle.z) * r);
    }
    geometry.computeVertexNormals();
    return mesh(parent, geometry, material);
  };
  for (const d of [-1, 1]) {
    tube(crabBody, 0.055, 0.34, red, d * 0.2, 0.44, 0.1, 0.045);
    orb(crabBody, 0.155, 0.155, 0.13, red, d * 0.2, 0.66, 0.06);
    for (const n of [0, 1, 2, 3]) {
      const z = 0.24 - n * 0.17;
      limb(crabBody, [[d * 0.45, -0.1, z], [d * 0.72, 0.06, z * 1.2], [d * 0.9, -0.1, z * 1.35], [d * 1.0, -0.42, z * 1.45]], [0.075, 0.06, 0.045, 0.07, 0.05, 0.035, 0.045, 0.012], red);
    }
  }
  const setCrab = realFace(group(crabBody, 0, 0.66, 0.1), { size: 0.16, gap: 0.2, mouthY: -0.62, eyeZ: 0.06, mouthZ: 0.38, iris: "#4c8f52", brow: "#3c1710", lid: red, lips: real("shell", "#7e2416", { roughness: 0.35, bump: 0.006, other: "#4a1210", clearcoat: 0.5 }), bend: 0.6, lip: 0.2 });
  const claws = [-1, 1].map((d) => {
    const arm = group(crabBody, d * 0.58, 0.02, 0.15);
    limb(arm, [[0, 0, 0], [d * 0.16, 0, 0.04], [d * 0.28, 0.08, 0.06], [d * 0.34, 0.2, 0.05]], [0.09, 0.085, 0.06, 0.085, 0.07], red);
    const claw = group(arm, d * 0.34, 0.26, 0.05);
    mesh(claw, lump(0.21, 0.2, 0.14, 0.05, 2, d + 4), red);
    for (const n of [-1, 1]) {
      const long = n === d ? 1 : 0.86;
      limb(claw, [[n * 0.09, 0.06, 0], [n * 0.17, 0.22 * long, 0], [n * 0.13, 0.36 * long, 0.01], [n * 0.02, 0.46 * long, 0.02]], [0.11, 0.1, 0.075, 0.05, 0.012], red);
      ball(claw, 0.03, 0.05, 0.03, tipLook, n * 0.03, 0.445 * long, 0.02);
      for (let k = 0; k < 4; k++) ball(claw, 0.022, 0.016, 0.02, belly, n * (0.085 - 0.004 * k), (0.2 + k * 0.05) * long, 0.02);
    }
    return arm;
  });
  // the nightcap: knitted, and it hangs over
  const cap = group(crabBody, 0.02, 0.87, 0.02);
  const wool = (color) => real("cloth", color, { roughness: 1, bump: 0.02, scale: 1.4, sheen: 0.7, sheenColor: new THREE.Color("#c8d4ff") });
  const sock = new THREE.ConeGeometry(0.3, 0.78, 48, 30);
  const fold = sock.attributes.position;
  for (let i = 0; i < fold.count; i++) {
    const up = fold.getY(i) / 0.78 + 0.5;
    const over = Math.max(0, up - 0.35);
    const ripple = 1 + 0.07 * Math.sin(up * 26) * up;
    fold.setXYZ(i, fold.getX(i) * ripple + over * over * 1.05, fold.getY(i) - over * over * 0.62, fold.getZ(i) * ripple);
  }
  sock.computeVertexNormals();
  mesh(cap, sock, wool("#33508c"), 0, 0.34, 0);
  mesh(cap, new THREE.TorusGeometry(0.28, 0.075, 18, 48), wool("#e6e0d2"), 0, -0.02, 0).rotation.x = Math.PI / 2;
  const bobble = group(cap, 0.45, 0.47, 0);
  mesh(bobble, lump(0.075, 0.075, 0.075, 0.2, 4, 2), wool("#e6e0d2"));
  for (let n = 0; n < 14; n++) {
    const hairs = mesh(bobble, tuft(40, 0.4, 0.014, 0, 0.1, n), hairOf("#e6e0d2"));
    hairs.scale.setScalar(0.3);
    hairs.rotation.set(hash(n) * TAU, hash(n + 20) * TAU, hash(n + 40) * TAU);
  }
  dress(crabBody);
  const bedLamp = group(crab);
  tube(bedLamp, 0.16, 0.05, brass, 0, -0.42, 0, 0.12);
  tube(bedLamp, 0.026, 0.5, brass, 0, -0.18, 0);
  for (const y of [-0.36, -0.2, 0]) ball(bedLamp, 0.045, 0.035, 0.045, brass, 0, y, 0);
  const shade = real("cloth", "#e8cf98", { emissive: "#ffa840", emissiveIntensity: 1, roughness: 1, bump: 0.01, side: THREE.DoubleSide });
  mesh(bedLamp, new THREE.CylinderGeometry(0.13, 0.24, 0.28, 48, 1, true), shade, 0, 0.16, 0);
  for (const [y, r] of [[0.02, 0.24], [0.3, 0.13]]) mesh(bedLamp, new THREE.TorusGeometry(r, 0.008, 8, 48), brass, 0, y, 0).rotation.x = Math.PI / 2;
  dress(bedLamp);
  const shadeGlow = glowing(bedLamp, "#ffcf70", 0, 0.16, 0.1);
  const shadeLight = new THREE.PointLight("#ffcf7a", 0, 7, 1.5);
  shadeLight.position.set(0.1, 0.3, 0.6);
  bedLamp.add(shadeLight);

  // ---- Grandpa Whale
  const whale = group(scene, -4.2, 0, 70);
  whale.rotation.y = 0.38;
  const whaleBody = group(whale);
  const blue = real("whale", "#33597c", { roughness: 0.5, bump: 0.1, other: "#d6d8d0", clearcoat: 0.45, clearcoatRoughness: 0.34 });
  const fins = real("leather", "#2c4f70", { roughness: 0.5, bump: 0.04, scale: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.34 });
  // one body, from the round head to the thin tail
  const bulk = new THREE.SphereGeometry(1, 160, 110);
  const at = bulk.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const thin = z < 0 ? 1 - 0.45 * (-z) ** 1.6 : 1;
    at.setXYZ(i, x * 3.4 * thin, y * 2.75 * thin + (z < 0 ? 1.1 * z * z : 0), z * (z < 0 ? 8.2 : 5.2));
  }
  bulk.computeVertexNormals();
  mesh(whaleBody, bulk, blue);
  const tail = group(whaleBody, 0, 1, -7.6);
  const fluke = (parent, long, wide, d) => {
    const g3 = new THREE.SphereGeometry(1, 60, 30);
    const p = g3.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const out3 = p.getX(i) * 0.5 + 0.5;
      p.setXYZ(i, d * out3 * long, p.getY(i) * 0.2 * (1.1 - out3 * 0.8), p.getZ(i) * wide * (1 - out3 * 0.55) - out3 * out3 * long * 0.45);
    }
    if (d < 0) g3.index.array.reverse();
    g3.computeVertexNormals();
    return mesh(parent, g3, fins);
  };
  for (const d of [-1, 1]) {
    fluke(tail, 2.9, 1.1, d).rotation.z = d * 0.2;
    const fin = fluke(whaleBody, 3.1, 0.95, d);
    fin.position.set(d * 2.7, -0.7, 1.6);
    fin.rotation.z = -d * 0.4;
  }
  // barnacles of a hundred years
  const chalk = real("stone", "#b8b2a0", { roughness: 1, bump: 0.02, scale: 3, other: "#6e6a5c" });
  const cup = new THREE.CylinderGeometry(0.45, 1, 0.8, 14, 3);
  for (let n = 0; n < 46; n++) {
    const herd = n % 4;
    const a = [-0.95, 0.75, 1.15, -1.5][herd] + (hash(n) - 0.5) * 0.34;
    const e = [0.62, 0.95, 0.3, 0.7][herd] + (hash(n + 50) - 0.5) * 0.3;
    const way = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const place = new THREE.Vector3(way.x * 3.4, way.y * 2.75, way.z * 5.2);
    const cone = mesh(whaleBody, cup, chalk, ...place.toArray());
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(way.x / 3.4, way.y / 2.75, way.z / 5.2).normalize());
    cone.scale.setScalar(0.05 + hash(n + 90) * 0.1);
  }
  const whaleFace = group(whaleBody, 0, 0.55, 0);
  const setWhale = realFace(whaleFace, { size: 0.5, gap: 1.45, mouthY: -1.3, eyeZ: 4.42, mouthZ: 5.06, iris: "#5a6f8c", brow: "#e9e6dc", lid: blue, lips: real("leather", "#8d8f94", { roughness: 0.4, bump: 0.03, scale: 0.6, clearcoat: 0.6 }), bend: 0.24, lip: 0.95, bushy: 1.5 });
  const white = hairOf("#efece2");
  for (const d of [-1, 1]) {
    for (const layer of [0, 1, 2]) {
      const half = mesh(whaleFace, tuft(220, 0.62, 0.007, d * 1.25, 0.75, 5 + layer * 7 + d), white, d * (0.5 - layer * 0.06), -0.82 + layer * 0.07, 5.06 + layer * 0.05);
      half.scale.set(1.15, 1.15, 1.3);
      half.rotation.set(0, d * 0.22, -d * 0.3);
    }
    ball(whaleFace, 0.46, 0.28, 0.14, blush("#c8686a", 0.35), d * 2.1, -0.7, 4.12).rotation.y = d * 0.5;
  }
  dress(whaleBody);
  // falling and rising water: long streaks that run up the column
  const streaks = document.createElement("canvas");
  streaks.width = streaks.height = 256;
  const wet = streaks.getContext("2d").createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    // the same at both edges, so it can repeat
    const [u, v] = [(x / 256) * TAU, (y / 256) * TAU];
    const n = bumps(Math.cos(u) * 4 + 9, Math.sin(u) * 4 + 9, Math.cos(v) * 0.7 + 5) * 0.6 + bumps(Math.cos(u) * 11 + 20, Math.sin(u) * 11 + 20, Math.sin(v) * 1.1 + 5) * 0.4;
    const foam = clamp((n - 0.36) * 3.2);
    wet.data.set([150 + 100 * foam, 190 + 60 * foam, 215 + 38 * foam, 70 + 175 * foam], (y * 256 + x) * 4);
  }
  streaks.getContext("2d").putImageData(wet, 0, 0);
  const run = new THREE.CanvasTexture(streaks);
  run.colorSpace = THREE.SRGBColorSpace;
  run.wrapS = run.wrapT = THREE.RepeatWrapping;
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.75, 1, 40, 1, true), new THREE.MeshStandardMaterial({ map: run, transparent: true, roughness: 0.3, emissive: "#5f86a8", emissiveIntensity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  jet.renderOrder = -2;
  scene.add(jet);
  // ---- the cloud nobody wanted
  const puffy = group(scene);
  const puffyBody = group(puffy);
  const VAPOR = { roughness: 1, bump: 0.03, emissive: "#5a6494", emissiveIntensity: 0.3 };
  const vapor = real("vapor", "#a3abc4", VAPOR);
  const veil = real("vapor", "#a3abc4", { ...VAPOR, transparent: true, melt: true });
  const PARTS = [[-2.9, -0.1, 0, 1.3], [-1.7, 0.75, -0.2, 1.55], [0, 1.05, -0.3, 1.75], [1.7, 0.7, -0.2, 1.5], [2.9, -0.15, 0, 1.25], [-1.6, -0.75, 0.3, 1.35], [0.1, -0.95, 0.3, 1.5], [1.7, -0.75, 0.3, 1.3]];
  // only the face is solid, and it melts into hundreds of puffs
  orb(puffyBody, 2.15, 1.6, 1.9, veil, 0, 0, 0.2).castShadow = false;
  const EDGE = Array.from({ length: 440 }, (_, i) => {
    const [x, y, z, r] = PARTS[i % 8];
    const a = hash(i + 0.3) * TAU;
    const e = Math.sqrt(hash(i + 0.65));
    const p = [x + Math.cos(a) * r * e, y + Math.sin(a) * r * 0.85 * e, z + (hash(i + 0.7) * 1.5 - 0.5) * r * Math.sqrt(1.02 - e * e)];
    return { p, r: 0.62 + hash(i + 0.9) * 0.6, shade: Math.min(4, Math.max(0, Math.round(1.9 + Math.sin(a) * e * 2.1 + p[1] * 0.45 + (hash(i + 0.2) - 0.5) * 0.6))) };
  });
  // and the two arms
  for (let i = 0; i < 36; i++) {
    const d = i % 2 ? 1 : -1;
    EDGE.push({ d, p: [d * (2.5 + (hash(i + 0.4) - 0.5) * 0.8), -0.35 + (hash(i + 0.5) - 0.5) * 0.5, 1.35 + hash(i + 0.6) * 0.35], r: 0.34 + hash(i + 0.8) * 0.16, shade: 2 + (i % 3) });
  }
  const cloudFace = group(puffyBody, 0, 0.4, 0);
  const setCloud = realFace(cloudFace, { size: 0.36, gap: 0.6, mouthY: -0.82, eyeZ: 1.9, mouthZ: 2.08, iris: "#5a6cab", brow: "#4a4f70", lid: vapor, lips: real("vapor", "#8a6f90", { bump: 0.05, roughness: 0.7 }), bend: 0.2, lip: 0.42, bushy: 1.2 });
  const blushes = [-1, 1].map((d) => {
    const b = ball(cloudFace, 0.42, 0.27, 0.1, blush("#e0527c", 1), d * 1.12, -0.5, 1.82);
    b.rotation.y = d * 0.5;
    return b;
  });
  dress(puffyBody);
  const tear = ball(cloudFace, 0.1, 0.14, 0.08, new THREE.MeshPhysicalMaterial({ color: "#a9dcff", roughness: 0.05, emissive: "#6ab8ff", emissiveIntensity: 0.5 }), 0.75, -0.4, 2.1);

  // ---- the Moon
  const luna = group(scene, 2, SKY + 9, -45);
  const pearl = real("moon", "#cfc6b2", { roughness: 1, bump: 0.5, other: "#7d776c", emissive: "#ffe2ac", emissiveIntensity: 0.1 });
  mesh(luna, new THREE.SphereGeometry(10, 200, 140), pearl);
  const lunaFace = group(luna, 0, 0.8, 0);
  const setMoon = realFace(lunaFace, { size: 1.15, gap: 2.2, mouthY: -3, eyeZ: 9.45, mouthZ: 9.85, iris: "#6f7fa8", brow: "#8f8775", lid: pearl, lips: real("moon", "#a8907c", { bump: 0.15, roughness: 0.8, other: "#7a6a5c" }), bend: 0.05, lip: 1.2, bushy: 1.1 });
  for (const d of [-1, 1]) ball(lunaFace, 1.4, 0.9, 0.2, blush("#d07a60", 0.4), d * 4.1, -1.9, 8.95).rotation.y = d * 0.42;
  dress(luna);
  const lunaGlow = glowing(scene, "#e8ecff", 2, SKY + 9, -50);
  lunaGlow.renderOrder = -2;

  // ---- the road of light
  const roadLook = new THREE.ShaderMaterial({
    uniforms: { power: { value: 0 }, clock: { value: 0 } },
    vertexShader: "varying vec2 at; varying vec3 n; varying vec3 v; void main(){ at = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform float power; uniform float clock; varying vec2 at; varying vec3 n; varying vec3 v; void main(){ float side = pow(abs(dot(n, v)), 1.5); float steps = 0.82 + 0.18 * sin(at.y * 260.0 - clock * 5.0); float reach = smoothstep(clamp(power, 0.0, 1.0) * 1.05, clamp(power, 0.0, 1.0) * 0.45, at.y); gl_FragColor = vec4(vec3(1.0, 0.86, 0.5), min(1.0, power + 0.25) * side * steps * reach * 0.6); }",
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const road = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 0.75, 80, 48, 1, true), roadLook);
  road.position.set(0, LAMP + 40, 0);
  road.frustumCulled = false;
  scene.add(road);

  // ---- many small lights: fireflies, drops, sparkles
  const dots = (count, size) => {
    const geometry = new THREE.BufferGeometry();
    const at = new Float32Array(count * 3);
    const color = new Float32Array(count * 3);
    geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: halo, size, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    points.frustumCulled = false;
    scene.add(points);
    return {
      points,
      count,
      put: (i, x, y, z, r, gr, b) => {
        at.set([x, y, z], i * 3);
        color.set([r, gr, b], i * 3);
      },
      done: () => {
        geometry.attributes.position.needsUpdate = true;
        geometry.attributes.color.needsUpdate = true;
      },
    };
  };
  const swarm = dots(1100, 0.85);
  const spray = dots(420, 0.8);
  const sparks = dots(160, 1.1);

  // ---- clouds: a few over the sea, and a floor of them in the sky
  const FLUFF = 330;
  const soft = puffs(scene, 1400);
  const fluffColor = new THREE.Color();
  const cloudColors = Array.from({ length: 5 }, () => new THREE.Color());
  const foamColor = new THREE.Color("#c9dbe8");
  let banks = [];
  const puff = (i, x, y, z, r) => {
    if (r < 0.05) return;
    for (const n of [0, 1]) banks.push({ at: [x + (hash(i + n * 900 + 0.2) - 0.5) * r * 1.7 * n, y + (hash(i + 0.4) - 0.35) * r * 0.9 * n, z + n * 0.4], r: r * (n ? 1.15 : 1.75), kind: (i + n) % 4, color: fluffColor });
  };
  // the far moon, with its dark plains
  const FAR = 220;
  const disc = document.createElement("canvas");
  disc.width = disc.height = FAR;
  const dots2 = disc.getContext("2d").createImageData(FAR, FAR);
  for (let j = 0; j < FAR; j++) for (let i = 0; i < FAR; i++) {
    const [x, y] = [(i / FAR) * 2 - 1, (j / FAR) * 2 - 1];
    const r = Math.hypot(x, y);
    const n = bumps(x * 2.2 + 11, y * 2.2 + 4, 3) * 0.6 + bumps(x * 5 + 3, y * 5, 8) * 0.28 + bumps(x * 13, y * 13, 2) * 0.12;
    const light = (1 - 0.42 * ease((n - 0.47) * 5)) * (1 - 0.18 * r ** 4);
    dots2.data.set([250 * light, 242 * light, 222 * light, 255 * clamp((1 - r) * 70)], (j * FAR + i) * 4);
  }
  disc.getContext("2d").putImageData(dots2, 0, 0);

  const small = document.createElement("canvas");
  small.width = W / 4;
  small.height = H / 4;
  const s2 = small.getContext("2d");
  let air = null;
  const heaven = picture(W / 2, H / 2, (c) => (air = c));
  heaven.generateMipmaps = false;
  heaven.minFilter = THREE.LinearFilter;
  scene.background = heaven;
  const point = new THREE.Vector3();
  const onPicture = (x, y, z) => {
    point.set(x, y, z).project(camera);
    return [((point.x + 1) * W) / 2, ((1 - point.y) * H) / 2];
  };

  const render = (clock) => {
    const C = clamp(clock, 0, timeline.at(-1).start + timeline.at(-1).seconds - 0.001);
    const entry = timeline.findLast((s) => C >= s.start);
    const t = C - entry.start;
    const v = entry.voiceSeconds || entry.seconds;
    const said = Math.max(0, t - 0.12);
    const shotOf = (s, at) => SHOTS[s.id]({ t: at, k: clamp(at / s.seconds), v: s.voiceSeconds || s.seconds, q: clamp((at - 0.12) / (s.voiceSeconds || s.seconds)), C: s.start + at });
    const D = shotOf(entry, t);
    const set = D.set ?? "isle";
    const high = set === "sky";
    const dawn = D.dawn ?? 0;
    const level = said < v && entry.env.length ? (entry.env[Math.min(entry.env.length - 1, Math.floor(said * 60))] + entry.env[Math.min(entry.env.length - 1, Math.floor(said * 60) + 2)]) / 2 : 0;
    const blinks = (n) => ((C + n * 1.37) % (3.1 + n * 0.23) < 0.13 ? 0 : 1);
    /** A mood, the way somebody looks, blinks and speaks. */
    const face = (who, n, a = {}) => {
      const m = { open: [1, 1], look: [0, 0], ...MOODS[a.mood ?? "calm"] };
      if (a.look) m.look = a.look;
      if (a.brave) Object.assign(m, { mouth: "smile", open: [0.9, 0.9] });
      if (a.mood !== "sleep") m.open = m.open.map((o, i) => o * (a.wink ? i : blinks(n)));
      if (a.wink) m.open = [0, 1];
      if (entry.by === who && said < v) {
        const round = ["sad", "scared", "brrr", "wow", "tired", "dizzy"].includes(a.mood);
        Object.assign(m, { mouth: round ? "oh" : "happy", wide: 0.35 + level * (round ? 1 : 1.1) });
      }
      return m;
    };

    // ---- light
    const focus = set === "sea" ? [0, 2, 74] : high ? [0, SKY, 0] : [0, 0, 0];
    moonlight.position.set(focus[0] - 9, focus[1] + 17, focus[2] + 14);
    moonlight.target.position.set(...focus);
    hemi.intensity = (high ? 1.25 : set === "sea" ? 0.9 : 0.72) + dawn * 0.4;
    moonlight.intensity = (high ? 1.7 : set === "sea" ? 1.45 : 1.1) + dawn * 0.5;
    moonlight.color.set(mix("#d3dcf0", "#ffc9a8", dawn * 1.3));
    scene.environment = dawn > 0.2 ? morning : night;
    scene.environmentIntensity = 0.85;
    tick(C);
    banks = [];
    scene.fog.near = high ? 45 : set === "high" ? 70 : 38;
    scene.fog.far = high ? 170 : set === "high" ? 150 : 120;
    const lamp = D.lamp ?? 1 + 0.05 * sin(C * 17);
    bulb.emissiveIntensity = Math.min(1.2, lamp) * 2.2;
    bulb.color.set(mix("#5d6488", "#fff3c9", lamp));
    lampLight.intensity = Math.min(1.3, lamp) * 85;
    warm.intensity = Math.min(1.2, lamp) * 17;
    lampGlow.scale.setScalar(Math.max(0.001, Math.min(1.25, lamp) * (set === "sea" ? 9 : set === "high" ? 16 : 6.5)));

    // ---- the sea
    const wild = D.rock ? 0.3 : 0.06;
    sea.visible = !high;
    const seaZ = set === "sea" ? 60 : -15;
    const swell = D.swell ?? 0;
    const top = (x, z) => wave(x, z, C, wild) + (swell ? swell * 1.5 * Math.exp(-((x + 4.2) ** 2 + (z - 72) ** 2) / 14) : 0);
    if (sea.visible) {
      sea.position.z = seaZ;
      const tops = sea.geometry.attributes.color.array;
      const deep = new THREE.Color(mix("#0b2c44", "#3d5a78", dawn * 1.6));
      const foam = new THREE.Color(mix("#6f9db4", "#f0c4b4", dawn));
      for (let i = 0; i < water.count; i++) {
        const y = top(flat[i * 3], flat[i * 3 + 2] + seaZ);
        water.setY(i, y);
        const f = clamp((y - 0.1) / 0.42) ** 2 * 0.75;
        tops[i * 3] = lerp(deep.r, foam.r, f);
        tops[i * 3 + 1] = lerp(deep.g, foam.g, f);
        tops[i * 3 + 2] = lerp(deep.b, foam.b, f);
      }
      water.needsUpdate = true;
      sea.geometry.attributes.color.needsUpdate = true;
      sea.geometry.computeVertexNormals();
    }

    // ---- Finn
    const F = D.finn ?? { mood: "calm" };
    const hop = (F.hop ?? 0) * Math.abs(sin(t * 6));
    const breath = F.breath ?? 0;
    body.position.set(F.strain ? sin(C * 40) * 0.03 : 0, hop * 0.22 + (F.strain ? Math.abs(sin(t * 5)) * 0.12 : 0), 0);
    body.rotation.set((F.lean ?? 0) * 0.08 + (F.nod ? 0.05 + 0.04 * sin(C * 1.7) : 0), 0, sin(C * 1.4) * 0.018 + (F.shy ? 0.03 : 0));
    body.scale.set(1 - hop * 0.03 + breath * 0.07, 1 + hop * 0.05 + sin(C * 2.2) * 0.006 + breath * 0.03, 1 - hop * 0.03 + breath * 0.07);
    setFinn(face("finn", 1, F));
    const held = HANDS[F.hands ?? "rest"];
    hands.forEach((h, i) => {
      const d = i ? 1 : -1;
      h.position.set(held[0] * d, held[1] + sin(C * 2.4 + i) * 0.05 + (F.hands === "up" ? sin(C * 8 + i) * 0.1 : 0), held[2]);
      h.rotation.set(0, d * 0.2, -d * 0.25);
      if (F.wave && i) {
        h.position.set(2.1, 4.3, 0.8);
        h.rotation.z = sin(t * 9) * 0.5 - 0.2;
      }
    });

    // ---- the cloud, before those who sit on it
    const N = D.cloud;
    puffy.visible = !!N;
    const size = (N?.s ?? 1) * 1.15;
    const cloudAt = N && [N.x ?? 0, (high ? SKY + 1.6 : 0) + (N.y ?? 0) + sin(C * 1.1) * 0.08 + Math.abs(sin(t * 6)) * (N.hop ?? 0) * 0.3, N.z ?? 0];
    if (N) {
      const sq = N.squash ?? 0;
      puffy.position.set(...cloudAt);
      puffy.position.x += (N.shake ?? 0) * sin(C * 40) * 0.04;
      puffy.rotation.z = N.rz ?? 0;
      puffy.scale.setScalar(size);
      puffyBody.scale.set(1 + sq * 0.14, 1 - sq * 0.22, 1 + (N.stretch ? 0.15 : 0));
      for (const m of [vapor, veil]) {
        m.color.set(mix("#a9adba", "#f0b4c6", N.pink ?? 0));
        m.emissive.set(mix("#5c627c", "#c86088", N.pink ?? 0));
      }
      setCloud(face("cloud", 2, N));
      blushes.forEach((b) => (b.material.opacity = 0.25 + 0.75 * (N.pink ?? 0)));
      tear.visible = (N.tear ?? 0) > 0.02;
      tear.position.y = -0.4 - 0.5 * (N.tear ?? 0);
      tear.scale.set(0.1, 0.14, 0.08);
    }
    const carried = (at) => [cloudAt[0] + at[0] * size, cloudAt[1] + (at[1] - (N.squash ?? 0) * 0.5) * size, cloudAt[2] + at[2] * size];

    // ---- Pip
    const P = D.pip ?? (set === "isle" && dawn === 0 ? { mood: "calm" } : null);
    boat.visible = !!P;
    let boatSize = 1;
    if (P) {
      let at;
      if (P.on === "cloud") {
        at = carried(P.at);
        boatSize = N.s ?? 1;
      } else if (P.at?.length === 3) at = P.at;
      else {
        const [x, z] = P.at ?? (set === "sea" ? [0, SEA] : PIP);
        at = [x, top(x, z) - 0.12, z];
      }
      const still = P.on === "cloud" || P.at?.length === 3;
      boat.position.set(at[0], at[1] + Math.abs(sin(t * 7)) * (P.hop ?? 0) * 0.28, at[2]);
      boat.rotation.set(still ? 0 : (wave(at[0], at[2] - 1, C, wild) - wave(at[0], at[2] + 1, C, wild)) * 0.4, (P.ry ?? (set === "isle" ? -0.35 : 0.15)) + (P.spin ?? 0) * sin(t * 2.5) * 0.5, sin(C * 1.6) * (still ? 0.03 : 0.06) + (P.rock ?? 0) * sin(C * 5) * 0.1);
      boat.scale.setScalar(boatSize);
      boatLamp.intensity = high ? 5 : 8;
      setBoat({ ...face("pip", 3, P), shine: 0.1 });
      boat.updateMatrixWorld(true);
    }
    /** Where somebody is: in the boat, on the cloud, or just there. */
    const place = (a) => (a.on === "pip" ? boat.localToWorld(point.set(...a.at)).toArray() : a.on === "cloud" ? carried(a.at) : a.at);

    // ---- Nova
    const shining = (b) => {
      gold.emissiveIntensity = 0.05 + 0.42 * b;
      gold.color.set(mix("#77705f", "#f3b52e", b * 1.8));
      gold.userData.real.uOther.value.set(mix("#4e493f", "#d06a14", b * 1.8));
      novaGlow.scale.setScalar(Math.max(0.01, b * 4.4 * (1 + 0.05 * sin(C * 6))));
      novaLight.intensity = b * 6;
    };
    const S = D.nova;
    const star = D.star ?? 0;
    nova.visible = !!S || star > 0;
    if (S) {
      const at = S.path ? S.path(t) : place(S);
      nova.position.set(at[0] + (S.shake ?? 0) * sin(C * 45) * 0.025, at[1], at[2]);
      nova.scale.setScalar((S.s ?? 1) * (S.on === "pip" ? boatSize : 1));
      novaBody.rotation.set(0, S.ry ?? (S.on ? 0 : 0.12 * sin(C * 1.2)), (S.rz ?? 0.05 * sin(C * 1.9)) + (S.spin ? C * S.spin : 0));
      novaBody.scale.set(1 + (S.squash ?? 0) * 0.35, 1 - (S.squash ?? 0) * 0.45, 1);
      shining(S.b);
      setNova({ ...face("nova", 4, S), shine: 0.1 });
    } else if (star > 0) {
      // far away in the sky, and smiling
      nova.position.set(11.5, 15.2 + sin(C * 0.8) * 0.15, -9);
      nova.scale.setScalar(1.25);
      novaBody.rotation.set(0, -0.25, 0.1 + 0.06 * sin(C * 1.3));
      novaBody.scale.setScalar(1);
      shining(star);
      setNova(face("nova", 4, { mood: entry.id === "end" && t > v * 0.6 ? "sleep" : "happy", look: [-0.6, -0.7], wink: D.starWink }));
    }
    trail.forEach((s, i) => {
      s.visible = !!S?.trail;
      if (!s.visible) return;
      const w = t - i * 0.035;
      const at = S.path ? S.path(Math.max(0, w)) : [nova.position.x, nova.position.y - i * 0.32, nova.position.z];
      s.position.set(at[0] + (hash(i) - 0.5) * 0.2, at[1] + (hash(i + 9) - 0.5) * 0.2, at[2] - 0.3);
      s.scale.setScalar(Math.max(0.01, 4.2 * S.trail * (1 - i / 22)));
      s.material.opacity = 0.75 * (1 - i / 22);
    });
    under.visible = (D.under ?? 0) > 0;
    if (under.visible) {
      under.position.set(7.4, 0.25, 6.6);
      under.scale.setScalar(D.under * (5 + 0.7 * sin(C * 3)));
    }

    // ---- Lumi
    const L = D.lumi ?? (set === "isle" && !D.cloud && dawn === 0 ? { on: "pip", at: [0.75, 3.1, 0.3], mood: "calm" } : null);
    fly.visible = !!L;
    if (L) {
      const at = place(L);
      const b = L.b ?? 1;
      fly.position.set(at[0] + (L.still ? 0 : sin(C * 1.9) * 0.08), at[1] + (L.still ? 0 : sin(C * 3.1) * 0.07) + Math.abs(sin(t * 7)) * (L.hop ?? 0) * 0.15, at[2]);
      fly.scale.setScalar(1.35);
      flyBody.rotation.set(0, (L.ry ?? 0.15) + sin(C * 1.3) * 0.12, sin(C * 3) * 0.06);
      wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (L.still ? 0.5 : sin(C * 55) * 0.75)));
      const pulse = b * (0.85 + 0.15 * sin(C * 5));
      flyGlow.scale.setScalar(pulse * 1.9);
      flyLight.intensity = pulse * 2.2;
      tailLook.emissiveIntensity = 1 + pulse;
      setFly(face("lumi", 5, L));
    }

    // ---- Crab
    const B = D.crab ?? { mood: "sleep" };
    crab.visible = set === "isle";
    if (crab.visible) {
      const shout = (B.shout ?? 0) * level;
      crab.position.set(HOUSE[0] + (B.x ?? 0), HOUSE[1] + (B.walk ? Math.abs(sin(t * 11)) * 0.07 : 0) + (B.hop ? 0.18 : 0), HOUSE[2]);
      crabBody.rotation.set(0, 0.12, B.walk ? sin(t * 11) * 0.08 : sin(C * 1.5) * 0.02);
      crabBody.scale.set(1.15 + shout * 0.06, 1.15 + shout * 0.1 + (B.mood === "sleep" ? sin(C * 1.8) * 0.02 : 0), 1.15);
      setCrab(face("crab", 6, B));
      claws.forEach((c, i) => {
        const d = i ? 1 : -1;
        c.rotation.z = d * (B.shrug ? 0.5 + 0.1 * sin(t * 4) : shout > 0.05 ? 0.35 + sin(t * 16 + i * 2) * 0.35 : 0.05 * sin(C * 2 + i));
        if (i && B.raise) c.rotation.z = 0.5 * B.raise;
      });
      const on = B.lamp ?? (B.mood === "sleep" ? 0 : 0.8);
      const carry = B.raise !== undefined || B.walk;
      bedLamp.position.set(carry ? 1.02 : 0.98, carry ? 0.45 + 0.55 * (B.raise ?? 0) : 0.02, carry ? 0.3 : 0.15);
      shade.emissiveIntensity = 0.1 + on * 1.3;
      shadeGlow.scale.setScalar(Math.max(0.01, on * 2.1));
      shadeLight.intensity = on * 5;
    }

    // ---- the whale, and his fountain
    const G = D.whale;
    whale.visible = !!G;
    if (G) {
      whale.position.y = (G.y ?? 1.5) + sin(C * 1.2) * 0.12;
      whaleBody.rotation.z = sin(C * 0.9) * 0.02;
      const fat = G.puff ?? 0;
      whaleBody.scale.set(1 + fat * 0.09, 1 + fat * 0.05, 1);
      tail.rotation.x = sin(C * 1.8) * 0.25;
      setWhale(face("whale", 7, G));
    }
    const h = D.fountain ?? 0;
    jet.visible = h > 0.05;
    if (jet.visible) for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU * 3 + C * 2;
      const r = (i % 3) * 0.55 + 0.3;
      banks.push({ at: [-4.2 + Math.cos(a) * r, 3.35 + h + sin(C * 9 + i * 2) * 0.2 - r * 0.25, 69.2 + sin(a) * r], r: 0.62 + 0.2 * sin(C * 7 + i * 3), kind: i % 4, color: foamColor });
    }
    if (jet.visible) for (let i = 0; i < 70; i++) {
      const up = (hash(i) + C * (0.5 + hash(i + 7) * 0.3)) % 1;
      const side = (hash(i + 3) * 2 - 1) * (0.75 + up * 0.75);
      banks.push({ at: [-4.2 + side, 3.5 + up * h, 69.2 + Math.sqrt(Math.max(0, 1 - side * side)) * 0.9], r: 0.32 + hash(i + 5) * 0.34, kind: i % 4, color: foamColor });
    }
    if (jet.visible) {
      run.repeat.set(2, Math.max(0.3, h / 7));
      run.offset.y = -C * 1.1;
      jet.scale.set(1 + 0.06 * sin(C * 20), h, 1 + 0.06 * sin(C * 23));
      jet.position.set(-4.2, 3.5 + h / 2, 69.2);
    }

    // ---- the Moon
    const M = D.moon;
    luna.visible = high && !!M;
    lunaGlow.visible = high && (!!M || !!D.halo);
    if (M) lunaGlow.position.set(2, SKY + 9, -50);
    else if (N) {
      const eye = mixed(D.cam[0], D.cam[2], clamp(t / entry.seconds));
      lunaGlow.position.set(...mixed(eye, [cloudAt[0], cloudAt[1] + 1.6, cloudAt[2]], 1.7));
    }
    lunaGlow.scale.setScalar((M ? 44 : 30) * (D.halo ?? 1) * (1 - dawn * 0.4));
    if (luna.visible) {
      luna.rotation.set(0.1, -0.06 + 0.03 * sin(C * 0.5), 0.04 * sin(C * 0.7));
      setMoon(face("moon", 8, M));
    }

    // ---- the beams, and the road
    const off = D.beamOff ?? 0;
    beamLook.uniforms.power.value = clamp(lamp, 0, 1.3) * (D.power ?? 1) * 0.62 * (1 - off) * (1 - dawn * 0.5);
    const turn = D.beam === "pip" ? Math.atan2(boat.position.x, boat.position.z) : set === "sea" ? 0.02 : 0.9 + sin(C * 0.55) * 0.9 + C * 0.25;
    beams.rotation.set(D.beam === "pip" || set === "sea" ? 0.1 : 0.07, turn, 0);
    beams.scale.setScalar(set === "sea" ? 2 : D.beam === "pip" ? 1.3 : 1);
    road.visible = (D.road ?? 0) > 0.01;
    roadLook.uniforms.power.value = D.road ?? 0;
    roadLook.uniforms.clock.value = C;

    // ---- lights and drops
    swarm.points.visible = D.swarm !== undefined;
    if (swarm.points.visible) {
      for (let i = 0; i < swarm.count; i++) {
        const age = D.swarm - hash(i) * 1.6;
        const a = hash(i + 1) * TAU;
        const r = 7 + hash(i + 2) ** 0.6 * 22;
        const go = ease((age - 0.5) / 1.6);
        const spin = a + go * 5 + C * (0.5 + hash(i + 7));
        const up = (hash(i + 8) * 34 + C * (1.5 + hash(i + 9) * 2)) % 34;
        const ring = 0.7 + hash(i + 10) * (1.2 + up * 0.03) + sin(go * Math.PI) * 2.6;
        const glow = age < 0 ? 0 : clamp(age * 4) * (0.55 + 0.45 * sin(C * 5 + i * 1.3)) * (i % 3 ? 0.7 : 1) * lerp(1, 0.75 * (1 - up / 36), go);
        swarm.put(i, lerp(Math.cos(a) * r, Math.cos(spin) * ring, go), lerp(0.6 + hash(i + 5) ** 1.5 * 12, LAMP + up, go), lerp(sin(a) * r * 0.9 - 4, sin(spin) * ring, go), glow, glow * 0.88, glow * 0.36);
      }
      swarm.done();
    }
    const W0 = D.drops;
    spray.points.visible = (!!W0 && W0.since > 0 && W0.since < 2.2) || h > 0.05 || !!S?.wet || D.bubbles !== undefined;
    if (spray.points.visible) {
      for (let i = 0; i < spray.count; i++) {
        const a = hash(i) * TAU;
        if (h > 0.05) {
          const life = (C * (0.7 + hash(i + 1) * 0.5) + hash(i + 2)) % 1;
          const r = 1 + life * (1.6 + hash(i + 3) * 1.6);
          const gl = (1 - life) * 0.55;
          spray.put(i, -4.2 + Math.cos(a) * r, 3.6 + h + life * 1.6 - life * life * 8, 69.2 + sin(a) * r, gl * 0.75, gl * 0.9, gl);
        } else if (W0) {
          const s = W0.since;
          const speed = (1.2 + hash(i + 1) * 2.4) * W0.size;
          const y = (4 + hash(i + 2) * 5) * Math.sqrt(W0.size) * s - 7 * s * s;
          const gl = y < -0.2 || s <= 0 || i > 130 * W0.size ? 0 : 0.34 * clamp(2.2 - s) * clamp(s * 3);
          spray.put(i, W0.at[0] + Math.cos(a) * speed * s, W0.at[1] + y, W0.at[2] + sin(a) * speed * s, gl * 0.75, gl * 0.9, gl);
        } else if (S?.wet) {
          const life = (C * 1.1 + hash(i + 1)) % 1;
          const gl = i < 14 ? 0.5 * (1 - life) : 0;
          spray.put(i, S.at[0] + (hash(i) - 0.5) * 1.3, S.at[1] - 0.3 - life * life * 1, S.at[2] + 0.35, gl * 0.6, gl * 0.85, gl);
        } else {
          const life = (C * 0.8 + hash(i + 1)) % 1;
          const r = hash(i + 2) * 4.4;
          const gl = 0.5 * clamp(D.bubbles) * sin(life * Math.PI);
          const x = -4.2 + Math.cos(a) * r;
          const z = 72 + sin(a) * r;
          spray.put(i, x, top(x, z) + life * 0.6, z, gl * 0.75, gl * 0.9, gl);
        }
      }
      spray.done();
    }
    const burst = D.sparkle;
    sparks.points.visible = !!burst && burst.since > 0;
    if (sparks.points.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const a = hash(i) * TAU;
        const e = Math.acos(hash(i + 1) * 2 - 1);
        const r = (1 - Math.exp(-burst.since * 2.2)) * (2 + hash(i + 2) * 5);
        const gl = Math.max(0, 1 - burst.since / 2.4) * (0.6 + 0.4 * sin(C * 12 + i));
        sparks.put(i, burst.at[0] + Math.cos(a) * sin(e) * r, burst.at[1] + Math.cos(e) * r, burst.at[2] + sin(a) * sin(e) * r, gl, gl * 0.88, gl * 0.45);
      }
      sparks.done();
    }

    // ---- the clouds around
    fluffColor.set(mix(high ? "#7f8bb8" : "#4a5680", "#f2b7a6", dawn * 1.4));
    if (N) {
      cloudColors.forEach((c, i) => c.copy(vapor.color).lerp(tone.set(mix("#b4c4f0", "#ffdcd0", dawn * 1.5)), 0.3 + i * 0.08).multiplyScalar((high ? 0.6 : 0.5) + i * 0.15));
      puffy.updateMatrixWorld(true);
      EDGE.forEach(({ p: [x, y, z], r, shade: s, d }, i) => banks.push({ at: puffyBody.localToWorld(point.set(x + sin(C * 0.6 + i) * 0.05, y + (d ? sin(C * 2 + d) * 0.08 + (N.hop ? 0.5 : 0) : 0), z)).toArray(), r: r * size, kind: i % 4, color: cloudColors[s] }));
    }
    for (let i = 0; i < FLUFF; i++) {
      const c = Math.floor(i / 6);
      const r0 = 1 + hash(i + 400) * 1.2;
      const dx = (hash(i + 500) - 0.5) * 5;
      const dy = (hash(i + 600) - 0.5) * 1;
      const dz = (hash(i + 700) - 0.5) * 2.4;
      if (D.rush !== undefined) {
        // they fly by, close at both sides and under him
        const z = 26 - ((hash(c) * 100 - D.rush * 46 + 1000) % 100);
        const d = c % 2 ? 1 : -1;
        puff(i, d * (7 + hash(c + 50) * 26) + dx, SKY - 5 + hash(c + 90) * 11 + dy, -z + dz - 30, r0 * 1.3);
      } else if (high) {
        const a = hash(c) * TAU;
        const far = 12 + hash(c + 50) * 48;
        puff(i, Math.cos(a) * far * 1.3 + dx * 1.6 + sin(C * 0.15 + c) * 0.8, SKY - 4.6 - hash(c + 90) * 2.6 + dy, sin(a) * far - 14 + dz * 1.6, r0 * 1.9);
      } else if (set === "high") {
        if (c < 26) puff(i, (c % 2 ? 1 : -1) * (15 + hash(c) * 34) + dx * 1.4 + t * 0.7, 26 + hash(c + 90) * 10 + dy, (hash(c + 50) - 0.5) * 70 + (hash(c + 51) > 0.5 ? 26 : -26) + dz, r0 * 1.5);
        else puff(i, 0, -50, 0, 0.01);
      } else if (c < 12) puff(i, (c % 2 ? 1 : -1) * (19 + hash(c) * 24) + dx * 1.2 + sin(C * 0.2 + c) * 1.5, 13 + hash(c + 90) * 9 + dy, (set === "sea" ? 34 : -20) - hash(c + 50) * 16 + dz, r0 * 1.2);
      else puff(i, 0, -50, 0, 0.01);
    }

    // ---- the camera
    const [e0, a0, e1, a1] = D.cam;
    const k = clamp(t / entry.seconds);
    const glide = k * 0.65 + ease(k) * 0.35;
    const aim = mixed(a0, a1, glide);
    const jolt = (entry.id === "bright" ? Math.max(0, 1 - Math.abs(t - v * 0.45) / 0.5) * 0.12 : 0) + (D.rush !== undefined ? 0.05 : 0) + (h > 0.05 && entry.id === "blow" ? 0.06 : 0);
    camera.position.set(...mixed(e0, e1, glide));
    camera.position.x += sin(C * 0.7) * 0.05 + sin(C * 71) * jolt;
    camera.position.y += sin(C * 0.9) * 0.04 + sin(C * 83) * jolt;
    camera.lookAt(...aim);
    camera.updateMatrixWorld();
    soft.draw(banks, camera);

    // ---- the sky behind it all
    const beyond = mixed(camera.position.toArray(), aim, 12);
    const horizon = high || camera.position.y > 14 ? H * 1.08 : clamp(onPicture(beyond[0], 0, beyond[2])[1], 100, H * 1.2);
    air.setTransform(0.5, 0, 0, 0.5, 0, 0);
    const heights = air.createLinearGradient(0, horizon - 1250, 0, horizon + 30);
    for (const [at, night, morning] of [[0, "#040818", "#22305c"], [0.5, "#0c1735", "#5d6090"], [0.82, "#22335c", "#d48d88"], [1, "#4a5c82", "#f5c698"]]) heights.addColorStop(at, mix(night, morning, dawn * 1.5));
    air.globalAlpha = 1;
    air.fillStyle = heights;
    air.fillRect(0, 0, W, H);
    scene.fog.color.set(mix(high ? "#1c2a50" : "#26375f", "#d49a90", dawn * 1.2));
    const pan = (Math.atan2(aim[0] - camera.position.x, camera.position.z - aim[2]) * W) / 1.05;
    for (let i = 0; i < 260; i++) {
      air.globalAlpha = (1 - dawn * 1.3 > 0 ? 1 - dawn * 1.3 : 0) * (0.35 + 0.65 * hash(i + 5)) * (0.65 + 0.35 * sin(C * 3 + i * 1.7));
      air.fillStyle = ["#ffffff", "#ffe9b8", "#c8d8ff"][i % 3];
      air.beginPath();
      air.arc((((hash(i) * W * 1.3 - pan * 0.6) % (W * 1.3)) + W * 1.3) % (W * 1.3), hash(i + 17) * Math.max(0, horizon - 40), 1.1 + hash(i + 40) ** 2 * 3.2, 0, TAU);
      air.fill();
    }
    if (!high && set !== "high" && !D.star && !(S?.path && entry.id === "fall")) {
      // the Moon, seen from below
      air.globalAlpha = 1 - dawn * 0.5;
      const mx = W * 0.2 - pan * 0.8;
      const my = Math.min(230, horizon - 330);
      const around = air.createRadialGradient(mx, my, 40, mx, my, 300);
      around.addColorStop(0, "rgba(255,244,214,.5)");
      around.addColorStop(1, "rgba(255,244,214,0)");
      air.fillStyle = around;
      air.fillRect(0, 0, W, H);
      air.drawImage(disc, mx - 74, my - 74, 148, 148);
    }
    air.globalAlpha = 1;
    heaven.needsUpdate = true;
    const sharp = camera.position.distanceTo(point.set(...aim));
    shoot(sharp, clamp(42 / sharp, 2, 9), C);
    g.globalAlpha = 1;
    g.drawImage(renderer.domElement, 0, 0);

    // ---- everything bright glows
    s2.globalCompositeOperation = "copy";
    s2.filter = "contrast(1.9) brightness(.95) blur(8px)";
    s2.drawImage(out, 0, 0, small.width, small.height);
    g.save();
    g.globalCompositeOperation = "screen";
    g.globalAlpha = 0.42;
    g.drawImage(small, 0, 0, W, H);
    g.restore();
    const edge = g.createRadialGradient(W / 2, H / 2, H * 0.62, W / 2, H / 2, W * 0.62);
    edge.addColorStop(0, "rgba(4,6,24,0)");
    edge.addColorStop(1, `rgba(4,6,24,${0.45 - dawn * 0.25})`);
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);

    // ---- the words that belong to the picture
    if (D.title !== undefined) {
      const away = 1 - ease((t - entry.seconds + 0.45) / 0.4);
      words.title.forEach((row, i) => write(row, W / 2, 190 + i * 165, Math.min(150, (150 * 1500) / widthOf(row, 150)), i ? "#ffd028" : "#6ab8ff", spring(t * 1.5 - 0.2 - i * 0.3) * away, sin(C * 1.4) * 0.008));
    }
    if (D.end !== undefined) write(words.end, W * 0.36, 300, 170, "#ffd028", spring((t - v - 0.5) * 1.2), sin(C * 1.6) * 0.015);
    // the film opens and closes in the dark
    const dark = Math.max(1 - ease(C / 0.5), entry.id === "end" ? ease((t - entry.seconds + 1) / 0.9) : 0);
    if (dark > 0) {
      g.fillStyle = `rgba(3,5,18,${dark})`;
      g.fillRect(0, 0, W, H);
    }
    return out;
  };
  return { render };
}
