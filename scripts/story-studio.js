// The quiz of scripts/story-video.mjs as a film set (STORY=studio): three marble columns in a dark studio, and
// on each of them an answer as a real thing: planets, fruit, bars of metal. The wrong ones sink away. The
// picture depends only on the clock it is given.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, ease, hash, kit, lerp, spring, TAU } from "./story-kit.js";
import { bumps, dress, lens, real } from "./story-real.js";

/** The columns: where they stand and how high their tops are. Their answers are read from above to below. */
const SPOTS = [[-1.05, 0.55, -1], [1.05, -0.9, 0], [-1.05, -2.35, 1]];
/** How high a planet floats over its column. */
const UP = 0.95;
const LETTERS = ["A", "B", "C"];
/** The air of each round: top and bottom of the backdrop, its lights, and the light from behind. */
const AIR = {
  planets: { top: "#03050f", low: "#1a2c5e", bulbs: ["#6aa0ff", "#b9d0ff", "#8a6cff"], rim: "#7fa8ff" },
  fruit: { top: "#060d08", low: "#2c4a26", bulbs: ["#ffd27a", "#c8f08a", "#ff9a5c"], rim: "#e8ffb0" },
  metals: { top: "#0d0705", low: "#4a2410", bulbs: ["#ffb45c", "#ff7a3c", "#ffe0a8"], rim: "#ffb070" },
};
const SETS = { planets: ["mercury", "venus", "mars"], fruit: ["banana", "strawberry", "raspberry"], metals: ["iron", "gold", "gallium"] };
const WINNERS = ["venus", "banana", "gallium"];
const BAR = 0.265;
/** How high the middle of each thing is over its column; the planets float. */
const LOW = { iron: BAR, gold: BAR, gallium: BAR, banana: 0.62, strawberry: 0.8, raspberry: 0.72 };

export function make(W, H, timeline) {
  const K = kit(W, H, { fog: ["#000000", 200, 400], glow: ["#b8c8ff", "#20140c", 0.25] });
  const { renderer, scene, camera, out, g, picture, mesh, tube, group } = K;
  K.shower(-1);
  const sun = scene.children.find((c) => c.isDirectionalLight);
  sun.intensity = 0;
  sun.castShadow = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // ---- what the shiny things mirror: a black room with soft boxes
  const room = new THREE.Scene();
  const boxLight = (w, h, power, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: "#0c0d14", side: THREE.BackSide })));
  boxLight(9, 16, 9, "#fff2e0", -15, 8, 12);
  boxLight(4, 18, 11, "#dfe9ff", 17, 4, 4);
  boxLight(16, 5, 6, "#ffffff", 0, 18, 4);
  boxLight(20, 2, 2, "#ffc890", 0, -12, 14);
  boxLight(22, 12, 0.9, "#fff0dc", 0, 9, 26);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.015, 0.1, 100).texture;
  scene.environmentIntensity = 0.6;
  // bare metal shows nothing but its room, so it gets a lighter one, with dark stripes for the edges
  room.children[0].material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec3 d; void main(){ float k = smoothstep(-0.5, 0.75, d.y); float s = smoothstep(0.25, 0.6, abs(sin(atan(d.x, d.z) * 2.5 + 0.6))); gl_FragColor = vec4(mix(vec3(0.1, 0.08, 0.07), vec3(1.15, 1.1, 1.05), k) * mix(0.3, 1.0, s), 1.0); }",
  });
  const gallery = pmrem.fromScene(room, 0.01, 0.1, 100).texture;

  const shoot = lens(renderer, scene, camera, W, H);

  // ---- behind: a wall of lights, far out of focus
  const drops = {};
  for (const [name, air] of Object.entries(AIR)) drops[name] = picture(540, 960, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, air.top);
    sky.addColorStop(0.75, air.low);
    sky.addColorStop(1, air.top);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    const pool = c.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.95);
    pool.addColorStop(0, air.low);
    pool.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = 0.8;
    c.fillStyle = pool;
    c.fillRect(0, 0, w, h);
  });
  const disc = picture(128, 128, (c) => {
    const d = c.createRadialGradient(64, 64, 0, 64, 64, 62);
    d.addColorStop(0, "rgba(255,255,255,.5)");
    d.addColorStop(0.86, "rgba(255,255,255,.62)");
    d.addColorStop(0.94, "rgba(255,255,255,.9)");
    d.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = d;
    c.fillRect(0, 0, 128, 128);
  });
  const bulbs = Array.from({ length: 54 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.set((hash(i) - 0.5) * 17, (hash(i + 60) - 0.5) * 24, -15 - hash(i + 120) * 8);
    s.scale.setScalar(0.5 + hash(i + 180) ** 2 * 1.5);
    scene.add(s);
    return s;
  });

  // ---- the columns
  const marble = real("marble", "#17151c", { roughness: 0.14, bump: 0.01, scale: 0.9, other: "#d8b884", clearcoat: 1, clearcoatRoughness: 0.04 });
  const brass = new THREE.MeshPhysicalMaterial({ color: "#d9a441", metalness: 1, roughness: 0.2 });
  const columns = SPOTS.map(([x, top, z], i) => {
    const c = group(scene, x, top, z);
    tube(c, 0.8, 7, marble, 0, -3.56, 0);
    tube(c, 0.86, 0.1, marble, 0, -0.05, 0);
    for (const [r, y] of [[0.865, -0.1], [0.81, -0.2]]) mesh(c, new THREE.TorusGeometry(r, 0.018, 12, 90), brass, 0, y, 0).rotation.x = Math.PI / 2;
    const aim = group(scene, x, top, z);
    const lamp = new THREE.SpotLight("#fff0dc", 150, 14, 0.34, 0.7, 1.6);
    lamp.position.set(x - 1.6, top + 6, z + 4.2);
    lamp.target = aim;
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.0004;
    lamp.shadow.normalBias = 0.02;
    lamp.shadow.radius = 5;
    lamp.shadow.camera.near = 2;
    scene.add(lamp);
    const rim = new THREE.PointLight("#ffffff", 14, 6, 1.6);
    rim.position.set(x + (i === 1 ? -1.5 : 1.5), top + 1.6, z - 1.7);
    scene.add(rim);
    return { c, lamp, rim, x, top, z };
  });
  columns.forEach(({ c }) => dress(c));

  // ---- the things
  const things = {};
  const add = (name, size, build) => {
    const root = group(scene);
    const turn = group(root);
    build(turn);
    dress(turn);
    root.scale.setScalar(size);
    things[name] = { root, turn };
  };
  const globe = new THREE.SphereGeometry(1, 128, 96);
  const haze = (color, strength) => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color).multiplyScalar(strength) } },
    vertexShader: "varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 color; varying vec3 n; varying vec3 v; void main(){ float k = clamp(-dot(n, v), 0.0, 1.0); gl_FragColor = vec4(color * pow(k, 2.6) * 2.6, 1.0); }",
  });
  const air = (parent, color, strength) => {
    const m = mesh(parent, globe, haze(color, strength));
    m.scale.setScalar(1.09);
    m.castShadow = m.receiveShadow = false;
  };
  add("mercury", 0.62, (it) => mesh(it, globe, real("moon", "#a1968b", { roughness: 0.95, bump: 0.05, scale: 6, other: "#5a5049" })));
  add("venus", 0.74, (it) => {
    mesh(it, globe, real("venus", "#d08a38", { roughness: 0.8, bump: 0.014, other: "#8a3c14" }));
    air(it, "#ffb45c", 0.55);
  });
  add("mars", 0.68, (it) => {
    mesh(it, globe, real("mars", "#b5552c", { roughness: 0.95, bump: 0.035, other: "#4c261b" }));
    air(it, "#ff8a5c", 0.16);
  });

  // a banana: bent, with five soft edges
  add("banana", 0.8, (it) => {
    const [long, round] = [140, 60];
    const at = [];
    const paints = [];
    const index = [];
    const [yellow, green, brown] = ["#f2c01e", "#9aa52a", "#3a2413"].map((c) => new THREE.Color(c));
    for (let i = 0; i <= long; i++) {
      const u = i / long;
      const a = lerp(-1.02, 1.02, u);
      const [mx, my] = [Math.sin(a) * 1.18, 1.02 - Math.cos(a) * 1.18];
      const neck = ease((u - 0.86) / 0.07);
      const body = 0.27 * Math.sin(Math.PI * clamp(u * 1.06 + 0.015)) ** 0.42;
      const wide = lerp(body || 0, 0.062 + 0.02 * ease((u - 0.97) / 0.03), neck) * (i === 0 ? 0.3 : 1);
      const c = yellow.clone().lerp(green, 0.75 * ease((u - 0.8) / 0.12) + 0.4 * ease((0.07 - u) / 0.07)).lerp(brown, ease((0.028 - u) / 0.02) + ease((u - 0.975) / 0.02));
      for (let j = 0; j <= round; j++) {
        const b = (j / round) * TAU;
        const r = wide * (1 + 0.055 * Math.cos(b * 5) * (1 - neck * 0.6));
        at.push(mx - Math.sin(a) * Math.cos(b) * r, my + Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r);
        paints.push(c.r, c.g, c.b);
        if (i < long && j < round) {
          const p = i * (round + 1) + j;
          index.push(p, p + 1, p + round + 1, p + 1, p + round + 2, p + round + 1);
        }
      }
    }
    for (const row of [0, long]) {
      const base = row * (round + 1);
      for (let j = 1; j < round - 1; j++) index.push(...(row ? [base, base + j, base + j + 1] : [base, base + j + 1, base + j]));
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    shape.setAttribute("color", new THREE.Float32BufferAttribute(paints, 3));
    shape.setIndex(index);
    shape.computeVertexNormals();
    const skin = real("peel", "#ffffff", { roughness: 0.46, bump: 0.012, other: "#4a2c12", clearcoat: 0.25, clearcoatRoughness: 0.4, vertexColors: true, side: THREE.DoubleSide });
    mesh(it, shape, skin, 0, -0.2, 0).rotation.set(0.1, 0, 0.06);
  });

  const leafLook = real("leaf", "#4d7d28", { roughness: 0.55, bump: 0.03, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#c8f080") });
  /** A green collar of `count` pointed leaves, `size` long, that bend down. */
  const collar = (parent, y, count, size, bend) => {
    for (let n = 0; n < count; n++) {
      const leaf = new THREE.PlaneGeometry(1, 1, 8, 14);
      const p = leaf.attributes.position;
      const long = size * (0.8 + hash(n + count) * 0.4);
      for (let i = 0; i < p.count; i++) {
        const u = p.getY(i) + 0.5;
        const wide = 0.36 * size * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.9;
        const x = p.getX(i) * (wide || 0) * 2;
        p.setXYZ(i, x, -bend * u * u * long + 0.16 * long * Math.sin(u * 3) + Math.abs(x) * 0.35, u * long);
      }
      leaf.computeVertexNormals();
      mesh(parent, leaf, leafLook, 0, y, 0).rotation.y = (n / count) * TAU + hash(n) * 0.35;
    }
  };
  add("strawberry", 0.66, (it) => {
    const body = new THREE.SphereGeometry(1, 180, 130);
    const p = body.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const r = (0.9 + 0.2 * y - 0.16 * y * y) * (1 + (bumps(x * 1.3 + 4, y * 1.3, z * 1.3) - 0.5) * 0.16);
      p.setXYZ(i, x * r, y * 1.08 - (y > 0.85 ? (y - 0.85) * 1.3 : 0), z * r);
    }
    body.computeVertexNormals();
    mesh(it, body, real("berry", "#c8101a", { roughness: 0.33, bump: 0.05, other: "#e8a070", clearcoat: 0.85, clearcoatRoughness: 0.16, sheen: 0.4, sheenColor: new THREE.Color("#ff6a50") }));
    collar(it, 0.93, 11, 0.78, 0.5);
    tube(it, 0.045, 0.5, leafLook, 0.05, 1.15, 0, 0.035).rotation.z = -0.3;
  });
  add("raspberry", 0.7, (it) => {
    const COUNT = 118;
    const look = new THREE.MeshPhysicalMaterial({ color: "#c01240", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: "#50000f", emissiveIntensity: 0.5, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff9aa8") });
    const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 18), look, COUNT);
    const hairs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.003, 0.006, 0.1, 5), new THREE.MeshStandardMaterial({ color: "#d8b070", roughness: 0.7 }), COUNT);
    const o = new THREE.Object3D();
    const tint = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < COUNT; i++) {
      const y = 1 - ((i + 0.5) / COUNT) * 1.93;
      const a = i * 2.39996;
      const r = Math.sqrt(1 - y * y);
      const wide = 0.84 + 0.16 * y;
      o.position.set(Math.cos(a) * r * wide, y * 0.98, Math.sin(a) * r * wide);
      const way = new THREE.Vector3(Math.cos(a) * r, y * 0.9, Math.sin(a) * r).normalize();
      o.quaternion.setFromUnitVectors(up, way);
      const s = 0.158 + hash(i) * 0.026;
      o.scale.set(s, s * 0.92, s);
      o.updateMatrix();
      beads.setMatrixAt(i, o.matrix);
      beads.setColorAt(i, tint.setScalar(0.72 + hash(i + 7) * 0.5));
      o.position.addScaledVector(way, 0.18);
      o.quaternion.setFromUnitVectors(up, way.add(new THREE.Vector3(hash(i + 1) - 0.5, hash(i + 2) - 0.7, hash(i + 3) - 0.5).multiplyScalar(0.9)).normalize());
      o.scale.setScalar(1);
      o.updateMatrix();
      hairs.setMatrixAt(i, o.matrix);
    }
    for (const m of [beads, hairs]) {
      m.castShadow = m.receiveShadow = true;
      it.add(m);
    }
    mesh(it, new THREE.SphereGeometry(0.86, 32, 24), new THREE.MeshStandardMaterial({ color: "#4a0414", roughness: 0.8 })).scale.set(0.96, 1, 0.96);
    collar(it, 1, 5, 0.66, 0.25);
    tube(it, 0.04, 0.4, leafLook, 0, 1.2, 0, 0.03).rotation.z = 0.25;
  });

  // ---- bars of metal; the third one can melt
  const brick = (() => {
    const b = new THREE.BoxGeometry(2, 2, 2, 84, 22, 46);
    for (const name of ["uv", "normal"]) b.deleteAttribute(name);
    const one = mergeVertices(b, 1e-5);
    const p = one.attributes.position;
    // the same points on a ball, for when it melts
    one.userData.ball = Array.from({ length: p.count }, (_, i) => {
      const [x, y, z] = [p.getX(i) ** 2, p.getY(i) ** 2, p.getZ(i) ** 2];
      return [p.getX(i) * Math.sqrt(1 - y / 2 - z / 2 + (y * z) / 3), p.getY(i) * Math.sqrt(1 - x / 2 - z / 2 + (x * z) / 3), p.getZ(i) * Math.sqrt(1 - x / 2 - y / 2 + (x * y) / 3)];
    });
    const half = [0.92, 0.3, 0.46];
    const way = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i) * half[0], p.getY(i) * half[1], p.getZ(i) * half[2]];
      const inner = q.map((v, k) => clamp(v, -half[k] + 0.09, half[k] - 0.09));
      way.set(...q.map((v, k) => v - inner[k]));
      if (way.lengthSq() > 0) way.setLength(0.09);
      const y = inner[1] + way.y;
      const high = y / half[1] + 1;
      p.setXYZ(i, (inner[0] + way.x) * (1 - 0.08 * high), y, (inner[2] + way.z) * (1 - 0.14 * high));
    }
    one.computeVertexNormals();
    return one;
  })();
  const bar = (look) => (it) => mesh(it, brick, look);
  add("iron", 0.84, bar(real("metal", "#7d8087", { metalness: 1, roughness: 0.42, bump: 0.02, scale: 1.6, other: "#5c3a26", envMap: gallery })));
  add("gold", 0.84, bar(real("ingot", "#ffb52e", { metalness: 1, roughness: 0.22, bump: 0.006, envMap: gallery })));
  const silver = new THREE.MeshPhysicalMaterial({ color: "#b4bccb", metalness: 1, roughness: 0.07, envMap: gallery });
  let soft = null;
  const drips = [];
  // a drop: a thread with a bead at its end, from y = 0 down to y = -1
  const drop = new THREE.LatheGeometry(Array.from({ length: 60 }, (_, i) => {
    const u = i / 59;
    const bead = u < 0.36 ? Math.sqrt(Math.max(0, 1 - ((u - 0.18) / 0.18) ** 2)) : 0;
    const thread = u > 0.18 ? lerp(0.95, 0.6, ease((u - 0.18) / 0.4)) * Math.sqrt(Math.max(0, 1 - clamp((u - 0.86) / 0.14) ** 2)) : 0;
    return new THREE.Vector2(Math.max(bead, thread), u - 1);
  }), 28);
  add("gallium", 0.84, (it) => {
    soft = mesh(it, brick.clone(), silver);
    for (let i = 0; i < 6; i++) drips.push(mesh(it, drop, silver));
  });
  const solid = Float32Array.from(soft.geometry.attributes.position.array);
  const { ball } = brick.userData;
  /** Where around the column it drips. */
  const DRIPS = [0.75, 1.4, 1.95, 2.5, 0.2, 2.95];
  let melted = -1;
  /** 0 is a bar, 1 is a puddle. */
  const melt = (m) => {
    if (m === melted) return;
    melted = m;
    const p = soft.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [solid[i * 3], solid[i * 3 + 1], solid[i * 3 + 2]];
      const [sx, sy, sz] = ball[i];
      const r = Math.hypot(sx, sz);
      // the corners go first
      const k = ease(m * 1.5 - 0.5 * (1 - r) - 0.12 * bumps(x * 3 + 9, 1, z * 3) * (1 - m));
      const a = Math.atan2(sz, sx);
      const lobes = DRIPS.reduce((sum, at) => sum + Math.exp(-((Math.atan2(Math.sin(a - at), Math.cos(a - at)) / 0.13) ** 2)), 0);
      const edge = 0.93 + 0.03 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5 + 2) + 0.15 * lobes * ease((m - 0.5) * 2.5);
      p.setXYZ(i, lerp(x, sx * edge, k), lerp(y, -0.2 + 0.1 * Math.sign(sy) * Math.abs(sy) ** 0.7, k), lerp(z, sz * edge, k));
    }
    p.needsUpdate = true;
    soft.geometry.computeVertexNormals();
    drips.forEach((d, i) => {
      const a = DRIPS[i];
      const k = ease((m - 0.62 - hash(i) * 0.12) * 3.4);
      d.visible = k > 0.01;
      const long = k * (0.2 + 0.5 * hash(i + 11));
      d.position.set(Math.cos(a) * 1.05, -0.17, Math.sin(a) * 1.05);
      d.scale.set(0.075 + 0.04 * hash(i + 3), 0.16 + long, 0.065 + 0.03 * hash(i + 3));
      d.rotation.y = Math.PI / 2 - a;
    });
  };

  // ---- gold leaf in the air
  const LEAVES = 130;
  const foil = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.085, 0.06), new THREE.MeshPhysicalMaterial({ color: "#ffc850", metalness: 1, roughness: 0.22, side: THREE.DoubleSide, emissive: "#5a3000", emissiveIntensity: 0.6 }), LEAVES);
  foil.frustumCulled = false;
  scene.add(foil);
  const dummy = new THREE.Object3D();
  const burst = (t, [x, y, z]) => {
    foil.visible = t >= 0;
    if (t < 0) return;
    const blow = 1 - Math.exp(-t * 3.2);
    for (let i = 0; i < LEAVES; i++) {
      const a = hash(i) * TAU;
      const wide = (0.5 + hash(i + 200) * 1.7) * blow;
      const high = (0.5 + hash(i + 400) * 2.6) * blow - t * (0.5 + hash(i + 600) * 0.45);
      dummy.position.set(x + Math.cos(a) * wide + Math.sin(t * 2 + i) * 0.06, y - 0.5 + high, z - 0.9 + Math.sin(a) * wide * 1.1);
      dummy.rotation.set(t * (3 + hash(i) * 5) + i, t * 3 + i * 2, i);
      dummy.updateMatrix();
      foil.setMatrixAt(i, dummy.matrix);
    }
    foil.instanceMatrix.needsUpdate = true;
  };

  // ---- the words
  const font = (px) => `700 ${px}px Bahnschrift, "Segoe UI", Arial, sans-serif`;
  const fit = (s, px, space) => {
    g.font = font(px);
    return Math.min(px, (px * space) / g.measureText(s).width);
  };
  const print = (s, x, y, px, color, alpha = 1) => {
    g.save();
    g.globalAlpha = clamp(alpha);
    g.font = font(px);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "rgba(0,0,0,.85)";
    g.shadowBlur = px * 0.28;
    g.shadowOffsetY = px * 0.05;
    g.fillStyle = color;
    g.fillText(s, x, y);
    g.shadowBlur = px * 0.08;
    g.fillText(s, x, y);
    g.restore();
  };
  const golden = (y, px) => {
    const c = g.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45);
    c.addColorStop(0, "#fff3cf");
    c.addColorStop(1, "#f0a92c");
    return c;
  };
  /** Rows of big letters that rise into place; the last one is golden. */
  const headline = (rows, y, px, t) => {
    const size = Math.min(...rows.map((s) => fit(s, px, 940)));
    rows.forEach((s, i) => {
      const k = ease((t - i * 0.09) / 0.28);
      const at = y + i * size * 1.12 + (1 - k) * 40;
      print(s, 540, at, size, i === rows.length - 1 ? golden(at, size) : "#ffffff", k);
    });
  };
  /** A plate of dark glass with the letter and the name of an answer. */
  const plate = (letter, name, x, y, size, alpha, good = false) => {
    if (alpha <= 0) return;
    const px = fit(name, 66, 330);
    g.font = font(px);
    const wide = g.measureText(name).width + 168;
    g.save();
    g.globalAlpha = clamp(alpha);
    g.translate(x, y);
    g.scale(size, size);
    g.shadowColor = "rgba(0,0,0,.6)";
    g.shadowBlur = 34;
    g.shadowOffsetY = 10;
    g.beginPath();
    g.roundRect(-wide / 2, -56, wide, 112, 56);
    g.fillStyle = good ? "rgba(16,92,52,.92)" : "rgba(14,15,24,.78)";
    g.fill();
    g.shadowColor = "transparent";
    g.lineWidth = 3;
    g.strokeStyle = good ? "#8df0b4" : "rgba(255,214,140,.65)";
    g.stroke();
    g.beginPath();
    g.arc(56 - wide / 2, 0, 40, 0, TAU);
    g.fillStyle = good ? "#8df0b4" : golden(0, 80);
    g.fill();
    g.fillStyle = "#15120c";
    g.font = font(52);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(letter, 56 - wide / 2, 4);
    g.fillStyle = "#ffffff";
    g.textAlign = "left";
    g.font = font(px);
    g.fillText(name, 116 - wide / 2, 4);
    g.restore();
  };
  const countdown = (left, alpha) => {
    const n = clamp(Math.ceil(left), 1, 3);
    const beat = clamp(1 - (n - left));
    const hot = n === 1 ? "#ff5a3c" : "#ffc24a";
    g.save();
    g.globalAlpha = clamp(alpha);
    g.translate(780, 1560);
    g.scale(1 + 0.14 * beat ** 4, 1 + 0.14 * beat ** 4);
    g.beginPath();
    g.arc(0, 0, 96, 0, TAU);
    g.fillStyle = "rgba(10,10,18,.82)";
    g.fill();
    g.lineWidth = 14;
    g.strokeStyle = "rgba(255,255,255,.14)";
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 96, -Math.PI / 2, -Math.PI / 2 + (TAU * clamp(left, 0.001, 3)) / 3);
    g.lineCap = "round";
    g.strokeStyle = hot;
    g.shadowColor = hot;
    g.shadowBlur = 26;
    g.stroke();
    g.font = font(120);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffffff";
    g.shadowBlur = 12;
    g.fillText(String(n), 0, 8);
    g.restore();
  };

  // ---- the camera
  const aim = new THREE.Vector3();
  const blend = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const WIDE = [[0, 0.75, 13], [0, 0, 0]];
  const heart = (i, name) => [SPOTS[i][0], SPOTS[i][1] + (LOW[name] ?? UP), SPOTS[i][2]];
  /** Close to the thing on column `i`, from a little to the side; `near` is the distance. */
  const close = (i, name, side, near, up = 0.35, lift = 0) => {
    const [x, y, z] = heart(i, name);
    return [[x + side, y + up, z + near], [x, y + lift, z]];
  };

  const render = ({ stage, local: t, clock: C }) => {
    const entry = timeline.find((s) => s.world === stage);
    const { mode } = stage;
    const left = entry.seconds - t;

    // ---- who stands on the columns, and what the camera sees
    let set = SETS[stage.set];
    let mood = stage.set;
    let cam;
    let sink = [0, 0, 0];
    let liquid = 0;
    let part = -1;
    if (mode === "intro") {
      const k = (t / entry.seconds) * 3;
      part = clamp(Math.floor(k), 0, 2);
      mood = Object.keys(SETS)[part];
      set = SETS[mood];
      const on = k - part;
      cam = [close(1, "venus", 0.5 - on * 0.5, 3.6 - on * 0.5, 0.2, 0.3), close(1, "strawberry", on * 0.5 - 0.7, 3.5 - on * 0.4, 0.35, 0.3), close(1, "gold", 0.6 - on * 0.4, 3.6 - on * 0.5, 0.75, 0.3)][part];
    } else if (mode === "outro") {
      mood = "planets";
      set = WINNERS;
      liquid = 1;
      cam = [blend(WIDE[0], [0.5, 0.9, 12.4], ease(t / entry.seconds)), WIDE[1]];
    } else if (mode === "ask") {
      // one after the other while the question is read, then all three for the countdown
      const each = (entry.seconds - 3) / 3;
      part = left > 3.05 ? clamp(Math.floor(t / each), 0, 2) : -1;
      const push = (n) => {
        const on = clamp(t / each - n);
        return close(n, set[n], (n % 2 ? -0.55 : 0.55) * (1 - 0.6 * on), 5.1 - 0.35 * on, LOW[set[n]] === BAR ? 0.95 : 0.4, 0.1);
      };
      if (part >= 0) cam = push(part);
      else {
        const k = ease((3.05 - left) / 0.55);
        const from = push(2);
        cam = [blend(from[0], [0, WIDE[0][1], WIDE[0][2] - 0.35 * (1 - left / 3)], k), blend(from[1], WIDE[1], k)];
      }
    } else {
      const win = stage.answer;
      const k = ease(t / 0.75);
      sink = sink.map((_, i) => (i === win ? 0 : ease(t / 0.8)));
      liquid = set[win] === "gallium" ? ease((t - 0.25) / 2.1) : 0;
      const goal = close(win, set[win], 0.5 * Math.sin(t * 0.55), 5.4 - 0.16 * t, LOW[set[win]] === BAR ? 1.15 : 0.35, 0.28);
      cam = [blend([0, WIDE[0][1], WIDE[0][2] - 0.35], goal[0], k), blend(WIDE[1], goal[1], k)];
    }
    const tone = AIR[mood];
    scene.environmentIntensity = mood === "metals" ? 0.8 : 0.6;
    scene.background = drops[mood];
    bulbs.forEach((b, i) => {
      b.material.color.set(tone.bulbs[i % 3]);
      b.material.opacity = (0.1 + 0.22 * hash(i + 240)) * (0.75 + 0.25 * Math.sin(C * (0.6 + hash(i) * 1.3) + i));
    });

    for (const it of Object.values(things)) it.root.visible = false;
    columns.forEach(({ c, lamp, rim, x, top, z }, i) => {
      const down = sink[i] * 6.5;
      c.position.y = top - down;
      lamp.intensity = (mood === "planets" ? 95 : 140) * (1 - sink[i]);
      rim.intensity = 14 * (1 - sink[i]);
      rim.color.set(tone.rim);
      const name = set[i];
      const { root, turn } = things[name];
      const floats = LOW[name] === undefined;
      root.visible = sink[i] < 1;
      root.position.set(x, top - down + (floats ? UP + 0.05 * Math.sin(C * 1.7 + i * 2) : LOW[name]), z);
      if (floats) turn.rotation.set(0.15, C * 0.45 + i * 2, name === "mars" ? 0.4 : 0.1);
      else if (name === "gallium") turn.rotation.y = 0.5;
      else if (LOW[name] === BAR) turn.rotation.y = 0.5 + 0.28 * Math.sin(C * 0.7 + i);
      else turn.rotation.y = name === "banana" ? 0.35 * Math.sin(C * 0.8) : C * 0.6 + i;
    });
    melt(liquid);
    burst(mode === "reveal" ? t - 0.15 : -1, mode === "reveal" ? heart(stage.answer, set[stage.answer]) : [0, 0, 0]);

    camera.position.set(...cam[0]);
    camera.lookAt(aim.set(...cam[1]));
    camera.updateMatrixWorld();
    const sharp = camera.position.distanceTo(aim);
    shoot(sharp, sharp < 7 ? 13 : 7, C);
    g.clearRect(0, 0, W, H);
    g.drawImage(renderer.domElement, 0, 0, W, H);

    // ---- darker where the words are, and at the edges
    const top = g.createLinearGradient(0, 0, 0, 700);
    top.addColorStop(0, "rgba(0,0,0,.72)");
    top.addColorStop(0.6, "rgba(0,0,0,.3)");
    top.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = top;
    g.fillRect(0, 0, W, 700);
    const edge = g.createRadialGradient(540, 960, 620, 540, 960, 1200);
    edge.addColorStop(0, "rgba(0,0,0,0)");
    edge.addColorStop(1, "rgba(0,0,0,.6)");
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);

    // ---- the words
    if (mode === "intro") headline(stage.title, 300, 150, t + 0.3);
    if (mode === "outro") {
      headline(stage.title, 215, 118, t + 0.1);
      const k = spring((t - 0.45) * 1.3);
      if (k > 0) {
        const px = fit(stage.button, 54, 780);
        g.save();
        g.translate(540, 1700);
        g.scale(k, k);
        g.font = font(px);
        const wide = g.measureText(stage.button).width + 110;
        g.beginPath();
        g.roundRect(-wide / 2, -62, wide, 124, 62);
        g.fillStyle = golden(0, 124);
        g.shadowColor = "rgba(255,180,60,.6)";
        g.shadowBlur = 40;
        g.fill();
        g.shadowColor = "transparent";
        g.fillStyle = "#1b1206";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(stage.button, 0, 4);
        g.restore();
      }
    }
    if (mode === "ask") {
      print(stage.round, 540, 168, 46, "rgba(255,255,255,.8)", ease(t / 0.2));
      headline(stage.q, 280, 104, t + 0.12);
      if (part >= 0) {
        const own = t - (part * (entry.seconds - 3)) / 3;
        plate(LETTERS[part], stage.opts[part], 540, 1560 + 40 * (1 - ease(own / 0.2)), 1.18, ease(own / 0.15));
      } else {
        const k = ease((2.75 - left) / 0.3);
        SPOTS.forEach(([x, top, z], i) => {
          // on the column, right below its thing
          aim.set(x, top - 0.36, z + 0.8).project(camera);
          plate(LETTERS[i], stage.opts[i], 540 + aim.x * 540, 960 - aim.y * 960, 0.92, k);
        });
        countdown(left, ease((3.05 - left) / 0.25));
      }
    }
    if (mode === "reveal") {
      const [name, ...more] = stage.fact;
      const size = fit(name, 168, 940) * (0.6 + 0.4 * spring(t * 1.5 + 0.1));
      print(name, 540, 290, size, golden(290, size), ease(t / 0.15));
      const px = Math.min(...more.map((s) => fit(s, 66, 920)));
      more.forEach((s, i) => print(s, 540, 430 + i * px * 1.2, px, "#ffffff", ease((t - 0.5 - i * 0.15) / 0.3)));
      plate(LETTERS[stage.answer], stage.opts[stage.answer], 540, 1600, 1.18 * (0.7 + 0.3 * spring(t * 1.6)), ease(t / 0.12), true);
    }
    return out;
  };
  return { render };
}
