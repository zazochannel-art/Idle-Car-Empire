// What the 3D nursery songs of scripts/story-video.mjs share (story-bus.js, story-train.js, story-sea.js):
// toy-like building blocks, the words on the picture, and the band.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const TAU = Math.PI * 2;
export const PAINT = ["#ff2b3f", "#ffdc00", "#2fcf4a", "#2387ff"];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Grows past its size and settles. */
export const spring = (x) => (x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(x * 11));

export const DAY = [[0, "#2f9dff"], [0.35, "#7fd0ff"], [0.62, "#d8f6ff"], [1, "#fff6dc"]];

/** `sky` is a list of [height, color]; without one the picture is see-through behind the scene. */
export function kit(W, H, { sky = null, fog = ["#c9f1ff", 45, 120], glow = ["#e8f7ff", "#8fd36a", 1.1] } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !sky, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const g = out.getContext("2d");

  const scene = new THREE.Scene();
  const light = new THREE.PMREMGenerator(renderer);
  scene.environment = light.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog(...fog);
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.5, 300);
  scene.add(new THREE.HemisphereLight(...glow));
  const sun = new THREE.DirectionalLight("#fff3d6", 2.3);
  sun.position.set(9, 20, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 18, bottom: -16, near: 1, far: 70 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const picture = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  if (sky) scene.background = picture(16, 1024, (c, w, h) => {
    const air = c.createLinearGradient(0, 0, 0, h);
    sky.forEach(([at, color]) => air.addColorStop(at, color));
    c.fillStyle = air;
    c.fillRect(0, 0, w, h);
  });

  // ---- building blocks
  const gloss = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2, ...extra });
  const shared = new Map();
  const mat = (color) => {
    if (!shared.has(color)) shared.set(color, gloss(color));
    return shared.get(color);
  };
  const mesh = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, typeof material === "string" ? mat(material) : material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const BALL = new THREE.SphereGeometry(1, 40, 28);
  const ball = (parent, rx, ry, rz, material, x, y, z) => {
    const m = mesh(parent, BALL, material, x, y, z);
    m.scale.set(rx, ry, rz);
    return m;
  };
  const box = (parent, w, h, d, material, x, y, z, r = 0.15) => mesh(parent, new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), material, x, y, z);
  const tube = (parent, r, h, material, x, y, z, top = r) => mesh(parent, new THREE.CylinderGeometry(top, r, h, 28), material, x, y, z);
  const pill = (parent, r, long, material, x, y, z) => mesh(parent, new THREE.CapsuleGeometry(r, long, 8, 20), material, x, y, z);
  const group = (parent, x = 0, y = 0, z = 0) => {
    const it = new THREE.Group();
    it.position.set(x, y, z);
    parent.add(it);
    return it;
  };
  /** A round eye that looks ahead; returns the part that blinks. */
  const eye = (parent, r, x, y, z, iris = "#4a2a12") => {
    const e = group(parent, x, y, z);
    ball(e, r, r * 1.12, r * 0.62, "#ffffff", 0, 0, 0);
    ball(e, r * 0.66, r * 0.74, r * 0.3, iris, 0, -r * 0.02, r * 0.42);
    ball(e, r * 0.42, r * 0.5, r * 0.22, "#12121c", 0, -r * 0.02, r * 0.56);
    const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    ball(e, r * 0.17, r * 0.19, r * 0.07, shine, -r * 0.2, r * 0.24, r * 0.75).castShadow = false;
    ball(e, r * 0.08, r * 0.09, r * 0.05, shine, r * 0.18, -r * 0.2, r * 0.76).castShadow = false;
    return e;
  };

  /** An open, laughing mouth. */
  const lips = new THREE.Shape();
  lips.moveTo(-0.66, 0.1);
  lips.quadraticCurveTo(0, -0.04, 0.66, 0.1);
  lips.bezierCurveTo(0.6, -0.62, -0.6, -0.62, -0.66, 0.1);
  const laugh = new THREE.ExtrudeGeometry(lips, { depth: 0.06, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 24 });
  const PAPERS = 160;
  const papers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.13, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), PAPERS);
  papers.frustumCulled = false;
  scene.add(papers);
  for (let i = 0; i < PAPERS; i++) papers.setColorAt(i, new THREE.Color([...PAINT, "#ff7ac0", "#a66bff"][i % 6]));
  const dummy = new THREE.Object3D();
  /** Paper rain, `fall` seconds after it began; below zero there is none. */
  const shower = (fall) => {
    papers.visible = fall >= 0;
    if (fall < 0) return;
    for (let i = 0; i < PAPERS; i++) {
      const y = 15 - ((hash(i + 3) * 15 + fall * (2.4 + hash(i + 7) * 2)) % 15);
      dummy.position.set((hash(i) - 0.5) * 11 + Math.sin(fall * 2 + i) * 0.4, y + (fall < 1.2 ? (1 - ease(fall / 1.2)) * 14 : 0), (hash(i + 13) - 0.5) * 12);
      dummy.rotation.set(fall * (2 + hash(i) * 4) + i, fall * 3 + i, i);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      papers.setMatrixAt(i, dummy.matrix);
    }
    papers.instanceMatrix.needsUpdate = true;
  };

  // ---- the words
  const FACE = '"Segoe UI Black", "Arial Black", sans-serif';
  const write = (s, x, y, px, fill, size = 1, tilt = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.scale(size, size);
    g.font = `900 ${px}px ${FACE}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = px * 0.34;
    g.strokeStyle = "#2a1b5e";
    g.strokeText(s, 0, px * 0.05);
    g.lineWidth = px * 0.2;
    g.strokeStyle = "#ffffff";
    g.strokeText(s, 0, 0);
    g.fillStyle = fill;
    g.fillText(s, 0, 0);
    g.restore();
  };
  const widthOf = (s, px) => {
    g.font = `900 ${px}px ${FACE}`;
    return g.measureText(s).width;
  };
  /** A line of the song: the word being sung jumps up and turns into its color. */
  const line = (chunks, y, clock, color, shown, first) => {
    const texts = chunks.map((c, i) => (i || !first ? c.text : c.text[0].toUpperCase() + c.text.slice(1)));
    const px = Math.min(104, Math.floor((104 * 930) / (texts.reduce((s, t) => s + widthOf(t, 104), 0) + (texts.length - 1) * 31)));
    const gap = px * 0.3;
    const widths = texts.map((t) => widthOf(t, px));
    let x = 540 - (widths.reduce((a, b) => a + b, 0) + gap * (texts.length - 1)) / 2;
    chunks.forEach((c, i) => {
      const from = c.show ?? c.notes[0].at;
      const now = clock >= from - 0.04 && clock < (chunks[i + 1]?.show ?? from + 0.5);
      const hop = now ? Math.sin(Math.PI * clamp((clock - from + 0.04) / 0.28)) : 0;
      const painted = c.paint ? color : clock >= from - 0.04 ? "#ff3d8b" : "#3b2a7a";
      write(texts[i], x + widths[i] / 2, y - hop * 26, px, painted, shown * (1 + hop * 0.16), hop * 0.04 * (i % 2 ? 1 : -1));
      x += widths[i] + gap;
    });
  };
  /** The big letters of the opening and of the good-bye. */
  const title = (rows, t, clock, hello) => {
    const px = Math.min(170, Math.floor((170 * 900) / Math.max(...rows.map((s) => widthOf(s, 170)))));
    rows.forEach((row, r) => {
      let x = 540 - widthOf(row, px) / 2;
      [...row].forEach((c, i) => {
        const w = widthOf(c, px);
        const size = hello ? spring(t * 1.6 - i * 0.03 - r * 0.12 + 0.35) : spring(t * 2 - i * 0.05);
        if (c !== " " && size > 0) write(c, x + w / 2, 330 + (r - (rows.length - 1) / 2) * px * 1.2 + Math.sin(clock * 5 + i * 0.7) * 12, px, PAINT[(i + r) % 4], size, Math.sin(clock * 4 + i) * 0.05);
        x += w;
      });
    });
  };
  /** The two lines of a verse, one after the other, each on two rows. */
  const lyrics = (rows, b, clock, beat, color) => {
    const row = b < 7.8 ? 0 : 1;
    const cutAt = rows[row].findIndex((c) => c.br);
    const half = cutAt > 0 ? cutAt : Math.ceil(rows[row].length / 2);
    const shown = spring((b - row * 7.8) * beat * 4 + 0.15);
    line(rows[row].slice(0, half), 240, clock, color, shown, true);
    line(rows[row].slice(half), 372, clock, color, shown);
  };
  return { renderer, scene, camera, out, g, picture, gloss, mat, mesh, BALL, ball, box, tube, pill, group, eye, laugh, dummy, shower, write, widthOf, title, lyrics };
}

let voice = null;
let record = null;
/** The singer's track, and the finished song when there is one (scripts/story-sing.py). */
export async function load(a, { recorded } = {}) {
  voice = await a.decodeAudioData(await (await fetch("work/song.wav")).arrayBuffer());
  if (recorded) record = await a.decodeAudioData(await (await fetch("work/record.wav")).arrayBuffer());
}

/** The band: plucked strings, bass, drums and bells under the singing, with the sounds of the story. */
export function band(a, dest, timeline, { demo } = {}, story = () => {}) {
  const song = timeline[0].world.song;
  const B = song.beat;
  const end = a.createDynamicsCompressor();
  end.threshold.value = -9;
  end.ratio.value = 12;
  end.attack.value = 0.002;
  end.release.value = 0.12;
  const master = a.createGain();
  master.gain.value = 0.62;
  end.connect(master).connect(dest);
  const bus = a.createGain();
  bus.gain.value = 0.5;
  bus.connect(end);
  const singer = a.createBufferSource();
  singer.buffer = voice;
  const loud = a.createGain();
  loud.gain.value = 1.9;
  const clear = a.createBiquadFilter();
  clear.type = "highshelf";
  clear.frequency.value = 3200;
  clear.gain.value = 4;
  singer.connect(clear).connect(loud).connect(end);
  // a small room
  const room = a.createDelay(0.5);
  room.delayTime.value = 0.11;
  const back = a.createGain();
  back.gain.value = 0.28;
  const wet = a.createGain();
  wet.gain.value = 0.16;
  loud.connect(room);
  room.connect(back).connect(room);
  room.connect(wet).connect(end);
  singer.start(0);

  const hz = (half) => 220 * 2 ** (half / 12);
  const note = (f, at, long, level, type = "triangle", to = f) => {
    const o = a.createOscillator();
    const v = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + long);
    v.gain.setValueAtTime(0.0001, at);
    v.gain.linearRampToValueAtTime(level, at + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(v).connect(bus);
    o.start(at);
    o.stop(at + long + 0.02);
  };
  const hiss = a.createBuffer(1, a.sampleRate, a.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = hash(i + 0.5) * 2 - 1;
  const noise = (at, long, level, type, from, to = from) => {
    const s = a.createBufferSource();
    const f = a.createBiquadFilter();
    const v = a.createGain();
    s.buffer = hiss;
    f.type = type;
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + long);
    v.gain.setValueAtTime(level, at);
    v.gain.exponentialRampToValueAtTime(0.0001, at + long);
    s.connect(f).connect(v).connect(bus);
    s.start(at, 0, long + 0.02);
  };
  // half bars: one, one, five, five / one, four, five, one
  const CHORDS = { I: [0, 4, 7], IV: [5, 9, 12], V: [-5, -1, 2] };
  const PLAN = song.plan;
  if (record) {
    const s = a.createBufferSource();
    const v = a.createGain();
    s.buffer = record;
    // our own band opens under the spoken words, the recording takes over for the first verse
    const from = song.starts[1] - 0.16;
    v.gain.setValueAtTime(0, 0);
    v.gain.setValueAtTime(0, from);
    v.gain.linearRampToValueAtTime(1.4, from + 0.08);
    s.connect(v).connect(end);
    s.start(0);
  }
  song.parts.forEach((beats, part) => {
    if (record && part) return;
    const key = song.keys[part];
    for (let n = 0; n < beats; n++) {
      const at = song.starts[part] + n * B;
      const quiet = part === 0 && n < 2;
      const last = part === 6 && n >= 4;
      const chord = CHORDS[part === 6 ? "I" : PLAN[Math.floor((n % 16) / 2)]].map((h) => h + key);
      if (last) {
        if (n === 4) for (const h of [-24, -12, ...chord, 12 + key, 16 + key]) note(hz(h + (h < 0 ? key : 0)), at, 1.2, 0.22);
        continue;
      }
      note(hz(chord[0] - 12 - (n % 2 ? (chord[0] > 0 ? 5 : -7) : 0)), at, B * 0.8, 0.5, "triangle");
      note(hz(chord[0] - 24), at, B * 0.5, 0.3, "sine");
      if (!quiet) {
        // strum between the beats
        chord.forEach((h, i) => note(hz(h + 12), at + B / 2 + i * 0.012, 0.22, 0.13, "sawtooth"));
        if (n % 2 === 0) note(140, at, 0.16, 0.85, "sine", 45);
        else {
          noise(at, 0.13, 0.4, "bandpass", 1700);
          noise(at + 0.013, 0.1, 0.3, "bandpass", 2100);
        }
        for (const h of song.feel === "train" ? [0, 0.25, 0.5, 0.75] : [0, 0.5]) noise(at + h * B, 0.045, h % 0.5 ? 0.08 : 0.13, "highpass", 7500);
        // steel drums roll between the beats
        if (song.feel === "sea") for (const [h, i] of [[0.5, 0], [0.75, 1], [1, 2]]) for (const over of [1, 2.01]) note(hz(chord[i] + 12) * over, at + h * B, 0.3, 0.12 / over, "sine");
      }
      // bells on top when nobody sings the tune, and all through the rainbow
      if (part === 0 || part === 5 || part === 6) note(hz(chord[(n * 2) % 3] + 24), at, 0.5, 0.13, "sine");
      if (part === 5) note(hz(chord[(n * 2 + 1) % 3] + 24), at + B / 2, 0.4, 0.1, "sine");
    }
  });
  // a xylophone plays the tune with the singer
  if (!record) for (const s of timeline) for (const c of (s.world.rows ?? []).flat()) for (const n of c.notes) {
    note(hz(n.half + 12), n.at, 0.28, 0.17, "sine");
    note(hz(n.half + 36), n.at, 0.07, 0.05, "sine");
  }
  if (!demo) story({ note, noise, hz, song, B });
}
