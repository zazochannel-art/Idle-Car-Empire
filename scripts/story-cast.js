// Finn the lighthouse and his world, for the stories about him (story-tale.js, story-nova.js): the sea, the
// island, Pip the boat, Lumi the firefly, and the faces they all have.
import * as THREE from "three";
import { ease, hash, TAU } from "./story-kit.js";
import { blush, dress, lump, real, realFace, tuft, hairOf } from "./story-real.js";

export const GROUND = 1.3; // the top of the island

export function cast({ scene, picture, mesh, ball, box, tube, pill, group }) {
  const ORB = new THREE.SphereGeometry(1, 96, 64);
  /** A big round part, smooth at the edge. */
  const orb = (parent, rx, ry, rz, material, x, y, z) => {
    const m = mesh(parent, ORB, material, x, y, z);
    m.scale.set(rx, ry, rz);
    return m;
  };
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
  const seaLook = real("water", "#ffffff", { bump: 0.16, roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.12, vertexColors: true, specularIntensity: 1 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(130, 130, SEGMENTS, SEGMENTS), seaLook);
  sea.geometry.rotateX(-Math.PI / 2);
  sea.receiveShadow = true;
  sea.position.z = -15;
  scene.add(sea);
  const water = sea.geometry.attributes.position;
  sea.geometry.setAttribute("real", new THREE.BufferAttribute(water.array.slice(), 3));
  sea.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(water.count * 3), 3));
  const wave = (x, z, t, wild) => {
    const near = 0.3 + 0.7 * ease((Math.hypot(x, z) - 4.5) / 8);
    return (0.15 + 0.8 * wild) * near * (Math.sin(x * 0.32 + t * 1.1) * 0.55 + Math.sin(z * 0.42 - t * 1.35 + x * 0.15) * 0.6 + Math.sin((x + z) * 0.85 + t * 2.1) * 0.24);
  };

  // ---- the island
  const isle = group(scene);
  const stone = (c, other = "#4c5040") => real("stone", c, { roughness: 0.92, bump: 0.16, other });
  const rocks = [stone("#8b8884"), stone("#6e6c70"), stone("#9a948a", "#5d6146")];
  mesh(isle, lump(4.4, 1.9, 3.9, 0.06, 2.2, 5, 40), rocks[1], 0, -0.75, 0);
  mesh(isle, lump(3.7, 0.95, 3.2, 0.02, 2, 9, 40), real("stone", "#41552b", { roughness: 1, bump: 0.08, other: "#5a4a30" }), 0, 0.42, 0);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + hash(i) * 0.3;
    const r = 0.5 + hash(i + 4) * 0.75;
    mesh(isle, lump(r * 1.25, r * 0.85, r * 1.05, 0.2, 1.5, i * 3.7, 26), rocks[i % 3], Math.cos(a) * 4.1, 0.05 + hash(i + 9) * 0.25, Math.sin(a) * 3.6).rotation.y = a;
  }
  // grass, blade by blade
  const BLADES = 9000;
  const leaf = new THREE.ConeGeometry(0.016, 0.26, 4, 4);
  leaf.translate(0, 0.13, 0);
  for (let i = 0; i < leaf.attributes.position.count; i++) leaf.attributes.position.setZ(i, leaf.attributes.position.getZ(i) * 0.4 + leaf.attributes.position.getY(i) ** 2 * 1.3);
  leaf.computeVertexNormals();
  const grass = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), BLADES);
  grass.receiveShadow = true;
  const stem = new THREE.Object3D();
  const green = new THREE.Color();
  for (let i = 0; i < BLADES; i++) {
    const a = hash(i + 0.31) * TAU;
    const r = Math.sqrt(0.2 + 0.8 * hash(i + 0.77)) * 0.97;
    stem.position.set(Math.cos(a) * r * 3.7, 0.4 + 0.95 * Math.sqrt(1 - r * r), Math.sin(a) * r * 3.2);
    stem.rotation.set((hash(i + 0.13) - 0.5) * 0.7, hash(i + 0.57) * TAU, (hash(i + 0.91) - 0.5) * 0.7);
    stem.scale.setScalar(0.55 + hash(i + 0.45) * 0.9);
    stem.updateMatrix();
    grass.setMatrixAt(i, stem.matrix);
    grass.setColorAt(i, green.setHSL(0.24 + hash(i + 0.2) * 0.07, 0.42 + hash(i + 0.6) * 0.2, 0.17 + hash(i + 0.8) * 0.16));
  }
  grass.frustumCulled = false;
  isle.add(grass);
  // daisies
  for (let i = 0; i < 12; i++) {
    const a = hash(i + 30) * TAU;
    const r = 2.1 + hash(i + 31) * 0.9;
    const y = 0.42 + 0.95 * Math.sqrt(Math.max(0, 1 - (r / 3.6) ** 2));
    const flower = group(isle, Math.cos(a) * r, y, Math.sin(a) * r * 0.9);
    flower.rotation.set(0.35 + hash(i + 33) * 0.3, hash(i + 34) - 0.5, (hash(i + 35) - 0.5) * 0.5);
    tube(flower, 0.016, 0.4, "#47692f", 0, 0.14, 0);
    const petals = new THREE.MeshStandardMaterial({ color: ["#e58fae", "#f0d36a", "#f4f0e6", "#a58fd0"][i % 4], roughness: 0.8 });
    for (let n = 0; n < 11; n++) {
      const b = (n / 11) * TAU;
      ball(flower, 0.062, 0.012, 0.026, petals, Math.cos(b) * 0.085, 0.345 + 0.012 * (n % 2), Math.sin(b) * 0.085).rotation.y = -b;
    }
    ball(flower, 0.042, 0.03, 0.042, "#c98a1c", 0, 0.355, 0);
  }
  const timber = (c, look) => real("wood", c, { roughness: 0.75, bump: 0.03, other: "#2c1c10", ...look });
  const across = timber("#7d6248", { stretch: [4, 4, 0.5] });
  const along = timber("#6e5238", { stretch: [4, 0.4, 4] });
  for (let i = 0; i < 4; i++) box(isle, 0.62, 0.16, 1.3, across, 1.7 + i * 0.3, 0.62, 3.1 + i * 0.02, 0.05);
  for (const [x, z] of [[1.6, 3.8], [2.6, 3.8]]) tube(isle, 0.13, 1.5, along, x, 0.3, z);
  dress(isle);

  // ---- Finn
  const finn = group(scene, 0, GROUND, 0);
  const body = group(finn);
  const profile = [];
  for (let i = 0; i <= 40; i++) profile.push(new THREE.Vector2(1.22 + 0.62 * (1 - i / 40) ** 2.6 + 0.1 * Math.sin((i / 40) * Math.PI), (i / 40) * 5.5));
  const CREAM = "#e6d8bd";
  const RED = "#a8242a";
  const coat = picture(1024, 1100, (c, w, h) => {
    c.fillStyle = CREAM;
    c.fillRect(0, 0, w, h);
    c.fillStyle = RED;
    // painted by hand, so the edges are not quite straight
    for (const [from, to] of [[0, 1], [1.75, 2.45], [5.05, 5.5]]) for (let x = 0; x < w; x += 4) {
      const wobble = (n) => 3 * Math.sin((x / w) * TAU * 5 + n) + 2 * hash(Math.floor(x / 8) + n);
      c.fillRect(x, h - to * 200 + (to < 5.5 ? wobble(to) : 0), 4, (to - from) * 200 + (from ? wobble(from + 7) - wobble(to) : 0));
    }
  });
  const wall = (look) => real("plaster", "#ffffff", { roughness: 0.62, bump: 0.05, other: "#8f877b", plank: 1, ...look });
  mesh(body, new THREE.LatheGeometry(profile, 128), wall({ map: coat }));
  const skin = real("plaster", CREAM, { roughness: 0.55, bump: 0.05, other: "#8f877b" });
  const iron = (c) => real("metal", c, { roughness: 0.42, metalness: 0.55, bump: 0.02, other: "#6b3b22" });
  const dark = iron("#2a2f3f");
  const brass = new THREE.MeshPhysicalMaterial({ color: "#c79a3e", roughness: 0.28, metalness: 0.95 });
  // the door, and the rail around the lamp
  box(body, 1.12, 1.5, 0.2, real("stone", "#8d867c", { bump: 0.08, other: "#5c5a50" }), 0, 0.68, 1.62, 0.34);
  box(body, 0.88, 1.32, 0.24, timber("#34608c", { stretch: [4.5, 0.5, 4.5], bump: 0.05, roughness: 0.6 }), 0, 0.6, 1.66, 0.28);
  for (const y of [0.3, 0.95]) box(body, 0.74, 0.07, 0.03, dark, -0.04, y, 1.79, 0.01);
  for (const n of [-1, 0, 1]) box(body, 0.012, 1.1, 0.01, "#16263a", n * 0.2, 0.6, 1.782, 0.003);
  ball(body, 0.07, 0.07, 0.07, brass, 0.3, 0.6, 1.84);
  tube(body, 1.62, 0.16, dark, 0, 5.58, 0);
  mesh(body, new THREE.TorusGeometry(1.6, 0.06, 14, 90), dark, 0, 5.52, 0).rotation.x = Math.PI / 2;
  for (let n = 0; n < 16; n++) {
    const a = ((n + 0.5) / 16) * TAU;
    const hold = box(body, 0.09, 0.34, 0.3, dark, Math.sin(a) * 1.4, 5.36, Math.cos(a) * 1.4, 0.03);
    hold.rotation.y = a;
  }
  for (let n = 0; n < 20; n++) {
    const [x, z] = [Math.cos((n / 20) * TAU) * 1.52, Math.sin((n / 20) * TAU) * 1.52];
    tube(body, 0.03, 0.55, dark, x, 5.9, z);
    ball(body, 0.05, 0.05, 0.05, brass, x, 6.2, z);
  }
  for (const [y, r] of [[6.17, 0.05], [5.92, 0.025]]) mesh(body, new THREE.TorusGeometry(1.52, r, 12, 90), dark, 0, y, 0).rotation.x = Math.PI / 2;
  const glass = new THREE.MeshPhysicalMaterial({ color: "#cfe6ff", roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false, clearcoat: 1 });
  mesh(body, new THREE.CylinderGeometry(0.92, 0.92, 1.35, 64, 1, true), glass, 0, 6.35, 0).castShadow = false;
  for (let n = 0; n < 8; n++) tube(body, 0.04, 1.35, dark, Math.cos((n / 8 + 0.06) * TAU) * 0.93, 6.35, Math.sin((n / 8 + 0.06) * TAU) * 0.93);
  // the ground glass rings around the flame
  const prism = new THREE.MeshPhysicalMaterial({ color: "#fff2d2", roughness: 0.05, transparent: true, opacity: 0.42, clearcoat: 1, emissive: "#ffcf80", emissiveIntensity: 0.12, depthWrite: false });
  for (let n = 0; n < 9; n++) {
    const ring = mesh(body, new THREE.TorusGeometry(0.66 - 0.018 * (n - 4) ** 2, 0.05, 8, 64), prism, 0, 6.35 + (n - 4) * 0.125, 0);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = false;
  }
  const roof = iron(RED);
  mesh(body, new THREE.SphereGeometry(1.2, 80, 32, 0, TAU, 0, Math.PI / 2), roof, 0, 7, 0).scale.y = 0.85;
  for (let n = 0; n < 12; n++) {
    const seam = mesh(body, new THREE.TorusGeometry(1.2, 0.022, 6, 40, Math.PI / 2), roof, 0, 7, 0);
    seam.rotation.y = (n / 12) * TAU;
    seam.scale.y = 0.85;
  }
  tube(body, 1.25, 0.12, iron("#d8d2c4"), 0, 7, 0);
  ball(body, 0.17, 0.2, 0.17, brass, 0, 8.13, 0);
  tube(body, 0.02, 0.5, dark, 0, 8.45, 0);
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
  const setFinn = realFace(finnFace, { size: 0.42, gap: 0.5, mouthY: -0.95, eyeZ: 1.08, mouthZ: 1.4, iris: "#2f7fc4", brow: "#6b3a2a", lid: skin, lips: real("plaster", "#c98f7c", { roughness: 0.4, bump: 0.03, other: "#8f877b", clearcoat: 0.3 }), bend: 0.36 });
  for (const d of [-1, 1]) ball(finnFace, 0.26, 0.17, 0.09, blush("#d8574f", 0.5), d * 0.83, -0.5, 1.02).rotation.y = d * 0.7;
  // work gloves
  const glove = real("leather", "#d9c9a8", { roughness: 0.78, bump: 0.03 });
  const hands = [-1, 1].map((d) => {
    const h = group(body);
    orb(h, 0.29, 0.31, 0.17, glove, 0, 0, 0);
    tube(h, 0.2, 0.22, glove, 0, -0.32, 0, 0.23);
    mesh(h, new THREE.TorusGeometry(0.21, 0.045, 12, 40), glove, 0, -0.42, 0).rotation.x = Math.PI / 2;
    for (const [n, long] of [[-1.5, 0.11], [-0.5, 0.16], [0.5, 0.17], [1.5, 0.13]]) {
      const finger = group(h, n * 0.125, 0.22, 0);
      finger.rotation.set(0.18, 0, -n * 0.1);
      pill(finger, 0.068, long, glove, 0, 0.06, 0);
      const end = group(finger, 0, 0.08 + long / 2, 0);
      end.rotation.x = 0.4;
      pill(end, 0.063, long * 0.8, glove, 0, long * 0.45, 0);
    }
    const thumb = group(h, -d * 0.24, -0.02, 0.06);
    thumb.rotation.z = d * 0.75;
    pill(thumb, 0.08, 0.17, glove, 0, 0.12, 0);
    return h;
  });
  dress(body);

  // the two beams, soft at their sides
  const beamLook = new THREE.ShaderMaterial({
    uniforms: { power: { value: 0 }, color: { value: new THREE.Color("#ffd98a") } },
    vertexShader: "varying float along; varying vec3 n; varying vec3 v; void main(){ along = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform float power; uniform vec3 color; varying float along; varying vec3 n; varying vec3 v; void main(){ float side = pow(abs(dot(n, v)), 1.6); gl_FragColor = vec4(color, power * side * pow(max(along, 0.0), 2.2)); }",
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
  const planks = timber("#a96a33", { plank: 1, stretch: [0.6, 3.2, 0.6], bump: 0.05, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const deck = timber("#8a6038", { stretch: [5, 5, 0.5] });
  const pole = timber("#80572f", { stretch: [5, 0.45, 5] });
  mesh(hull, new THREE.SphereGeometry(1, 96, 48, 0, TAU, Math.PI * 0.5, Math.PI * 0.5), planks, 0, 1.35, 0).scale.set(1.1, 1.7, 1.6);
  const painted = timber("#d9cfb8", { stretch: [2, 2, 2], roughness: 0.6 });
  const rim = mesh(hull, new THREE.TorusGeometry(1, 0.09, 16, 96), painted, 0, 1.35, 0);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.1, 1.6, 1);
  tube(hull, 1, 0.06, deck, 0, 1.26, 0).scale.z = 1.5;
  box(hull, 1.9, 0.07, 0.34, deck, 0, 1.36, -0.75, 0.02);
  tube(hull, 0.065, 2.7, pole, 0, 2.4, -0.25, 0.045);
  ball(hull, 0.07, 0.07, 0.07, brass, 0, 3.78, -0.25);
  const canvas = real("cloth", "#e8dfca", { roughness: 0.95, bump: 0.05, side: THREE.DoubleSide, sheen: 0.3, sheenColor: new THREE.Color("#fff4dc") });
  const cloth = new THREE.PlaneGeometry(1, 1, 24, 32);
  for (let i = 0; i < cloth.attributes.position.count; i++) {
    const [u, v] = [cloth.attributes.position.getX(i) + 0.5, cloth.attributes.position.getY(i) + 0.5];
    const wide = 1.38 * (1 - v) ** 0.92;
    cloth.attributes.position.setXYZ(i, 0.05 + u * wide, v * 2 + 0.1 * Math.sin(u * Math.PI) * (1 - v), 0.26 * Math.sin(u * Math.PI * 0.85) * Math.sin(Math.min(1, v + 0.12) * Math.PI) ** 0.7);
  }
  cloth.computeVertexNormals();
  const sail = mesh(hull, cloth, canvas, 0, 1.65, -0.25);
  sail.rotation.y = Math.PI * 0.12;
  const rope = new THREE.MeshStandardMaterial({ color: "#b39a6c", roughness: 1 });
  for (const [x, z] of [[0, -1.5]]) {
    const long = Math.hypot(2.35, z + 0.25);
    const line = tube(hull, 0.012, long, rope, x, 2.5, (z - 0.25) / 2);
    line.rotation.x = -Math.atan2(z + 0.25, 2.35);
  }
  const flag = mesh(hull, new THREE.PlaneGeometry(0.5, 0.28, 16, 4), real("cloth", "#b02c44", { roughness: 0.9, bump: 0.03, side: THREE.DoubleSide }), 0.28, 3.6, -0.25);
  for (let i = 0; i < flag.geometry.attributes.position.count; i++) flag.geometry.attributes.position.setZ(i, 0.05 * Math.sin((flag.geometry.attributes.position.getX(i) + 0.25) * 13));
  flag.geometry.computeVertexNormals();
  const boatFace = group(hull, 0, 0.92, 0);
  const bark = timber("#8f5628", { stretch: [0.6, 3.2, 0.6], bump: 0.04, roughness: 0.5 });
  const setBoat = realFace(boatFace, { size: 0.31, gap: 0.36, mouthY: -0.52, eyeZ: 1.42, mouthZ: 1.4, iris: "#6d3f16", brow: "#4a2a14", lid: bark, lips: timber("#7a4020", { stretch: [0.6, 3, 0.6], roughness: 0.4, clearcoat: 0.3 }), bend: 0.5 });
  dress(hull);
  const boatLamp = new THREE.PointLight("#cfe0ff", 0, 12, 1.6);
  boatLamp.position.set(2.2, 2.6, 4);
  boat.add(boatLamp);

  // ---- the firefly
  const fly = group(scene);
  const flyBody = group(fly);
  const chitin = real("chitin", "#4b3a86", { roughness: 0.3, bump: 0.004, other: "#1c1638", clearcoat: 0.9, clearcoatRoughness: 0.18, iridescence: 0.8, iridescenceIOR: 1.5 });
  orb(flyBody, 0.15, 0.15, 0.14, chitin, 0, 0.1, 0);
  orb(flyBody, 0.125, 0.12, 0.12, chitin, 0, -0.11, -0.02);
  // a fur collar
  for (let n = 0; n < 9; n++) {
    const tuftAt = mesh(flyBody, tuft(40, 0.3, 0.012, 0, 0.6, n), hairOf("#8c78c4"), Math.sin((n / 9) * TAU) * 0.075, -0.035, Math.cos((n / 9) * TAU) * 0.07 - 0.01);
    tuftAt.scale.setScalar(0.17);
    tuftAt.rotation.set(1.9, (n / 9) * TAU, 0, "YXZ");
  }
  const tailLook = new THREE.MeshStandardMaterial({ color: "#f5ff9a", emissive: "#d8ff4a", emissiveIntensity: 1.6 });
  orb(flyBody, 0.14, 0.16, 0.14, tailLook, 0, -0.3, -0.05).castShadow = false;
  for (let n = 0; n < 4; n++) {
    const y = -0.2 - n * 0.06;
    const band = mesh(flyBody, new THREE.TorusGeometry(0.14 * Math.sqrt(1 - ((y + 0.3) / 0.16) ** 2), 0.008, 8, 48), chitin, 0, y, -0.05);
    band.rotation.x = Math.PI / 2;
  }
  const setFly = realFace(group(flyBody, 0, 0.12, 0), { size: 0.062, gap: 0.068, mouthY: -0.085, eyeZ: 0.112, mouthZ: 0.136, iris: "#3c8f4e", brow: "#2a1f52", lid: chitin, lips: real("chitin", "#8a5a94", { roughness: 0.4, bump: 0.002 }), bend: 3 });
  for (const d of [-1, 1]) {
    const feeler = new THREE.CatmullRomCurve3([[0.05, 0.22, 0.04], [0.08, 0.32, 0.07], [0.14, 0.39, 0.1], [0.2, 0.4, 0.14]].map(([x, y, z]) => new THREE.Vector3(x * d, y, z)));
    mesh(flyBody, new THREE.TubeGeometry(feeler, 24, 0.007, 8), chitin);
    ball(flyBody, 0.016, 0.016, 0.016, "#d9a93a", d * 0.2, 0.4, 0.14);
    for (let n = 0; n < 3; n++) {
      const leg = new THREE.CatmullRomCurve3([[0.09, -0.06 - n * 0.045, 0.06], [0.18, -0.05 - n * 0.06, 0.1], [0.21, -0.14 - n * 0.06, 0.13], [0.24, -0.16 - n * 0.06, 0.15]].map(([x, y, z]) => new THREE.Vector3(x * d, y, z)));
      mesh(flyBody, new THREE.TubeGeometry(leg, 20, 0.008, 8), chitin);
    }
  }
  const veins = picture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.translate(0, h / 2);
    c.beginPath();
    c.ellipse(w / 2, 0, w / 2 - 6, h / 2 - 14, 0, 0, TAU);
    c.fillStyle = "rgba(214,232,240,.34)";
    c.fill();
    c.clip();
    c.strokeStyle = "rgba(70,60,60,.75)";
    for (let n = -4; n <= 4; n++) {
      c.lineWidth = 2.6 - Math.abs(n) * 0.3;
      c.beginPath();
      c.moveTo(4, 0);
      c.quadraticCurveTo(w * 0.35, n * 22, w * 0.98, n * 34);
      c.stroke();
      for (let k = 1; k < 8; k++) {
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(w * (0.18 + k * 0.1 + hash(k + n) * 0.04), n * (8 + k * 3.4));
        c.lineTo(w * (0.2 + k * 0.1 + hash(k + n + 9) * 0.04), (n + 1) * (8 + k * 3.4));
        c.stroke();
      }
    }
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(w / 2, 0, w / 2 - 6, h / 2 - 14, 0, 0, TAU);
    c.stroke();
  });
  const wingLook = new THREE.MeshPhysicalMaterial({ map: veins, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.15, iridescence: 1, iridescenceIOR: 1.4, clearcoat: 1, emissive: "#a9d8ff", emissiveIntensity: 0.06 });
  const wings = [-1, 1].map((d) => {
    const w = group(flyBody, d * 0.08, 0.06, -0.1);
    for (const [size, tilt] of [[1, 0.3], [0.72, -0.25]]) {
      const wing = mesh(w, new THREE.PlaneGeometry(0.44 * size, 0.2 * size), wingLook, d * 0.21 * size, 0.07 * tilt * 3, tilt * 0.02);
      wing.rotation.set(0, d < 0 ? Math.PI : 0, tilt);
      wing.castShadow = false;
    }
    return w;
  });
  dress(flyBody);
  const flyGlow = glowing(fly, "#dcff6a", 0, -0.28, -0.1);
  const flyLight = new THREE.PointLight("#e6ff8f", 0, 9, 1.5);
  flyLight.position.set(0.25, -0.1, 1);
  fly.add(flyLight);

  /** The little waves move. */
  const tick = (C) => (seaLook.userData.real.uClock.value = C);
  return { halo, glowing, orb, timber, iron, brass, tick, sea, water, wave, body, bulb, lampGlow, lampLight, warm, setFinn, hands, beamLook, beams, smoke, boat, setBoat, boatLamp, fly, flyBody, tailLook, setFly, wings, flyGlow, flyLight };
}
