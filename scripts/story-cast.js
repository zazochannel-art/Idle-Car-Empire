// Finn the lighthouse and his world, for the stories about him (story-tale.js, story-nova.js): the sea, the
// island, Pip the boat, Lumi the firefly, and the faces they all have.
import * as THREE from "three";
import { ease, hash, TAU } from "./story-kit.js";

export const GROUND = 1.3; // the top of the island

export function cast({ scene, picture, gloss, mesh, ball, box, tube, pill, group, laugh }) {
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
  const faceOf = (parent, { size, gap, mouthY, eyeZ, mouthZ, iris, brow, lip = size }) => {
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
    const u = lip * 1.15;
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

  return { halo, glowing, sea, water, wave, faceOf, body, bulb, lampGlow, lampLight, warm, setFinn, hands, beamLook, beams, smoke, boat, setBoat, boatLamp, fly, flyBody, tailLook, setFly, wings, flyGlow, flyLight };
}
