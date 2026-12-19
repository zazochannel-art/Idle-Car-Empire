// The 3D nursery song of scripts/story-video.mjs (STORY=bus): a little white bus drives through a candy
// world, a big ball bounces in for every color, a baby dinosaur hops out of it into the bus, and the
// bus takes the color. Bundled for the browser; the picture depends only on the clock it is given.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const TAU = Math.PI * 2;
const PAINT = ["#ff2b3f", "#ffdc00", "#2fcf4a", "#2387ff"];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Grows past its size and settles. */
const spring = (x) => (x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(x * 11));

export function make(W, H) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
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
  scene.fog = new THREE.Fog("#c9f1ff", 45, 120);
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.5, 300);
  scene.add(new THREE.HemisphereLight("#e8f7ff", "#8fd36a", 1.1));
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
  scene.background = picture(16, 1024, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    [[0, "#2f9dff"], [0.35, "#7fd0ff"], [0.62, "#d8f6ff"], [1, "#fff6dc"]].forEach(([at, color]) => sky.addColorStop(at, color));
    c.fillStyle = sky;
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

  // ---- the ground, the road and what passes by
  const ground = mesh(scene, new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: "#7fdc55", roughness: 1 }), 0, -0.02, -60);
  ground.rotation.x = -Math.PI / 2;
  const roadPicture = picture(512, 512, (c) => {
    c.fillStyle = "#8f7bea";
    c.fillRect(0, 0, 512, 512);
    for (const x of [0, 470]) for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? "#ffffff" : "#ff5c9a";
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
  roadPicture.repeat.set(1, 20);
  const road = mesh(scene, new THREE.PlaneGeometry(7.4, 160), new THREE.MeshStandardMaterial({ map: roadPicture, roughness: 0.7 }), 0, 0.01, -50);
  road.rotation.x = -Math.PI / 2;
  road.castShadow = false;

  const HILLS = ["#63cf52", "#8be35f", "#4fc27a", "#a5ea6a"];
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const r = 9 + hash(i) * 9;
    ball(scene, r, r * (0.35 + hash(i + 3) * 0.3), r * 0.8, new THREE.MeshStandardMaterial({ color: HILLS[i % 4], roughness: 1 }), side * (13 + hash(i + 8) * 26), -0.8, -38 - hash(i + 5) * 34).castShadow = false;
  }
  const swirl = ["#ff5c9a", "#35c6ff", "#ffb020", "#a66bff"].map((color) =>
    picture(256, 256, (c) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = color;
      c.lineWidth = 17;
      c.beginPath();
      for (let a = 0; a < 25; a += 0.1) c.lineTo(128 + Math.cos(a) * a * 5.4, 128 + Math.sin(a) * a * 5.4);
      c.stroke();
    }),
  );
  const passing = [];
  const LOOP = 84;
  const pass = (i, x, build) => {
    const it = group(scene, x, 0, 0);
    build(it);
    passing.push({ it, z: (i / 26) * LOOP, sway: hash(i + 70) * TAU });
  };
  for (let i = 0; i < 52; i++) {
    const side = i % 2 ? 1 : -1;
    const near = 5.2 + hash(i) * 7;
    const kind = Math.floor(i / 2) % 5;
    pass(i / 2, side * near, (it) => {
      if (kind === 0 || kind === 3) {
        const s = 0.9 + hash(i + 1) * 0.7;
        tube(it, 0.22 * s, 1.6 * s, "#b5763f", 0, 0.8 * s, 0, 0.16 * s);
        const leaf = ["#39c463", "#ff8ac4", "#63d94a", "#ffb84a"][Math.floor(hash(i + 2) * 4)];
        ball(it, 1.1 * s, 1 * s, 1.1 * s, leaf, 0, 2.2 * s, 0);
        ball(it, 0.75 * s, 0.7 * s, 0.75 * s, leaf, 0.35 * s, 3 * s, 0.1);
        for (let n = 0; n < 5; n++) ball(it, 0.13, 0.13, 0.13, PAINT[n % 4], Math.cos(n * 1.3) * 0.95 * s, (1.9 + (n % 3) * 0.4) * s, Math.abs(Math.sin(n * 1.3)) * 0.95 * s);
      } else if (kind === 1) {
        tube(it, 0.09, 2.4, "#ffffff", 0, 1.2, 0);
        const disc = tube(it, 0.85, 0.28, [mat("#ffffff"), ...[0, 0].map(() => gloss("#ffffff", { map: swirl[i % 4] }))], 0, 2.9, 0);
        disc.rotation.x = Math.PI / 2;
      } else if (kind === 2) {
        tube(it, 0.26, 0.8, "#fff3dc", 0, 0.4, 0, 0.2);
        const cap = mesh(it, new THREE.SphereGeometry(0.85, 32, 16, 0, TAU, 0, Math.PI / 2), ["#ff4d5e", "#a66bff", "#ff8a2b"][i % 3], 0, 0.72, 0);
        cap.scale.y = 0.85;
        for (let n = 0; n < 6; n++) ball(it, 0.13, 0.1, 0.13, "#ffffff", Math.cos(n * 1.05) * 0.58, 1.2 + (n % 2) * 0.06, Math.sin(n * 1.05) * 0.58);
      } else
        for (let n = 0; n < 4; n++) {
          const x = (hash(i + n) - 0.5) * 2.4;
          const z = (hash(i + n + 20) - 0.5) * 2.4;
          tube(it, 0.05, 0.6, "#2fa84a", x, 0.3, z);
          for (let p = 0; p < 5; p++) ball(it, 0.15, 0.15, 0.09, ["#ff6fae", "#ffffff", "#ffd028", "#b17bff"][(i + n) % 4], x + Math.cos((p / 5) * TAU) * 0.18, 0.72 + Math.sin((p / 5) * TAU) * 0.18, z);
          ball(it, 0.11, 0.11, 0.11, "#ffa41f", x, 0.72, z + 0.06);
        }
    });
  }
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const it = group(scene, 0, 9 + hash(i) * 10, -34 - hash(i + 4) * 20);
    const white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#bcdcf5", emissiveIntensity: 0.35, fog: false });
    for (const [x, y, r] of [[-1.7, 0, 1.1], [0, 0.5, 1.6], [1.6, 0.1, 1.2], [0.6, -0.3, 1.3], [-0.8, -0.3, 1.2]]) ball(it, r, r * 0.85, r * 0.8, white, x, y, 0).castShadow = false;
    clouds.push({ it, x: hash(i + 30) * 60 });
  }
  const rainbow = group(scene, 0, -1, -30);
  ["#ff3b4e", "#ff9a2b", "#ffe03d", "#45d65a", "#36a3ff", "#9a5cff"].forEach((color, i) => {
    const arc = mesh(rainbow, new THREE.TorusGeometry(13.5 - i * 0.85, 0.44, 16, 90, Math.PI), new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.25, fog: false }));
    arc.castShadow = false;
  });
  const sunFace = group(scene, 7.6, 17.2, -33);
  const glow = new THREE.MeshStandardMaterial({ color: "#ffd21f", emissive: "#ffb400", emissiveIntensity: 0.5, roughness: 0.6, fog: false });
  ball(sunFace, 2.1, 2.1, 1.4, glow, 0, 0, 0).castShadow = false;
  const rays = group(sunFace);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const ray = mesh(rays, new THREE.ConeGeometry(0.42, 1.2, 16), glow, Math.cos(a) * 3, Math.sin(a) * 3, 0);
    ray.rotation.z = a - Math.PI / 2;
    ray.castShadow = false;
  }
  for (const d of [-1, 1]) eye(sunFace, 0.42, d * 0.75, 0.35, 1.25);
  const grin = mesh(sunFace, new THREE.TorusGeometry(0.75, 0.11, 12, 40, Math.PI), "#8a3a10", 0, -0.2, 1.32);
  grin.rotation.z = Math.PI;

  // ---- the bus: four stripes that take the four colors, open on top
  const bus = group(scene);
  const shell = group(bus);
  const CREAM = new THREE.Color("#fffaf0");
  const stripes = [3, 2, 1, 0].map((row) => {
    const m = gloss("#ffffff");
    box(shell, 3.1 - row * 0.03, 0.56, 5 - row * 0.04, m, 0, 0.86 + row * 0.5, 0, 0.24);
    return m;
  });
  box(shell, 2.6, 0.3, 4.5, "#5b3fc4", 0, 2.62, 0, 0.1);
  box(shell, 2.6, 0.95, 1.7, "#7a5ce6", 0, 3.18, -1.45, 0.2);
  for (const x of [-1.42, 1.42]) box(shell, 0.26, 0.34, 4.8, "#ffffff", x, 2.78, 0, 0.13);
  box(shell, 3.1, 0.34, 0.26, "#ffffff", 0, 2.78, -2.35, 0.13);
  // the face: two eyes on the windscreen, cheeks, a smile, a number plate
  const brow = box(shell, 3, 1.3, 0.32, gloss("#9fe6ff", { roughness: 0.1 }), 0, 3.1, 2.42, 0.3);
  brow.rotation.x = -0.1;
  const busEyes = [-0.66, 0.66].map((x) => eye(shell, 0.52, x, 3.08, 2.55, "#1c7fe0"));
  for (const d of [-1, 1]) {
    ball(shell, 0.3, 0.2, 0.1, "#ff8fb0", d * 1.14, 1.72, 2.5);
    ball(shell, 0.3, 0.3, 0.14, new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: "#ffe27a", emissiveIntensity: 0.6 }), d * 1.12, 1.12, 2.5);
    const mirror = group(shell, d * 1.75, 2.75, 2.1);
    box(mirror, 0.16, 0.56, 0.34, "#5b3fc4", 0, 0, 0, 0.08);
  }
  const busMouth = group(shell, 0, 1.72, 2.5);
  const lips = new THREE.Shape();
  lips.moveTo(-0.66, 0.1);
  lips.quadraticCurveTo(0, -0.04, 0.66, 0.1);
  lips.bezierCurveTo(0.6, -0.62, -0.6, -0.62, -0.66, 0.1);
  const laugh = new THREE.ExtrudeGeometry(lips, { depth: 0.06, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 24 });
  mesh(busMouth, laugh, "#7d1630", 0, 0, 0);
  ball(busMouth, 0.3, 0.14, 0.05, "#ff6f88", 0, -0.3, 0.09);
  box(shell, 3.2, 0.26, 0.4, "#d9d6ee", 0, 0.66, 2.46, 0.12);
  const wheels = [];
  for (const x of [-1.5, 1.5]) for (const z of [-1.6, 1.55]) {
    const w = group(bus, x, 0.62, z);
    const tyre = tube(w, 0.62, 0.42, "#2c2a3a", 0, 0, 0);
    tyre.rotation.z = Math.PI / 2;
    const hub = tube(w, 0.36, 0.46, "#ffd028", 0, 0, 0);
    hub.rotation.z = Math.PI / 2;
    for (let n = 0; n < 5; n++) ball(w, 0.05, 0.08, 0.08, "#ffffff", Math.sign(x) * 0.23, Math.cos((n / 5) * TAU) * 0.2, Math.sin((n / 5) * TAU) * 0.2);
    wheels.push(w);
  }

  // ---- the baby dinosaurs
  const dino = (kind) => {
    const it = group(scene);
    const color = PAINT[kind];
    const skin = gloss(color);
    const soft = gloss(["#ffe0c9", "#fff6cf", "#e9ffc4", "#d9f1ff"][kind]);
    const dark = gloss(["#ffb52b", "#ff7a2b", "#ff8ac4", "#ffd028"][kind]);
    const body = group(it);
    ball(body, 0.56, 0.6, 0.5, skin, 0, 0.72, 0);
    ball(body, 0.4, 0.46, 0.3, soft, 0, 0.7, 0.27);
    const feet = [-1, 1].map((d) => {
      const f = group(body, d * 0.28, 0.16, 0.08);
      ball(f, 0.22, 0.17, 0.3, skin, 0, 0, 0.06);
      for (const n of [-1, 0, 1]) ball(f, 0.055, 0.05, 0.05, "#ffffff", n * 0.11, -0.05, 0.34);
      return f;
    });
    const tail = group(body, 0, 0.45, -0.36);
    for (let n = 0; n < 5; n++) ball(tail, 0.27 - n * 0.045, 0.25 - n * 0.042, 0.26, skin, 0, n * n * 0.028, -n * 0.21);
    const arms = [-1, 1].map((d) => {
      const a = group(body, d * 0.5, 0.95, 0.12);
      const limb = pill(a, 0.11, 0.26, skin, 0, -0.2, 0);
      ball(a, 0.13, 0.13, 0.13, skin, 0, -0.4, 0);
      limb.castShadow = true;
      return a;
    });
    const tall = kind === 2 ? 0.42 : 0;
    if (tall) pill(body, 0.27, 0.5, skin, 0, 1.36, 0.04);
    const head = group(body, 0, 1.3 + tall, 0.06);
    ball(head, 0.62, 0.56, 0.55, skin, 0, 0.3, 0);
    ball(head, 0.44, 0.3, 0.4, kind === 3 ? soft : skin, 0, 0.13, 0.36);
    for (const d of [-1, 1]) {
      ball(head, 0.045, 0.035, 0.03, "#3a2030", d * 0.13, 0.27, 0.73);
      ball(head, 0.14, 0.09, 0.07, "#ff8fa8", d * 0.47, 0.16, 0.33);
    }
    const eyes = [-1, 1].map((d) => eye(head, 0.22, d * 0.27, 0.49, 0.42, ["#7a3a10", "#2f8f4a", "#7a3fd0", "#c9661a"][kind]));
    const jaw = group(head, 0, 0.06, 0.64);
    const lip = mesh(jaw, laugh, "#7d1630", 0, 0, 0);
    lip.scale.set(0.42, 0.5, 0.6);
    ball(jaw, 0.11, 0.06, 0.03, "#ff6f88", 0, -0.13, 0.05);
    for (const d of [-1, 1]) ball(jaw, 0.045, 0.055, 0.025, "#ffffff", d * 0.12, 0.0, 0.07);
    // what makes each one itself
    if (kind === 0) for (let n = 0; n < 5; n++) {
      const spike = mesh(head, new THREE.ConeGeometry(0.14, 0.34, 18), dark, 0, 0.94 - n * n * 0.045, 0.14 - n * 0.17);
      spike.rotation.x = -0.35 * n;
    }
    if (kind === 1) {
      const frill = ball(head, 0.86, 0.78, 0.14, dark, 0, 0.5, -0.24);
      frill.rotation.x = -0.15;
      ball(head, 0.72, 0.64, 0.15, skin, 0, 0.48, -0.19);
      for (const [x, y, z, r, h] of [[-0.32, 0.84, 0.24, 0.1, 0.42], [0.32, 0.84, 0.24, 0.1, 0.42], [0, 0.42, 0.74, 0.08, 0.24]]) mesh(head, new THREE.ConeGeometry(r, h, 18), "#fffbea", x, y, z).rotation.x = 0.35;
    }
    if (kind === 2) {
      for (const [x, y, z] of [[-0.42, 0.95, 0.12], [0.45, 0.8, 0.05], [0.4, 0.5, 0.24], [-0.36, 0.55, 0.27]]) ball(body, 0.1, 0.1, 0.06, dark, x, y, z);
      for (const d of [-1, 1]) {
        tube(head, 0.05, 0.26, skin, d * 0.2, 0.94, 0);
        ball(head, 0.1, 0.1, 0.1, dark, d * 0.2, 1.09, 0);
      }
    }
    if (kind === 3) for (let n = 0; n < 6; n++) {
      const plate = mesh(n < 3 ? head : body, new THREE.SphereGeometry(0.2, 18, 12), dark, 0, n < 3 ? 0.92 - n * 0.14 : 1.12 - (n - 3) * 0.27, n < 3 ? -0.02 - n * 0.23 : -0.42 - (n - 3) * 0.07);
      plate.scale.set(0.32, 1.1, 0.8);
      plate.rotation.x = -0.4 * Math.min(n, 3);
    }
    return { it, body, head, jaw, eyes, arms, tail, feet };
  };
  const dinos = [0, 1, 2, 3].map(dino);
  const SEATS = [[-0.74, 2.75, 0.95], [0.72, 3.66, -1.3], [-0.72, 3.66, -1.3], [0.76, 2.75, 0.95]];

  // ---- the big balls and what bursts out of them
  const big = PAINT.map((color, i) => {
    const it = group(scene);
    const stripe = picture(512, 256, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 512, 256);
      c.fillStyle = "rgba(255,255,255,.9)";
      for (let n = 0; n < 12; n++) {
        const x = (n % 6) * 85 + (n > 5 ? 42 : 0) + 22;
        const y = n > 5 ? 165 : 90;
        c.beginPath();
        for (let p = 0; p < 10; p++) c.lineTo(x + Math.sin((p / 10) * TAU) * (p % 2 ? 9 : 20) * 1.1, y - Math.cos((p / 10) * TAU) * (p % 2 ? 9 : 20));
        c.fill();
      }
    });
    const b = mesh(it, new THREE.SphereGeometry(1.25, 56, 40), gloss("#ffffff", { map: stripe, roughness: 0.15, clearcoat: 1 }));
    it.userData = { b, i };
    return it;
  });
  const BITS = 90;
  const bits = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), gloss("#ffffff"), BITS);
  bits.castShadow = true;
  bits.frustumCulled = false;
  scene.add(bits);
  const PAPERS = 160;
  const papers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.13, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), PAPERS);
  papers.frustumCulled = false;
  scene.add(papers);
  for (let i = 0; i < PAPERS; i++) papers.setColorAt(i, new THREE.Color([...PAINT, "#ff7ac0", "#a66bff"][i % 6]));
  const dummy = new THREE.Object3D();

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

  const render = ({ stage, local, clock }) => {
    const { part, song } = stage;
    const beat = clock / song.beat;
    const t = Math.max(0, local);
    const b = t / song.beat; // beats into this part
    const verse = part >= 1 && part <= 4 ? part - 1 : -1;
    const bounce = Math.abs(Math.sin(beat * Math.PI * 0.5 + Math.PI / 2)) ** 0.8;
    const party = part >= 5;

    // the bus rolls in, then bobs on the beat
    const arrive = part === 0 ? ease(t / 1.5) : 1;
    const leave = part === 6 ? ease((t - 1.5) / 1.5) : 0;
    const travel = clock * 7;
    const jolt = part === 0 ? Math.sin(clamp((t - 1.5) / 0.7) * Math.PI * 2) * 0.08 * (1 - clamp((t - 1.5) / 0.7)) : 0;
    bus.position.set(0, 0, lerp(-20, -1.6, arrive) + leave * 0.8);
    const painted = [0, 1, 2, 3].map((i) => (party ? 1 : verse > i ? 1 : verse === i ? ease((b - 6) / 1.1) : 0));
    stripes.forEach((m, i) => m.color.copy(CREAM).lerp(new THREE.Color(PAINT[i]), painted[i]));
    const hit = verse >= 0 ? Math.max(0, 1 - Math.abs(b - 6.4) / 0.9) : 0;
    // every landing pushes the bus down
    const land = verse >= 0 ? Math.max(0, 1 - Math.abs(b - 11.9) / 0.55) : 0;
    shell.scale.set(1 + 0.03 * (1 - bounce) + land * 0.05, 1 + 0.035 * bounce - land * 0.09 + hit * 0.05, 1 + jolt);
    shell.rotation.z = Math.sin(beat * Math.PI * 0.5) * (party ? 0.05 : 0.022);
    for (const w of wheels) w.rotation.x = travel / 0.62;
    const honk = part === 0 && ((b > 0.1 && b < 1.1) || (b > 1.3 && b < 2.3));
    busMouth.scale.set(1, honk ? 1.5 : 0.75 + 0.35 * bounce, 1);
    const blink = (clock + 0.4) % 2.9 < 0.12 ? 0.08 : 1;
    const gaze = verse >= 0 && b < 12 ? lerp(-0.28, 0, ease((b - 8) / 3)) : 0;
    busEyes.forEach((e) => {
      e.scale.y = blink;
      e.rotation.set(verse >= 0 && b < 10 ? 0.3 : 0, gaze, 0);
    });

    // the world passes by
    roadPicture.offset.y = (travel / 160) * 20;
    for (const p of passing) {
      p.it.position.z = 12 - ((p.z + travel) % LOOP);
      p.it.rotation.z = Math.sin(clock * 2.4 + p.sway) * 0.05;
      p.it.scale.y = 1 + 0.05 * bounce;
    }
    clouds.forEach((c, i) => (c.it.position.x = ((c.x + clock * (0.5 + hash(i) * 0.5)) % 60) - 30));
    rays.rotation.z = clock * 0.5;
    const up = part === 5 ? spring(t / 1.6) : part === 6 ? 1 : 0;
    rainbow.visible = up > 0;
    rainbow.scale.setScalar(Math.max(0.001, up));

    // the ball bounces in, shakes, bursts
    const STAGE = [-0.15, 0, 5];
    big.forEach((it, i) => {
      it.visible = verse === i && b < 6.1;
      if (!it.visible) return;
      const k = clamp(b / 4);
      const air = b < 4 ? Math.abs(Math.sin((b + 0.5) * Math.PI)) * (2.3 - b * 0.4) : 0;
      const squash = b < 4 ? Math.max(0, 0.25 - air) * 0.8 : 0;
      const shake = b > 4 ? (b - 4) / 2 : 0;
      it.position.set(lerp(-7, STAGE[0], ease(k * 0.5 + 0.5) * 2 - 1) + Math.sin(b * 34) * 0.07 * shake, 1.25 + air - squash * 0.6, STAGE[2]);
      const swell = 1 + 0.14 * shake * shake;
      it.scale.set(swell * (1 + squash), swell * (1 - squash), swell * (1 + squash));
      it.userData.b.rotation.set(0.25, 0, -(1 - k) * 5.6 + Math.sin(b * 20) * 0.08 * shake);
    });
    const since = verse >= 0 ? (b - 6.05) * song.beat : -1;
    bits.visible = since > 0 && since < 1.7;
    if (bits.visible) {
      for (let i = 0; i < BITS; i++) {
        const a = hash(i) * TAU;
        const out = 1.6 + hash(i + 11) * 4.2;
        const rise = 4 + hash(i + 23) * 7;
        dummy.position.set(STAGE[0] + Math.cos(a) * out * since, Math.max(0.16, 1.2 + rise * since - 9 * since * since), STAGE[2] + Math.sin(a) * out * since * 0.7);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar((0.1 + hash(i + 31) * 0.16) * clamp((1.7 - since) * 3));
        dummy.updateMatrix();
        bits.setMatrixAt(i, dummy.matrix);
        bits.setColorAt(i, new THREE.Color(i % 4 === 0 ? "#ffffff" : PAINT[verse]));
      }
      bits.instanceMatrix.needsUpdate = true;
      bits.instanceColor.needsUpdate = true;
    }
    papers.visible = party;
    if (party) {
      const fall = clock - song.starts[5];
      for (let i = 0; i < PAPERS; i++) {
        const y = 15 - ((hash(i + 3) * 15 + fall * (2.4 + hash(i + 7) * 2)) % 15);
        dummy.position.set((hash(i) - 0.5) * 11 + Math.sin(fall * 2 + i) * 0.4, y + (fall < 1.2 ? (1 - ease(fall / 1.2)) * 14 : 0), (hash(i + 13) - 0.5) * 12);
        dummy.rotation.set(fall * (2 + hash(i) * 4) + i, fall * 3 + i, i);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        papers.setMatrixAt(i, dummy.matrix);
      }
      papers.instanceMatrix.needsUpdate = true;
    }

    // the dinosaurs: out of the ball, a dance, a jump into the bus
    const singing = (stage.rows ?? []).flat().some((c) => c.notes.some((n) => clock >= n.at && clock < n.at + n.long * 0.75));
    dinos.forEach((d, i) => {
      const aboard = party || verse > i || (verse === i && b >= 12);
      const here = verse === i && b > 6.05;
      d.it.visible = aboard || here;
      if (!d.it.visible) return;
      const seat = SEATS[i];
      const sx = seat[0];
      const sy = seat[1] * shell.scale.y;
      const sz = seat[2] + bus.position.z;
      const phase = i * 0.35;
      const dance = Math.sin((beat + phase * 0.2) * Math.PI);
      let wave = 0;
      if (aboard) {
        const hop = party ? Math.abs(Math.sin((beat + (i % 2)) * Math.PI * 0.5)) * 0.42 : Math.abs(dance) * 0.08;
        d.it.position.set(sx, sy + hop, sz);
        d.it.scale.setScalar(0.95);
        d.it.rotation.set(0, 0.12 + dance * 0.08, dance * (party ? 0.1 : 0.05));
        wave = party ? 1 : 0.25;
      } else {
        const grow = spring((b - 6.05) * song.beat * 1.3);
        const k = clamp((b - 9.6) / 2.4);
        const y = Math.sin(k * Math.PI) * 1.5;
        const step = b < 9.6 ? Math.abs(Math.sin(b * Math.PI)) * 0.5 * clamp((b - 6.6) * 2) : 0;
        d.it.position.set(lerp(STAGE[0], sx, ease(k)), lerp(0, sy, k) + y + step + Math.max(0, 1 - Math.abs(b - 6.7) / 0.6) * 0.9, lerp(STAGE[2], sz, ease(k)));
        d.it.scale.setScalar(lerp(1.5, 0.95, k) * grow);
        d.it.rotation.set(-k * (1 - k) * 0.8, 0.12 + (k > 0 ? ease(k) * TAU : 0) + dance * 0.12 * (1 - k), dance * 0.1 * (1 - k));
        wave = 1;
      }
      const nod = verse === i && b > 12 ? Math.max(0, Math.sin(beat * Math.PI)) * 0.4 : Math.max(0, dance) * 0.14;
      d.head.rotation.set(nod, Math.sin(clock * 1.7 + i) * 0.14, Math.sin(clock * 2.3 + i * 2) * 0.08);
      d.jaw.scale.set(1, singing || part === 6 ? 0.8 + 0.6 * Math.abs(Math.sin(clock * 13 + i)) : 0.55, 1);
      d.tail.rotation.y = Math.sin(clock * 7 + i) * 0.35;
      const shut = (clock + i * 0.8) % 3.3 < 0.12 ? 0.08 : 1;
      d.eyes.forEach((e) => (e.scale.y = shut));
      d.arms.forEach((a, n) => {
        const s = n ? 1 : -1;
        a.rotation.z = s * (0.5 + wave * (1.9 + Math.sin(clock * 11 + n * 1.4 + i) * 0.45));
      });
      d.feet.forEach((f, n) => (f.position.y = 0.16 + Math.max(0, Math.sin(beat * Math.PI + n * Math.PI)) * 0.1));
    });

    // the camera: wide, in for the burst, back to the bus
    const close = verse >= 0 ? ease((b - 4.4) / 1.4) * (1 - ease((b - 9.4) / 1.4)) : 0;
    const seatView = verse >= 0 ? ease((b - 11.8) / 0.8) * (1 - ease((b - 14.9) / 1)) : 0;
    const drift = Math.sin(clock * 0.42) * 1.1;
    const start = part === 0 ? 1 - ease(t / 2.2) : 0;
    const eyeAt = new THREE.Vector3(4.2 + drift, 5.6 - start * 2.6, 18.2);
    const aim = new THREE.Vector3(0, 3.25 + start * 0.4, 0);
    eyeAt.lerp(new THREE.Vector3(1.8 + drift * 0.5, 3.4, 14.4), close);
    aim.lerp(new THREE.Vector3(-0.05, 2.6, 4), close);
    eyeAt.lerp(new THREE.Vector3(3 + drift * 0.6, 6.3, 12.6), seatView);
    aim.lerp(new THREE.Vector3(0, 4.15, 0), seatView);
    if (party) {
      const swing = Math.sin((clock - song.starts[5]) * 0.75) * 4.2;
      eyeAt.set(lerp(eyeAt.x, 0.6 + swing, ease((clock - song.starts[5]) / 1.2)), 5.2, 17.2);
      aim.set(0, 4.1, 0);
    }
    const kick = hit * 0.09 * Math.sin(clock * 70);
    camera.position.copy(eyeAt);
    camera.position.x += kick;
    camera.lookAt(aim);
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0);

    // the words
    if (stage.title) {
      const n = stage.title.length;
      stage.title.forEach((row, r) => {
        const px = Math.min(170, Math.floor((170 * 900) / Math.max(...stage.title.map((s) => widthOf(s, 170)))));
        const letters = [...row];
        let x = 540 - widthOf(row, px) / 2;
        letters.forEach((c, i) => {
          const w = widthOf(c, px);
          const size = part === 0 ? spring(t * 1.6 - i * 0.03 - r * 0.12 + 0.35) : spring(t * 2 - i * 0.05);
          if (c !== " " && size > 0) write(c, x + w / 2, 330 + (r - (n - 1) / 2) * px * 1.2 + Math.sin(clock * 5 + i * 0.7) * 12, px, PAINT[(i + r) % 4], size, Math.sin(clock * 4 + i) * 0.05);
          x += w;
        });
      });
    }
    if (stage.rows) {
      const row = b < 7.8 ? 0 : 1;
      const half = Math.ceil(stage.rows[row].length / 2);
      const shown = spring((b - row * 7.8) * song.beat * 4 + 0.15);
      line(stage.rows[row].slice(0, half), 240, clock, PAINT[Math.max(0, verse)], shown, true);
      line(stage.rows[row].slice(half), 372, clock, PAINT[Math.max(0, verse)], shown);
      // the name of the color, as the ball bursts
      if (verse >= 0 && b > 6 && b < 10.4) {
        const s = spring((b - 6) * song.beat * 1.8) * (1 - ease((b - 9.6) / 0.8));
        if (s > 0.01) write(song.names[verse], 540, 1560, Math.min(190, (190 * 900) / widthOf(song.names[verse], 190)), PAINT[verse], s, -0.05);
      }
    }
    return out;
  };
  return { render };
}

let voice = null;
let record = null;
/** The singer's track, and the finished song when there is one (scripts/story-sing.py). */
export async function load(a, { recorded } = {}) {
  voice = await a.decodeAudioData(await (await fetch("work/song.wav")).arrayBuffer());
  if (recorded) record = await a.decodeAudioData(await (await fetch("work/record.wav")).arrayBuffer());
}

/** The band: plucked strings, bass, drums and bells under the singing, with the sounds of the story. */
export function score(a, dest, timeline, total, { demo } = {}) {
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
  const PLAN = ["I", "I", "V", "V", "I", "IV", "V", "I"];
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
        for (const h of [0, 0.5]) noise(at + h * B, 0.045, 0.13, "highpass", 7500);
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
  if (demo) return;
  // the story
  for (const at of [0.04, 0.3]) for (const f of [415, 523]) note(f, at, 0.2, 0.3, "square", f * 0.99);
  for (let v = 1; v <= 4; v++) {
    const from = song.starts[v];
    for (let n = 0; n < 4; n++) note(150 + n * 18, from + (n + 0.5) * B, 0.24, 0.4, "sine", 380 + n * 40);
    const burst = from + 6.05 * B;
    noise(burst, 0.35, 0.9, "lowpass", 3500, 300);
    note(520, burst, 0.12, 0.5, "sine", 1500);
    [0, 4, 7, 12, 16].forEach((h, i) => note(hz(h + 24 + song.keys[v]), burst + 0.05 + i * 0.05, 0.35, 0.14, "sine"));
    note(330, from + 9.6 * B, 2.2 * B, 0.26, "sine", 1250);
    note(300, from + 12 * B, 0.2, 0.5, "sine", 95);
  }
  for (const s of [song.starts[5], song.starts[6]]) {
    noise(s, 0.9, 0.5, "highpass", 5000);
    [0, 4, 7, 12, 16, 19].forEach((h, i) => note(hz(h + 12 + song.keys[5]), s + i * 0.05, 0.5, 0.14, "triangle"));
  }
}
