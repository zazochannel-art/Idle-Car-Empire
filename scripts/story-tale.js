// The 3D bedtime story of scripts/story-video.mjs (STORY=tale): Finn, a little lighthouse who is afraid of
// the dark, loses his lamp in a storm while a small boat needs it; a firefly shows him what being brave
// means. Every scene is one shot; the picture depends only on the clock it is given.
// (the music and the sounds are in story-tale-score.js)
import * as THREE from "three";
import { clamp, ease, hash, kit, lerp, spring, TAU } from "./story-kit.js";
import { beats, FLASHES } from "./story-tale-score.js";

export { load, score } from "./story-tale-score.js";

const GROUND = 1.3; // the top of the island
const FACE = GROUND + 3.95;
const LAMP = GROUND + 6.35;
const DOCK = [3.7, 3.9];
const LOST = [-17, -3];
const WORDS = {
  ru: { title: ["МАЯК, КОТОРЫЙ", "БОЯЛСЯ ТЕМНОТЫ"], end: "КОНЕЦ" },
  en: { title: ["THE LIGHTHOUSE WHO", "FEARED THE DARK"], end: "THE END" },
};
/** Each shot: where the camera stands and looks when it begins, and when it ends. */
const SHOTS = {
  hook: [[0.9, 5.8, 15], [0, 5.7, 0], [0.4, 5.6, 12.6], [0, 5.6, 0]],
  name: [[-8, 6.5, 31], [0, 5.2, 0], [4, 7.5, 27], [0, 5.2, 0]],
  ships: [[4.6, 7.4, 17], [1.5, 5.6, 0], [3.6, 7.2, 16], [1.5, 5.6, 0]],
  scared: [[0, 5.6, 10.5], [0, 5.1, 0], [0, 5.3, 8], [0, 5, 0]],
  storm: [[7, 4.4, 28], [-1, 6.2, 0], [4.5, 3.6, 23], [-0.5, 5.8, 0]],
  strike: [[-4.5, 3.4, 20], [0, 6.2, 0], [-4, 3.4, 18.5], [0, 6, 0]],
  dark: [[0, 5.4, 11], [0, 5, 0], [0, 5.3, 9], [0, 5, 0]],
  help: [[-13.6, 1.9, 8.4], [-17, 0.7, -3], [-14.2, 1.7, 7], [-17, 0.7, -3]],
  try: [[2.6, 5, 14.5], [0, 5.6, 0], [2, 5.2, 12.5], [0, 5.5, 0]],
  fly: [[1.2, 5.6, 11], [0.1, 5.1, 0], [0.7, 5.5, 8], [0, 5, 0]],
  secret: [[1.3, 5.35, 6], [0.03, 4.9, 1.4], [1, 5.3, 5], [0.03, 4.95, 1.4]],
  call: [[0, 4.4, 14], [0, 5.4, 0], [0, 4.2, 12], [0, 5.3, 0]],
  answer: [[0, 5.2, 16], [0, 5.2, 0], [0, 8, 33], [0, 5.6, 0]],
  blaze: [[-6, 3, 21], [0, 6.2, 0], [-3, 3, 24], [0, 6.4, 0]],
  home: [[-3, 5.6, 31], [-1.4, 3.2, 3], [3.4, 4.2, 25], [1.5, 3.1, 2]],
  still: [[-1.4, 5.5, 11.5], [0, 5, 0], [-0.8, 5.4, 9.4], [0, 4.95, 0]],
  brave: [[7.6, 2.4, 14.6], [3.5, 0.8, 3.9], [6.9, 2.1, 12.8], [3.5, 0.8, 3.9]],
  shine: [[3.4, 4, 17], [0, 5.9, 0], [2.4, 3.8, 15.5], [0, 5.8, 0]],
  end: [[0, 6, 22], [0, 5.6, 0], [0, 10, 42], [0, 10.5, 0]],
};

export function make(W, H, timeline) {
  const { renderer, scene, camera, out, g, picture, gloss, mesh, ball, box, tube, pill, group, laugh, write, widthOf } = kit(W, H, { fog: ["#27317e", 34, 100], glow: ["#8fa8ff", "#25306a", 1] });
  const E = beats(timeline);
  const flashes = FLASHES(E);
  const hemi = scene.children.find((c) => c.isHemisphereLight);
  const moonlight = scene.children.find((c) => c.isDirectionalLight);
  moonlight.color.set("#b9ccff");
  moonlight.position.set(-9, 17, 14);
  const tone = new THREE.Color();
  const tint = new THREE.Color();
  const mix = (a, b, k) => "#" + tint.set(a).lerp(tone.set(b), clamp(k)).getHexString();
  const halo = picture(128, 128, (c) => {
    const r = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 1], [0.12, 0.85], [0.35, 0.28], [0.7, 0.06], [1, 0]].forEach(([at, v]) => r.addColorStop(at, `rgba(255,255,255,${v})`));
    c.fillStyle = r;
    c.fillRect(0, 0, 128, 128);
  });
  const glowing = (parent, color, x, y, z) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.position.set(x, y, z);
    parent.add(s);
    return s;
  };

  // ---- the sea
  const SEGMENTS = 130;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(130, 130, SEGMENTS, SEGMENTS), new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.25, vertexColors: true }));
  sea.geometry.rotateX(-Math.PI / 2);
  sea.receiveShadow = true;
  sea.position.z = -15;
  scene.add(sea);
  const water = sea.geometry.attributes.position;
  sea.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(water.count * 3), 3));
  const wave = (x, z, t, wild) => {
    const near = 0.3 + 0.7 * ease((Math.hypot(x, z) - 4.5) / 8);
    return (0.15 + 0.8 * wild) * near * (Math.sin(x * 0.32 + t * 1.1) * 0.55 + Math.sin(z * 0.42 - t * 1.35 + x * 0.15) * 0.6 + Math.sin((x + z) * 0.85 + t * 2.1) * 0.24);
  };

  // ---- the island
  const isle = group(scene);
  const stone = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
  ball(isle, 4.4, 1.9, 3.9, stone("#6d6a9c"), 0, -0.75, 0);
  ball(isle, 3.7, 0.95, 3.2, stone("#4fae62"), 0, 0.42, 0);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + hash(i) * 0.3;
    const r = 0.5 + hash(i + 4) * 0.75;
    ball(isle, r * 1.2, r * 0.8, r, stone(["#7d79ad", "#5f5c90", "#8e8bc0"][i % 3]), Math.cos(a) * 4.1, 0.05 + hash(i + 9) * 0.25, Math.sin(a) * 3.6).rotation.y = a;
  }
  for (let i = 0; i < 12; i++) {
    const a = hash(i + 30) * TAU;
    const r = 2.1 + hash(i + 31) * 0.9;
    const y = 0.42 + 0.95 * Math.sqrt(Math.max(0, 1 - (r / 3.6) ** 2));
    ball(isle, 0.1, 0.13, 0.1, ["#ff7ab8", "#ffe14a", "#ffffff", "#a884ff"][i % 4], Math.cos(a) * r, y + 0.3, Math.sin(a) * r * 0.9);
    tube(isle, 0.025, 0.3, "#2f8f4a", Math.cos(a) * r, y + 0.12, Math.sin(a) * r * 0.9);
  }
  for (let i = 0; i < 4; i++) box(isle, 0.62, 0.16, 1.3, "#b57a45", 1.7 + i * 0.3, 0.62, 3.1 + i * 0.02, 0.05);
  for (const [x, z] of [[1.6, 3.8], [2.6, 3.8]]) tube(isle, 0.13, 1.5, "#8a5730", x, 0.3, z);

  // ---- a face: eyes that look, brows, and five mouths
  const faceOf = (parent, { size, gap, mouthY, eyeZ, mouthZ, iris, brow }) => {
    const whites = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3, emissive: "#dfe7ff", emissiveIntensity: 0 });
    const ink = new THREE.MeshStandardMaterial({ color: "#141428", roughness: 0.25 });
    const spark = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
    const eyes = [-1, 1].map((d) => {
      const at = group(parent, d * gap, 0, eyeZ);
      at.rotation.y = d * 0.22;
      const open = group(at);
      ball(open, size, size * 1.15, size * 0.5, whites, 0, 0, 0);
      const look = group(open);
      ball(look, size * 0.6, size * 0.7, size * 0.16, iris, 0, 0, size * 0.43);
      ball(look, size * 0.38, size * 0.46, size * 0.13, ink, 0, 0, size * 0.5);
      ball(look, size * 0.16, size * 0.18, size * 0.05, spark, -size * 0.17, size * 0.24, size * 0.62);
      ball(look, size * 0.08, size * 0.09, size * 0.04, spark, size * 0.16, -size * 0.2, size * 0.62);
      const shut = mesh(at, new THREE.TorusGeometry(size * 0.75, size * 0.11, 10, 28, Math.PI), ink, 0, size * 0.1, size * 0.3);
      const line = pill(at, size * 0.13, size * 0.85, brow, 0, size * 1.55, size * 0.35);
      return { open, look, shut, line, d };
    });
    const lips = group(parent, 0, mouthY, mouthZ);
    const u = size * 1.15;
    const smile = mesh(lips, new THREE.TorusGeometry(u * 0.62, u * 0.1, 10, 32, Math.PI), ink, 0, u * 0.25, 0);
    smile.rotation.z = Math.PI;
    const frown = mesh(lips, new THREE.TorusGeometry(u * 0.5, u * 0.1, 10, 32, Math.PI), ink, 0, -u * 0.3, 0);
    const oh = group(lips);
    ball(oh, u * 0.42, u * 0.5, u * 0.14, "#5c1230", 0, 0, 0);
    ball(oh, u * 0.25, u * 0.17, u * 0.1, "#ff6f88", 0, -u * 0.24, u * 0.07);
    const happy = group(lips);
    mesh(happy, laugh, "#7d1630", 0, 0, 0).scale.set(u * 1.25, u * 1.35, u);
    ball(happy, u * 0.32, u * 0.15, u * 0.06, "#ff6f88", 0, -u * 0.48, u * 0.08);
    const grit = group(lips);
    box(grit, u * 1.5, u * 0.62, u * 0.2, ink, 0, 0, -u * 0.02, u * 0.2);
    for (let n = 0; n < 4; n++) for (const y of [-1, 1]) box(grit, u * 0.3, u * 0.23, u * 0.2, "#ffffff", (n - 1.5) * u * 0.33, y * u * 0.13, u * 0.04, u * 0.05);
    const mouths = { smile, frown, oh, happy, grit };
    /** open: 0 to 1 for each eye, look: -1 to 1, worry: -1 (cross) to 1 (frightened) */
    return ({ open = [1, 1], look = [0, 0], iris: small = 1, worry = 0, lift = 0, mouth = "smile", wide = 1, shine = 0 }) => {
      whites.emissiveIntensity = shine;
      eyes.forEach((e, i) => {
        const o = open[i];
        e.open.visible = o > 0.12;
        e.shut.visible = !e.open.visible;
        e.open.scale.y = Math.max(0.12, o);
        e.look.position.set(look[0] * size * 0.34, look[1] * size * 0.36, 0);
        e.look.scale.set(small, small, 1);
        e.line.position.y = size * (1.5 + lift * 0.4);
        e.line.rotation.z = Math.PI / 2 - e.d * worry * 0.42;
      });
      for (const [name, m] of Object.entries(mouths)) m.visible = name === mouth;
      lips.scale.set(1, mouth === "oh" || mouth === "happy" ? wide : 1, 1);
    };
  };

  // ---- Finn
  const finn = group(scene, 0, GROUND, 0);
  const body = group(finn);
  const profile = [];
  for (let i = 0; i <= 40; i++) profile.push(new THREE.Vector2(1.22 + 0.62 * (1 - i / 40) ** 2.6 + 0.1 * Math.sin((i / 40) * Math.PI), (i / 40) * 5.5));
  const coat = picture(64, 1100, (c, w, h) => {
    c.fillStyle = "#ffe6c8";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ff4a55";
    for (const [from, to] of [[0, 1], [1.75, 2.45], [5.05, 5.5]]) c.fillRect(0, h - to * 200, w, (to - from) * 200);
  });
  mesh(body, new THREE.LatheGeometry(profile, 64), gloss("#ffffff", { map: coat }));
  // the door, and the rail around the lamp
  box(body, 0.9, 1.35, 0.24, "#3f6fe0", 0, 0.62, 1.66, 0.3);
  ball(body, 0.07, 0.07, 0.07, "#ffd94a", 0.27, 0.6, 1.82);
  tube(body, 1.62, 0.22, "#39406f", 0, 5.55, 0);
  for (let n = 0; n < 14; n++) tube(body, 0.045, 0.55, "#39406f", Math.cos((n / 14) * TAU) * 1.52, 5.9, Math.sin((n / 14) * TAU) * 1.52);
  mesh(body, new THREE.TorusGeometry(1.52, 0.06, 10, 60), "#39406f", 0, 6.18, 0).rotation.x = Math.PI / 2;
  const glass = new THREE.MeshPhysicalMaterial({ color: "#cfe6ff", roughness: 0.05, transparent: true, opacity: 0.26, depthWrite: false });
  mesh(body, new THREE.CylinderGeometry(0.92, 0.92, 1.35, 40, 1, true), glass, 0, 6.35, 0).castShadow = false;
  for (let n = 0; n < 8; n++) tube(body, 0.05, 1.35, "#39406f", Math.cos((n / 8 + 0.06) * TAU) * 0.93, 6.35, Math.sin((n / 8 + 0.06) * TAU) * 0.93);
  mesh(body, new THREE.SphereGeometry(1.2, 44, 20, 0, TAU, 0, Math.PI / 2), "#ff4a55", 0, 7, 0).scale.y = 0.85;
  tube(body, 1.25, 0.14, "#ffffff", 0, 7, 0);
  ball(body, 0.2, 0.2, 0.2, "#ffd94a", 0, 8.15, 0);
  const bulb = new THREE.MeshStandardMaterial({ color: "#fff3c9", emissive: "#ffc44d", emissiveIntensity: 1, roughness: 0.4 });
  ball(body, 0.46, 0.56, 0.46, bulb, 0, 6.35, 0).castShadow = false;
  const lampGlow = glowing(body, "#ffcf70", 0, 6.35, 0);
  const lampLight = new THREE.PointLight("#ffcf7a", 0, 60, 1.7);
  lampLight.position.set(0, 6.35, 0);
  body.add(lampLight);
  const warm = new THREE.PointLight("#ffd9a0", 0, 14, 1.6);
  warm.position.set(2.2, 5.2, 6);
  body.add(warm);
  const finnFace = group(body, 0, 4.05, 0);
  const setFinn = faceOf(finnFace, { size: 0.42, gap: 0.5, mouthY: -0.95, eyeZ: 1.08, mouthZ: 1.38, iris: "#3f8fe8", brow: "#8a3a46" });
  for (const d of [-1, 1]) ball(finnFace, 0.2, 0.13, 0.07, "#ff9fae", d * 0.83, -0.5, 1).rotation.y = d * 0.7;
  const hands = [-1, 1].map((d) => {
    const h = group(body);
    ball(h, 0.34, 0.36, 0.28, "#ffffff", 0, 0, 0);
    ball(h, 0.13, 0.2, 0.13, "#ffffff", -d * 0.28, 0.12, 0.08).rotation.z = d * 0.6;
    for (const n of [-1, 0, 1]) ball(h, 0.1, 0.17, 0.11, "#ffffff", n * 0.17, 0.3, 0);
    return h;
  });

  // the two beams, soft at their sides
  const beamLook = new THREE.ShaderMaterial({
    uniforms: { power: { value: 0 }, color: { value: new THREE.Color("#ffd98a") } },
    vertexShader: "varying float along; varying vec3 n; varying vec3 v; void main(){ along = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform float power; uniform vec3 color; varying float along; varying vec3 n; varying vec3 v; void main(){ float side = pow(abs(dot(n, v)), 1.6); gl_FragColor = vec4(color, power * side * pow(along, 2.2)); }",
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beams = group(body, 0, 6.35, 0);
  for (const d of [0, Math.PI]) {
    const cone = new THREE.ConeGeometry(4.6, 34, 48, 1, true);
    cone.translate(0, -17, 0);
    cone.rotateX(-Math.PI / 2);
    const beam = new THREE.Mesh(cone, beamLook);
    beam.rotation.y = d;
    beam.frustumCulled = false;
    beams.add(beam);
  }
  const smoke = Array.from({ length: 6 }, () => ball(body, 1, 1, 1, new THREE.MeshStandardMaterial({ color: "#8c90b4", roughness: 1, transparent: true, opacity: 0.75 }), 0, 0, 0));

  // ---- the little boat
  const boat = group(scene);
  const hull = group(boat);
  const shell = new THREE.SphereGeometry(1, 44, 22, 0, TAU, Math.PI * 0.5, Math.PI * 0.5);
  mesh(hull, shell, "#ff9a3d", 0, 1.35, 0).scale.set(1.1, 1.7, 1.6);
  const rim = mesh(hull, new THREE.TorusGeometry(1, 0.11, 12, 60), "#fff3dc", 0, 1.35, 0);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.1, 1.6, 1);
  tube(hull, 1, 0.06, "#a86a38", 0, 1.26, 0).scale.z = 1.5;
  tube(hull, 0.07, 2.7, "#a86a38", 0, 2.4, -0.25);
  const cloth = new THREE.Shape();
  cloth.moveTo(0, 0);
  cloth.quadraticCurveTo(0.95, 0.25, 1.35, 0.05);
  cloth.quadraticCurveTo(0.75, 1, 0, 2);
  const sail = mesh(hull, new THREE.ExtrudeGeometry(cloth, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.03 }), "#fff6e6", 0, 1.65, -0.25);
  sail.rotation.y = Math.PI * 0.12;
  box(hull, 0.5, 0.26, 0.04, "#ff4a7a", 0.24, 3.65, -0.25, 0.04);
  const boatFace = group(hull, 0, 0.92, 0);
  const setBoat = faceOf(boatFace, { size: 0.31, gap: 0.36, mouthY: -0.52, eyeZ: 1.46, mouthZ: 1.33, iris: "#7a4a1e", brow: "#a8541a" });
  const boatLamp = new THREE.PointLight("#cfe0ff", 0, 12, 1.6);
  boatLamp.position.set(2.2, 2.6, 4);
  boat.add(boatLamp);

  // ---- big ships far away
  const lit = new THREE.MeshBasicMaterial({ color: "#ffdf8a", fog: false });
  const ships = [0, 1].map((i) => {
    const s = group(scene);
    box(s, 9, 1.8, 2.6, ["#39406f", "#7a2f4f"][i], 0, 0.9, 0, 0.5);
    box(s, 5.4, 1.2, 2, "#f4f0ff", -0.4, 2.3, 0, 0.25);
    box(s, 3.2, 1, 1.7, "#f4f0ff", -0.8, 3.3, 0, 0.25);
    for (const x of [-1.6, 0]) tube(s, 0.4, 1.6, "#ff6a55", x, 4.5, 0);
    for (const d of [-1, 1]) {
      for (let n = 0; n < 8; n++) ball(s, 0.16, 0.16, 0.06, lit, -2.6 + n * 0.62, 2.35, d * 1.02).castShadow = false;
      for (let n = 0; n < 4; n++) ball(s, 0.16, 0.16, 0.06, lit, -1.9 + n * 0.7, 3.35, d * 0.88).castShadow = false;
    }
    return s;
  });

  // ---- the firefly
  const fly = group(scene);
  const flyBody = group(fly);
  ball(flyBody, 0.15, 0.15, 0.14, "#6a4fb8", 0, 0.1, 0);
  ball(flyBody, 0.125, 0.13, 0.12, "#57409e", 0, -0.12, -0.02);
  const tailLook = new THREE.MeshStandardMaterial({ color: "#f5ff9a", emissive: "#d8ff4a", emissiveIntensity: 1.6 });
  ball(flyBody, 0.14, 0.16, 0.14, tailLook, 0, -0.3, -0.05).castShadow = false;
  const setFly = faceOf(group(flyBody, 0, 0.12, 0), { size: 0.062, gap: 0.068, mouthY: -0.085, eyeZ: 0.115, mouthZ: 0.14, iris: "#2f9a5a", brow: "#3a2a78" });
  for (const d of [-1, 1]) {
    pill(flyBody, 0.012, 0.14, "#3a2a78", d * 0.07, 0.3, 0).rotation.z = -d * 0.4;
    ball(flyBody, 0.028, 0.028, 0.028, "#ffd94a", d * 0.11, 0.38, 0);
    for (const y of [0.1, -0.08]) ball(flyBody, 0.03, 0.03, 0.03, "#3a2a78", d * 0.15, y - 0.03, 0.06);
  }
  const wings = [-1, 1].map((d) => {
    const w = group(flyBody, d * 0.08, 0.06, -0.1);
    ball(w, 0.2, 0.1, 0.015, new THREE.MeshPhysicalMaterial({ color: "#dff4ff", transparent: true, opacity: 0.55, roughness: 0.1, emissive: "#a9d8ff", emissiveIntensity: 0.3 }), d * 0.19, 0.08, 0).castShadow = false;
    return w;
  });
  const flyGlow = glowing(fly, "#dcff6a", 0, -0.28, -0.1);
  const flyLight = new THREE.PointLight("#e6ff8f", 0, 9, 1.5);
  flyLight.position.set(0.25, -0.1, 1);
  fly.add(flyLight);

  // ---- the thousands
  const SWARM = 2000;
  const cloud = new THREE.BufferGeometry();
  const places = new Float32Array(SWARM * 3);
  const shades = new Float32Array(SWARM * 3);
  cloud.setAttribute("position", new THREE.BufferAttribute(places, 3));
  cloud.setAttribute("color", new THREE.BufferAttribute(shades, 3));
  const swarm = new THREE.Points(cloud, new THREE.PointsMaterial({ map: halo, size: 0.85, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  swarm.frustumCulled = false;
  scene.add(swarm);

  const puffs = Array.from({ length: 11 }, (_, i) => {
    const it = group(scene);
    const m = new THREE.MeshStandardMaterial({ color: "#7f8fd0", roughness: 1, fog: false });
    for (const [x, y, r] of [[-2.2, 0, 1.4], [-0.6, 0.6, 1.9], [1.2, 0.4, 1.7], [2.5, -0.1, 1.2], [0.3, -0.4, 1.8]]) ball(it, r * 1.25, r * 0.8, r, m, x, y, 0).castShadow = false;
    return { it, m, i };
  });

  // the sky is drawn on its own, behind the scene
  let air = null;
  const heaven = picture(W, H, (c) => (air = c));
  heaven.generateMipmaps = false;
  heaven.minFilter = THREE.LinearFilter;
  scene.background = heaven;

  const small = document.createElement("canvas");
  small.width = W / 4;
  small.height = H / 4;
  const s2 = small.getContext("2d");
  const point = new THREE.Vector3();
  const onPicture = (x, y, z) => {
    point.set(x, y, z).project(camera);
    return [(point.x + 1) * 540, (1 - point.y) * 960];
  };
  const mixed = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  /** What Finn does in each scene: his hands (one side, the other is its mirror) and his face. */
  const POSES = {
    hook: (t) => ({ hand: [0.62, 2.6, 1.78], face: { look: [Math.sin(t * 2.6) > 0 ? 0.8 : -0.8, 0.1], iris: 0.72, worry: 1, lift: 0.5, mouth: "grit" }, shake: 1 }),
    name: () => ({ hand: [1.75, 2.9, 0.7], face: { mouth: "smile", worry: 0.3 } }),
    ships: (t) => ({ hand: [1.75, 2.9, 0.7], wave: t, face: { mouth: "happy", wide: 0.8, worry: 0.2, look: [0.5, 0.1] } }),
    scared: (t) => ({ hand: [0.5, 2.5, 1.82], face: { look: [t < 0.9 ? 0 : Math.sin(t * 5) > 0 ? 0.8 : -0.8, 0], iris: 0.62, worry: 1, lift: 0.6, mouth: "grit" }, shake: t > 0.4 ? 1 : 0 }),
    storm: () => ({ hand: [1.35, 2.5, 1.3], face: { look: [-0.4, 0.6], iris: 0.65, worry: 1, lift: 0.6, mouth: "oh", wide: 0.8 }, shake: 0.7 }),
    strike: (t) => ({ hand: t < E.out - E.strike ? [1.9, 4.6, 0.6] : [1.2, 2.6, 1.4], face: { look: [0, 0.9], iris: 0.5, worry: 1, lift: 0.8, mouth: "oh", wide: 1.2 }, shake: 1 }),
    dark: (t) => {
      const hide = ease((t - E.voice.dark * 0.62) / 0.3);
      return { hand: mixed([1.6, 2.6, 1], [0.52, 4.02, 1.9], hide), face: { open: hide > 0.4 ? [0, 0] : [1, 1], look: [Math.sin(t * 4) > 0 ? 0.6 : -0.6, 0], iris: 0.6, worry: 1, lift: 0.6, mouth: "frown", shine: 0.95 }, shake: 0.8 };
    },
    help: () => ({ hand: [0.52, 4.02, 1.9], face: { open: [0, 0], mouth: "frown", worry: 1 } }),
    try: (t) => {
      const far = t < E.voice.try * 0.45;
      return { hand: mixed([0.52, 4.02, 1.9], [1.15, 2.5, 1.45], ease((t - 0.2) / 0.5)), face: { open: t < 0.35 ? [0, 0] : [1, 1], look: far ? [-0.8, 0] : [0, 0.9], worry: 1, lift: 0.3, mouth: "frown", shine: 0.4 }, shake: 0.2 };
    },
    fly: (t) => ({ hand: [1.3, 2.4, 1.4], face: { look: t < E.voice.fly * 0.72 ? [Math.cos(t * 4) * 0.8, 0.5] : [0, -0.75], worry: 0.5, lift: 0.4, mouth: "oh", wide: 0.5, shine: 0.3 } }),
    secret: (t) => ({ hand: [1.3, 2.4, 1.4], face: { look: [0, -0.75], worry: 0.5, lift: 0.4, mouth: t > E.voice.secret * 0.75 ? "smile" : "oh", wide: 0.4, shine: 0.25 } }),
    call: (t) => ({ hand: [0.98, 3.1, 1.75], face: { open: [0.9, 0.9], look: [0, 0.3], worry: 0.1, lift: 0.4, mouth: "oh", wide: t < E.voice.call ? 0.8 + 0.6 * Math.abs(Math.sin(t * 11)) : 0.5, shine: 0.3 }, lean: 1 }),
    answer: (t) => ({ hand: [1.7, 3, 1], face: { look: [Math.sin(t * 1.6) * 0.7, 0.5], worry: 0.4, lift: 0.8, mouth: "happy", wide: 0.8, shine: 0.15 } }),
    blaze: (t) => ({ hand: [2.05, 4.9 + Math.sin(t * 9) * 0.25, 0.4], face: { mouth: "happy", wide: 1.15, lift: 0.7 }, hop: 1 }),
    home: (t) => ({ hand: [1.9, 3.4, 0.7], wave: t, face: { mouth: "happy", wide: 1, lift: 0.4, look: [0.3, -0.5] }, hop: 0.4 }),
    still: (t) => ({ hand: mixed([1.5, 2.5, 1.2], [0.62, 2.5, 1.78], ease(t / 0.6)), face: { look: t < 1 ? [0.8, 0.1] : [0, -0.7], iris: 0.8, worry: 0.9, lift: 0.5, mouth: "smile" }, shake: t < 1.4 ? 0.8 : 0.2 }),
    brave: () => ({ hand: [1.6, 2.8, 1], face: { mouth: "smile", look: [0.5, -0.6] } }),
    shine: (t) => ({ hand: [1.5, 2.35 + Math.sin(t * 4) * 0.05, 1.15], face: { mouth: "happy", wide: 1.05, lift: 0.5 }, hop: 0.5 }),
    end: (t) => ({ hand: [1.45, 2.6, 1.2], face: { open: t > 0.7 ? [0, 0] : [0.6, 0.6], mouth: "smile", lift: 0.1 } }),
  };

  const render = ({ stage, local, clock: C }) => {
    const { step } = stage;
    const t = Math.max(0, local);
    const index = timeline.findIndex((s) => s.world === stage);
    const entry = timeline[index];
    const before = timeline[index - 1];
    const k = clamp(t / entry.seconds);
    const wild = ease((C - E.storm + 0.3) / 2) * (1 - ease((C - E.blaze - 0.4) / 3));
    const dawn = ease((C - E.home) / 6);
    const blip = step === "try" ? [0.46, 0.56, 0.7].reduce((m, at) => Math.max(m, 0.4 * (1 - Math.abs(t - at * E.voice.try) / 0.09)), 0) : 0;
    const lamp = C < E.out ? 1 + 0.05 * Math.sin(C * 17) + (C > E.hit ? (hash(Math.floor(C * 24)) - 0.4) * 1.1 : 0) : Math.max(blip, 1.75 * spring((C - E.lit) * 0.8));
    const black = ease((C - E.out) / 0.5) * (1 - ease((C - E.lit) / 0.6));
    const flash = flashes.reduce((m, at) => Math.max(m, C < at ? 0 : Math.max(0, 1 - (C - at) / 0.35) * (0.6 + 0.4 * Math.sin((C - at) * 60))), 0);
    const pose = POSES[step](t);

    // ---- light and air
    const near = step === "help" ? 0.5 : 0;
    const pitch = step === "dark" ? 0.92 : 0.45;
    hemi.intensity = lerp(lerp(0.72, 0.6, wild), step === "dark" ? 0.1 : 0.34, black) + near + flash * 2.4 + dawn * 0.12;
    moonlight.intensity = lerp(lerp(1.05, 0.7, wild), step === "dark" ? 0.06 : 0.4, black) + near * 1.4 + flash * 2;
    scene.environmentIntensity = lerp(0.3, step === "dark" ? 0.02 : 0.1, Math.max(black, wild * 0.6));
    bulb.emissiveIntensity = Math.min(1.2, lamp) * 2.2;
    bulb.color.set(mix("#5d6488", "#fff3c9", lamp));
    lampLight.intensity = Math.min(1.35, lamp) * 85;
    warm.intensity = Math.min(1.3, lamp) * 17;
    lampGlow.scale.setScalar(Math.max(0.001, Math.min(1.25, lamp) * (6.5 + Math.sin(C * 3) * 0.25)));
    beamLook.uniforms.power.value = clamp(lamp, 0, 1.3) * 0.62;
    beams.rotation.set(0.07, 0.9 + Math.sin(C * 0.55) * 0.9 + C * 0.25, 0);

    // ---- the sea
    const tops = sea.geometry.attributes.color.array;
    const deep = new THREE.Color(mix(mix("#163f86", "#1d3558", wild), "#3f5fb8", dawn));
    const foam = new THREE.Color(mix("#4f9fe0", "#a9c4dc", wild));
    for (let i = 0; i < water.count; i++) {
      const y = wave(water.getX(i), water.getZ(i) - 15, C, wild);
      water.setY(i, y);
      const f = clamp((y - 0.1) / (0.35 + wild * 1.1)) ** 2 * 0.75;
      tops[i * 3] = lerp(deep.r, foam.r, f);
      tops[i * 3 + 1] = lerp(deep.g, foam.g, f);
      tops[i * 3 + 2] = lerp(deep.b, foam.b, f);
    }
    water.needsUpdate = true;
    sea.geometry.attributes.color.needsUpdate = true;
    sea.geometry.computeVertexNormals();

    // ---- Finn
    const blink = (C + 0.5) % 3.4 < 0.13 && step !== "dark" ? 0 : 1;
    const shake = (pose.shake ?? 0) * 0.028;
    const hop = (pose.hop ?? 0) * Math.abs(Math.sin(t * 6));
    body.position.set(Math.sin(C * 47) * shake, hop * 0.22, 0);
    body.rotation.set((pose.lean ?? 0) * (t < E.voice.call ? 0.09 : 0.02), 0, Math.sin(C * 1.4) * 0.018 + Math.sin(C * 1.9) * 0.045 * wild);
    body.scale.set(1 - hop * 0.03, 1 + hop * 0.05 + Math.sin(C * 2.2) * 0.006, 1 - hop * 0.03);
    const held = { open: [1, 1], ...pose.face };
    setFinn({ ...held, open: held.open.map((o) => o * blink) });
    hands.forEach((h, i) => {
      const d = i ? 1 : -1;
      let at = pose.hand;
      // a cut does not let the hands jump
      if (before && t < 0.3 && !["dark", "help", "try"].includes(step)) at = mixed(POSES[before.world.step](before.seconds).hand, at, ease(t / 0.3));
      h.position.set(at[0] * d, at[1] + Math.sin(C * 2.4 + i) * 0.05, at[2]);
      h.rotation.set(0, d * 0.2, -d * 0.25);
      if (pose.wave !== undefined && i) {
        h.position.set(2.1, 4.3, 0.8);
        h.rotation.z = Math.sin(pose.wave * 9) * 0.5 - 0.2;
      }
      h.position.x += Math.sin(C * 43 + i * 2) * shake * 1.5;
    });
    smoke.forEach((p, i) => {
      const age = C - E.out - i * 0.22;
      p.visible = age > 0 && age < 2.4;
      if (!p.visible) return;
      p.position.set(Math.sin(age * 3 + i) * 0.25 + age * 0.5, 7.9 + age * 1.1, 0);
      p.scale.setScalar((0.16 + age * 0.24) * (1 - ease((age - 1.4) / 1)));
    });

    // ---- the boat
    const come = C >= E.home - 0.5;
    const trip = ease((C - E.home + 0.2) / Math.max(2.4, E.still - E.home - 0.3));
    const bx = come ? lerp(-6.5, DOCK[0], trip) : LOST[0];
    const bz = come ? lerp(12.5, DOCK[1], trip) + Math.sin(trip * Math.PI) * 1.2 : LOST[1];
    const lift = wave(bx, bz, C, wild);
    boat.visible = step === "help" || come;
    boat.position.set(bx, lift - 0.12, bz);
    boat.rotation.set((wave(bx, bz - 1, C, wild) - wave(bx, bz + 1, C, wild)) * 0.4, come ? lerp(1.1, 0.55, ease((C - E.still) / 0.5)) : 0.35, (wave(bx + 1, bz, C, wild) - wave(bx - 1, bz, C, wild)) * 0.45);
    boatLamp.intensity = step === "help" ? 22 : 8;
    const cries = step === "help" && t < E.voice.help;
    setBoat(
      step === "help"
        ? { open: [blink, blink], look: [Math.sin(t * 2.4) * 0.7, 0.2], iris: 0.75, worry: 1, lift: 0.6, mouth: "oh", wide: cries ? 0.7 + 0.7 * Math.abs(Math.sin(t * 12)) : 0.6, shine: 0.25 }
        : { open: step === "end" ? [0, 0] : [blink, blink], look: [step === "brave" ? -0.5 : -0.2, 0.5], lift: 0.3, mouth: step === "end" ? "smile" : "happy", wide: 0.95, shine: 0.1 },
    );
    ships.forEach((s, i) => {
      const d = i ? 1 : -1;
      s.visible = C < E.storm;
      s.position.set(d * 16 - d * C * 1.35, wave(i * 9, -34, C, 0) * 0.5 - 0.1, i ? -36 : -28);
      s.rotation.y = i ? Math.PI : 0;
    });

    // ---- the firefly: around and around, then on his nose
    fly.visible = C >= E.fly;
    if (fly.visible) {
      const f = C - E.fly;
      const spin = 1 - ease(f / (E.voice.fly * 0.72));
      const off = C >= E.call && C < E.still ? ease((C - E.call) / 0.5) : 0;
      fly.position.set(
        0.02 + Math.sin(f * 3.4) * 2.4 * spin + 1.3 * off + body.position.x,
        FACE - 0.04 + spin * 1.4 + Math.sin(f * 6) * 0.3 * spin + off * (0.9 + Math.sin(C * 4) * 0.15) + hop * 0.22,
        1.5 + Math.cos(f * 3.4) * 1.1 * spin + spin * 1.4 + off * 0.5,
      );
      const sits = spin < 0.02 && !off;
      flyBody.rotation.set(0, step === "secret" ? 0.32 + Math.sin(t * 2) * 0.12 : Math.sin(C * 1.3) * 0.2, sits ? Math.sin(C * 3) * 0.05 : Math.sin(C * 7) * 0.2);
      wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (sits ? 0.5 + Math.sin(C * 9) * 0.12 : Math.sin(C * 60) * 0.8)));
      fly.scale.setScalar(1.15);
      const pulse = 0.8 + 0.2 * Math.sin(C * 5);
      const talk = step === "secret" && t < E.voice.secret;
      flyGlow.scale.setScalar(pulse * (step === "secret" ? 1.5 : 2.3));
      flyLight.intensity = pulse * (C < E.lit ? 4.5 : 1);
      tailLook.emissiveIntensity = 1.2 + pulse;
      setFly({ open: [blink, blink], look: step === "secret" ? [0.1, 0.1] : [0, 0.2], mouth: talk ? "oh" : "smile", wide: 0.6 + 0.7 * Math.abs(Math.sin(t * 12)), lift: 0.4, worry: talk && t < E.voice.secret * 0.5 ? 0.8 : 0.1 });
    }

    // ---- one, ten, thousands
    swarm.visible = C >= E.answer;
    if (swarm.visible) {
      const rise = ease((C - E.end - 0.2) / 3.2);
      for (let i = 0; i < SWARM; i++) {
        const ten = i > 0 && i < 11;
        const age = C - (E.answer + (i === 0 ? 0.35 : ten ? E.voice.answer * 0.42 + i * 0.045 : E.voice.answer * 0.68 + hash(i)));
        const a = hash(i + 1) * TAU;
        const r = 6 + hash(i + 2) ** 0.6 * 24;
        let x = i === 0 ? -2.7 : ten ? (hash(i + 3) - 0.5) * 9 : Math.cos(a) * r;
        let z = i === 0 ? 5 : ten ? 2 + hash(i + 4) * 4 : Math.sin(a) * r * 0.9 - 4;
        let y = i === 0 ? 3.4 : ten ? 1.5 + hash(i + 5) * 6 : 0.6 + hash(i + 5) ** 1.5 * 13;
        x += Math.sin(C * 1.3 + i) * 0.35;
        y += Math.sin(C * 1.7 + i * 2) * 0.3;
        // all into the lamp, by a spiral
        const go = ease((C - E.gather - hash(i + 6) * 0.9) / 1.15);
        const turn = a + go * 5 + C * (0.5 + hash(i + 7));
        const ring = 0.5 + hash(i + 8) ** 2 * 3.4 + Math.sin(go * Math.PI) * 2.4;
        x = lerp(x, Math.cos(turn) * ring, go);
        z = lerp(z, Math.sin(turn) * ring, go);
        y = lerp(y, LAMP + (hash(i + 9) - 0.45) * (1 + ring * 0.8), go);
        // and up to the sky
        const up = clamp(rise * 1.5 - hash(i + 10) * 0.5);
        places[i * 3] = lerp(x, (hash(i + 11) - 0.5) * 40, up);
        places[i * 3 + 1] = lerp(y, 9 + hash(i + 12) * 26, up);
        places[i * 3 + 2] = lerp(z, -4 - hash(i + 13) * 14, up);
        const glow = age < 0 ? 0 : clamp(age * 5) * (0.55 + 0.45 * Math.sin(C * 5 + i * 1.3)) * (i < 11 ? 1.6 : 1) * lerp(1, 0.2, go * (1 - up)) * lerp(1, 0.75, up);
        shades[i * 3] = glow;
        shades[i * 3 + 1] = glow * (0.82 + hash(i + 14) * 0.18);
        shades[i * 3 + 2] = glow * lerp(0.28, 0.6, up);
      }
      cloud.attributes.position.needsUpdate = true;
      cloud.attributes.color.needsUpdate = true;
    }
    puffs.forEach(({ it, m, i }) => {
      it.position.set((i % 2 ? 1 : -1) * lerp(17 + hash(i) * 10, 2 + hash(i + 3) * 10, wild) + Math.sin(C * 0.2 + i) * 1.5, 13 + hash(i + 5) * 5, -12 - hash(i + 7) * 10);
      it.scale.setScalar(1 + wild * 0.6);
      m.color.set(mix(mix("#6f7fc8", "#2a3048", wild), "#ffb3a6", dawn));
    });

    // ---- the camera
    const [e0, a0, e1, a1] = SHOTS[step];
    const glide = step === "answer" ? ease((t - E.voice.answer * 0.4) / (entry.seconds - E.voice.answer * 0.4)) : k * 0.75 + ease(k) * 0.25;
    const bang = [E.hit, E.out, E.lit].reduce((m, at) => Math.max(m, C < at ? 0 : Math.max(0, 1 - (C - at) / 0.6)), 0);
    const jolt = bang ** 2 * 0.28 + wild * 0.02;
    const aim = mixed(a0, a1, glide);
    camera.position.set(...mixed(e0, e1, glide));
    camera.position.x += Math.sin(C * 71) * jolt;
    camera.position.y += Math.sin(C * 83) * jolt + (step === "help" ? lift * 0.5 : 0);
    if (step === "help") aim[1] += lift * 0.7;
    camera.lookAt(...aim);
    camera.updateMatrixWorld();

    // ---- the sky behind it all
    const far = mixed(camera.position.toArray(), aim, 12);
    const horizon = clamp(onPicture(far[0], 0, far[2])[1], 200, H);
    const sky = air.createLinearGradient(0, horizon - 1500, 0, horizon + 40);
    const hues = [[0, "#060b2e", "#05070f", "#17205f"], [0.55, "#161f5c", "#141a2e", "#5546a8"], [0.85, "#37398c", "#262e44", "#e07fa0"], [1, "#5f58a8", "#38425a", "#ffc09a"]];
    for (const [at, night, storm, morning] of hues) sky.addColorStop(at, mix(mix(mix(night, storm, wild), "#020308", black * pitch), morning, dawn * 0.8));
    air.globalAlpha = 1;
    air.fillStyle = sky;
    air.fillRect(0, 0, W, H);
    scene.fog.color.set(mix(mix(mix("#37398c", "#262e44", wild), "#020308", black * pitch), "#e58fa0", dawn * 0.7));
    const clear = (1 - wild) * (1 - dawn * 0.35);
    for (let i = 0; i < 150; i++) {
      air.globalAlpha = clear * (0.35 + 0.65 * hash(i + 5)) * (0.65 + 0.35 * Math.sin(C * 3 + i * 1.7));
      air.fillStyle = ["#ffffff", "#ffe9b8", "#c8d8ff"][i % 3];
      air.beginPath();
      air.arc(hash(i) * W, hash(i + 17) * Math.max(0, horizon - 60), 1.2 + hash(i + 40) ** 2 * 3.6, 0, TAU);
      air.fill();
    }
    air.globalAlpha = clear;
    const mx = 830 - (camera.position.x - aim[0]) * 14;
    const my = Math.min(330, horizon - 420);
    const around = air.createRadialGradient(mx, my, 40, mx, my, 330);
    around.addColorStop(0, "rgba(255,244,214,.55)");
    around.addColorStop(1, "rgba(255,244,214,0)");
    air.fillStyle = around;
    air.fillRect(0, 0, W, H);
    air.fillStyle = "#fff3d2";
    air.beginPath();
    air.arc(mx, my, 88, 0, TAU);
    air.fill();
    air.fillStyle = "rgba(226,200,150,.5)";
    for (const [x, y, r] of [[-30, -22, 20], [26, 18, 26], [-18, 38, 12]]) {
      air.beginPath();
      air.arc(mx + x, my + y, r, 0, TAU);
      air.fill();
    }
    air.globalAlpha = 1;
    if (flash > 0) {
      air.fillStyle = `rgba(190,205,255,${flash * 0.6})`;
      air.fillRect(0, 0, W, H);
    }
    heaven.needsUpdate = true;
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0);

    // ---- lightning, from the clouds to the lamp
    const since = C - E.hit;
    if (since >= 0 && since < 0.42) {
      const [tx, ty] = onPicture(0, GROUND + 8.3, 0);
      g.save();
      g.lineJoin = "round";
      g.globalAlpha = clamp(1.4 - since / 0.32);
      for (const [wide, color] of [[60, "rgba(140,170,255,.35)"], [26, "rgba(200,215,255,.8)"], [11, "#ffffff"]]) {
        g.strokeStyle = color;
        g.lineWidth = wide;
        g.beginPath();
        for (let n = 0; n <= 9; n++) g.lineTo(lerp(tx + 260, tx, n / 9) + (n && n < 9 ? (hash(n + Math.floor(since * 14) * 7) - 0.5) * 190 : 0), lerp(-30, ty, n / 9));
        g.stroke();
      }
      g.restore();
    }
    // ---- everything bright glows
    s2.globalCompositeOperation = "copy";
    s2.filter = "contrast(1.9) brightness(.95) blur(9px)";
    s2.drawImage(out, 0, 0, small.width, small.height);
    g.save();
    g.globalCompositeOperation = "screen";
    g.globalAlpha = 0.5;
    g.drawImage(small, 0, 0, W, H);
    g.restore();
    // ---- rain
    if (wild > 0.05) {
      g.save();
      g.strokeStyle = `rgba(190,210,255,${0.34 * wild * (step === "dark" ? 0.25 : 1)})`;
      g.lineCap = "round";
      for (let i = 0; i < 190; i++) {
        const depth = 0.5 + hash(i) * 0.9;
        const y = ((hash(i + 50) * 2200 + C * 2700 * depth) % 2200) - 140;
        const x = ((hash(i + 90) * 1500 - y * 0.22 + 3000) % 1500) - 200;
        g.lineWidth = 1.6 * depth + 0.8;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - 15 * depth, y + 72 * depth);
        g.stroke();
      }
      g.restore();
    }
    const edge = g.createRadialGradient(540, 860, 620, 540, 960, 1260);
    edge.addColorStop(0, "rgba(4,6,24,0)");
    edge.addColorStop(1, `rgba(4,6,24,${0.5 - dawn * 0.2})`);
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);

    // ---- the words that belong to the picture
    const words = WORDS[stage.lang];
    if (step === "hook") words.title.forEach((row, i) => write(row, 540, 1430 + i * 142, Math.min(128, (128 * 940) / widthOf(row, 128)), i ? "#ffd028" : "#5aa8ff", spring(t * 1.7 + 0.25 - i * 0.22)));
    if (step === "end") write(words.end, 540, 420, 150, "#ffd028", spring((t - 0.9) * 1.2), Math.sin(C * 1.6) * 0.02);
    if (step === "call" && t < E.voice.call) {
      const [x, y] = onPicture(0, FACE - 0.75, 1.6);
      g.lineWidth = 12;
      for (let n = 0; n < 4; n++) {
        const r = ((t * 1.6 + n / 4) % 1) * 620 + 90;
        g.strokeStyle = `rgba(255,255,255,${0.34 * (1 - r / 710)})`;
        for (const d of [0, Math.PI]) {
          g.beginPath();
          g.arc(x, y, r, d - 0.45, d + 0.45);
          g.stroke();
        }
      }
    }
    return out;
  };
  return { render };
}
