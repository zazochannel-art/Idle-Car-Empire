// Quizzes of scripts/story-video.mjs in loud stripes of color: every stripe holds one answer as a shiny toy,
// and the right one bursts over the whole screen. STORY=punch has three answers, STORY=duel two, and
// STORY=odd hides one different toy in a crowd. STORY=truth asks whether a fact is true, and in STORY=gone
// one toy disappears from a board that has to be remembered. The picture depends only on the clock it is given.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, ease, hash, kit, lerp, spring, TAU } from "./story-kit.js";

/** The size of the picture a toy is drawn on. */
const SIZE = 1000;
/** Where each stripe begins, for two and for three of them; the last one runs to the bottom edge. */
const RAILS = { 2: { tops: [410, 1060], high: 650, size: 670, word: 112 }, 3: { tops: [410, 850, 1290], high: 440, size: 530, word: 104 } };
const TOP = 410;
const LETTERS = ["A", "B", "C"];
const DARK = "#2b0a6b";
const PINK = "#ff2d6b";
const SUN = "#ffd21f";
const PURPLE = ["#7b2ff7", "#5a14d6"];
const TEAL = ["#12c8b4", "#06a08f"];
const AMBER = ["#ffb81a", "#ff9800"];
const ROSE = ["#ff4d8d", "#ec1f68"];
const BLUE = ["#2b8cff", "#0f68e0"];
const GREEN = ["#1fcf6b", "#0fb257"];
/** The toys of each round, the colors of their stripes, and how they lie. */
const SETS = {
  planets: { toys: ["mercury", "venus", "mars"], inks: [PURPLE, TEAL, AMBER] },
  fruit: { toys: ["banana", "strawberry", "raspberry"], inks: [BLUE, AMBER, TEAL] },
  metals: { toys: ["iron", "gold", "gallium"], inks: [AMBER, PURPLE, ROSE] },
  heat: { toys: ["sun", "bolt"], inks: [BLUE, PURPLE] },
  peak: { toys: ["mars", "earth"], inks: [TEAL, ROSE] },
  many: { toys: ["star", "tree"], inks: [PURPLE, AMBER] },
  near: { toys: ["mercury", "venus", "mars"], inks: [AMBER, TEAL, PURPLE] },
  seeds: { toys: ["banana", "strawberry", "raspberry"], inks: [PURPLE, BLUE, AMBER] },
  sunset: { toys: ["earth", "mars", "venus"], inks: [ROSE, BLUE, TEAL] },
  ice: { toys: ["mars", "venus"], inks: [BLUE, AMBER] },
  cube: { toys: ["iron", "gold"], inks: [TEAL, PURPLE] },
  weight: { toys: ["venus", "earth"], inks: [ROSE, BLUE] },
  red: { toys: ["earth", "mars", "venus"], inks: [TEAL, BLUE, PURPLE] },
  rust: { toys: ["iron", "gold"], inks: [AMBER, PURPLE] },
  nearest: { toys: ["sun", "star", "star6"], inks: [BLUE, ROSE, TEAL] },
  bigger: { toys: ["earth", "mars", "mercury"], inks: [AMBER, PURPLE, ROSE] },
  bush: { toys: ["banana", "raspberry", "strawberry"], inks: [PURPLE, TEAL, BLUE] },
  melt: { toys: ["iron", "gold"], inks: [ROSE, TEAL] },
  sol: { toys: ["earth", "mars"], inks: [AMBER, BLUE] },
  year: { toys: ["mercury", "earth", "mars"], inks: [PURPLE, AMBER, TEAL] },
  elder: { toys: ["sun", "earth"], inks: [BLUE, ROSE] },
  kilo: { toys: ["gold", "banana", "star6"], inks: [TEAL, PURPLE, ROSE] },
  bright: { toys: ["venus", "mars", "star"], inks: [PURPLE, TEAL, ROSE] },
  eight: { toys: ["mercury", "earth", "mars"], inks: [BLUE, AMBER, PURPLE] },
  longyear: { toys: ["earth", "mars"], inks: [TEAL, ROSE] },
  twin: { toys: ["venus", "mars", "mercury"], inks: [AMBER, BLUE, TEAL] },
};
/** Crowds of `toy`, `cols` by `rows`, with one other toy (or the same one mirrored) at `at`. */
const CROWDS = {
  easy: { toy: "strawberry", odd: "raspberry", cols: 4, rows: 5, at: 13, size: 1.06, ink: BLUE },
  middle: { toy: "banana", odd: "banana", flip: true, cols: 5, rows: 7, at: 13, size: 1.16, ink: PURPLE },
  hard: { toy: "star", odd: "star6", cols: 6, rows: 8, at: 32, size: 1.1, ink: ROSE },
};
/** Facts about `toy`: the color behind it, and whether the answer is the first one, "true". */
const FACTS = {
  hearts: { toy: "octopus", ink: BLUE },
  memory: { toy: "goldfish", ink: PURPLE },
  rays: { toy: "banana", ink: TEAL },
  sight: { toy: "goldfish", ink: TEAL },
  strike: { toy: "bolt", ink: BLUE },
  white: { toy: "sun", ink: PURPLE },
  colors: { toy: "octopus", ink: TEAL },
  edible: { toy: "gold", ink: PURPLE },
  west: { toy: "venus", ink: BLUE },
  old: { toy: "tree", ink: AMBER },
  god: { toy: "earth", ink: ROSE },
  belly: { toy: "goldfish", ink: BLUE },
};
const VERDICTS = [GREEN, ROSE];
/** Boards to remember, `cols` wide; `gone` disappears, and `after` is the board without it when the rest change places. */
const BOARDS = {
  four: { cols: 2, ink: BLUE, gone: "strawberry", toys: ["sun", "strawberry", "earth", "banana"] },
  six: { cols: 2, ink: PURPLE, gone: "bolt", toys: ["octopus", "star", "mars", "tree", "gold", "bolt"] },
  nine: {
    cols: 3, ink: ROSE, gone: "iron",
    toys: ["banana", "goldfish", "venus", "raspberry", "iron", "star", "earth", "tree", "sun"],
    after: ["star", "tree", "banana", "sun", "venus", "goldfish", "iron", "raspberry", "earth"],
  },
};
/** The toys of a level card. */
const CASTS = {
  warm: { toys: ["earth", "raspberry", "sun"], inks: [TEAL, ROSE, PURPLE] },
  facts: { toys: ["octopus", "gold", "tree"], inks: [PURPLE, AMBER, TEAL] },
  genius: { toys: ["mercury", "gold", "sun"], inks: [ROSE, BLUE, AMBER] },
  final: { toys: ["venus", "goldfish", "star6"], inks: [TEAL, PURPLE, ROSE] },
};
const SHOWS = {
  truth: { intro: { toys: ["octopus", "goldfish", "banana"], inks: [BLUE, PURPLE, TEAL] }, outro: { toys: ["goldfish", "banana", "octopus"], inks: [PURPLE, TEAL, BLUE] } },
  gone: { intro: { toys: ["earth", "strawberry", "star"], inks: [PURPLE, TEAL, ROSE] }, outro: { toys: ["sun", "octopus", "bolt"], inks: [BLUE, AMBER, PURPLE] } },
  punch: { intro: { toys: ["venus", "banana", "gold"], inks: [PURPLE, ROSE, TEAL] }, outro: { toys: ["venus", "banana", "gold"], inks: [PURPLE, ROSE, TEAL] } },
  duel: { intro: { toys: ["sun", "bolt"], inks: [ROSE, PURPLE] }, outro: { toys: ["bolt", "mars", "tree"], inks: [PURPLE, TEAL, AMBER] } },
  bet: { intro: { toys: ["mars", "strawberry", "mercury"], inks: [ROSE, TEAL, PURPLE] }, outro: { toys: ["mars", "strawberry", "mercury"], inks: [BLUE, AMBER, ROSE] } },
  myth: { intro: { toys: ["goldfish", "bolt", "sun"], inks: [TEAL, PURPLE, ROSE] }, outro: { toys: ["sun", "goldfish", "bolt"], inks: [BLUE, TEAL, AMBER] } },
  clash: { intro: { toys: ["gold", "iron"], inks: [PURPLE, TEAL] }, outro: { toys: ["mars", "gold", "earth"], inks: [ROSE, AMBER, BLUE] } },
  marathon: { intro: { toys: ["mars", "octopus", "gold"], inks: [PURPLE, TEAL, ROSE] }, outro: { toys: ["sun", "octopus", "banana"], inks: [BLUE, AMBER, PURPLE] } },
  odd: { intro: { toys: ["strawberry", "star", "banana"], inks: [TEAL, PURPLE, ROSE] }, outro: { toys: ["star6", "raspberry", "banana"], inks: [PURPLE, AMBER, TEAL] } },
};
/** These look thin from the side, so they only sway. */
const FLAT = ["octopus", "goldfish", "iron", "banana", "sun", "bolt", "star", "star6", "tree", "gallium"];

// ---- the toys
function toys(K) {
  const { scene, gloss, mesh, ball, tube, group, picture, eye } = K;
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

  add("earth", [0.3, 0, 0.3], (it) => mesh(it, globe, gloss("#ffffff", {
    map: wrap("#1e8bff", (c, w, h) => {
      for (let i = 0; i < 30; i++) {
        const [x, y] = [((i % 5) / 5 + hash(i) * 0.1) * w, h * (0.2 + hash(i + 31) * 0.58)];
        blot(c, x, y, 50 + hash(i + 2) * 95, 34 + hash(i + 3) * 74, "#3fd05a", w);
      }
      for (const y of [0, h]) blot(c, w / 2, y, w, 92, "#ffffff", w);
    }),
  })));
  /** A yellow that stays yellow in the shade. */
  const bright = (color) => gloss(color, { emissive: color, emissiveIntensity: 0.3, clearcoat: 0.25, envMapIntensity: 0.3, specularIntensity: 0.4 });
  const plate = (shape, depth, color) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 8, curveSegments: 24 });
    g.translate(0, 0, -depth / 2);
    return [g, color];
  };
  const outline = (points) => {
    const s = new THREE.Shape();
    points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return s;
  };
  const rays = (n) => outline(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * TAU + Math.PI / 2;
    const r = i % 2 ? 0.6 : 1.28;
    return [Math.cos(a) * r, Math.sin(a) * r];
  }));
  add("star", [0, 0, 0.08], (it) => mesh(it, ...plate(rays(5), 0.24, bright("#ffd000"))));
  add("star6", [0, 0, 0.08], (it) => mesh(it, ...plate(rays(6), 0.24, bright("#ffd000"))));
  add("bolt", [0, 0, -0.06], (it) => mesh(it, ...plate(outline([[0.35, 1.35], [-0.72, -0.12], [-0.06, -0.12], [-0.4, -1.38], [0.76, 0.28], [0.1, 0.28], [0.72, 1.35]]), 0.3, bright("#ffd400"))));
  add("sun", [0.05, 0, 0], (it) => {
    ball(it, 0.86, 0.86, 0.6, bright("#ffc000"), 0, 0, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const long = i % 2 ? 0.3 : 0.42;
      const ray = mesh(it, new THREE.ConeGeometry(0.17, long, 20), i % 2 ? "#ff9a1f" : "#ff7a1a", Math.cos(a) * (0.95 + long / 2), Math.sin(a) * (0.95 + long / 2), 0);
      ray.rotation.z = a - Math.PI / 2;
    }
  });
  add("tree", [0.1, 0, 0], (it) => {
    tube(it, 0.24, 1, "#9a5a2c", 0, -0.95, 0, 0.17);
    for (const [x, y, z, r] of [[0, 0.62, 0, 0.72], [-0.58, 0.12, 0.1, 0.6], [0.58, 0.12, 0.1, 0.6], [0, 0.1, 0.45, 0.6], [0, 0.1, -0.45, 0.6]]) ball(it, r, r * 0.94, r, "#2fbf4a", x, y, z);
    for (const [x, y, z] of [[-0.42, 0.72, 0.52], [0.36, 0.52, 0.72], [-0.6, 0.12, 0.68], [0.12, -0.02, 1.02], [0.82, 0.12, 0.6], [0.1, 1.08, 0.5]]) ball(it, 0.12, 0.12, 0.12, "#ff3548", x, y, z);
  });

  /** A limb along `points`, `thick(u)` wide. */
  const limb = (it, points, thick, color) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const [long, round] = [70, 20];
    const geometry = new THREE.TubeGeometry(curve, long, 1, round);
    const p = geometry.attributes.position;
    for (let i = 0; i <= long; i++) {
      const c = curve.getPointAt(i / long);
      const r = thick(i / long);
      for (let j = 0; j <= round; j++) {
        const n = i * (round + 1) + j;
        p.setXYZ(n, lerp(c.x, p.getX(n), r), lerp(c.y, p.getY(n), r), lerp(c.z, p.getZ(n), r));
      }
    }
    geometry.computeVertexNormals();
    const end = curve.getPointAt(1);
    ball(it, thick(1), thick(1), thick(1), color, end.x, end.y, end.z);
    return mesh(it, geometry, color);
  };
  add("octopus", [0.06, 0, 0], (it) => {
    const [skin, light] = ["#ff5fa2", "#ffc2dc"];
    const one = group(it, 0, 0.22, 0);
    ball(one, 0.84, 0.86, 0.78, skin, 0, 0.32, 0);
    ball(one, 0.66, 0.5, 0.62, skin, 0, -0.34, 0);
    // four arms in front and four behind, curled up at the ends
    for (const [side, out, low, back] of [[-1, 1.26, -0.92, 0], [-1, 0.62, -1.3, 0.42], [-1, 1.06, -0.4, -0.35], [-1, 0.95, -1.28, -0.2]]) for (const s of [side, -side]) {
      const z = back;
      limb(one, [[s * 0.26, -0.4, z * 0.8], [s * out * 0.6, low * 0.82 - 0.06, z + 0.16], [s * out * 0.98, low, z + 0.16], [s * (out + 0.2), low + 0.26, z + 0.1], [s * (out + 0.02), low + 0.4, z + 0.1], [s * (out - 0.1), low + 0.25, z + 0.12]], (u) => lerp(0.25, 0.075, u ** 0.8), skin);
      for (let i = 0; i < 3; i++) ball(one, 0.07 - i * 0.012, 0.07 - i * 0.012, 0.04, light, s * out * (0.58 + i * 0.17), low * (0.84 + i * 0.07), z + 0.37 - i * 0.03);
    }
    for (const s of [-1, 1]) {
      eye(one, 0.25, s * 0.3, 0.22, 0.7, "#3a1a6b");
      ball(one, 0.13, 0.08, 0.05, "#ff2f7d", s * 0.5, -0.12, 0.6);
    }
    const smile = limb(one, [[-0.17, -0.1, 0.71], [0, -0.2, 0.73], [0.17, -0.1, 0.71]], () => 0.035, "#7a1148");
    smile.castShadow = false;
    for (const [x, y, r] of [[-0.42, 0.86, 0.11], [0.1, 1.04, 0.09], [0.46, 0.78, 0.13]]) ball(one, r, r, 0.05, light, x, y, 0.42 - (y - 0.78) * 0.9);
  });
  add("goldfish", [0.05, 0, 0.06], (it) => {
    const [gold, fin] = ["#ff8a12", "#ffb62e"];
    const one = group(it, 0.04, 0, 0);
    one.scale.setScalar(0.92);
    ball(one, 0.98, 0.76, 0.5, gold, -0.2, 0, 0);
    const fan = (points, x, y, z, turn = 0) => {
      const shape = new THREE.Shape();
      const [first, ...rest] = points;
      shape.moveTo(...first);
      for (const p of rest) {
        if (p.length === 2) shape.lineTo(...p);
        else shape.quadraticCurveTo(...p);
      }
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 6, curveSegments: 24 });
      geometry.translate(0, 0, -0.025);
      const m = mesh(one, geometry, fin, x, y, z);
      m.rotation.y = turn;
      return m;
    };
    // the tail, the back and the belly
    fan([[0, 0.14], [0.35, 0.75, 0.92, 0.82], [0.6, 0.36, 0.62, 0], [0.6, -0.36, 0.92, -0.82], [0.35, -0.75, 0, -0.14]], 0.6, 0, 0);
    fan([[-0.5, 0], [-0.2, 0.62, 0.5, 0.5], [0.3, 0.2, 0.42, -0.12]], -0.14, 0.64, 0);
    fan([[-0.2, 0], [0, -0.5, 0.42, -0.46], [0.26, -0.2, 0.3, 0.08]], -0.06, -0.66, 0);
    fan([[0, 0.16], [0.3, 0.2, 0.52, -0.06], [0.3, -0.34, 0, -0.14]], -0.12, -0.2, 0.5, -0.35);
    for (const [x, y] of [[-0.02, 0.26], [0.28, 0.2], [0.1, 0.04], [0.4, 0], [0.28, -0.2], [0.02, 0.46]]) {
      const z = 0.5 * Math.sqrt(Math.max(0, 1 - ((x + 0.2) / 0.98) ** 2 - (y / 0.76) ** 2));
      ball(one, 0.1, 0.12, 0.03, fin, x, y, z).rotation.y = (x + 0.2) * 0.5;
    }
    eye(one, 0.21, -0.68, 0.2, 0.34, "#2a3a8a").rotation.y = -0.35;
    limb(one, [[-1.1, -0.17, 0.2], [-0.98, -0.27, 0.27], [-0.82, -0.25, 0.36]], () => 0.035, "#a8400a");
    for (const [x, y, r] of [[-1.32, 0.42, 0.1], [-1.22, 0.74, 0.14]]) ball(one, r, r, r, gloss("#ffffff", { emissive: "#bfe9ff", emissiveIntensity: 0.4 }), x, y, 0);
  });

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
  const toy = (name, x, y, size, { turn = 0, tilt = 0, melting = 0, flip = false } = {}) => {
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
    if (flip) g.scale(-1, 1);
    g.drawImage(renderer.domElement, -size / 2, -size / 2, size, size);
    g.restore();
  };
  const stamps = {};
  /** The same toy as a small picture, for a crowd. */
  const stamp = (name, flip) => {
    const key = name + (flip ? "-" : "");
    if (!stamps[key]) {
      for (const [n, { root, it }] of Object.entries(all)) {
        root.visible = n === name;
        it.rotation.y = 0;
      }
      renderer.render(scene, camera);
      const c = Object.assign(document.createElement("canvas"), { width: 840, height: 840 });
      const s = c.getContext("2d");
      s.scale(2, 2);
      s.imageSmoothingQuality = "high";
      s.shadowColor = "rgba(30,0,70,.35)";
      s.shadowOffsetX = 24;
      s.shadowOffsetY = 30;
      s.translate(210, 210);
      if (flip) s.scale(-1, 1);
      s.drawImage(renderer.domElement, -200, -200, 400, 400);
      stamps[key] = c;
    }
    return stamps[key];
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
  const countdown = (x, y, left, size, wait = 3) => {
    const n = clamp(Math.ceil(left), 1, wait);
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
      g.arc(0, 0, 88, -Math.PI / 2, -Math.PI / 2 + (TAU * clamp(left, 0.001, wait)) / wait);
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
  const place = (i, n = 3) => ({ x: i % 2 ? 790 : 285, y: RAILS[n].tops[i] + RAILS[n].high / 2 - (n === 2 && i ? 40 : 0), words: i % 2 ? 300 : 745, lean: i % 2 ? -1 : 1 });
  const sway = (C, i) => ({ turn: Math.sin(C * 1.7 + i * 2) * 0.5, tilt: Math.sin(C * 2.3 + i) * 0.06 });
  const slantOf = (i) => (i % 2 ? 46 : -46);
  const lowOf = (i, n = 3) => (i < n - 1 ? RAILS[n].tops[i + 1] + 60 : H + 60);
  /** The colors that fill the screen when a card ends. */
  const inkOf = (stage) => CROWDS[stage.set]?.ink ?? BOARDS[stage.set]?.ink ?? (FACTS[stage.set] ? VERDICTS[stage.answer] : SETS[stage.set].inks[stage.answer]);
  /** A tick or a cross. */
  const sign = (right, x, y, size) => card(x, y, size, "#ffffff", 0, () => {
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const [color, wide] of [[DARK, 96], ["#ffffff", 54]]) {
      g.strokeStyle = color;
      g.lineWidth = wide;
      g.beginPath();
      for (const line of right ? [[[-92, 6], [-26, 74], [98, -72]]] : [[[-74, -74], [74, 74]], [[74, -74], [-74, 74]]]) line.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
      g.stroke();
    }
  });
  /** Where the fact's toy ends and the two answers begin. */
  const SPLIT = 1230;
  /** One of the two answers; `k` goes from its half of the screen to all of it. */
  const verdict = (i, k, C, rise = 0) => {
    const edge = [lerp(540, i ? -60 : W + 60, k), lerp(SPLIT, -80, k)];
    g.save();
    g.beginPath();
    g.rect(i ? edge[0] : -60, edge[1] + rise, i ? W + 60 - edge[0] : edge[0] + 60, H + 200);
    g.clip();
    g.fillStyle = VERDICTS[i][0];
    g.fillRect(-60, -200, W + 120, H + 400);
    burst(lerp(i ? 810 : 270, 540, k), lerp(1480, 985, k), VERDICTS[i][1], C * (k ? 0.5 : 0.25));
    g.restore();
  };
  /** The place of toy number `i` on a board. */
  const spotOf = (board, i) => {
    const rows = Math.ceil(board.toys.length / board.cols);
    const step = Math.min(1000 / board.cols, 1290 / rows);
    return { x: 540 + ((i % board.cols) - (board.cols - 1) / 2) * step, y: 1068 + (Math.floor(i / board.cols) - (rows - 1) / 2) * step, step };
  };
  /** The time runs out along a bar; `rest` is the share that is left. */
  const bar = (rest, size, hot) => card(540, 1800, size, DARK, 0, () => {
    g.fillStyle = DARK;
    g.beginPath();
    g.roundRect(-400, -30, 800, 60, 30);
    g.fill();
    g.fillStyle = hot ? "#ffffff" : SUN;
    g.beginPath();
    g.roundRect(-388, -18, Math.max(36, 776 * clamp(rest)), 36, 18);
    g.fill();
  });
  const versus = (y, size, C) => card(540, y, size * (1 + 0.05 * Math.sin(C * 7)), DARK, -0.08, () => {
    g.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const r = i % 2 ? 112 : 142;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = DARK;
    g.fill();
    write("VS", 0, 6, 118, SUN);
  });
  /** Where toy number `i` of a crowd stands, and how wide its square is. */
  const seat = (crowd, i) => {
    const step = Math.min(960 / crowd.cols, 1180 / crowd.rows);
    const [col, row] = [i % crowd.cols, Math.floor(i / crowd.cols)];
    return { x: 520 + (col - (crowd.cols - 1) / 2) * step, y: 1060 + (row - (crowd.rows - 1) / 2) * step, step, wave: col + row };
  };

  const render = ({ stage, local: t, clock: C }) => {
    const entry = timeline.find((s) => s.world === stage);
    const { mode } = stage;
    const left = entry.seconds - t;
    const crowd = CROWDS[stage.set];
    const fact3 = FACTS[stage.set];
    const board = BOARDS[stage.set];
    const show = SHOWS[stage.kind];
    const { toys: names, inks } = SETS[stage.set] ?? CASTS[stage.cast] ?? show[mode] ?? { toys: [], inks: [] };
    const n = inks.length;
    const { tops, size: wide, word: tall } = RAILS[n] ?? {};
    g.clearRect(0, 0, W, H);
    // a new card falls over the colors of the one before
    const before = timeline[timeline.indexOf(entry) - 1]?.world;
    const fresh = mode === "look" || (mode === "ask" && !board) || mode === "outro";
    if (fresh && t < 1.2) {
      if (before.set) stripe(inkOf(before), -80, H + 80, 0, 540, 985, C * 0.5);
      else {
        const old = (CASTS[before.cast] ?? show.intro).inks;
        old.forEach((ink, i) => stripe(ink, RAILS[old.length].tops[i], lowOf(i, old.length), slantOf(i), place(i, old.length).x, place(i, old.length).y, C * 0.35));
      }
    }
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, W, (TOP + 60) * (fresh ? ease(t / 0.16) : 1));

    if (mode === "intro" || mode === "outro") {
      // the rows of words lie on the stripes
      const opening = mode === "intro";
      const rows = opening ? stage.title : stage.scores;
      inks.forEach((ink, i) => {
        const { x, y, words, lean } = place(i, n);
        const on = opening ? 1 : spring((t - 0.15 - i * 0.22) * 1.5);
        stripe(ink, tops[i], lowOf(i, n), slantOf(i), x, y, C * 0.35, opening ? 0 : (1 - ease((t - i * 0.12) / 0.3)) * lean * -W);
        toy(names[i], x, y, wide * on * (1 + 0.05 * Math.sin(C * 6 + i)), sway(C, i));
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
      if (opening && n === 2) versus(tops[1] + 4, 1, C);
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

    if (board && mode !== "reveal") {
      // ---- a board to remember, then the same one without a toy
      const asks = mode === "ask";
      const swap = asks ? clamp(t / 0.6) : 1;
      const header = (lines, size) => lines.forEach((s, i) => write(s, 540, 178 + i * 148, fit(s, i ? 156 : 122, 980), i ? PINK : DARK, { size: size(i) }));
      write(stage.round, 540, 62, 50, "#b9a6e6");
      header(asks && swap < 0.5 ? before.q : stage.q, (i) => (asks ? (swap < 0.5 ? 1 : spring((t - 0.3) * 1.8 + 0.2 - i * 0.16)) : spring(t * 1.8 + 0.25 - i * 0.16)));
      stripe(board.ink, asks ? TOP : lerp(H + 60, TOP, ease(t / 0.24)), H + 80, -46, 540, 1060, C * 0.25);
      const after = asks && swap >= 0.5;
      const order = after ? (board.after ?? board.toys) : board.toys;
      order.forEach((name, i) => {
        const { x, y, step } = spotOf(board, i);
        const wave = (i % board.cols) + Math.floor(i / board.cols);
        g.save();
        g.translate(x, y);
        if (after && name === board.gone) {
          // the empty place
          g.setLineDash([step * 0.13, step * 0.09]);
          g.lineCap = "round";
          g.lineWidth = 12;
          g.strokeStyle = "rgba(255,255,255,.85)";
          g.beginPath();
          g.arc(0, 0, step * 0.37, C * 0.5, C * 0.5 + TAU);
          g.stroke();
          write("?", 0, 8, step * 0.5 * (1 + 0.07 * Math.sin(C * 8)), SUN, { edge: DARK });
        } else {
          const size = step * 1.04 * (asks ? 1 : spring((t - 0.16 - wave * 0.07) * 1.8));
          g.rotate(Math.sin(C * 2.6 + wave * 0.9) * 0.06);
          if (size > 1) g.drawImage(stamp(name), -size / 2, -size / 2, size, size);
        }
        g.restore();
      });
      if (asks && swap < 1) {
        // a curtain of two colors hides the change
        const x = lerp(-1500, 1500, swap);
        for (const [color, shift] of [[SUN, -150], ["#ffffff", 0], [DARK, 150]]) {
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(x + shift - 420, -20);
          g.lineTo(x + shift + 1320, -20);
          g.lineTo(x + shift + 1500, H + 20);
          g.lineTo(x + shift - 240, H + 20);
          g.fill();
        }
      }
      if (asks) {
        const on = spring((stage.wait + 0.05 - left) * 3);
        bar(left / stage.wait, on, left < 1);
        countdown(165, 1800, left, on * 0.8, stage.wait);
      } else bar(left / entry.seconds, spring((t - 0.5) * 2), left < 1);
      return out;
    }

    // ---- the question over its three stripes
    const asking = mode === "ask";
    const last = left < 1.02 && asking;
    const shake = last ? Math.sin(t * 70) * 5 : 0;
    const age = asking ? t : 99;
    stage.q.forEach((s, i) => write(s, 540 + shake, 178 + i * 148, fit(s, i ? 156 : 122, 980), i ? PINK : DARK, { size: spring(age * 1.8 + 0.25 - i * 0.16) }));
    write(stage.round, 540, 62, 50, "#b9a6e6", { size: 1 });
    if (crowd && asking) {
      const { ink, cols, rows } = crowd;
      const over = t / 0.24;
      stripe(ink, lerp(H + 60, TOP, ease(over)), H + 80, -46, 540, 1060, C * 0.25);
      for (let i = 0; i < cols * rows; i++) {
        const { x, y, step, wave } = seat(crowd, i);
        const size = step * crowd.size * spring((t - 0.18 - wave * 0.03) * 1.8);
        if (size <= 1) continue;
        g.save();
        g.translate(x, y);
        g.rotate(Math.sin(C * 3 + wave * 0.8) * 0.07);
        g.drawImage(i === crowd.at ? stamp(crowd.odd, crowd.flip) : stamp(crowd.toy), -size / 2, -size / 2, size, size);
        g.restore();
      }
      // the time runs out along a bar
      const on = spring((stage.wait + 0.05 - left) * 3);
      if (on > 0) {
        card(540, 1755, on, DARK, 0, () => {
          g.fillStyle = DARK;
          g.beginPath();
          g.roundRect(-400, -34, 800, 68, 34);
          g.fill();
          g.fillStyle = left < 2 ? "#ffffff" : SUN;
          g.beginPath();
          g.roundRect(-386, -20, Math.max(40, 772 * clamp(left / stage.wait)), 40, 20);
          g.fill();
        });
        countdown(165, 1755, left, on * 0.92, stage.wait);
      }
      return out;
    }
    if (fact3 && asking) {
      // ---- true or false: the toy, and the two answers below it
      const beat = left < 3 ? 0.05 * clamp(1 - ((3 - left) % 1) * 4) : 0;
      stripe(fact3.ink, TOP, SPLIT + 80, -46, 540, 820, C * 0.25, (1 - ease((t - 0.08) / 0.26)) * -(W + 80));
      toy(fact3.toy, 540, 830 + Math.sin(C * 3) * 12, 900 * spring((t - 0.2) * 1.6) * (1 + beat), sway(C, 0));
      for (const i of [0, 1]) {
        const since = t - 0.35 - i * 0.16;
        verdict(i, 0, C, (1 - ease(since / 0.24)) * 800);
        const size = spring((since - 0.12) * 1.7) * (1 + beat);
        const x = i ? 800 : 280;
        sign(!i, x, 1452, size * 1.05);
        write(stage.opts[i], x, 1655, fit(stage.opts[i], 118, 400), "#ffffff", { edge: DARK, size, wide: 0.26 });
      }
      g.fillStyle = "#ffffff";
      g.fillRect(0, SPLIT - 9, W * ease((t - 0.4) / 0.3), 18);
      g.fillRect(531, SPLIT, 18, (H - SPLIT) * ease((t - 0.55) / 0.3));
      const on = (3.05 - left) * 3;
      if (on > 0) countdown(540, SPLIT, left, spring(on) * 1.3);
      return out;
    }
    const swell = asking && left < 3 ? 0.05 * clamp(1 - ((3 - left) % 1) * 4) : 0;
    inks.forEach((ink, i) => {
      const { x, y, words, lean } = place(i, n);
      const since = age - 0.1 - i * 0.22;
      stripe(ink, tops[i], lowOf(i, n), slantOf(i), x, y, C * 0.25, (1 - ease(since / 0.26)) * lean * -(W + 80));
      toy(names[i], x, y, wide * spring((since - 0.1) * 1.6) * (1 + swell), sway(C, i));
      const lines = stage.opts[i].split("\n");
      const px = Math.min(...lines.map((s) => fit(s, tall, 450)));
      letter(LETTERS[i], words, y - 72 - (n === 2 ? 30 : 0), spring((since - 0.18) * 1.7), ink[1], lean * 0.06);
      lines.forEach((s, r) => write(s, words, y + (n === 2 ? 72 : 78) + r * px * 1.16, px, "#ffffff", { edge: DARK, wide: 0.26, size: spring((since - 0.22) * 1.7) }));
    });
    if (asking) {
      const on = (3.05 - left) * 3;
      if (n === 2) versus(tops[1] + 4, spring((t - 0.6) * 1.6) * (1 - ease(on)), C);
      if (on > 0) countdown(540, tops[n - 1] + 4, left, spring(on) * (n === 2 ? 1.35 : 1));
      return out;
    }

    // ---- the right stripe bursts over everything
    const win = stage.answer;
    const from = crowd ? seat(crowd, crowd.at) : board ? spotOf(board, (board.after ?? board.toys).indexOf(board.gone)) : fact3 ? { x: 540, y: 830 } : place(win, n);
    // in a crowd the odd one is pointed out first
    const held = crowd ? 0.95 : 0;
    const k = ease((t - held) / 0.34);
    const middle = 985;
    const spot = [lerp(from.x, 540, k), lerp(from.y, middle, k)];
    if (crowd) {
      stripe(crowd.ink, lerp(TOP, -80, ease(t / 0.2)), H + 80, -46, ...spot, C * 0.5);
      for (let i = 0; i < crowd.cols * crowd.rows; i++) {
        if (i === crowd.at) continue;
        const { x, y, step, wave } = seat(crowd, i);
        const size = step * crowd.size * (1 - 0.3 * ease(t / 0.25)) * (1 - ease((t - held + 0.1) / 0.25));
        if (size <= 1) continue;
        g.save();
        g.globalAlpha = 1 - 0.65 * ease(t / 0.25);
        g.translate(x, y);
        g.rotate(Math.sin(C * 3 + wave * 0.8) * 0.07);
        g.drawImage(stamp(crowd.toy), -size / 2, -size / 2, size, size);
        g.restore();
      }
      if (k < 1) {
        g.lineWidth = 18;
        g.strokeStyle = SUN;
        g.globalAlpha = 1 - k;
        g.beginPath();
        g.arc(from.x, from.y, from.step * (0.78 + 0.07 * Math.sin(t * 16)) + 500 * (1 - ease(t / 0.22)), 0, TAU);
        g.stroke();
        g.globalAlpha = 1;
      }
    } else if (board) {
      stripe(board.ink, lerp(TOP, -80, ease(t / 0.2)), H + 80, -46, ...spot, C * 0.5);
      (board.after ?? board.toys).forEach((name, i) => {
        const { x, y, step } = spotOf(board, i);
        const size = step * 1.04 * (1 - ease((t - i * 0.015) / 0.26));
        if (name !== board.gone && size > 1) g.drawImage(stamp(name), x - size / 2, y - size / 2, size, size);
      });
    } else if (fact3) {
      stripe(fact3.ink, lerp(TOP, -80, ease(t / 0.2)), H + 80, -46, ...spot, C * 0.5);
      if (k < 0.99) verdict(1 - win, 0, C);
      verdict(win, k, C);
    } else stripe(inks[win], lerp(tops[win], -80, k), lerp(lowOf(win, n), H + 80, k), slantOf(win), ...spot, C * 0.5);
    g.strokeStyle = "#ffffff";
    for (const wait of [0.08, 0.22]) {
      const r = (t - held - wait) / 0.55;
      if (r <= 0 || r >= 1) continue;
      g.lineWidth = 60 * (1 - r);
      g.beginPath();
      g.arc(540, middle, 200 + r * 1100, 0, TAU);
      g.stroke();
    }
    confetti(t - held - 0.16);
    const name = crowd?.odd ?? board?.gone ?? fact3?.toy ?? names[win];
    const full = { mercury: 1000, venus: 1080, mars: 1080, banana: 1150, gold: 1080, gallium: 1080, goldfish: 1000 }[name] ?? 1060;
    const melting = name === "gallium" ? ease((t - 0.45) / 1.5) : 0;
    const bounce = Math.abs(Math.sin(C * 4.2)) * 34 * ease((t - held - 0.6) / 0.4) * (name === "gallium" ? 0 : 1);
    toy(name, spot[0], spot[1] - bounce, lerp(crowd ? from.step * crowd.size * 1.15 : board ? from.step * 0.5 : fact3 ? 900 : wide, full, k) + (spring((t - held) * 1.5) - 1) * 180 * k, { flip: crowd?.flip, turn: name === "gallium" ? 0.35 * Math.sin(C) : FLAT.includes(name) ? Math.sin(C * 2) * 0.45 * k : C * 1.1, tilt: Math.sin(C * 2.6) * 0.07 * (1 - melting), melting });
    if (fact3) sign(!win, 872, 1270, spring((t - 0.45) * 1.5) * 1.15);
    const [word, ...fact] = stage.fact;
    write(word, 540, 290, fit(word, 250, 940), SUN, { edge: DARK, size: lerp(2.2, 1, ease((t - 0.08) / 0.16)) * (t > 0.08 ? 1 : 0) + 0.04 * Math.sin(C * 6), tilt: -0.03 });
    const px = Math.min(...fact.map((s) => fit(s, 84, 840)));
    card(540, 1560, spring((t - held - 0.5) * 1.5), DARK, -0.03, () => {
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
