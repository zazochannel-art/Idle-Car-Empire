// The 3D nursery song of scripts/story-video.mjs (STORY=train): a steam train stops four times, something
// rustles in a bush, an animal hops out, says what it says and takes a wagon; in the chorus the train
// flies off to the stars. The picture depends only on the clock it is given.
import * as THREE from "three";
import { band, clamp, ease, hash, kit, lerp, PAINT, spring, TAU } from "./story-kit.js";

export { load } from "./story-kit.js";

const WAGONS = [-4.9, -8.7, -12.5, -16.3];
const VOICES = ["#ffd21f", "#ffffff", "#4fe06a", "#ffa12b"];
const FLIGHT = 72; // the beat of the chorus

/** How far the train has come at this beat: in, four stops, and away. */
const way = (T) => {
  if (T < 10.6) return 46 * (1 - (1 - T / 10.6) ** 2);
  for (let v = 0; v < 3; v++) {
    const go = 20.8 + v * 16;
    if (T < go) return 46 + v * 24;
    if (T < go + 5.8) return 46 + v * 24 + 24 * ease((T - go) / 5.8);
  }
  const t = T - 68.8;
  return 118 + (t < 0 ? 0 : t < 12 ? 0.25 * t * t : 36 + (t - 12) * 6);
};
/** How high it has flown. */
const high = (T) => 26 * ease((T - FLIGHT) / 20) + (T > FLIGHT ? Math.sin((T - FLIGHT) * 0.55) * 0.8 * ease((T - FLIGHT) / 6) : 0);

export function make(W, H) {
  const { renderer, scene, camera, out, g, gloss, mesh, ball, box, tube, group, eye, laugh, dummy, shower, write, widthOf, title, lyrics } = kit(W, H, { fog: ["#d3f3ff", 50, 125] });
  const lamps = scene.children.filter((c) => c.isLight);
  const lampOf = lamps.map((l) => l.intensity);

  // ---- the land: it slides by under the train and stays behind when the train flies
  const land = group(scene);
  const ground = mesh(land, new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: "#8edb4f", roughness: 1 }), 0, -0.02, -60);
  ground.rotation.x = -Math.PI / 2;
  box(land, 4.6, 0.24, 170, new THREE.MeshStandardMaterial({ color: "#d9b98a", roughness: 1 }), 0, 0.02, -60, 0.1);
  const TIES = 110;
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 0.16, 0.5), new THREE.MeshStandardMaterial({ color: "#8a5a34", roughness: 0.9 }), TIES);
  ties.receiveShadow = true;
  ties.frustumCulled = false;
  land.add(ties);
  for (const x of [-1.15, 1.15]) box(land, 0.17, 0.2, 170, new THREE.MeshStandardMaterial({ color: "#c9d3e6", roughness: 0.25, metalness: 0.7 }), x, 0.33, -60, 0.05);
  for (let i = 0; i < 18; i++) {
    const r = 10 + hash(i) * 10;
    ball(land, r, r * (0.4 + hash(i + 3) * 0.35), r * 0.8, new THREE.MeshStandardMaterial({ color: ["#6fcf4a", "#a8e65a", "#54c274", "#c8ee6a"][i % 4], roughness: 1 }), (i % 2 ? 1 : -1) * (15 + hash(i + 8) * 26), -0.8, -40 - hash(i + 5) * 36).castShadow = false;
  }
  const bushy = (it, s, color) => {
    for (const [x, y, z, r] of [[0, 0.8, 0, 0.95], [-0.8, 0.55, 0.1, 0.7], [0.8, 0.6, 0, 0.72], [0.1, 0.5, 0.6, 0.6], [-0.2, 1.3, -0.1, 0.6]]) ball(it, r * s, r * s * 0.95, r * s, color, x * s, y * s, z * s);
    for (let n = 0; n < 7; n++) ball(it, 0.11, 0.11, 0.11, ["#ff5c9a", "#ffffff", "#ffd028"][n % 3], (hash(n) - 0.5) * 2.1 * s, (0.5 + hash(n + 4) * 0.9) * s, (0.55 + hash(n + 9) * 0.45) * s);
  };
  const passing = [];
  const LOOP = 90;
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const it = group(land, side * ((side > 0 ? 8.5 : 5) + hash(i) * 8), 0, 0);
    const kind = Math.floor(i / 2) % 6;
    const s = 0.9 + hash(i + 1) * 0.6;
    if (kind === 0 || kind === 3) {
      tube(it, 0.24 * s, 1.6 * s, "#a96a38", 0, 0.8 * s, 0, 0.17 * s);
      for (let n = 0; n < 3; n++) mesh(it, new THREE.ConeGeometry((1.3 - n * 0.28) * s, 1.5 * s, 28), ["#2fae5a", "#37bf62", "#48d071"][n], 0, (1.9 + n * 0.85) * s, 0);
    } else if (kind === 1) {
      // a sunflower
      tube(it, 0.07, 2, "#3aa84a", 0, 1, 0);
      const head = group(it, 0, 2.15, 0);
      for (let p = 0; p < 12; p++) {
        const a = (p / 12) * TAU;
        const petal = ball(head, 0.14, 0.32, 0.06, "#ffc81f", Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
        petal.rotation.z = a - Math.PI / 2;
      }
      ball(head, 0.36, 0.36, 0.14, "#8a4f22", 0, 0, 0.04);
    } else if (kind === 2) bushy(it, 0.75 * s, ["#46c05c", "#7bd14b"][i % 2]);
    else if (kind === 4) {
      // a little barn house
      box(it, 2.6, 2, 2.2, ["#ff6b5e", "#ffb84a", "#6fb7ff"][i % 3], 0, 1, 0, 0.12);
      const roof = mesh(it, new THREE.CylinderGeometry(0.2, 1.95, 1.3, 4), "#fff6e6", 0, 2.6, 0);
      roof.rotation.y = Math.PI / 4;
      box(it, 0.7, 1.1, 0.12, "#fff6e6", 0, 0.6, 1.1, 0.1);
    } else for (let n = 0; n < 5; n++) {
      const x = (hash(i + n) - 0.5) * 2.6;
      const z = (hash(i + n + 20) - 0.5) * 2.6;
      tube(it, 0.04, 0.5, "#2fa84a", x, 0.25, z);
      ball(it, 0.19, 0.22, 0.19, ["#ff6fae", "#ffffff", "#ff5050", "#b17bff"][(i + n) % 4], x, 0.6, z);
    }
    passing.push({ it, z: (i / 46) * LOOP, sway: hash(i + 70) * TAU });
  }
  const clouds = [];
  const white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#bcdcf5", emissiveIntensity: 0.35, fog: false });
  for (let i = 0; i < 12; i++) {
    const it = group(scene);
    for (const [x, y, r] of [[-1.7, 0, 1.1], [0, 0.5, 1.6], [1.6, 0.1, 1.2], [0.6, -0.3, 1.3], [-0.8, -0.3, 1.2]]) ball(it, r, r * 0.85, r * 0.8, white, x, y, 0).castShadow = false;
    clouds.push(it);
  }
  const moon = group(scene, -20.5, 7.6, -31);
  moon.rotation.y = 0.45;
  const shine = new THREE.MeshStandardMaterial({ color: "#fff0b8", emissive: "#ffdf8a", emissiveIntensity: 0.75, roughness: 0.7, fog: false });
  ball(moon, 2.7, 2.7, 1.8, shine, 0, 0, 0).castShadow = false;
  for (const [x, y, r] of [[-1.3, 1.2, 0.42], [1.5, -0.9, 0.36], [0.4, 1.7, 0.26]]) ball(moon, r, r, 0.1, "#f0d48a", x, y, 1.45).castShadow = false;
  for (const d of [-1, 1]) {
    eye(moon, 0.46, d * 0.8, 0.3, 1.7);
    ball(moon, 0.36, 0.22, 0.1, "#ffab8a", d * 1.45, -0.45, 1.45).castShadow = false;
  }
  const smile = mesh(moon, new THREE.TorusGeometry(0.7, 0.1, 12, 40, Math.PI), "#8a5a10", 0, -0.35, 1.78);
  smile.rotation.z = Math.PI;

  // ---- the engine: eyes in the cab window, a laugh on the boiler
  const wheels = [];
  const wheel = (parent, x, y, z, r, color) => {
    const w = group(parent, x, y, z);
    for (const [size, wide, c] of [[r, 0.3, color], [r * 0.72, 0.34, "#fff6e0"], [r * 0.24, 0.42, "#ffd028"]]) tube(w, size, wide, c, 0, 0, 0).rotation.z = Math.PI / 2;
    for (let n = 0; n < 6; n++) {
      const spoke = box(w, 0.36, r * 1.5, r * 0.14, color, 0, 0, 0, 0.03);
      spoke.rotation.x = (n / 6) * Math.PI;
    }
    wheels.push({ w, r });
    return w;
  };
  const along = (it) => {
    it.rotation.x = Math.PI / 2;
    return it;
  };
  const engine = group(scene);
  const loco = group(engine);
  box(loco, 2.5, 0.5, 5.6, "#2f49c9", 0, 1.15, 0.2, 0.15);
  along(tube(loco, 1.18, 3.5, "#ff3346", 0, 2.45, 1, 1.18));
  for (const z of [-0.4, 0.9, 2.2]) mesh(loco, new THREE.TorusGeometry(1.19, 0.075, 12, 48), "#ffd028", 0, 2.45, z);
  along(tube(loco, 1.24, 0.36, "#2f49c9", 0, 2.45, 2.85, 1.24));
  ball(loco, 1.1, 1.1, 0.22, "#ff5a66", 0, 2.45, 3);
  ball(loco, 0.27, 0.27, 0.2, new THREE.MeshStandardMaterial({ color: "#fff3b0", emissive: "#ffdf6a", emissiveIntensity: 0.8 }), 0, 2.86, 3.2);
  for (const d of [-1, 1]) ball(loco, 0.22, 0.15, 0.08, "#ffa3b4", d * 0.72, 2.45, 3.14);
  const mouth = group(loco, 0, 2.36, 3.2);
  const grin = mesh(mouth, laugh, "#7d1630", 0, 0, 0);
  grin.scale.set(0.85, 0.95, 1);
  ball(mouth, 0.24, 0.12, 0.05, "#ff6f88", 0, -0.3, 0.07);
  const pipe = group(loco, 0, 3.5, 2.1);
  tube(pipe, 0.3, 0.8, "#2f49c9", 0, 0.35, 0, 0.36);
  tube(pipe, 0.4, 0.3, "#ffd028", 0, 0.8, 0, 0.56);
  ball(loco, 0.42, 0.42, 0.42, "#ffd028", 0, 3.6, 0.6);
  box(loco, 2.7, 3.5, 1.9, "#2f7bff", 0, 3, -1.6, 0.2);
  box(loco, 2.5, 1.45, 0.3, gloss("#a9ebff", { roughness: 0.1 }), 0, 4.3, -0.66, 0.25);
  box(loco, 3.1, 0.34, 2.5, "#ffd028", 0, 4.95, -1.55, 0.17);
  for (const x of [-1.38, 1.38]) box(loco, 0.08, 1, 1.1, gloss("#a9ebff", { roughness: 0.1 }), x, 3.9, -1.6, 0.04);
  const eyes = [-0.6, 0.6].map((x) => eye(loco, 0.5, x, 4.3, -0.52, "#2f9f5a"));
  for (let n = -2; n <= 2; n++) {
    const bar = box(loco, 0.3, 0.95, 0.2, n % 2 ? "#ffffff" : "#ffd028", n * 0.5, 0.72, 3.15 - Math.abs(n) * 0.14, 0.08);
    bar.rotation.x = -0.45;
  }
  for (const x of [-1.32, 1.32]) for (const z of [-1.5, 0.1, 1.7]) wheel(engine, x, 1.12, z, 0.72, "#ff3346");
  const rods = [-1.55, 1.55].map((x) => box(engine, 0.12, 0.18, 3.5, "#e6ebf5", x, 1.12, 0.1, 0.06));

  // ---- four wagons, one for each animal
  const wagons = WAGONS.map((z, i) => {
    const it = group(scene, 0, 0, z);
    const tub = group(it);
    const color = ["#2387ff", "#ff5c9a", "#a66bff", "#23b86a"][i];
    box(tub, 2.4, 0.36, 3.1, "#5a4632", 0, 1.02, 0, 0.12);
    box(tub, 2.7, 1.15, 3.1, color, 0, 1.75, 0, 0.24);
    box(tub, 2.2, 0.1, 2.6, "#3c2d22", 0, 2.32, 0, 0.04);
    for (const x of [-1.28, 1.28]) box(tub, 0.24, 0.24, 3.3, "#ffffff", x, 2.36, 0, 0.11);
    for (const d of [-1.52, 1.52]) box(tub, 2.8, 0.24, 0.24, "#ffffff", 0, 2.36, d, 0.11);
    const star = new THREE.Shape();
    for (let p = 0; p < 10; p++) star[p ? "lineTo" : "moveTo"](Math.sin((p / 10) * TAU) * (p % 2 ? 0.17 : 0.4), Math.cos((p / 10) * TAU) * (p % 2 ? 0.17 : 0.4));
    for (const d of [-1, 1]) for (const at of [-0.85, 0.85]) {
      const m = mesh(tub, new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }), "#ffe23d", d * 1.35, 1.75, at);
      m.rotation.y = (d * Math.PI) / 2;
    }
    box(it, 0.3, 0.2, 0.9, "#5a4632", 0, 1.02, 1.85, 0.08);
    for (const x of [-1.2, 1.2]) for (const at of [-0.95, 0.95]) wheel(it, x, 0.92, at, 0.52, "#ffb020");
    return { it, tub };
  });

  // ---- the animals
  const animal = (kind) => {
    const it = group(scene);
    const skin = gloss(["#ffd21f", "#fffaf2", "#3fcf57", "#ffb032"][kind]);
    const soft = gloss(["#fff0a0", "#ffe3dc", "#dcffb0", "#fff0cc"][kind]);
    const extra = gloss(["#ff8a1f", "#5d3a28", "#1f9f46", "#b9531a"][kind]);
    const body = group(it);
    ball(body, 0.58, 0.62, 0.52, skin, 0, 0.72, 0);
    ball(body, 0.42, 0.47, 0.3, soft, 0, 0.7, 0.28);
    const feet = [-1, 1].map((d) => {
      const f = group(body, d * 0.28, 0.14, 0.08);
      ball(f, 0.23, 0.13, 0.32, kind === 1 ? extra : kind === 0 ? extra : skin, 0, 0, 0.08);
      return f;
    });
    const arms = [-1, 1].map((d) => {
      const a = group(body, d * 0.52, 0.98, 0.1);
      if (kind === 0) ball(a, 0.11, 0.36, 0.25, skin, 0, -0.24, 0);
      else {
        ball(a, 0.13, 0.28, 0.13, skin, 0, -0.2, 0);
        ball(a, 0.15, 0.14, 0.15, kind === 1 ? extra : skin, 0, -0.44, 0);
      }
      return a;
    });
    const tail = group(body, 0, 0.5, -0.46);
    const head = group(body, 0, 1.3, 0.06);
    const wide = kind === 2 ? 0.74 : 0.62;
    ball(head, wide, kind === 2 ? 0.48 : 0.57, 0.56, skin, 0, 0.3, 0);
    const look = ["#2a7fd8", "#6b3a1c", "#c9661a", "#3a8f4a"][kind];
    const eyesOf = [-1, 1].map((d) => {
      if (kind === 2) ball(head, 0.3, 0.3, 0.28, skin, d * 0.38, 0.74, 0.1);
      return eye(head, kind === 2 ? 0.25 : 0.22, d * (kind === 2 ? 0.38 : 0.26), kind === 2 ? 0.78 : 0.48, kind === 2 ? 0.26 : 0.43, look);
    });
    for (const d of [-1, 1]) ball(head, 0.14, 0.09, 0.07, "#ff8fa8", d * (kind === 2 ? 0.56 : 0.47), 0.18, kind === 2 ? 0.34 : 0.36);
    const jaw = group(head, 0, kind === 0 ? 0.14 : 0.06, kind === 0 ? 0.6 : kind === 2 ? 0.5 : 0.72);
    if (kind === 0) {
      ball(head, 0.32, 0.1, 0.32, extra, 0, 0.26, 0.64);
      ball(jaw, 0.26, 0.07, 0.25, extra, 0, 0, 0.02);
      ball(jaw, 0.2, 0.04, 0.18, "#c4372f", 0, 0.05, 0.02);
      for (const [x, y] of [[-0.1, 0.92], [0.02, 1.02], [0.13, 0.91]]) ball(head, 0.07, 0.17, 0.07, skin, x, y, -0.02);
      const up = ball(tail, 0.2, 0.18, 0.32, skin, 0, 0.1, 0);
      up.rotation.x = 0.7;
    } else {
      const lip = mesh(jaw, laugh, "#7d1630", 0, 0, 0);
      lip.scale.set(kind === 2 ? 0.66 : 0.42, kind === 2 ? 0.56 : 0.5, 0.6);
      ball(jaw, kind === 2 ? 0.2 : 0.11, 0.06, 0.03, "#ff6f88", 0, -0.14, 0.05);
    }
    if (kind === 1) {
      ball(head, 0.44, 0.31, 0.36, "#ffb3bd", 0, 0.1, 0.4);
      for (const d of [-1, 1]) {
        ball(head, 0.06, 0.05, 0.03, "#8a3a4a", d * 0.17, 0.25, 0.71);
        const ear = ball(head, 0.26, 0.12, 0.1, d < 0 ? extra : skin, d * 0.72, 0.5, -0.02);
        ear.rotation.z = -d * 0.35;
        const horn = mesh(head, new THREE.ConeGeometry(0.1, 0.34, 18), "#ffe9b8", d * 0.32, 0.92, 0);
        horn.rotation.z = -d * 0.35;
      }
      ball(head, 0.27, 0.28, 0.16, extra, 0.3, 0.52, 0.33);
      for (const [x, y, z, r] of [[-0.42, 0.95, 0.2, 0.2], [0.46, 0.6, 0.12, 0.22], [-0.3, 0.5, -0.36, 0.26], [0.2, 1, -0.38, 0.2]]) ball(body, r, r, 0.12, extra, x, y, z).lookAt(new THREE.Vector3(x * 9, y, z * 9));
      mesh(body, new THREE.TorusGeometry(0.36, 0.06, 12, 36), "#ff3346", 0, 1.17, 0.06).rotation.x = Math.PI / 2;
      ball(body, 0.14, 0.15, 0.12, "#ffd028", 0, 1.02, 0.5);
      const rope = ball(tail, 0.05, 0.05, 0.34, skin, 0, 0, -0.2);
      rope.rotation.x = 0.4;
      ball(tail, 0.11, 0.11, 0.15, extra, 0, -0.14, -0.52);
    }
    if (kind === 2) for (const [x, y, z] of [[-0.45, 0.92, 0.18], [0.48, 0.8, 0.1], [0.1, 1.05, -0.4]]) ball(body, 0.11, 0.1, 0.08, extra, x, y, z);
    if (kind === 3) {
      for (let n = 0; n < 14; n++) {
        const a = (n / 14) * TAU;
        ball(head, 0.27, 0.27, 0.22, n % 2 ? extra : "#d96a20", Math.cos(a) * 0.66, 0.32 + Math.sin(a) * 0.62, -0.14);
      }
      ball(head, 0.36, 0.25, 0.3, soft, 0, 0.12, 0.42);
      ball(head, 0.1, 0.075, 0.07, "#6b2f1a", 0, 0.27, 0.72);
      for (const d of [-1, 1]) ball(head, 0.18, 0.18, 0.1, skin, d * 0.5, 0.84, 0.04);
      for (let n = 0; n < 5; n++) ball(tail, 0.08, 0.08, 0.12, skin, 0, n * n * 0.03, -n * 0.15);
      ball(tail, 0.17, 0.17, 0.19, extra, 0, 0.6, -0.72);
    }
    return { it, head, jaw, eyes: eyesOf, arms, tail, feet };
  };
  const animals = [0, 1, 2, 3].map(animal);

  // ---- a bush at every stop, its leaves, and the smoke
  const SPOT = { x: 4.3, z: 2.4 };
  const bushes = WAGONS.map((_, i) => {
    const it = group(land);
    bushy(it, 1.35, ["#3fb85a", "#63c94a", "#2fa868", "#7cc93f"][i]);
    // the pond and the log of the song
    if (i === 0) {
      ball(it, 2.3, 0.07, 1.5, new THREE.MeshStandardMaterial({ color: "#fff0c0", roughness: 1 }), -0.2, 0.02, 2.5).castShadow = false;
      ball(it, 2, 0.09, 1.25, gloss("#35b8ff", { roughness: 0.08 }), -0.2, 0.04, 2.5).castShadow = false;
    }
    if (i === 2) {
      const log = group(it, 0.1, 0.5, 2);
      log.rotation.set(0, 0.25, Math.PI / 2);
      tube(log, 0.48, 2.9, "#9a6236", 0, 0, 0);
      for (const d of [-1, 1]) for (const [size, c] of [[0.42, "#f3d3a0"], [0.28, "#d9a868"], [0.14, "#f3d3a0"]]) tube(log, size, 0.04, c, 0, d * (1.46 + (0.5 - size) * 0.06), 0);
    }
    return it;
  });
  const LEAVES = 60;
  const leaves = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), gloss("#ffffff"), LEAVES);
  leaves.castShadow = true;
  leaves.frustumCulled = false;
  scene.add(leaves);
  const puffs = Array.from({ length: 16 }, () => ball(scene, 1, 1, 1, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.15, transparent: true }), 0, 0, 0));

  const tone = new THREE.Color();
  const mix = (a, b, k) => "#" + new THREE.Color(a).lerp(tone.set(b), k).getHexString();
  const point = new THREE.Vector3();
  /** Where a place of the scene is on the picture. */
  const onPicture = (x, y, z) => {
    point.set(x, y, z).project(camera);
    return [(point.x + 1) * 540, (1 - point.y) * 960];
  };

  const render = ({ stage, local, clock }) => {
    const { part, song } = stage;
    const T = clock / song.beat;
    const t = Math.max(0, local);
    const b = t / song.beat;
    const verse = part >= 1 && part <= 4 ? part - 1 : -1;
    const party = part >= 5;
    const far = way(T);
    const speed = (way(T + 0.05) - way(T - 0.05)) * 10;
    const night = ease((T - FLIGHT - 1) / 9);
    const bounce = Math.abs(Math.sin(T * Math.PI * 0.5 + Math.PI / 2)) ** 0.8;

    // ---- day turns into a night full of stars
    const sky = g.createLinearGradient(0, 0, 0, H);
    [[0, "#3aa5ff", "#140b4a"], [0.4, "#8ad6ff", "#3a1f8c"], [0.68, "#dcf6ff", "#8a3fb0"], [1, "#fff3d2", "#ff8a9a"]].forEach(([at, day, dark]) => sky.addColorStop(at, mix(day, dark, night)));
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    if (night > 0) {
      for (let i = 0; i < 130; i++) {
        const r = (1.5 + hash(i + 40) * 4) * (0.6 + 0.4 * Math.sin(clock * 4 + i * 1.7));
        g.globalAlpha = night * (0.5 + 0.5 * hash(i + 5));
        g.fillStyle = ["#ffffff", "#ffe9a8", "#bfe0ff"][i % 3];
        g.beginPath();
        for (let p = 0; p < 8; p++) g.lineTo(hash(i) * W + Math.sin((p / 8) * TAU) * r * (p % 2 ? 0.8 : 2.6), ((hash(i + 17) * 1.2 + clock * 0.012) % 1) * H - Math.cos((p / 8) * TAU) * r * (p % 2 ? 0.8 : 2.6));
        g.fill();
      }
      g.globalAlpha = 1;
    }
    scene.fog.color.set(mix("#d3f3ff", "#6a3aa8", night));
    lamps.forEach((l, i) => (l.intensity = lampOf[i] * (1 - 0.42 * night)));
    scene.environmentIntensity = 0.55 - 0.15 * night;

    // ---- the land slides by
    const up = high(T);
    land.position.y = -up;
    land.visible = up < 25;
    for (let i = 0; i < TIES; i++) {
      dummy.position.set(0, 0.2, 18 - i * 1.3 - (far % 1.3));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      ties.setMatrixAt(i, dummy.matrix);
    }
    ties.instanceMatrix.needsUpdate = true;
    for (const p of passing) {
      p.it.position.z = 16 - ((p.z + far) % LOOP);
      p.it.rotation.z = Math.sin(clock * 2.2 + p.sway) * 0.05;
      p.it.scale.y = 1 + 0.05 * bounce;
    }
    clouds.forEach((c, i) => {
      const low = i % 3 === 0;
      // some hang in the sky, the others come past the flying train
      if (!low) c.position.set(((hash(i + 30) * 60 + clock * (0.5 + hash(i) * 0.5)) % 60) - 30, 10 + hash(i) * 9, -36 - hash(i + 4) * 20);
      else c.position.set((i % 2 ? 1 : -1) * (6 + hash(i) * 5), lerp(-14, -2.5 + hash(i + 2) * 4, ease((T - FLIGHT - 3) / 5)), 14 - ((hash(i + 9) * 60 + far * 0.8) % 60));
      c.visible = !low || T > FLIGHT + 3;
    });
    white.emissiveIntensity = 0.35 - 0.2 * night;
    moon.visible = night > 0;
    moon.scale.setScalar(Math.max(0.001, spring((T - FLIGHT - 4) * 0.35)));
    moon.rotation.z = Math.sin(clock * 1.2) * 0.1;

    // ---- the train: every wagon follows the path of the engine
    const carry = (it, back) => {
      const then = T - back / 6;
      it.position.y = high(then) - up + (party ? Math.sin(T * 0.8) * 0.25 : 0);
      it.rotation.x = -Math.atan((high(then + 0.1) - high(then - 0.1)) / 1.2);
    };
    carry(engine, 0);
    wagons.forEach((w, i) => carry(w.it, -WAGONS[i]));
    const sway = Math.min(1, speed / 3);
    loco.position.y = bounce * 0.07 + Math.sin(T * Math.PI * 2) * 0.025 * sway;
    loco.rotation.z = Math.sin(T * Math.PI * 0.5) * 0.02 * (1 + sway);
    loco.scale.set(1 + 0.012 * (1 - bounce), 1 + 0.022 * bounce, 1);
    for (const { w, r } of wheels) w.rotation.x = far / r;
    rods.forEach((rod, i) => rod.position.set(i ? 1.55 : -1.55, 1.12 - Math.sin(far / 0.72 + i * 1.6) * 0.3, 0.1 + Math.cos(far / 0.72 + i * 1.6) * 0.3));
    const toot = part === 0 && ((b > 0.1 && b < 1.2) || (b > 1.5 && b < 3));
    mouth.scale.set(1, toot ? 1.35 : 0.75 + 0.35 * bounce, 1);
    pipe.scale.set(1 + 0.12 * (1 - bounce), 0.9 + 0.2 * bounce, 1 + 0.12 * (1 - bounce));
    eyes.forEach((e) => {
      e.scale.y = (clock + 0.4) % 2.9 < 0.12 ? 0.08 : 1;
      e.rotation.set(verse >= 0 ? 0.12 : 0, verse >= 0 ? 0.35 * ease((b - 2) / 2) * (1 - ease((b - 12.5) / 2)) : 0, 0);
    });
    puffs.forEach((p, k) => {
      const n = Math.floor(T) - k;
      const age = T - n;
      p.visible = n >= 0 && age < 9;
      if (!p.visible) return;
      const back = (far - way(n)) * 0.55;
      p.position.set((hash(n) - 0.5) * 0.5 * age, 4.6 + 1.15 * age ** 0.8 + (high(n) - up) * 0.4, 2.1 - back);
      p.scale.setScalar((0.28 + 0.2 * age ** 0.7) * (1 - ease((age - 5.5) / 3.5)));
      p.material.color.set(party ? ["#ff7a8a", "#ffd95c", "#7be08a", "#7ab8ff", "#d49aff"][n % 5] : ["#ffffff", "#ffe3ef", "#e6f4ff"][n % 3]);
    });

    // ---- the bush rustles; at beat six somebody jumps out
    const here = verse >= 0 ? WAGONS[verse] + SPOT.z : 0;
    bushes.forEach((it, i) => {
      const stop = 46 + i * 24;
      const z = WAGONS[i] + SPOT.z - (far - stop);
      it.visible = !party && Math.abs(far - stop) < 40;
      const rustle = verse === i && b > 2.6 && b < 6.2 ? Math.min(1, b - 2.6) : 0;
      const open = verse === i ? Math.max(0, 1 - Math.abs(b - 6.3) / 0.8) : 0;
      it.position.set(SPOT.x + Math.sin(clock * 38) * 0.07 * rustle, 0, z);
      it.rotation.z = Math.sin(clock * 31) * 0.05 * rustle;
      it.scale.set(1 + open * 0.22, 1 - open * 0.25 + Math.sin(clock * 25) * 0.04 * rustle, 1 + open * 0.22);
    });
    const since = verse >= 0 ? (b - 6) * song.beat : -1;
    leaves.visible = since > 0 && since < 1.6;
    if (leaves.visible) {
      for (let i = 0; i < LEAVES; i++) {
        const a = hash(i) * TAU;
        const wide = 1.5 + hash(i + 11) * 3.4;
        dummy.position.set(SPOT.x + Math.cos(a) * wide * since, Math.max(0.1, 1.4 + (3.5 + hash(i + 23) * 6) * since - 8 * since * since), here + Math.sin(a) * wide * since);
        dummy.rotation.set(clock * 5 + i, i, clock * 4);
        const s = (0.12 + hash(i + 31) * 0.12) * clamp((1.6 - since) * 3);
        dummy.scale.set(s, s * 0.35, s * 1.5);
        dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix);
        leaves.setColorAt(i, tone.set(["#49c25c", "#8ad94f", "#ff7ab0", "#ffd94a"][i % 4]));
      }
      leaves.instanceMatrix.needsUpdate = true;
      leaves.instanceColor.needsUpdate = true;
    }

    // ---- the animals: out of the bush, a dance, a jump into the wagon
    const singing = (stage.rows ?? []).flat().some((c) => c.notes.some((n) => clock >= n.at && clock < n.at + n.long * 0.75));
    animals.forEach((d, i) => {
      const aboard = party || verse > i || (verse === i && b >= 12.4);
      d.it.visible = aboard || (verse === i && b > 2.8);
      if (!d.it.visible) return;
      const dance = Math.sin((T + i * 0.07) * Math.PI);
      const seat = wagons[i].it;
      let cheer = 1;
      if (aboard) {
        const hop = party ? Math.abs(Math.sin((T + (i % 2)) * Math.PI * 0.5)) * 0.5 : Math.abs(dance) * (verse === i ? 0.28 : 0.1);
        d.it.position.set(0, 2.05 + seat.position.y + hop, seat.position.z);
        d.it.scale.setScalar(1.2);
        d.it.rotation.set(seat.rotation.x, 0.3 + dance * 0.1, dance * (party ? 0.12 : 0.06));
        cheer = party || verse === i ? 1 : 0.3;
      } else if (b < 6) {
        // only the eyes over the bush
        const peek = ease((b - 3.4) / 0.5) * (1 - ease((b - 5) / 0.4));
        d.it.position.set(SPOT.x - 0.2, -0.35 + peek * 0.85, here - 0.55);
        d.it.scale.setScalar(1.15);
        d.it.rotation.set(0, 0.45, 0);
        cheer = 0;
      } else {
        const k = clamp((b - 10.6) / 1.8);
        const jump = clamp((b - 6) / 1.4);
        const step = b > 7.4 && k === 0 ? Math.abs(Math.sin(b * Math.PI)) * 0.45 : 0;
        d.it.position.set(lerp(lerp(SPOT.x, SPOT.x - 0.5, jump), 0, ease(k)), Math.sin(jump * Math.PI) * 2.2 + step + lerp(0, 2.05, k) + Math.sin(k * Math.PI) * 2, lerp(lerp(here - 0.5, here + 1.9, ease(jump)), seat.position.z, ease(k)));
        d.it.scale.setScalar(lerp(1.5, 1.2, k) * Math.max(0.6, spring((b - 5.6) * 0.9)));
        d.it.rotation.set(-k * (1 - k) * 0.8, 0.45 + ease(jump) * TAU + ease(k) * TAU + dance * 0.12 * (1 - k), dance * 0.1 * (1 - k));
      }
      d.head.rotation.set(Math.max(0, dance) * 0.14, Math.sin(clock * 1.7 + i) * 0.14, Math.sin(clock * 2.3 + i * 2) * 0.08);
      const wide = singing && (party || verse === i);
      if (i === 0) d.jaw.rotation.x = wide ? 0.25 + 0.35 * Math.abs(Math.sin(clock * 12)) : 0.08;
      else d.jaw.scale.set(1, wide ? 0.85 + 0.65 * Math.abs(Math.sin(clock * 12 + i)) : 0.55, 1);
      d.tail.rotation.y = Math.sin(clock * 7 + i) * 0.4;
      d.eyes.forEach((e) => (e.scale.y = (clock + i * 0.8) % 3.3 < 0.12 ? 0.08 : 1));
      d.arms.forEach((a, n) => (a.rotation.z = (n ? 1 : -1) * (0.45 + cheer * (1.9 + Math.sin(clock * 11 + n * 1.4 + i) * 0.45))));
      d.feet.forEach((f, n) => (f.position.y = 0.14 + Math.max(0, Math.sin(T * Math.PI + n * Math.PI)) * 0.1));
    });
    shower(party ? clock - song.starts[5] : -1);

    // ---- the camera: the whole train, then the stop, then up among the stars
    const drift = Math.sin(clock * 0.42);
    const start = part === 0 ? 1 - ease((t - 0.5) / 2.2) : 0;
    const eyeAt = new THREE.Vector3(8.6 + drift, 8.8, 17.5).lerp(new THREE.Vector3(3.4, 3.4, 15.5), start);
    const aim = new THREE.Vector3(-0.5, 4.2, -3.2).lerp(new THREE.Vector3(0, 4.3, 0), start);
    if (verse >= 0) {
      const close = ease((b - 0.8) / 2.2) * (1 - ease((b - 14.2) / 1.8));
      const z = WAGONS[verse];
      eyeAt.lerp(new THREE.Vector3(9.4 + drift * 0.5, 5, z + 15), close);
      aim.lerp(new THREE.Vector3(2, 3.5, z + 0.6), close);
      // in on the animal when it has its seat
      const seated = ease((b - 11.4) / 1.2) * (1 - ease((b - 14.2) / 1.8));
      eyeAt.lerp(new THREE.Vector3(10.4, 5.4, z + 7.6), seated);
      aim.lerp(new THREE.Vector3(0.1, 4, z), seated);
    }
    if (party) {
      const k = ease((clock - song.starts[5]) / 2);
      eyeAt.lerp(new THREE.Vector3(12 + Math.sin((clock - song.starts[5]) * 0.5) * 3, 5.6, 22), k);
      aim.lerp(new THREE.Vector3(0, 3.2, -2.6), k);
    }
    camera.position.copy(eyeAt);
    camera.lookAt(aim);
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0);

    // ---- the words
    if (verse >= 0 && b > 2.6 && b < 6) {
      const [x, y] = onPicture(SPOT.x, 4, here);
      write("?", x, y + Math.sin(clock * 7) * 14, 210, VOICES[verse] === "#ffffff" ? "#ff7ab0" : VOICES[verse], spring((b - 2.6) * 0.8) * (1 - ease((b - 5.6) / 0.4)), Math.sin(clock * 5) * 0.14);
    }
    if (stage.title) title(stage.title, t, clock, part === 0);
    if (stage.rows) {
      lyrics(stage.rows, b, clock, song.beat, verse >= 0 ? ["#ff9d00", "#8a5a3c", "#17a83c", "#ff7a00"][verse] : PAINT[3]);
      if (verse >= 0 && b > 8 && b < 15) {
        const s = spring((b - 8) * song.beat * 1.8) * (1 - ease((b - 14.2) / 0.8)) * (1 + 0.09 * (1 - bounce));
        if (s > 0.01) write(song.names[verse], 540, 1590, Math.min(190, (190 * 900) / widthOf(song.names[verse], 190)), ["#ffc400", "#ff7ab0", "#3fdc5a", "#ff8a1f"][verse], s, Math.sin(T * Math.PI * 0.5) * 0.06);
      }
    }
    return out;
  };
  return { render };
}

/** The band, with the sounds of the story. */
export const score = (a, dest, timeline, total, options) =>
  band(a, dest, timeline, options, ({ note, noise, hz, song, B }) => {
    // the whistle
    for (const [at, long] of [[0.04, 0.4], [0.62, 0.75]]) for (const f of [622, 740, 932]) note(f, at, long, 0.16, "triangle", f * 1.02);
    // steam, as fast as the wheels
    for (let T = 0; T < 94; T += 0.5) {
      const speed = way(T + 0.5) - way(T);
      if (speed > 0.3) noise(T * B, 0.11, Math.min(0.2, 0.05 + speed * 0.05), "bandpass", 1100, 600);
    }
    for (let v = 1; v <= 4; v++) {
      const from = song.starts[v];
      for (let n = 0; n < 7; n++) noise(from + (2.8 + n * 0.45) * B, 0.12, 0.22, "highpass", 3000 + (n % 2) * 1200);
      const out = from + 6 * B;
      noise(out, 0.3, 0.5, "bandpass", 2600, 700);
      note(260, out, 0.45, 0.45, "sine", 1100);
      [0, 4, 7, 12].forEach((h, i) => note(hz(h + 24 + song.keys[v]), out + 0.05 + i * 0.05, 0.35, 0.13, "sine"));
      note(330, from + 10.6 * B, 1.7 * B, 0.24, "sine", 1150);
      note(300, from + 12.4 * B, 0.2, 0.5, "sine", 95);
    }
    // up to the stars
    noise(song.starts[5], 2.4, 0.4, "bandpass", 300, 4200);
    for (const s of [song.starts[5], song.starts[6]]) [0, 4, 7, 12, 16, 19].forEach((h, i) => note(hz(h + 12 + song.keys[5]), s + i * 0.05, 0.5, 0.14, "triangle"));
  });
