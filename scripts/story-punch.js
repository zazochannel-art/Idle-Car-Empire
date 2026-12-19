// The quiz of scripts/story-video.mjs in three loud stripes of color (STORY=punch): every stripe holds one
// answer as a shiny toy, and the right one bursts over the whole screen. The picture depends only on the
// clock it is given.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, ease, hash, kit, lerp, spring, TAU } from "./story-kit.js";

/** The size of the picture a toy is drawn on. */
const SIZE = 1000;
/** Where each stripe begins; the last one runs to the bottom edge. */
const TOPS = [410, 850, 1290];
const HIGH = 440;
const LETTERS = ["A", "B", "C"];
const DARK = "#2b0a6b";
const PINK = "#ff2d6b";
const SUN = "#ffd21f";
const PURPLE = ["#7b2ff7", "#5a14d6"];
const TEAL = ["#12c8b4", "#06a08f"];
const AMBER = ["#ffb81a", "#ff9800"];
const ROSE = ["#ff4d8d", "#ec1f68"];
const BLUE = ["#2b8cff", "#0f68e0"];
/** The toys of each round, the colors of their stripes, and how they lie. */
const SETS = {
  planets: { toys: ["mercury", "venus", "mars"], inks: [PURPLE, TEAL, AMBER] },
  fruit: { toys: ["banana", "strawberry", "raspberry"], inks: [BLUE, AMBER, TEAL] },
  metals: { toys: ["iron", "gold", "gallium"], inks: [AMBER, PURPLE, ROSE] },
};
const SHOW = { toys: ["venus", "banana", "gold"], inks: [PURPLE, ROSE, TEAL] };

// ---- the toys
function toys(K) {
  const { scene, gloss, mesh, ball, tube, group, picture } = K;
  const all = {};
  const add = (name, tilt, build) => {
    const root = group(scene);
    root.rotation.set(...tilt);
    const it = group(root);
    build(it);
    all[name] = { root, it };
  };
  const wrap = (base, draw) => picture(2048, 1024, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    draw(c, w, h);
  });
  /** A blot, drawn again past the edge so that the map closes. */
  const blot = (c, x, y, rx, ry, color, w) => {
    c.fillStyle = color;
    for (const at of [x - w, x, x + w]) {
      c.beginPath();
      c.ellipse(at, y, rx, ry, 0, 0, TAU);
      c.fill();
    }
  };
  const globe = new THREE.SphereGeometry(1.22, 96, 64);
  add("mercury", [0.25, 0, 0.15], (it) => mesh(it, globe, gloss("#ffffff", {
    map: wrap("#b4acb8", (c, w, h) => {
      for (let i = 0; i < 80; i++) {
        const r = 18 + hash(i) ** 3 * 92;
        const [x, y] = [hash(i + 50) * w, h * (0.12 + hash(i + 90) * 0.76)];
        const wide = r / Math.max(0.35, Math.sin((y / h) * Math.PI));
        blot(c, x, y, wide, r, "#d3ccd8", w);
        blot(c, x + wide * 0.08, y + r * 0.08, wide * 0.8, r * 0.8, "#877f90", w);
      }
    }),
  })));
  add("venus", [0.2, 0, 0.2], (it) => mesh(it, globe, gloss("#ffffff", {
    map: wrap("#ffb02e", (c, w, h) => {
      ["#ffd27a", "#f58a1f", "#ffe7b0", "#ff9d2b", "#e8701a", "#ffd27a", "#f58a1f"].forEach((color, i) => {
        c.strokeStyle = color;
        c.lineWidth = 34 + hash(i + 4) * 40;
        c.lineCap = "round";
        c.beginPath();
        for (let x = -20; x <= w + 20; x += 8) {
          const a = (x / w) * TAU;
          c.lineTo(x, h * (0.14 + i * 0.12) + Math.sin(a * 2 + i * 1.7) * 34 + Math.sin(a * 5 + i) * 14);
        }
        c.stroke();
      });
    }),
  })));
  add("mars", [0.2, 0, -0.35], (it) => mesh(it, globe, gloss("#ffffff", {
    map: wrap("#ff5a2e", (c, w, h) => {
      for (let i = 0; i < 26; i++) blot(c, hash(i + 7) * w, h * (0.25 + hash(i + 31) * 0.5), 50 + hash(i) * 150, 24 + hash(i + 3) * 56, i % 3 ? "#c93a18" : "#ff7d4a", w);
      c.fillStyle = "#ffffff";
      for (const y of [0, h]) {
        c.beginPath();
        c.moveTo(0, y);
        for (let x = 0; x <= w; x += 8) c.lineTo(x, Math.abs(y - (y ? 78 : 120) - Math.sin((x / w) * TAU * 6) * 16));
        c.lineTo(w, y);
        c.fill();
      }
    }),
  })));

  const leafy = gloss("#35c24a");
  const leaves = (it, y, n, size) => {
    for (let i = 0; i < n; i++) {
      const arm = group(it, 0, y, 0);
      arm.rotation.y = (i / n) * TAU + 0.3;
      ball(arm, size * 0.26, size * 0.07, size * 0.52, leafy, 0, 0.02, size * 0.42).rotation.x = 0.45;
    }
  };
  // bent, with a thin neck
  add("banana", [0, 0.2, -1.25], (it) => {
    const [long, round] = [120, 48];
    const at = [];
    const paint = [];
    const index = [];
    const [yellow, green, brown] = ["#ffd21f", "#9ccc2a", "#6b4420"].map((c) => new THREE.Color(c));
    for (let i = 0; i <= long; i++) {
      const u = i / long;
      const a = lerp(-1.05, 1.05, u);
      const neck = ease((u - 0.85) / 0.08);
      const body = 0.36 * Math.max(0, Math.sin(Math.PI * clamp(u * 1.05 + 0.02))) ** 0.45;
      const r = lerp(body, 0.1 + 0.03 * ease((u - 0.96) / 0.04), neck);
      const c = yellow.clone().lerp(green, 0.6 * ease((u - 0.8) / 0.1)).lerp(brown, ease((0.035 - u) / 0.03) + ease((u - 0.96) / 0.02));
      for (let j = 0; j <= round; j++) {
        const b = (j / round) * TAU;
        at.push(Math.cos(a) * 1.25 - 1.05 + Math.cos(a) * Math.cos(b) * r, Math.sin(a) * 1.25 + Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r);
        paint.push(c.r, c.g, c.b);
        if (i < long && j < round) {
          const p = i * (round + 1) + j;
          index.push(p, p + round + 1, p + 1, p + 1, p + round + 1, p + round + 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(paint, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const one = group(it);
    one.scale.setScalar(1.1);
    mesh(one, g, gloss("#ffffff", { vertexColors: true, side: THREE.DoubleSide }));
    tube(one, 0.13, 0.12, "#6b4420", -0.425, 1.12, 0).rotation.z = 0.6;
  });
  add("strawberry", [0.1, 0, 0.2], (it) => {
    const wide = (y) => 0.9 + 0.2 * y - 0.18 * y * y;
    const g = new THREE.SphereGeometry(1, 80, 60);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * wide(p.getY(i)), p.getY(i) * 1.05, p.getZ(i) * wide(p.getY(i)));
    g.computeVertexNormals();
    const one = group(it, 0, -0.1, 0);
    one.scale.setScalar(1.12);
    mesh(one, g, gloss("#ff2d45"));
    for (let i = 0; i < 70; i++) {
      const y = 1 - ((i + 0.5) / 70) * 1.9;
      const a = i * 2.39996;
      const r = Math.sqrt(1 - y * y) * wide(y);
      const seed = ball(one, 0.035, 0.06, 0.02, "#ffe27a", Math.cos(a) * r, y * 1.05, Math.sin(a) * r);
      seed.rotation.set(-Math.asin(y * 0.8), Math.PI / 2 - a, 0, "YXZ");
    }
    leaves(one, 0.97, 7, 0.95);
    tube(one, 0.07, 0.35, leafy, 0.03, 1.2, 0, 0.05).rotation.z = -0.2;
  });
  add("raspberry", [0.12, 0, -0.2], (it) => {
    const one = group(it, 0, -0.08, 0);
    one.scale.setScalar(1.08);
    for (let i = 0; i < 74; i++) {
      const y = 1 - ((i + 0.5) / 74) * 1.94;
      const a = i * 2.39996;
      const r = Math.sqrt(1 - y * y) * (0.85 + 0.12 * y);
      ball(one, 0.24, 0.22, 0.24, i % 3 ? "#f0307e" : "#ff4d94", Math.cos(a) * r, y * 0.98, Math.sin(a) * r);
    }
    ball(one, 0.94, 1, 0.94, "#e0246e", 0, 0, 0);
    leaves(one, 1.08, 6, 0.8);
    tube(one, 0.06, 0.3, leafy, 0, 1.28, 0, 0.05);
  });

  // ---- metals
  const metal = (color, roughness) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, envMap: scene.environment, envMapIntensity: 1.7, emissive: color, emissiveIntensity: 0.14 });
  add("iron", [-0.25, 0, 0.12], (it) => {
    // a horseshoe
    const shape = new THREE.Shape();
    shape.absarc(0, 0.12, 1.2, -0.95, Math.PI + 0.95, false);
    shape.absarc(0, 0.12, 0.7, Math.PI + 1.08, -1.08, true);
    shape.closePath();
    for (const a of [-0.3, 0.3, 0.9, Math.PI - 0.9, Math.PI - 0.3, Math.PI + 0.3]) {
      const hole = new THREE.Path();
      hole.absarc(Math.cos(a) * 0.96, 0.12 + Math.sin(a) * 0.96, 0.07, 0, TAU, true);
      shape.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 5, curveSegments: 60 });
    g.translate(0, 0, -0.1);
    mesh(it, g, metal("#646b7a", 0.36));
  });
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
    const half = [1.15, 0.38, 0.58];
    const way = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i) * half[0], p.getY(i) * half[1], p.getZ(i) * half[2]];
      const inner = q.map((v, k) => clamp(v, 0.12 - half[k], half[k] - 0.12));
      way.set(...q.map((v, k) => v - inner[k]));
      if (way.lengthSq() > 0) way.setLength(0.12);
      const y = inner[1] + way.y;
      const high = y / half[1] + 1;
      p.setXYZ(i, (inner[0] + way.x) * (1 - 0.08 * high), y, (inner[2] + way.z) * (1 - 0.14 * high));
    }
    one.computeVertexNormals();
    return one;
  })();
  add("gold", [0.42, 0, 0], (it) => {
    const gold = metal("#ffb31a", 0.2);
    for (const [x, y, s] of [[-0.66, -0.42, 0.62], [0.66, -0.42, 0.62], [0, 0.07, 0.62]]) mesh(it, brick, gold, x, y, 0).scale.setScalar(s * 1.02);
  });
  const silver = metal("#cfd8ea", 0.1);
  // a drop: a thread with a bead at its end, from y = 0 down to y = -1
  const drop = new THREE.LatheGeometry(Array.from({ length: 60 }, (_, i) => {
    const u = i / 59;
    const bead = u < 0.36 ? Math.sqrt(Math.max(0, 1 - ((u - 0.18) / 0.18) ** 2)) : 0;
    const thread = u > 0.18 ? lerp(0.95, 0.6, ease((u - 0.18) / 0.4)) * Math.sqrt(Math.max(0, 1 - clamp((u - 0.86) / 0.14) ** 2)) : 0;
    return new THREE.Vector2(Math.max(bead, thread), u - 1);
  }), 28);
  const DRIPS = [0.75, 1.4, 1.95, 2.5, 0.2, 2.95];
  let soft = null;
  const drips = [];
  add("gallium", [0.42, 0, 0], (it) => {
    soft = mesh(it, brick.clone(), silver);
    for (let i = 0; i < DRIPS.length; i++) drips.push(mesh(it, drop, silver));
  });
  const solid = Float32Array.from(soft.geometry.attributes.position.array);
  const { ball: rounded } = brick.userData;
  let melted = -1;
  /** 0 is a bar, 1 is a puddle that drips. */
  const melt = (m) => {
    if (m === melted) return;
    melted = m;
    const p = soft.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [solid[i * 3], solid[i * 3 + 1], solid[i * 3 + 2]];
      const [sx, sy, sz] = rounded[i];
      const a = Math.atan2(sz, sx);
      const k = ease(m * 1.5 - 0.5 * (1 - Math.hypot(sx, sz)));
      const lobes = DRIPS.reduce((sum, at) => sum + Math.exp(-((Math.atan2(Math.sin(a - at), Math.cos(a - at)) / 0.16) ** 2)), 0);
      const edge = 1.12 + 0.04 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5 + 2) + 0.16 * lobes * ease((m - 0.5) * 2.5);
      p.setXYZ(i, lerp(x, sx * edge, k), lerp(y, 0.15 * Math.sign(sy) * Math.abs(sy) ** 0.7, k), lerp(z, sz * edge * 0.8, k));
    }
    p.needsUpdate = true;
    soft.geometry.computeVertexNormals();
    drips.forEach((d, i) => {
      const a = DRIPS[i];
      const k = ease((m - 0.6 - hash(i) * 0.12) * 3.4);
      d.visible = k > 0.01;
      d.position.set(Math.cos(a) * 1.24, 0.03, Math.sin(a) * 1);
      d.scale.set(0.1 + 0.05 * hash(i + 3), 0.2 + k * (0.3 + 0.55 * hash(i + 11)), 0.1 + 0.04 * hash(i + 3));
    });
  };
  return { all, melt };
}

export function make(W, H, timeline) {
  const K = kit(SIZE, SIZE, { glow: ["#ffffff", "#ffb070", 0.55] });
  const { renderer, scene, camera } = K;
  K.shower(-1);
  scene.environmentIntensity = 0.42;
  camera.fov = 21;
  camera.aspect = 1;
  camera.position.set(0, 0.2, 9);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  const { all, melt } = toys(K);

  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const g = out.getContext("2d");
  const dots = document.createElement("canvas");
  dots.width = 460;
  dots.height = 190;
  const d = dots.getContext("2d");
  d.fillStyle = "rgba(255,255,255,.24)";
  for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) {
    d.beginPath();
    d.arc(i * 34 + (j % 2) * 17, 12 + j * 34, 11 * (1 - i / 14), 0, TAU);
    d.fill();
  }

  /** A toy with its hard shadow; `size` is the width of its picture. */
  const toy = (name, x, y, size, { turn = 0, tilt = 0, melting = 0 } = {}) => {
    if (size <= 1) return;
    for (const [n, { root, it }] of Object.entries(all)) {
      root.visible = n === name;
      if (n === name) it.rotation.y = turn;
    }
    if (name === "gallium") melt(melting);
    renderer.render(scene, camera);
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.shadowColor = "rgba(30,0,70,.35)";
    g.shadowOffsetX = size * 0.032;
    g.shadowOffsetY = size * 0.038;
    g.drawImage(renderer.domElement, -size / 2, -size / 2, size, size);
    g.restore();
  };
  const font = (px) => `900 ${px}px "Segoe UI Black", "Arial Black", sans-serif`;
  const fit = (s, px, room) => {
    g.font = font(px);
    return Math.min(px, (px * room) / g.measureText(s).width);
  };
  const write = (s, x, y, px, fill, { edge, wide = 0.22, size = 1, tilt = 0 } = {}) => {
    if (size <= 0.01) return;
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.scale(size, size);
    g.font = font(px);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    if (edge) {
      g.lineWidth = px * wide;
      g.strokeStyle = edge;
      g.strokeText(s, 0, 0);
    }
    g.fillStyle = fill;
    g.fillText(s, 0, 0);
    g.restore();
  };
  const burst = (x, y, color, spin) => {
    g.fillStyle = color;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + spin;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 2400, y + Math.sin(a) * 2400);
      g.lineTo(x + Math.cos(a + TAU / 32) * 2400, y + Math.sin(a + TAU / 32) * 2400);
      g.fill();
    }
  };
  /** A stripe from `top` to `low`, aslant; its rays come out of `x`, `y`. */
  const stripe = (ink, top, low, slant, x, y, spin, slide = 0) => {
    g.save();
    g.translate(slide, 0);
    g.beginPath();
    g.moveTo(-40, top - slant / 2);
    g.lineTo(W + 40, top + slant / 2);
    g.lineTo(W + 40, low - slant / 2);
    g.lineTo(-40, low + slant / 2);
    g.clip();
    g.fillStyle = ink[0];
    g.fillRect(-40, -200, W + 80, H + 400);
    burst(x, y, ink[1], spin);
    g.drawImage(dots, 0, low - 180);
    g.restore();
  };
  const card = (x, y, size, color, tilt, draw) => {
    if (size <= 0.01) return;
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.scale(size, size);
    draw(color);
    g.restore();
  };
  const letter = (s, x, y, size, color, tilt) => card(x, y, size, color, tilt, () => {
    g.fillStyle = "rgba(30,0,70,.4)";
    g.fillRect(-58, -58, 136, 136);
    g.fillStyle = "#ffffff";
    g.fillRect(-68, -68, 136, 136);
    write(s, 0, 7, 112, color);
  });
  const countdown = (x, y, left, size) => {
    const n = clamp(Math.ceil(left), 1, 3);
    const beat = clamp(1 - (n - left));
    const hot = n === 1 ? PINK : SUN;
    card(x, y, size * (1 + 0.28 * beat ** 3), DARK, 0, () => {
      g.beginPath();
      g.arc(0, 0, 88, 0, TAU);
      g.fillStyle = DARK;
      g.fill();
      g.lineWidth = 20;
      g.strokeStyle = "rgba(255,255,255,.28)";
      g.stroke();
      g.strokeStyle = hot;
      g.lineCap = "round";
      g.beginPath();
      g.arc(0, 0, 88, -Math.PI / 2, -Math.PI / 2 + (TAU * clamp(left, 0.001, 3)) / 3);
      g.stroke();
      write(String(n), 0, 6, 118, hot === PINK ? "#ffffff" : SUN);
    });
  };
  /** Two bangs of paper from the lower corners, `t` seconds ago. */
  const confetti = (t) => {
    if (t < 0) return;
    for (let i = 0; i < 120; i++) {
      const side = i % 2 ? 1 : -1;
      const push = 1 - Math.exp(-t * 2.6);
      const x = 540 - side * 620 + side * push * (160 + hash(i) * 1000) + Math.sin(t * 3 + i) * 24;
      const y = 1500 - push * (500 + hash(i + 40) * 1500) + t * t * (90 + hash(i + 70) * 160);
      if (y > H + 40) continue;
      g.save();
      g.translate(x, y);
      g.rotate(t * (2 + hash(i + 33) * 5) + i);
      g.scale(1, Math.cos(t * (4 + hash(i) * 5) + i));
      g.fillStyle = [SUN, PINK, "#19d3c5", "#ffffff", "#2b8cff"][i % 5];
      if (i % 3) g.fillRect(-21, -10, 42, 20);
      else {
        g.beginPath();
        g.arc(0, 0, 14, 0, TAU);
        g.fill();
      }
      g.restore();
    }
  };
  /** Where the toy and the words of stripe `i` are; the words of the last one stay clear of the app's buttons. */
  const place = (i) => ({ x: i % 2 ? 790 : 285, y: TOPS[i] + HIGH / 2, words: i % 2 ? 300 : 745, lean: i % 2 ? -1 : 1 });
  const sway = (C, i) => ({ turn: Math.sin(C * 1.7 + i * 2) * 0.5, tilt: Math.sin(C * 2.3 + i) * 0.06 });
  const slantOf = (i) => (i % 2 ? 46 : -46);
  const lowOf = (i) => (i < 2 ? TOPS[i + 1] + 60 : H + 60);

  const render = ({ stage, local: t, clock: C }) => {
    const entry = timeline.find((s) => s.world === stage);
    const { mode } = stage;
    const left = entry.seconds - t;
    const { toys: names, inks } = SETS[stage.set] ?? SHOW;
    g.clearRect(0, 0, W, H);
    // a new card falls over the colors of the one before
    const before = timeline[timeline.indexOf(entry) - 1]?.world;
    const fresh = mode === "ask" || mode === "outro";
    if (fresh && t < 1.2) {
      if (before.set) stripe(SETS[before.set].inks[before.answer], -80, H + 80, 0, 540, 985, C * 0.5);
      else SHOW.inks.forEach((ink, i) => stripe(ink, TOPS[i], lowOf(i), slantOf(i), place(i).x, place(i).y, C * 0.35));
    }
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, W, (TOPS[0] + 60) * (fresh ? ease(t / 0.16) : 1));

    if (mode === "intro" || mode === "outro") {
      // the rows of words lie on the stripes
      const opening = mode === "intro";
      const rows = opening ? stage.title : stage.scores;
      inks.forEach((ink, i) => {
        const { x, y, words, lean } = place(i);
        const on = opening ? 1 : spring((t - 0.15 - i * 0.22) * 1.5);
        stripe(ink, TOPS[i], lowOf(i), slantOf(i), x, y, C * 0.35, opening ? 0 : (1 - ease((t - i * 0.12) / 0.3)) * lean * -W);
        toy(names[i], x, y, 530 * on * (1 + 0.05 * Math.sin(C * 6 + i)), sway(C, i));
        const [big, small] = rows[i];
        // the opening words slam in, one stripe after the other
        const hit = opening ? ease((t + 0.22 - i * 0.28) / 0.14) : clamp(on);
        const size = opening ? lerp(1.9, 1, hit) * (hit > 0 ? 1 : 0) : on;
        g.save();
        g.globalAlpha = hit;
        write(big, words, y - (small ? 62 : 0), fit(big, 190, 470), i === 1 ? "#ffffff" : SUN, { edge: DARK, size, tilt: lean * 0.04 });
        if (small) write(small, words, y + 88, fit(small, 92, 480), "#ffffff", { edge: DARK, size, tilt: lean * 0.04, wide: 0.26 });
        g.restore();
      });
      const head = opening ? stage.head : stage.title;
      head.forEach((s, i) => write(s, 540, 140 + i * 152, fit(s, i ? 164 : 120, 960), i ? PINK : DARK, { size: opening ? 1 + 0.03 * Math.sin(C * 8) : spring(t * 1.6 + 0.2 - i * 0.12) }));
      if (!opening) card(540, 1755, spring((t - 1) * 1.4) * (1 + 0.03 * Math.sin(C * 9)), DARK, -0.02, () => {
        const px = fit(stage.button, 62, 800);
        g.font = font(px);
        const wide = g.measureText(stage.button).width + 90;
        g.fillStyle = "rgba(30,0,70,.4)";
        g.fillRect(12 - wide / 2, -44, wide, 112);
        g.fillStyle = "#ffffff";
        g.fillRect(-wide / 2, -56, wide, 112);
        write(stage.button, 0, 4, px, PINK);
      });
      return out;
    }

    // ---- the question over its three stripes
    const asking = mode === "ask";
    const last = left < 1.02 && asking;
    const shake = last ? Math.sin(t * 70) * 5 : 0;
    const age = asking ? t : 99;
    stage.q.forEach((s, i) => write(s, 540 + shake, 178 + i * 148, fit(s, i ? 156 : 122, 980), i ? PINK : DARK, { size: spring(age * 1.8 + 0.25 - i * 0.16) }));
    write(stage.round, 540, 62, 50, "#b9a6e6", { size: 1 });
    const swell = asking && left < 3 ? 0.05 * clamp(1 - ((3 - left) % 1) * 4) : 0;
    inks.forEach((ink, i) => {
      const { x, y, words, lean } = place(i);
      const since = age - 0.1 - i * 0.22;
      stripe(ink, TOPS[i], lowOf(i), slantOf(i), x, y, C * 0.25, (1 - ease(since / 0.26)) * lean * -(W + 80));
      toy(names[i], x, y, [530, 530, 530][i] * spring((since - 0.1) * 1.6) * (1 + swell), sway(C, i));
      letter(LETTERS[i], words, y - 72, spring((since - 0.18) * 1.7), ink[1], lean * 0.06);
      write(stage.opts[i], words, y + 78, fit(stage.opts[i], 104, 440), "#ffffff", { edge: DARK, wide: 0.26, size: spring((since - 0.22) * 1.7) });
    });
    if (asking) {
      if (left < 3.05) countdown(540, TOPS[2] + 4, left, spring((3.05 - left) * 3));
      return out;
    }

    // ---- the right stripe bursts over everything
    const win = stage.answer;
    const from = place(win);
    const k = ease(t / 0.34);
    const middle = 985;
    const spot = [lerp(from.x, 540, k), lerp(from.y, middle, k)];
    stripe(inks[win], lerp(TOPS[win], -80, k), lerp(lowOf(win), H + 80, k), slantOf(win), ...spot, C * 0.5);
    g.strokeStyle = "#ffffff";
    for (const wait of [0.08, 0.22]) {
      const r = (t - wait) / 0.55;
      if (r <= 0 || r >= 1) continue;
      g.lineWidth = 60 * (1 - r);
      g.beginPath();
      g.arc(540, middle, 200 + r * 1100, 0, TAU);
      g.stroke();
    }
    confetti(t - 0.16);
    const name = names[win];
    const full = { mercury: 1000, venus: 1080, mars: 1080, banana: 1150, gold: 1080, gallium: 1080 }[name] ?? 1060;
    const melting = name === "gallium" ? ease((t - 0.45) / 1.5) : 0;
    const bounce = Math.abs(Math.sin(C * 4.2)) * 34 * ease((t - 0.6) / 0.4) * (name === "gallium" ? 0 : 1);
    toy(name, spot[0], spot[1] - bounce, lerp(550, full, k) + (spring(t * 1.5) - 1) * 180 * k, { turn: name === "banana" ? Math.sin(C * 2) * 0.45 : name === "gallium" ? 0.35 * Math.sin(C) : C * 1.1, tilt: Math.sin(C * 2.6) * 0.07 * (1 - melting), melting });
    const [word, ...fact] = stage.fact;
    write(word, 540, 290, fit(word, 250, 940), SUN, { edge: DARK, size: lerp(2.2, 1, ease((t - 0.08) / 0.16)) * (t > 0.08 ? 1 : 0) + 0.04 * Math.sin(C * 6), tilt: -0.03 });
    const px = Math.min(...fact.map((s) => fit(s, 84, 840)));
    card(540, 1560, spring((t - 0.5) * 1.5), DARK, -0.03, () => {
      const high = 70 + fact.length * px * 1.22;
      g.fillStyle = DARK;
      g.fillRect(-466, -high / 2 + 16, 960, high);
      g.fillStyle = "#ffffff";
      g.fillRect(-480, -high / 2, 960, high);
      fact.forEach((s, i) => write(s, 0, (i - (fact.length - 1) / 2) * px * 1.22 + 4, px, i === fact.length - 1 ? PINK : DARK));
    });
    return out;
  };
  return { render };
}
