// The 3D look for scripts/story-video.mjs: a toy-sized car empire on a floating island that grows
// stage by stage. Bundled for the browser; `World.make()` returns a render function whose picture
// depends only on what it is given, so the frames can be drawn ahead of the recording.
//   stage 1 garage, 2 first line, 3 plants, 4 roads and port, 5 city and race track (night falls)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function make(W, H) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const g = out.getContext("2d");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, W / H, 1, 600);
  const hemi = new THREE.HemisphereLight("#dff1ff", "#6b7a4a", 1.5);
  const sun = new THREE.DirectionalLight("#fff0d0", 2.6);
  sun.position.set(18, 34, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 100 });
  sun.shadow.bias = -0.0004;
  scene.add(hemi, sun);

  const materials = new Map();
  const mat = (color, extra) => {
    const key = color + JSON.stringify(extra ?? {});
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...extra }));
    return materials.get(key);
  };
  /** Windows and lamps: they light up when night falls. */
  const lit = new THREE.MeshStandardMaterial({ color: "#cfe9ff", emissive: "#ffcf5c", emissiveIntensity: 0 });
  const mesh = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (parent, w, h, d, color, x, y, z, r = 0.12) =>
    mesh(parent, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), typeof color === "string" ? mat(color) : color, x, y + h / 2, z);
  const cylinder = (parent, r, h, color, x, y, z, top = r) => mesh(parent, new THREE.CylinderGeometry(top, r, h, 20), mat(color), x, y + h / 2, z);

  /** Everything that appears in a stage: it drops in with a bounce, `delay` seconds into it. */
  const pieces = [];
  const piece = (stage, delay, x, z) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    pieces.push({ stage, delay, group });
    return group;
  };

  // ---- the island
  box(scene, 46, 1.2, 42, "#86cf5b", 0, -1.2, 0, 0.5);
  box(scene, 45, 2.6, 41, "#8a5a36", 0, -3.8, 0, 1.2);
  box(scene, 36, 2.6, 33, "#6e4528", 0, -6.3, 0, 1.3);
  box(scene, 22, 2.4, 20, "#573620", 0, -8.6, 0, 1.2);

  // ---- little things
  const car = (parent, color, x = 0, z = 0, y = 0) => {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    box(c, 1.7, 0.42, 0.9, color, 0, 0.18, 0, 0.2);
    box(c, 0.9, 0.4, 0.82, color, -0.12, 0.55, 0, 0.18);
    box(c, 0.62, 0.26, 0.86, mat("#24344f", { roughness: 0.25, metalness: 0.4 }), -0.1, 0.62, 0, 0.08);
    for (const wx of [-0.52, 0.52])
      for (const wz of [-0.46, 0.46]) mesh(c, new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16).rotateX(Math.PI / 2), mat("#1d1d26"), wx, 0.22, wz);
    for (const wz of [-0.25, 0.25]) box(c, 0.08, 0.12, 0.18, lit, 0.85, 0.32, wz, 0.03);
    parent.add(c);
    return c;
  };
  const truck = (parent, color) => {
    const t = new THREE.Group();
    box(t, 2.3, 1.15, 1.1, "#f4f6fa", -0.4, 0.45, 0);
    box(t, 0.9, 0.95, 1.1, color, 1.25, 0.45, 0, 0.22);
    for (const wx of [-1.2, -0.4, 1.25])
      for (const wz of [-0.55, 0.55]) mesh(t, new THREE.CylinderGeometry(0.27, 0.27, 0.18, 16).rotateX(Math.PI / 2), mat("#1d1d26"), wx, 0.27, wz);
    parent.add(t);
    return t;
  };
  const tree = (stage, delay, x, z, s = 1) => {
    const p = piece(stage, delay, x, z);
    cylinder(p, 0.18 * s, 0.7 * s, "#7a4a2a", 0, 0, 0);
    mesh(p, new THREE.IcosahedronGeometry(0.8 * s, 0), mat("#3f9e4d", { flatShading: true }), 0, 1.25 * s, 0);
    mesh(p, new THREE.IcosahedronGeometry(0.5 * s, 0), mat("#5cbc55", { flatShading: true }), 0.15 * s, 1.95 * s, 0);
  };

  // ---- stage 1: the garage
  const garage = piece(1, 0.15, 0, 2);
  box(garage, 3.6, 2.2, 3, "#ffd9a0", 0, 0, 0);
  const roof = mesh(garage, new THREE.CylinderGeometry(0.01, 2.85, 1.5, 4).rotateY(Math.PI / 4), mat("#e8503f", { flatShading: true }), 0, 2.95, 0);
  roof.scale.set(1, 1, 0.85);
  box(garage, 1.9, 1.5, 0.12, "#5a6b86", 0, 0, 1.52, 0.04);
  for (let i = 1; i < 4; i++) box(garage, 1.9, 0.05, 0.02, "#42506a", 0, i * 0.36, 1.59, 0.01);
  box(garage, 0.5, 0.5, 0.1, lit, 1.82, 1, 0, 0.04).rotation.y = Math.PI / 2;
  const drive = piece(1, 0.05, 0, 5);
  box(drive, 2.6, 0.06, 3, "#c9ccd6", 0, 0, 0, 0.02);
  car(piece(1, 0.7, 0, 5), "#ff4d5e").rotation.y = -Math.PI / 2;
  tree(1, 0.4, -3.2, 1.2);
  tree(1, 0.55, 3.3, 0.6, 1.2);
  tree(1, 0.65, 3.2, 4.6, 0.8);

  // ---- stage 2: the first line
  const belt = piece(2, 0.1, 0, 8.2);
  box(belt, 15, 0.45, 1.5, "#4a5268", 0, 0, 0);
  box(belt, 15, 0.08, 1.2, "#2a3042", 0, 0.45, 0, 0.02);
  const onBelt = ["#3f8cff", "#ffd93d", "#31b36b", "#ff8a2b", "#a96bff"].map((c) => car(belt, c, 0, 0, 0.5));
  const arms = [];
  for (const [i, x] of [-4, 0, 4].entries()) {
    const robot = piece(2, 0.35 + i * 0.15, x, 6.8);
    cylinder(robot, 0.45, 0.5, "#3a4256", 0, 0, 0);
    const shoulder = new THREE.Group();
    shoulder.position.y = 0.5;
    robot.add(shoulder);
    box(shoulder, 0.3, 1.6, 0.3, "#ffb02e", 0, 0, 0);
    box(shoulder, 0.26, 0.26, 1.3, "#ffb02e", 0, 1.45, 0.55);
    box(shoulder, 0.36, 0.3, 0.36, "#2a3042", 0, 1.2, 1.15);
    arms.push(shoulder);
  }
  const shop = piece(2, 0.8, -6.5, 2.5);
  box(shop, 3.4, 2, 2.8, "#6fb7ff", 0, 0, 0);
  box(shop, 3.6, 0.35, 3, "#2f6fd6", 0, 2, 0);
  for (const x of [-0.9, 0, 0.9]) box(shop, 0.55, 0.7, 0.1, lit, x, 0.7, 1.42, 0.04);

  // ---- stage 3: the plants
  const smoke = [];
  const plant = (delay, x, z, wall, roofColor) => {
    const p = piece(3, delay, x, z);
    box(p, 5.6, 2.8, 4.2, wall, 0, 0, 0);
    for (let i = 0; i < 3; i++) {
      const tooth = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.75, 0), new THREE.Vector2(1.75, 1.05)]);
      mesh(p, new THREE.ExtrudeGeometry(tooth, { depth: 4.2, bevelEnabled: false }), mat(roofColor, { flatShading: true }), -2.65 + i * 1.77, 2.8, -2.1);
      box(p, 0.06, 0.6, 3.6, lit, -2.65 + i * 1.77 + 1.78, 3, 0, 0.02);
    }
    for (let i = 0; i < 4; i++) box(p, 0.75, 0.8, 0.1, lit, -2 + i * 1.33, 1.1, 2.12, 0.04);
    box(p, 1.2, 1.1, 0.12, "#38445e", 0, 0, 2.13, 0.04);
    cylinder(p, 0.45, 3, "#eef0f5", 2.1, 2.8, -1.4, 0.36);
    cylinder(p, 0.4, 0.4, "#e8503f", 2.1, 5.5, -1.4);
    const puffs = Array.from({ length: 5 }, () => mesh(p, new THREE.IcosahedronGeometry(0.55, 1), mat("#ffffff", { transparent: true, opacity: 0.85 }), 2.1, 6.3, -1.4));
    for (const puff of puffs) puff.castShadow = false;
    smoke.push(puffs);
  };
  plant(0.1, -7.6, -3.8, "#ffcf6b", "#d9772f");
  plant(0.45, 0, -4.4, "#9fd0ff", "#3f6fd0");
  plant(0.8, 7.6, -3.8, "#c8b4ff", "#7a55c8");
  const lot = piece(3, 1.1, 6.6, 3);
  box(lot, 6, 0.05, 4, "#8d93a5", 0, 0, 0, 0.02);
  ["#ff4d5e", "#3f8cff", "#ffffff", "#31b36b", "#ffd93d", "#20222c"].forEach((c, i) => {
    car(lot, c, -1.9 + (i % 3) * 1.9, i < 3 ? -0.9 : 0.9, 0.05).rotation.y = -Math.PI / 2;
  });
  for (let i = 0; i < 7; i++) tree(3, 1.2 + i * 0.07, -11 + i * 0.6 + (i % 2) * 0.5, -8.4 + (i % 3) * 0.8, 0.9);

  // ---- stage 4: roads, trucks and the port
  const road = piece(4, 0.05, 0, 0);
  for (const [w, d, x, z] of [[25, 2.2, 0, 11.4], [25, 2.2, 0, -10], [2.2, 23.6, -12.6, 0.7], [2.2, 23.6, 12.6, 0.7]]) {
    box(road, w, 0.08, d, "#4d5263", x, 0, z, 0.03);
    const along = w > d;
    for (let i = -10; i <= 10; i += 2) box(road, along ? 0.8 : 0.14, 0.03, along ? 0.14 : 0.8, "#f4e27a", along ? x + i : x, 0.08, along ? z : z + i, 0.01);
  }
  const trucks = ["#e8333f", "#2f6fd6", "#31b36b", "#ff8a2b"].map((c, i) => truck(piece(4, 0.3 + i * 0.15, 0, 0), c));
  const sea = piece(4, 0.2, 18.4, 0.7);
  box(sea, 8.4, 0.12, 26, mat("#35b6e8", { roughness: 0.15, metalness: 0.2 }), 0, 0, 0, 0.05);
  const ship = piece(4, 0.9, 18.6, 1);
  const hull = new THREE.Group();
  ship.add(hull);
  box(hull, 3.2, 1.2, 8.4, "#c5343f", 0, 0.1, 0, 0.6);
  box(hull, 2.6, 1.6, 1.6, "#ffffff", 0, 1.3, -3, 0.2);
  box(hull, 2.7, 0.4, 1.1, lit, 0, 2.2, -3, 0.08);
  const cargo = ["#ffd93d", "#2f6fd6", "#31b36b", "#ff8a2b", "#a96bff"];
  for (let i = 0; i < 9; i++) box(hull, 1.15, 0.8, 1.45, cargo[i % 5], (i % 2) * 1.25 - 0.62, 1.3 + Math.floor(i / 6) * 0.82, -1.2 + (Math.floor(i / 2) % 3) * 1.6, 0.06);
  const crane = piece(4, 0.6, 14.8, -5.5);
  for (const z of [-1, 1]) box(crane, 0.4, 5.4, 0.4, "#ffb02e", 0, 0, z);
  box(crane, 6.2, 0.45, 2.4, "#ffb02e", 1.9, 5.4, 0);
  box(crane, 0.08, 2.4, 0.08, "#2a3042", 3.8, 3, 0, 0.02);
  box(crane, 1.2, 0.8, 1.45, "#e8333f", 3.8, 2.2, 0, 0.06);

  // ---- stage 5: the city and the race track
  const towers = [[-15, -16, 7], [-10.5, -15, 11], [-6, -16.5, 8], [-1.5, -15.5, 14], [3.5, -16.5, 9], [8, -15, 12], [13, -16.5, 7]];
  towers.forEach(([x, z, h], i) => {
    const p = piece(5, 0.1 + i * 0.12, x, z);
    const color = ["#e9eefb", "#7fc6ff", "#ff9fb2", "#b9f0d0", "#ffe08a"][i % 5];
    box(p, 3, h, 3, color, 0, 0, 0, 0.3);
    box(p, 1.6, 0.8, 1.6, "#38445e", 0, h, 0);
    for (let y = 1; y < h - 0.8; y += 1.2) {
      box(p, 2.2, 0.55, 0.08, lit, 0, y, 1.5, 0.02);
      box(p, 0.08, 0.55, 2.2, lit, 1.5, y, 0, 0.02);
    }
  });
  const track = piece(5, 0.3, -18, 2);
  const oval = (rx, rz, color, y) => {
    const m = mesh(track, new THREE.CylinderGeometry(1, 1, 0.1, 48), mat(color), 0, y, 0);
    m.scale.set(rx, 1, rz);
  };
  oval(4.4, 9, "#e8503f", 0.05);
  oval(4.1, 8.6, "#434858", 0.09);
  oval(2, 6, "#ffffff", 0.13);
  oval(1.8, 5.7, "#6fbf4a", 0.16);
  const racers = ["#ffd93d", "#ff4d5e", "#3f8cff", "#ffffff"].map((c) => car(track, c, 0, 0, 0.15));
  const lamps = [];
  for (let x = -10; x <= 10; x += 5)
    for (const z of [13, -8.4]) {
      const p = piece(5, 0.8 + Math.abs(x) * 0.02, x, z);
      cylinder(p, 0.1, 2.2, "#38445e", 0, 0, 0);
      mesh(p, new THREE.SphereGeometry(0.28, 12, 12), lit, 0, 2.4, 0);
      lamps.push(p);
    }
  for (const [i, [x, z]] of [[-9, 14.5], [-4, 15.5], [3, 15], [9, 16], [15, 15], [-18, 13], [-19, -10], [19, -15], [-13, 17]].entries()) tree(4, 0.8 + i * 0.05, x, z, 1.1);

  // ---- where the camera is in each stage: what it looks at, how far away, from what angle
  const SHOTS = {
    1: { target: [0, 1, 3], far: 34, turn: 28, tilt: 30 },
    2: { target: [-1, 0.6, 5], far: 56, turn: 40, tilt: 36 },
    3: { target: [0, 1, 0.5], far: 88, turn: 30, tilt: 40 },
    4: { target: [4, 0.5, 1.5], far: 122, turn: 44, tilt: 43 },
    5: { target: [-1, 1.5, -1], far: 154, turn: 26, tilt: 41 },
    6: { target: [0, -1, -1], far: 186, turn: 34, tilt: 38 },
  };
  const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const bounce = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
  const skyDay = [new THREE.Color("#58b9ff"), new THREE.Color("#d8f3ff")];
  const skyNight = [new THREE.Color("#0b0f33"), new THREE.Color("#6b3a8c")];
  const mix = (a, b, k) => "#" + a.clone().lerp(b, k).getHexString();
  scene.background = null;
  renderer.setClearColor(0x000000, 0);

  /** `stage` as above, `local` seconds into it; `night` 0 to 1; `clock` drives what keeps moving;
   *  `swoop` flies in from high up (the hook); `money` shows coins rising off the buildings. */
  const render = ({ stage, local, night = 0, clock = local, swoop = false, money = false }) => {
    for (const p of pieces) {
      const k = p.stage < stage ? 1 : p.stage > stage ? 0 : bounce((local - p.delay) / 0.55);
      p.group.visible = k > 0;
      p.group.scale.set(0.6 + 0.4 * k, Math.max(0.001, k), 0.6 + 0.4 * k);
      p.group.position.y = p.stage === stage ? (1 - Math.min(1, k)) * 5 : 0;
    }
    onBelt.forEach((c, i) => (c.position.x = -6.6 + ((clock * 2.4 + i * 2.65) % 13.2)));
    arms.forEach((a, i) => (a.rotation.y = Math.sin(clock * 4 + i * 2) * 0.55));
    for (const puffs of smoke)
      puffs.forEach((puff, i) => {
        const p = (clock * 0.45 + i / puffs.length) % 1;
        puff.position.set(2.1 + p * 1.6, 6 + p * 3.6, -1.4);
        puff.scale.setScalar(0.45 + p * 1.1 - Math.max(0, p - 0.75) * 3.4);
      });
    // the trucks go round the ring road
    const loop = [[-12.6, 11.4], [12.6, 11.4], [12.6, -10], [-12.6, -10]];
    const length = 25.2 * 2 + 21.4 * 2;
    trucks.forEach((t, i) => {
      let d = (clock * 7 + (i * length) / 4) % length;
      for (let s = 0; s < 4; s++) {
        const [ax, az] = loop[s];
        const [bx, bz] = loop[(s + 1) % 4];
        const side = Math.hypot(bx - ax, bz - az);
        if (d <= side) {
          t.position.set(ax + ((bx - ax) * d) / side, 0.08, az + ((bz - az) * d) / side);
          t.rotation.y = -Math.atan2(bz - az, bx - ax);
          break;
        }
        d -= side;
      }
    });
    racers.forEach((c, i) => {
      const a = clock * (1.9 + i * 0.12) + i * 1.5;
      c.position.set(Math.cos(a) * (2.6 + (i % 2) * 0.8), 0.15, Math.sin(a) * (6.6 + (i % 2) * 0.9));
      c.rotation.y = -Math.atan2(Math.cos(a) * 7, -Math.sin(a) * 3);
    });
    hull.position.y = Math.sin(clock * 2) * 0.12;
    hull.position.z = Math.sin(clock * 0.5) * 0.8;

    const shot = SHOTS[stage];
    const prev = SHOTS[stage - 1] ?? shot;
    const k = ease(Math.min(1, local / 0.9));
    const lerp = (a, b) => a + (b - a) * k;
    const fly = swoop ? Math.max(0, 1 - local / 1.4) ** 3 : 0;
    const far = lerp(prev.far, shot.far) * (1 - 0.03 * Math.min(local, 4)) * (1 + 0.55 * fly);
    const turn = ((lerp(prev.turn, shot.turn) + local * 3.5 + fly * 60) * Math.PI) / 180;
    const tilt = ((lerp(prev.tilt, shot.tilt) + fly * 20) * Math.PI) / 180;
    const target = shot.target.map((v, i) => lerp(prev.target[i], v));
    camera.position.set(target[0] + Math.sin(turn) * Math.cos(tilt) * far, target[1] + Math.sin(tilt) * far, target[2] + Math.cos(turn) * Math.cos(tilt) * far);
    camera.lookAt(...target);

    hemi.intensity = 1.5 - night * 0.45;
    hemi.color.set(mix(new THREE.Color("#dff1ff"), new THREE.Color("#7d86ff"), night));
    sun.intensity = 2.6 - night * 1.4;
    sun.color.set(mix(new THREE.Color("#fff0d0"), new THREE.Color("#9db4ff"), night));
    lit.emissiveIntensity = night * 4;
    renderer.render(scene, camera);

    // the sky, the island on it, and the top and bottom blurred like a photo of a miniature
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, mix(skyDay[0], skyNight[0], night));
    sky.addColorStop(1, mix(skyDay[1], skyNight[1], night));
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60 && night > 0.3; i++) {
      g.globalAlpha = (night - 0.3) * (0.6 + 0.4 * Math.sin(clock * 3 + i));
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc((i * 389) % W, (i * 211) % 800, 2 + (i % 3), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const x = ((i * 310 + clock * (22 + i * 6)) % (W + 500)) - 250;
      const y = 300 + ((i * 337) % 1300);
      g.fillStyle = `rgba(255,255,255,${0.55 - night * 0.45})`;
      for (const [dx, dy, r] of [[0, 0, 60], [70, 14, 46], [-66, 18, 40]]) {
        g.beginPath();
        g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.drawImage(renderer.domElement, 0, 0);
    if (night > 0) {
      // the lights bleed a little, like neon
      g.save();
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = night * 0.5;
      g.filter = "brightness(.55) contrast(3) blur(16px)";
      g.drawImage(renderer.domElement, 0, 0);
      g.restore();
    }
    for (const [y, h, from, to] of [[0, 420, 0, 1], [H - 520, 520, 1, 0]]) {
      for (let i = 0; i < 4; i++) {
        const top = from < to ? y + (h * i) / 4 : y + h - (h * (i + 1)) / 4;
        g.save();
        g.beginPath();
        g.rect(0, top, W, h / 4 + 1);
        g.clip();
        g.filter = `blur(${(4 - i) * 2.2}px)`;
        g.drawImage(out, 0, 0);
        g.restore();
      }
    }

    if (money) {
      const spots = [[0, 4, 2], [-6.5, 3, 2.5], [-7.6, 5, -3.8], [0, 5, -4.4], [7.6, 5, -3.8], [18.6, 4, 1], [-1.5, 16, -15.5], [-18, 3, 2]];
      const open = { 1: 1, 2: 2, 3: 5, 4: 6, 5: 8 }[Math.min(stage, 5)];
      for (let i = 0; i < open; i++) {
        const p = (clock * 0.8 + i * 0.37) % 1;
        const at = new THREE.Vector3(...spots[i]).project(camera);
        const x = ((at.x + 1) / 2) * W;
        const y = ((1 - at.y) / 2) * H - p * 150;
        const r = 30 * Math.min(1, p * 5) * (stage === 1 ? 1.5 : 1);
        g.globalAlpha = 1 - Math.max(0, p - 0.65) / 0.35;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = "#ffcf2e";
        g.fill();
        g.lineWidth = r * 0.18;
        g.strokeStyle = "#b97a00";
        g.stroke();
        g.fillStyle = "#8a5800";
        g.font = `700 ${Math.max(1, r * 1.25)}px Bahnschrift, "Segoe UI", sans-serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("$", x, y + r * 0.08);
      }
      g.globalAlpha = 1;
    }
    return out;
  };
  return { render };
}
