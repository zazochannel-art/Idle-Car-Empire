// The 3D story of scripts/story-video.mjs (STORY=pixel): Pixel, the slowest little car in town, stops in the
// middle of a big race to pull a baby tractor out of the mud. He comes in last, and the whole tractor family
// comes to cheer him. Every scene is one shot; the picture depends only on the clock it is given.
import * as THREE from "three";
import { clamp, DAY, ease, hash, kit, lerp, spring, TAU } from "./story-kit.js";
import { dress, real, realFace } from "./story-real.js";

const START = -60; // the start line
const MUD = -30; // where the baby tractor is stuck
const FINISH = 0; // the finish line, where the paper rain falls
const NEAR = 1.7; // the lane nearer the camera
const FAR = -1.7;
const PIT = [MUD, -7]; // the mud hole beside the road
const EAST = Math.PI / 2; // facing along the road, to the finish
const WORDS = {
  ru: { title: ["САМАЯ МЕДЛЕННАЯ", "МАШИНКА"], end: "КОНЕЦ", count: ["3", "2", "1", "СТАРТ!"] },
  en: { title: ["THE SLOWEST", "LITTLE CAR"], end: "THE END", count: ["3", "2", "1", "GO!"] },
};

export function make(W, H, timeline) {
  const K = kit(W, H, { sky: DAY, fog: ["#d6f1ff", 55, 160] });
  const { renderer, scene, camera, out, g, picture, mesh, ball, box, tube, group, write, widthOf, shower } = K;
  const sun = scene.children.find((c) => c.isDirectionalLight);
  scene.add(sun.target);

  // ---- the land
  const ground = mesh(scene, new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ color: "#7fdc55", roughness: 1 }), -30, -0.02, 0);
  ground.rotation.x = -Math.PI / 2;
  const roadPicture = picture(512, 512, (c) => {
    c.fillStyle = "#8a8fa6";
    c.fillRect(0, 0, 512, 512);
    for (const x of [0, 470]) for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? "#ffffff" : "#ff4a5e";
      c.fillRect(x, i * 64, 42, 64);
    }
    c.fillStyle = "#fff6b0";
    for (const y of [40, 296]) {
      c.beginPath();
      c.roundRect(242, y, 28, 140, 14);
      c.fill();
    }
  });
  roadPicture.wrapS = roadPicture.wrapT = THREE.RepeatWrapping;
  roadPicture.repeat.set(1, 30);
  const road = mesh(scene, new THREE.PlaneGeometry(7.4, 240), new THREE.MeshStandardMaterial({ map: roadPicture, roughness: 0.75 }), -40, 0.01, 0);
  road.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  road.castShadow = false;

  const HILLS = ["#63cf52", "#8be35f", "#4fc27a", "#a5ea6a", "#9adf73"];
  for (let i = 0; i < 26; i++) {
    const r = 10 + hash(i) * 12;
    const hill = ball(scene, r, r * (0.3 + hash(i + 3) * 0.3), r * 0.8, new THREE.MeshStandardMaterial({ color: HILLS[i % 5], roughness: 1 }), -120 + i * 7 + hash(i + 1) * 6, -1, -34 - hash(i + 5) * 26);
    hill.castShadow = false;
  }
  for (let i = 0; i < 10; i++) {
    const cloud = group(scene, -110 + i * 14 + hash(i + 40) * 8, 22 + hash(i + 41) * 8, -75 - hash(i + 42) * 20);
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.35 });
    for (const [x, y, r] of [[-2.4, 0, 2], [0, 0.8, 2.8], [2.4, 0.2, 2.2], [0.8, -0.6, 2]]) ball(cloud, r * 1.3, r * 0.85, r, m, x, y, 0).castShadow = false;
  }
  // trees along the road, but not where the story happens
  const CROWNS = ["#3fbf4a", "#5fd35a", "#2fae5f", "#ff8fc0", "#ffb84a"];
  for (let i = 0; i < 64; i++) {
    const x = -105 + i * 2.1 + hash(i + 60) * 1.5;
    const side = i % 2 ? 1 : -1;
    const z = side * (7 + hash(i + 61) * 9);
    if (Math.abs(x - START) < 7 || Math.abs(x - FINISH - 3) < 15 || (side < 0 && Math.abs(x - MUD) < 8)) continue;
    if (side > 0 && z < 12) continue; // keep the near side open for the camera
    const tree = group(scene, x, 0, z);
    tube(tree, 0.22, 1.6, "#8a5a32", 0, 0.8, 0, 0.16);
    const crown = new THREE.MeshStandardMaterial({ color: CROWNS[Math.floor(hash(i + 62) * 5)], roughness: 0.8 });
    ball(tree, 1.2, 1.1, 1.2, crown, 0, 2.3, 0);
    ball(tree, 0.85, 0.8, 0.85, crown, 0.5, 2.9, 0.2);
  }
  // the start and the finish
  const checker = picture(512, 64, (c) => {
    for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) {
      c.fillStyle = (x + y) % 2 ? "#1d1d2b" : "#ffffff";
      c.fillRect(x * 16, y * 16, 16, 16);
    }
  });
  const nears = [];
  const arch = (x, color) => {
    const a = group(scene, x, 0, 0);
    for (const z of [-4.4, 4.4]) {
      const post = tube(a, 0.22, 5.2, color, 0, 2.6, z);
      if (z > 0) nears.push({ post, x, z });
    }
    box(a, 0.3, 1, 9.4, new THREE.MeshStandardMaterial({ map: checker, roughness: 0.6 }), 0, 5.2, 0, 0.08);
    for (const z of [-4.4, 4.4]) {
      const top = ball(a, 0.36, 0.36, 0.36, "#ffd028", 0, 5.85, z);
      if (z > 0) nears.at(-1).top = top;
    }
    const line = mesh(a, new THREE.PlaneGeometry(0.9, 7.4), new THREE.MeshStandardMaterial({ map: checker, roughness: 0.7 }), 0, 0.02, 0);
    line.rotation.x = -Math.PI / 2;
    line.castShadow = false;
    return a;
  };
  arch(START, "#2387ff");
  arch(FINISH, "#ff2b3f");
  // the mud hole
  const mudLook = new THREE.MeshPhysicalMaterial({ color: "#6a4325", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  ball(scene, 3.4, 0.22, 2.4, mudLook, PIT[0], 0.02, PIT[1]).castShadow = false;
  for (let i = 0; i < 7; i++) ball(scene, 0.5 + hash(i + 80) * 0.5, 0.16, 0.4 + hash(i + 81) * 0.4, mudLook, PIT[0] + (hash(i + 82) - 0.5) * 6.5, 0.05, PIT[1] + (hash(i + 83) - 0.5) * 4.2).castShadow = false;

  // ---- the golden cup
  const gold = new THREE.MeshPhysicalMaterial({ color: "#ffc633", roughness: 0.18, metalness: 1, clearcoat: 1 });
  const cup = group(scene);
  box(cup, 0.7, 0.18, 0.7, "#3b2a6e", 0, 0.09, 0, 0.05);
  tube(cup, 0.08, 0.45, gold, 0, 0.4, 0);
  tube(cup, 0.18, 0.62, gold, 0, 0.92, 0, 0.42);
  for (const d of [-1, 1]) {
    const handle = mesh(cup, new THREE.TorusGeometry(0.2, 0.045, 12, 32, Math.PI * 1.2), gold, d * 0.42, 1.0, 0);
    handle.rotation.z = d > 0 ? -Math.PI * 0.6 : Math.PI * 0.4;
  }
  const stand = box(scene, 1.2, 1, 1.2, "#ffffff", FINISH + 3, 0.5, -5.6, 0.1);

  // ---- the cars, each with a face
  const rubber = new THREE.MeshStandardMaterial({ color: "#26262e", roughness: 0.85 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: "#eef3f8", roughness: 0.12, metalness: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#a9dcff", roughness: 0.05, metalness: 0.2, clearcoat: 1 });
  const lamp = new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: "#fff1a0", emissiveIntensity: 0.8 });
  const paint = (c) => real("metal", c, { roughness: 0.3, metalness: 0.2, bump: 0.003, clearcoat: 1, clearcoatRoughness: 0.1, other: c });
  const wheel = (parent, r, w, x, y, z) => {
    const it = group(parent, x, y, z);
    tube(it, r, w, rubber, 0, 0, 0).rotation.z = Math.PI / 2;
    tube(it, r * 0.5, w + 0.02, chrome, 0, 0, 0).rotation.z = Math.PI / 2;
    box(it, w + 0.04, r * 0.22, r * 1.5, chrome, 0, 0, 0, 0.02);
    return it;
  };
  /** A car that drives along its own z; its face is on the windscreen, its mouth on the grille. */
  const car = ({ color, trim, iris, brow = "#2a1b12", long = 2.7, wide = 1.55, tall = 0.82, sporty = false }) => {
    const root = group(scene);
    const body = group(root);
    const skin = paint(color);
    const bottom = 0.4;
    box(body, wide, tall, long, skin, 0, bottom + tall / 2, 0, sporty ? 0.26 : 0.36);
    const cabTall = sporty ? 0.56 : 0.78;
    const cabLong = long * (sporty ? 0.46 : 0.54);
    const cabZ = sporty ? -0.3 : -0.12;
    const cabY = bottom + tall + cabTall / 2 - 0.08;
    box(body, wide * 0.88, cabTall, cabLong, skin, 0, cabY, cabZ, 0.3);
    const front = cabZ + cabLong / 2;
    box(body, wide * 0.74, cabTall * 0.72, 0.04, glass, 0, cabY + 0.02, front - 0.005, 0.02);
    for (const d of [-1, 1]) box(body, 0.04, cabTall * 0.6, cabLong * 0.7, glass, d * wide * 0.44, cabY + 0.03, cabZ, 0.02);
    box(body, wide * 1.03, 0.2, 0.26, chrome, 0, bottom + 0.14, long / 2, 0.08);
    box(body, wide * 1.03, 0.2, 0.26, chrome, 0, bottom + 0.14, -long / 2, 0.08);
    for (const d of [-1, 1]) ball(body, 0.17, 0.15, 0.08, lamp, d * wide * 0.36, bottom + tall * 0.62, long / 2 + 0.01);
    for (const d of [-1, 1]) ball(body, 0.12, 0.1, 0.06, "#ff3355", d * wide * 0.38, bottom + tall * 0.66, -long / 2 - 0.01);
    tube(body, 0.07, 0.3, chrome, wide * 0.3, bottom + 0.12, -long / 2 - 0.12).rotation.x = Math.PI / 2;
    if (sporty) {
      for (const d of [-1, 1]) box(body, 0.08, 0.3, 0.08, skin, d * 0.5, bottom + tall + 0.12, -long / 2 + 0.25, 0.03);
      box(body, wide * 1.05, 0.08, 0.42, paint(trim), 0, bottom + tall + 0.3, -long / 2 + 0.25, 0.04);
      for (const d of [-0.18, 0.18]) box(body, 0.12, 0.02, long * 0.42, "#ffffff", d, bottom + tall + 0.005, long * 0.27, 0.01);
    } else {
      tube(body, 0.02, 0.7, chrome, -wide * 0.3, cabY + cabTall / 2 + 0.3, cabZ - 0.3);
      ball(body, 0.08, 0.08, 0.08, "#ff4a8a", -wide * 0.3, cabY + cabTall / 2 + 0.68, cabZ - 0.3);
      // the dent on his side, and a patch over it
      box(body, 0.03, 0.26, 0.4, paint(trim), wide / 2 + 0.005, bottom + tall * 0.55, -long * 0.18, 0.04);
    }
    const r = sporty ? 0.38 : 0.42;
    const wheels = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => wheel(root, r, 0.32, sx * wide * 0.5, r, sz * long * 0.32));
    const faceAt = group(body, 0, cabY + 0.02, 0);
    const setFace = realFace(faceAt, { size: sporty ? 0.17 : 0.2, gap: sporty ? 0.25 : 0.28, mouthY: bottom + tall * 0.42 - cabY, eyeZ: front + 0.05, mouthZ: long / 2 + 0.03, iris, brow, lid: skin, lips: paint(trim), lip: 0.42, bend: 0.2 });
    dress(root);
    return { root, body, wheels, setFace, r };
  };
  /** A small tractor with big back wheels; its eyes are on the bonnet. */
  const tractor = ({ color, roof = "#ffffff", iris = "#3f7a2c", size = 1 }) => {
    const root = group(scene);
    const body = group(root);
    const skin = paint(color);
    box(body, 1.1, 0.8, 1.7, skin, 0, 1.0, 0.4, 0.28);
    box(body, 1.3, 1.0, 1.0, skin, 0, 1.35, -0.7, 0.2);
    box(body, 1.12, 0.7, 0.04, glass, 0, 1.55, -0.18, 0.02);
    box(body, 1.55, 0.12, 1.3, roof, 0, 2.06, -0.7, 0.05);
    for (const d of [-1, 1]) tube(body, 0.05, 0.62, roof, d * 0.68, 1.75, -0.2);
    tube(body, 0.07, 0.85, chrome, 0.36, 1.75, 0.75);
    const wheels = [wheel(root, 0.66, 0.42, -0.78, 0.66, -0.65), wheel(root, 0.66, 0.42, 0.78, 0.66, -0.65), wheel(root, 0.38, 0.28, -0.6, 0.38, 0.8), wheel(root, 0.38, 0.28, 0.6, 0.38, 0.8)];
    const faceAt = group(body, 0, 1.12, 0);
    const setFace = realFace(faceAt, { size: 0.19, gap: 0.27, mouthY: -0.3, eyeZ: 1.26, mouthZ: 1.27, iris, brow: "#2a1b12", lid: skin, lips: paint("#2b6b2a"), lip: 0.36, bend: 0.25 });
    dress(root);
    root.scale.setScalar(size);
    return { root, body, wheels, setFace, r: 0.66 };
  };

  const pixel = car({ color: "#ffcf2e", trim: "#e0902a", iris: "#3a8fd8" });
  const turbo = car({ color: "#ff2b3f", trim: "#1d1d2b", iris: "#2d6a2a", brow: "#1d1d2b", long: 3.1, wide: 1.7, tall: 0.6, sporty: true });
  const racers = [car({ color: "#2f7dff", trim: "#ffffff", iris: "#6d3f16", long: 2.9, tall: 0.62, sporty: true }), car({ color: "#a35bff", trim: "#ffd028", iris: "#6d3f16", long: 2.9, tall: 0.62, sporty: true })];
  const baby = tractor({ color: "#45c94e", size: 0.8 });
  const FAMILY = [
    { color: "#2fae3a", size: 1.35, at: [FINISH - 4.8, -3.6], yaw: 0.5 },
    { color: "#ff8a1f", size: 1.2, at: [FINISH + 6.2, -4.2], yaw: -0.4 },
    { color: "#2fae3a", size: 1.05, at: [FINISH - 8.5, -1.2], yaw: 0.8 },
    { color: "#ff5c9a", size: 0.95, at: [FINISH + 9.5, -1.6], yaw: -0.7 },
    { color: "#2387ff", size: 1.1, at: [FINISH - 1.5, -6.4], yaw: 0.15 },
    { color: "#ffd028", size: 0.9, at: [FINISH + 2.8, -7.6], yaw: -0.1 },
    { color: "#a35bff", size: 1.0, at: [FINISH - 10.5, -5.4], yaw: 0.6 },
  ].map((f, i) => ({ ...f, i, ...tractor({ color: f.color, roof: i % 2 ? "#fff3c4" : "#ffffff", size: f.size }) }));

  // ---- rope, smoke and mud
  const rope = tube(scene, 0.045, 1, "#c79a55", 0, 0, 0);
  const up = new THREE.Vector3(0, 1, 0);
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const tie = (a, b) => {
    from.set(...a);
    to.set(...b);
    rope.position.copy(from).add(to).multiplyScalar(0.5);
    rope.scale.set(1, from.distanceTo(to), 1);
    rope.quaternion.setFromUnitVectors(up, to.clone().sub(from).normalize());
  };
  const puffLook = new THREE.MeshStandardMaterial({ color: "#d9dde6", roughness: 1, transparent: true, opacity: 0.8 });
  const puffs = Array.from({ length: 8 }, () => ball(scene, 0.3, 0.3, 0.3, puffLook, 0, -5, 0));
  const drops = Array.from({ length: 36 }, (_, i) => ball(scene, 0.1 + hash(i + 300) * 0.1, 0.08 + hash(i + 301) * 0.08, 0.1, mudLook, 0, -5, 0));

  // ---- placing
  const put = (who, x, z, yaw = EAST, y = 0) => {
    who.root.visible = true;
    who.root.position.set(x, y, z);
    who.root.rotation.set(0, yaw, 0);
  };
  const roll = (who, turn) => who.wheels.forEach((w) => (w.rotation.x = turn / who.r));
  const blinkOf = (C, seed) => ((C * 0.31 + seed) % 1 < 0.035 ? 0.08 : 1);
  const talking = (t, entry, wide = 1) => (t < entry.voiceSeconds ? wide * (0.35 + 0.65 * Math.abs(Math.sin(t * 10.5))) : 0.3);

  const render = ({ stage, local, clock: C }) => {
    const { step } = stage;
    const t = Math.max(0, local);
    const index = timeline.findIndex((s) => s.world === stage);
    const entry = timeline[index];
    const k = clamp(t / entry.seconds);
    const by = stage.by;
    const speaks = (who) => (by === who ? talking(t, entry) : 0);
    const S = {
      pixel: null, turbo: null, racers: [null, null], baby: null, family: 0, cup: "stand", rope: false, pull: 0, fast: 0, hop: {}, faces: {},
    };
    let cam = [[0, 3, 12], [0, 1, 0]];
    const dolly = (a, b, la, lb, kk = ease(k)) => [a.map((v, i) => lerp(v, b[i], kk)), la.map((v, i) => lerp(v, lb[i], kk))];
    const atFinish = () => {
      S.pixel = [FINISH + 1.5, 0.2, 0.35];
      S.turbo = [FINISH + 6.4, 2.2, -0.55];
      S.racers = [[FINISH + 10.5, -0.6, -0.9], [FINISH + 13, 2.4, -1.1]];
      S.cup = "turbo";
    };
    const family = (arrive) => {
      S.family = arrive;
      S.baby = [FINISH - 2.3, 1.3, 0.65];
    };

    switch (step) {
      case "hook":
        atFinish();
        family(1);
        S.hop = { family: 1, pixel: 0.6, baby: 1 };
        S.faces.pixel = { mouth: "happy", wide: 1, lift: 0.6 };
        cam = dolly([3.4, 3.4, 11.5], [2.8, 2.8, 9.6], [0.6, 1.4, -1.5], [1, 1.3, -1]);
        break;
      case "name":
        S.pixel = [START + 1, FAR, EAST - 0.9];
        S.faces.pixel = { mouth: "smile", lift: 0.3, look: [0.4, 0.1] };
        cam = dolly([START + 6, 2.3, FAR + 7.4], [START + 5, 2.1, FAR + 6.4], [START + 1.2, 1.1, FAR], [START + 1.2, 1.05, FAR]);
        break;
      case "race":
        S.cup = "stand";
        cam = dolly([FINISH + 3, 1.6, -3.2], [FINISH + 3.4, 2.8, 0.4], [FINISH + 3, 1.4, -5.6], [FINISH + 3, 1.3, -5.6]);
        break;
      case "turbo":
      case "small":
        S.pixel = [START + 1, FAR, EAST];
        S.turbo = [START + 1.2, NEAR, EAST];
        S.racers = [[START - 3.6, FAR, EAST], [START - 3.6, NEAR, EAST]];
        S.faces.turbo = { mouth: "happy", wide: by === "turbo" ? speaks("turbo") : 0.5, worry: -0.5, lift: 0.2, look: [-0.6, 0] };
        S.faces.pixel = step === "small" ? { mouth: by === "pixel" ? "oh" : "frown", wide: speaks("pixel") * 0.6, worry: 0.8, lift: 0.2, look: [0, -0.4] } : { mouth: "frown", worry: 0.9, look: [0.7, 0], lift: 0.4 };
        S.rev = 1;
        cam = step === "turbo" ? dolly([START + 8.5, 2, 6.6], [START + 7.6, 1.9, 6], [START + 1.2, 1, NEAR], [START + 1.2, 1, NEAR]) : dolly([START + 7, 1.9, FAR + 4.6], [START + 6.3, 1.85, FAR + 4.2], [START + 1, 1.2, FAR], [START + 1, 1.2, FAR]);
        break;
      case "go": {
        const go = clamp((t - entry.voiceSeconds * 0.78) / 0.5);
        S.pixel = [START + 1 + go * 1.2, FAR, EAST];
        S.turbo = [START + 1.2 + go * go * 9, NEAR, EAST];
        S.racers = [[START - 3.6 + go * go * 7, FAR, EAST], [START - 3.6 + go * go * 7.5, NEAR, EAST]];
        S.rev = 1;
        S.faces.pixel = { mouth: "grit", worry: -0.4, look: [0, 0] };
        S.faces.turbo = { mouth: "happy", wide: 0.6, worry: -0.6 };
        cam = dolly([START + 12, 3.2, 9.5], [START + 10.5, 2.8, 8.5], [START + 0.5, 1, 0], [START + 1.5, 1, 0]);
        break;
      }
      case "fast": {
        const x = START + 3 + 9 * k;
        S.pixel = [x, FAR, EAST];
        S.turbo = [START + 10 + 85 * Math.pow(k, 1.3), NEAR, EAST];
        S.racers = [[START + 8 + 70 * Math.pow(k, 1.2), FAR + 0.2, EAST], [START + 7 + 66 * k, NEAR, EAST]];
        S.racers[0][1] = k > 0.15 ? NEAR + 0.1 : FAR;
        S.fast = 1;
        S.faces.pixel = { mouth: "grit", worry: 0.4, look: [0.3, 0] };
        cam = [[x + 2.2, 2.2, 8.4], [x + 0.4, 1.1, -0.5]];
        break;
      }
      case "cry": {
        const x = MUD - 7 + 4.5 * Math.min(1, k * 1.3);
        S.pixel = [x, FAR, EAST];
        S.baby = [PIT[0], PIT[1], 0.3, -0.55, 0.12];
        S.faces.pixel = { mouth: "oh", wide: 0.5, worry: 0.6, look: [Math.sin(t * 3) * 0.6, 0.2], lift: 0.5 };
        S.faces.baby = { mouth: "frown", worry: 1, open: [0.6, 0.6], look: [0, -0.4] };
        cam = dolly([x - 2, 2.2, 8], [x - 1, 2.4, 7.4], [x + 0.5, 1, -2.5], [MUD, 0.8, -4.5]);
        break;
      }
      case "help":
        S.baby = [PIT[0], PIT[1], 0.3, -0.55, 0.12];
        S.pixel = [MUD - 2.5, FAR, EAST];
        S.faces.baby = { mouth: "oh", wide: Math.max(0.5, speaks("baby")), worry: 1, lift: 0.8, look: [0.3, 0.2] };
        S.wiggle = 1;
        cam = dolly([PIT[0] + 1.6, 1.9, PIT[1] + 6.6], [PIT[0] + 1.2, 1.8, PIT[1] + 5.8], [PIT[0], 0.7, PIT[1]], [PIT[0], 0.7, PIT[1]]);
        break;
      case "choice":
        S.pixel = [MUD - 2.5, FAR, EAST];
        S.baby = [PIT[0], PIT[1], 0.3, -0.55, 0.12];
        S.faces.pixel = { mouth: "frown", worry: 0.8, look: [t % 2.2 < 1.1 ? 0.8 : -0.4, t % 2.2 < 1.1 ? 0 : -0.3], lift: 0.3 };
        S.faces.baby = { mouth: "frown", worry: 1, open: [0.5, 0.5] };
        cam = dolly([MUD + 1.5, 2.2, FAR + 6.6], [MUD + 1, 2.1, FAR + 6], [MUD - 2.2, 1.1, FAR - 1.5], [MUD - 2.2, 1.1, FAR - 1.5]);
        break;
      case "stop": {
        const turn = ease(clamp((k - 0.15) / 0.7));
        S.pixel = [lerp(MUD - 2.5, MUD + 2.6, turn), FAR + Math.sin(turn * Math.PI) * 0.5, EAST + Math.sin(turn * Math.PI) * 0.5];
        S.baby = [PIT[0], PIT[1], 0.3, -0.55, 0.12];
        S.faces.pixel = { mouth: "smile", worry: -0.3, look: [-0.6, -0.2] };
        S.faces.baby = { mouth: "oh", wide: 0.5, worry: 0.6, look: [0.5, 0] };
        cam = dolly([MUD - 6, 3.4, 9], [MUD - 3, 3.6, 10], [MUD - 1, 0.8, -2.5], [MUD + 0.5, 0.8, -3.2]);
        break;
      }
      case "hold":
        S.pixel = [MUD + 2.6, FAR, EAST];
        S.baby = [PIT[0], PIT[1], 0.3, -0.55, 0.12];
        S.rope = true;
        S.faces.pixel = { mouth: "happy", wide: speaks("pixel"), worry: -0.7, lift: 0.4, look: [-0.5, 0] };
        S.faces.baby = { mouth: "oh", wide: 0.5, worry: 0.5 };
        cam = dolly([MUD + 8, 1.9, FAR + 5.2], [MUD + 7.3, 1.85, FAR + 4.7], [MUD + 2.6, 1.15, FAR], [MUD + 2.6, 1.15, FAR]);
        break;
      case "pull": {
        const lift = ease(k) * 0.35;
        S.pixel = [MUD + 2.6 + Math.sin(t * 30) * 0.04, FAR, EAST];
        S.baby = [PIT[0], PIT[1] + lift * 1.2, 0.3 - lift * 0.4, -0.55 + lift, 0.12 - lift * 0.2];
        S.rope = true;
        S.pull = 1;
        S.faces.pixel = { mouth: "grit", worry: -0.8, open: [0.5, 0.5], lift: 0.1 };
        S.faces.baby = { mouth: "grit", worry: 0.7, open: [0.4, 0.4] };
        cam = dolly([MUD + 1, 2.6, 9.5], [MUD + 1, 2.2, 8.2], [MUD + 0.8, 0.9, -3], [MUD + 0.8, 0.9, -3]);
        break;
      }
      case "out": {
        const pop = spring(t * 1.1);
        S.pixel = [MUD + 2.6 + Math.min(1, t) * 0.6, FAR, EAST];
        S.baby = [PIT[0], lerp(PIT[1] + 0.42, -4.6, clamp(pop)), lerp(-0.14, 0, clamp(t * 2)) + Math.sin(clamp(t / 0.6) * Math.PI) * 1.1, 0, 0];
        S.rope = true;
        S.splash = t;
        S.faces.pixel = { mouth: "happy", wide: 1, lift: 0.5 };
        S.faces.baby = { mouth: "happy", wide: 1, lift: 0.6 };
        cam = dolly([MUD + 1, 2.4, 8.4], [MUD + 1, 2.2, 7.8], [MUD + 0.5, 0.9, -3], [MUD + 0.5, 0.9, -3]);
        break;
      }
      case "thanks":
        S.pixel = [MUD + 3.2, FAR, EAST - 0.3];
        S.baby = [MUD, -4.6, 0, 0, 0];
        S.hop = { baby: 1 };
        S.faces.baby = { mouth: "happy", wide: Math.max(0.6, speaks("baby")), lift: 0.7, look: [0.5, 0] };
        S.faces.pixel = { mouth: "smile", lift: 0.4, look: [-0.5, 0] };
        cam = dolly([MUD + 2.6, 1.9, 1.6], [MUD + 2.2, 1.8, 0.9], [MUD + 0.6, 0.9, -4.2], [MUD + 0.6, 0.9, -4.2]);
        break;
      case "last": {
        atFinish();
        const come = ease(clamp(k * 1.25));
        S.pixel = [lerp(FINISH - 12, FINISH + 1.5, come), lerp(FAR, 0.2, come), lerp(EAST, 0.35, ease(clamp((k - 0.55) / 0.4)))];
        S.faces.pixel = { mouth: "smile", worry: 0.3, look: [0, 0] };
        S.faces.turbo = { mouth: "smile", worry: -0.4, look: [-0.8, 0] };
        cam = dolly([FINISH + 3, 5.5, 17], [FINISH + 3, 4.5, 15], [FINISH - 2, 1, 0], [FINISH + 2.5, 1, 0]);
        break;
      }
      case "laugh":
        atFinish();
        S.faces.turbo = { mouth: "happy", wide: Math.max(0.7, speaks("turbo")), worry: -0.6, lift: 0.4, look: [-0.8, 0] };
        S.faces.pixel = { mouth: "frown", worry: 0.6, look: [0.6, -0.3] };
        S.hop = { turbo: 0.3 };
        cam = dolly([FINISH + 2.6, 2.4, 8.6], [FINISH + 3, 2.3, 7.8], [FINISH + 6.2, 1.3, 2.2], [FINISH + 6.2, 1.3, 2.2]);
        break;
      case "twist": {
        atFinish();
        const arrive = ease(clamp(k * 1.15));
        family(arrive);
        S.faces.pixel = { mouth: "oh", wide: 0.7, worry: 0.2, lift: 0.8, look: [-0.8, 0] };
        S.faces.turbo = { mouth: "oh", wide: 0.6, lift: 0.8, look: [-0.8, 0] };
        cam = dolly([FINISH + 2, 9, 20], [FINISH + 1, 7, 18], [FINISH - 6, 0.5, -2], [FINISH - 2, 0.5, -3]);
        break;
      }
      case "family":
        atFinish();
        family(1);
        S.hop = { family: 0.5, baby: 0.8 };
        S.faces.pixel = { mouth: "happy", wide: 0.8, lift: 0.6, look: [-0.6, 0] };
        cam = dolly([FINISH + 1, 3.6, 12.5], [FINISH + 0.8, 3.2, 11], [FINISH - 1.5, 1.4, -2], [FINISH - 1, 1.4, -2]);
        break;
      case "cheer":
        atFinish();
        family(1);
        S.hop = { family: 1, baby: 1, pixel: 1, racers: 0.6 };
        S.rain = t;
        S.faces.pixel = { mouth: "happy", wide: 1.1, lift: 0.8 };
        cam = dolly([FINISH + 2, 4.5, 14], [FINISH + 1.5, 3, 11], [FINISH + 1, 1.5, -1], [FINISH + 1, 1.3, -0.5]);
        break;
      case "shame":
        atFinish();
        family(1);
        S.rain = t + 6;
        S.faces.turbo = { mouth: "frown", worry: 0.8, look: [0, -0.8], lift: 0.1, open: [0.7, 0.7] };
        cam = dolly([FINISH + 3.4, 2.2, 7.4], [FINISH + 3.8, 2.1, 6.8], [FINISH + 6.3, 1.2, 2.2], [FINISH + 6.3, 1.15, 2.2]);
        break;
      case "ask":
        atFinish();
        family(1);
        S.rain = t + 9;
        S.turbo = [FINISH + 4.4, 1.4, -1.2];
        S.faces.turbo = { mouth: by === "turbo" && t < entry.voiceSeconds ? "oh" : "smile", wide: speaks("turbo") * 0.7, worry: 0.6, look: [-0.7, 0], lift: 0.3 };
        S.faces.pixel = { mouth: "smile", look: [0.8, 0], lift: 0.3 };
        cam = dolly([FINISH + 4.2, 2.1, 8.8], [FINISH + 3.9, 2, 8.1], [FINISH + 3, 1.1, 0.2], [FINISH + 3, 1.1, 0.2]);
        break;
      case "yes":
        atFinish();
        family(1);
        S.rain = t + 12;
        S.turbo = [FINISH + 4.4, 1.4, -1.2];
        S.hop = { pixel: 0.6, turbo: 0.4 };
        S.faces.pixel = { mouth: "happy", wide: Math.max(0.7, speaks("pixel")), lift: 0.6, look: [0.7, 0] };
        S.faces.turbo = { mouth: "happy", wide: 0.8, lift: 0.5, look: [-0.7, 0] };
        cam = dolly([FINISH + 3.2, 2.1, 8.4], [FINISH + 3, 2, 7.6], [FINISH + 2.4, 1.1, 0.2], [FINISH + 2.4, 1.1, 0.2]);
        break;
      case "moral":
        atFinish();
        family(1);
        S.turbo = [FINISH + 4.4, 1.4, -1.2];
        S.faces.pixel = { mouth: "smile", lift: 0.4 };
        cam = dolly([FINISH + 2, 2.4, 11], [FINISH + 1, 10, 26], [FINISH + 1, 1.2, -1], [FINISH, 2, -3]);
        break;
      case "end":
        atFinish();
        family(1);
        S.turbo = [FINISH + 4.4, 1.4, -1.2];
        S.hop = { family: 0.3, baby: 0.4 };
        S.rain = t + 3;
        S.faces.pixel = { mouth: "happy", wide: 0.7, lift: 0.5, open: t > entry.seconds - 1.2 ? [0, 0] : null };
        cam = dolly([FINISH + 3.2, 2.2, 8.2], [FINISH + 3.4, 3.6, 12.5], [FINISH + 1.6, 1.2, 0], [FINISH + 1.6, 1.6, -0.5]);
        break;
    }

    // ---- everyone where the scene wants them
    const hopOf = (who, n) => Math.abs(Math.sin(C * 6.5 + n)) * 0.35 * (S.hop[who] ?? 0);
    const engine = (n) => Math.sin(C * 38 + n) * 0.012 * (S.rev ? 2.5 : 1);
    const drive = (who, at, name, n) => {
      if (!at) return (who.root.visible = false);
      put(who, at[0], at[1], at[2]);
      who.body.position.y = engine(n) + hopOf(name, n);
      who.body.rotation.z = Math.sin(C * 7 + n) * 0.01 * (S.hop[name] ? 3 : 1);
      roll(who, S.pull && name === "pixel" ? C * 14 : at[0]);
      const f = S.faces[name] ?? { mouth: "smile", look: [0, 0] };
      who.setFace({ open: f.open ?? [blinkOf(C, n * 0.37), blinkOf(C, n * 0.37)], look: f.look ?? [0, 0], worry: f.worry ?? 0, lift: f.lift ?? 0, mouth: f.mouth, wide: f.wide ?? 1, shine: 0.15, iris: f.iris ?? 1 });
    };
    drive(pixel, S.pixel, "pixel", 0);
    drive(turbo, S.turbo, "turbo", 1);
    racers.forEach((r, i) => drive(r, S.racers[i], "racers", 2 + i));
    // the baby tractor: [x, z, y, pitch, roll]
    if (S.baby) {
      const [x, z, y = 0, pitch = 0, tilt = 0] = S.baby;
      put(baby, x, z, 0, y);
      baby.root.rotation.set(pitch * 0.4, S.family ? 0.65 : step === "thanks" ? 0.6 : 0, tilt);
      baby.body.position.y = hopOf("baby", 5) + (S.wiggle ? Math.abs(Math.sin(t * 9)) * 0.06 : 0);
      baby.body.rotation.z = S.wiggle ? Math.sin(t * 9) * 0.06 : 0;
      roll(baby, S.pull ? C * 9 : x);
      const f = S.faces.baby ?? { mouth: "happy", wide: 0.8, lift: 0.4 };
      baby.setFace({ open: f.open ?? [blinkOf(C, 0.5), blinkOf(C, 0.5)], look: f.look ?? [0.4, 0], worry: f.worry ?? 0, lift: f.lift ?? 0, mouth: f.mouth, wide: f.wide ?? 1, shine: 0.2 });
    } else baby.root.visible = false;
    FAMILY.forEach((f) => {
      f.root.visible = S.family > 0;
      if (!f.root.visible) return;
      const late = clamp(S.family * 1.4 - f.i * 0.06);
      const [x, z] = f.at;
      // they come down the road in a line, then each turns to its place
      const roadX = FINISH - 34 - f.i * 4;
      const along = ease(clamp(late * 1.6));
      const settle = ease(clamp(late * 1.6 - 0.75) * 4);
      put(f, lerp(lerp(roadX, x - 3, along), x, settle), lerp(f.i % 2 ? NEAR : FAR, z, settle), lerp(EAST, f.yaw, settle));
      f.body.position.y = hopOf("family", f.i * 1.3) + engine(f.i + 7);
      roll(f, f.root.position.x);
      f.setFace({ open: [blinkOf(C, f.i * 0.21 + 0.1), blinkOf(C, f.i * 0.21 + 0.1)], look: [f.yaw > 0 ? 0.5 : -0.5, 0], lift: 0.5, mouth: "happy", wide: 0.7 + (S.hop.family ? 0.3 * Math.abs(Math.sin(C * 6.5 + f.i)) : 0), shine: 0.15 });
    });
    // the cup stands on its pedestal until Turbo has won it
    if (S.cup === "turbo" && S.turbo) {
      turbo.root.add(cup);
      cup.position.set(0, 1.42, -0.35);
      cup.scale.setScalar(0.8);
    } else {
      scene.add(cup);
      cup.position.set(FINISH + 3, 1.0, -5.6);
      cup.scale.setScalar(1);
    }
    cup.rotation.y = S.cup === "turbo" ? 0 : C * 0.6;
    stand.visible = S.cup !== "turbo";
    // the rope from Pixel's back to the tractor's nose
    rope.visible = S.rope && S.pixel && S.baby;
    if (rope.visible) {
      const back = [S.pixel[0] - 1.45, 0.62, S.pixel[1]];
      const nose = [baby.root.position.x + 0.05, baby.root.position.y + 0.75, baby.root.position.z + 1.05];
      tie(back, nose);
    }
    // smoke when Pixel works hard
    puffs.forEach((p, i) => {
      const age = (C * 0.9 + i / puffs.length) % 1;
      p.visible = !!(S.pixel && (S.fast || S.pull || step === "go"));
      if (!p.visible) return;
      p.position.set(S.pixel[0] - 1.55 - age * (S.fast ? 2.4 : 1.2), 0.5 + age * 1.3, S.pixel[1] + 0.45 + Math.sin(age * 6 + i) * 0.2);
      p.scale.setScalar(0.3 * (0.3 + age * 0.9));
    });
    puffLook.opacity = 0.75;
    // mud flies from the spinning wheels, and when the tractor pops out
    drops.forEach((d, i) => {
      const flying = S.pull || (S.splash !== undefined && S.splash < 1.6);
      d.visible = !!flying;
      if (!flying) return;
      if (S.pull) {
        const age = (C * 1.6 + hash(i + 310)) % 1;
        const side = i % 2 ? 1 : -1;
        d.position.set(S.pixel[0] - 1.6 - age * 2.4, 0.3 + age * 1.8 - age * age * 2.4, S.pixel[1] + side * 0.78 + (hash(i + 311) - 0.5) * 0.4);
      } else {
        const a = hash(i + 320) * TAU;
        const v = 2 + hash(i + 321) * 3;
        const s = S.splash;
        d.position.set(PIT[0] + Math.cos(a) * v * s * 0.6, 0.3 + v * s - 4.9 * s * s, PIT[1] + 0.8 + Math.sin(a) * v * s * 0.6);
        d.visible = d.position.y > 0;
      }
    });
    shower(S.rain ?? -1);

    // ---- the camera, and the sun that follows it so the shadows stay
    const [eyeAt, aim] = cam;
    camera.position.set(...eyeAt);
    for (const n of nears) n.post.visible = n.top.visible = Math.hypot(eyeAt[0] - n.x, eyeAt[2] - n.z) > 9;
    camera.lookAt(...aim);
    sun.position.set(aim[0] + 9, 20, aim[2] + 13);
    sun.target.position.set(aim[0], 0, aim[2]);
    sun.target.updateMatrixWorld();
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0);

    // ---- the words that belong to the picture
    const words = WORDS[stage.lang];
    if (step === "hook") words.title.forEach((row, i) => write(row, 540, 1440 + i * 150, Math.min(140, (140 * 940) / widthOf(row, 140)), i ? "#ffd028" : "#ff4a8a", spring(t * 1.7 + 0.2 - i * 0.22)));
    if (step === "go") {
      const n = Math.min(3, Math.floor(t / Math.max(0.3, entry.voiceSeconds / 4)));
      const since = t - n * Math.max(0.3, entry.voiceSeconds / 4);
      write(words.count[n], 540, 760, n === 3 ? 190 : 330, ["#ff4a8a", "#ffd028", "#2fcf4a", "#ffffff"][n], spring(since * 2.2), Math.sin(C * 3) * 0.03);
    }
    if (step === "end") write(words.end, 540, 400, 160, "#ffd028", spring((t - 1) * 1.2), Math.sin(C * 1.6) * 0.02);
    return out;
  };
  return { render };
}
