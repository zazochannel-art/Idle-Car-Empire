// What makes the people of Finn's stories look real (story-cast.js, story-nova.js): stone, wood, skin, shell
// and cloth with their own relief, living eyes with lids, mouths that open, hair, puffy clouds, and a camera
// with a lens. Everything is computed, there are no picture files.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, hash, lerp, TAU } from "./story-kit.js";

const NOISE = `
uniform float uScale; uniform float uBump; uniform float uPlank; uniform float uClock; uniform vec3 uOther; uniform vec3 uStretch;
varying vec3 vReal;
float foot;
float lot(ivec3 c){ uvec3 v = uvec3(c) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; return float(v.x >> 8u) / 16777215.0; }
float grain(vec3 p){ ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(lot(i), lot(i + ivec3(1,0,0)), f.x), mix(lot(i + ivec3(0,1,0)), lot(i + ivec3(1,1,0)), f.x), f.y),
    mix(mix(lot(i + ivec3(0,0,1)), lot(i + ivec3(1,0,1)), f.x), mix(lot(i + ivec3(0,1,1)), lot(i + ivec3(1,1,1)), f.x), f.y), f.z); }
// a layer of noise that fades before it is finer than a pixel
float layer(vec3 p, float f){ return (grain(p * f + f * 3.7) - 0.5) * clamp(1.6 - foot * f * 1.6, 0.0, 1.0); }
float rough4(vec3 p, float f){ return layer(p, f) + layer(p, f * 2.1) * 0.5 + layer(p, f * 4.3) * 0.25 + layer(p, f * 8.9) * 0.125; }
// distance to the nearest of many scattered points, and that point's own number
vec2 cells(vec3 p){ ivec3 c = ivec3(floor(p)); vec3 f = fract(p); vec2 best = vec2(9.0, 0.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { ivec3 o = ivec3(x, y, z); ivec3 k = c + o;
    vec3 at = vec3(o) + 0.15 + 0.7 * vec3(lot(k), lot(k + 71), lot(k + 173)) - f; float d = dot(at, at); if (d < best.x) best = vec2(d, lot(k + 311)); }
  return vec2(sqrt(best.x), best.y); }
`;
/** Per material: the height of its surface, and what happens to its color (c) and roughness (r). */
const KINDS = {
  stone: ["return rough4(p, 1.6) + rough4(p, 7.0) * 0.35;", "float n = rough4(p, 1.3); float m = rough4(p + 9.0, 3.4); c *= 1.0 + n * 1.1; c = mix(c, uOther, smoothstep(0.08, 0.34, m) * 0.75); r = clamp(r + n * 0.3, 0.3, 1.0);"],
  // painted masonry that has seen many storms
  plaster: [
    "float a = atan(p.x, p.z) / 6.28318; float row = p.y / 0.235; float s = a * 26.0 + mod(floor(row), 2.0) * 0.5; vec2 e = abs(fract(vec2(s, row)) - 0.5); float gap = max(smoothstep(0.43, 0.5, e.x), smoothstep(0.4, 0.5, e.y)); return rough4(p, 5.0) * 0.5 + rough4(p, 22.0) * 0.3 - gap * 0.55 * uPlank + (lot(ivec3(floor(s), floor(row), 3)) - 0.5) * 0.35 * uPlank * (1.0 - gap);",
    "float a = atan(p.x, p.z); float drip = layer(vec3(a * 9.0, p.y * 0.55, 2.0), 1.6) + layer(vec3(a * 26.0, p.y * 0.8, 5.0), 1.7) * 0.7; float n = rough4(p, 2.2); c *= 1.0 + n * 0.3 - max(0.0, drip) * 0.42 * uPlank; float row = p.y / 0.235; float s = a / 6.28318 * 26.0 + mod(floor(row), 2.0) * 0.5; vec2 e = abs(fract(vec2(s, row)) - 0.5); c *= 1.0 - uPlank * 0.2 * max(smoothstep(0.43, 0.5, e.x), smoothstep(0.4, 0.5, e.y)); float chip = smoothstep(0.3, 0.36, rough4(p + 4.0, 2.7) + rough4(p, 14.0) * 0.35) * uPlank; c = mix(c, uOther, chip); r = clamp(r + n * 0.25 + chip * 0.3, 0.2, 1.0);",
  ],
  wood: [
    "float row = p.y / 0.2; float gap = smoothstep(0.42, 0.5, abs(fract(row) - 0.5)) * uPlank; vec3 q = p * uStretch; return rough4(q, 5.0) * 0.6 + layer(q, 34.0) * 0.5 - gap * 1.3;",
    "float row = p.y / 0.2; vec3 q = p * uStretch; float own = lot(ivec3(int(floor(row)), 5, 1)) - 0.5; float ring = sin((layer(q, 2.4) * 5.0 + q.y * 3.0 + q.x * 2.0) * 6.0); c *= 1.0 + ring * 0.09 + rough4(q, 7.0) * 0.75 + own * 0.3 * uPlank; c = mix(c, uOther, smoothstep(0.4, 0.5, abs(fract(row) - 0.5)) * 0.75 * uPlank); r = clamp(r + rough4(q, 6.0) * 0.5, 0.2, 1.0);",
  ],
  metal: ["return rough4(p, 9.0) * 0.5 + rough4(p, 2.0) * 0.4;", "float n = rough4(p, 3.1) + rough4(p, 13.0) * 0.4; float rust = smoothstep(0.2, 0.42, n); c = mix(c * (1.0 + n * 0.35), uOther, rust * 0.8); r = mix(r, 0.9, rust);"],
  cloth: ["return (sin(p.x * 330.0) * sin(p.y * 330.0)) * 0.05 * clamp(1.5 - foot * 200.0, 0.0, 1.0) + rough4(p * vec3(1.0, 0.5, 1.0), 2.4) * 1.1;", "c *= 1.0 + rough4(p, 3.0) * 0.35;"],
  shell: [
    "vec2 k = cells(p * 13.0); float fine = clamp(1.6 - foot * 13.0, 0.0, 1.0); return rough4(p, 3.0) * 0.5 + (0.5 - k.x) * 0.5 * fine + rough4(p, 30.0) * 0.2;",
    "float n = rough4(p, 2.6); vec2 k = cells(p * 8.0); c = mix(c, uOther, smoothstep(0.05, 0.4, n + 0.12) * 0.7); c = mix(c, vec3(1.0, 0.78, 0.5), smoothstep(0.3, 0.12, k.x) * step(0.6, k.y) * 0.5); r = clamp(r + n * 0.35, 0.12, 1.0);",
  ],
  // dark above and pale below, with folds under the chin
  whale: [
    "float low = smoothstep(-0.75, -1.15, p.y); float fold = abs(sin(p.x * 5.2 + sin(p.z * 0.5) * 0.25)); return rough4(p, 1.1) * 0.35 + rough4(p, 9.0) * 0.14 - low * pow(1.0 - fold, 3.0) * 1.1;",
    "float n = rough4(p, 0.8); float low = smoothstep(-0.55, -0.95, p.y + n * 0.5); vec2 k = cells(p * 2.1); float scar = smoothstep(0.03, 0.0, abs(layer(p * vec3(1.0, 2.6, 0.5), 1.1))) * smoothstep(0.05, 0.3, layer(p, 0.6)); c *= 1.0 + n * 0.8; c = mix(c, vec3(0.62, 0.72, 0.8), smoothstep(0.2, 0.07, k.x) * step(0.45, k.y) * 0.5); c = mix(c, vec3(0.7, 0.78, 0.85), scar * 0.35); float fold = abs(sin(p.x * 5.2 + sin(p.z * 0.5) * 0.25)); c = mix(c, uOther * (1.0 - 0.45 * pow(1.0 - fold, 3.0)), low); r = clamp(r + n * 0.35, 0.1, 1.0);",
  ],
  star: ["return rough4(p, 5.0) * 0.4 + (0.5 - cells(p * 21.0).x) * 0.28 * clamp(1.6 - foot * 21.0, 0.0, 1.0);", "float n = rough4(p, 4.0); float tip = smoothstep(0.35, 0.95, length(p.xy)); c = mix(c, uOther, clamp(tip * 0.75 + n * 0.9, 0.0, 1.0)); vec2 k = cells(p * 11.0); c = mix(c, uOther * 0.8, smoothstep(0.22, 0.1, k.x) * step(0.72, k.y) * 0.55); r = clamp(r + n * 0.4, 0.15, 1.0);"],
  vapor: ["return rough4(p, 1.1);", "c *= 1.0 + rough4(p, 1.0) * 0.16;"],
  // craters, big and small, but a calm face
  moon: [
    "float h = rough4(p, 0.6) * 0.6 + rough4(p, 3.0) * 0.25; float calm = mix(0.25, 1.0, smoothstep(3.6, 7.0, length(p.xy - vec2(0.0, -0.4)))); for (int i = 0; i < 3; i++) { float f = i == 0 ? 0.3 : i == 1 ? 0.75 : 1.9; vec2 k = cells(p * f + float(i) * 5.0); float s = 0.22 + k.y * 0.22; float d = k.x / s; h += (smoothstep(1.35, 1.0, d) * smoothstep(0.75, 1.0, d) * 0.45 - smoothstep(0.95, 0.5, d) * 0.7) / f * 0.5 * calm; } return h;",
    "float n = rough4(p + 3.0, 0.22); float sea = smoothstep(0.02, 0.22, n); c = mix(c, uOther, sea * 0.62); c *= 1.0 + rough4(p, 1.7) * 0.45; for (int i = 0; i < 2; i++) { vec2 k = cells(p * (i == 0 ? 0.3 : 0.75) + float(i) * 5.0); float d = k.x / (0.22 + k.y * 0.22); float calm = smoothstep(3.6, 7.0, length(p.xy - vec2(0.0, -0.4))); c *= 1.0 + (smoothstep(1.4, 1.0, d) * smoothstep(0.75, 1.0, d) * 0.22 - smoothstep(0.95, 0.5, d) * 0.16) * calm; }",
  ],
  chitin: ["return sin(p.y * 70.0) * 0.35 + rough4(p, 40.0) * 0.5;", "c *= 1.0 + rough4(p, 14.0) * 0.8; c = mix(c, uOther, smoothstep(0.1, 0.4, rough4(p, 9.0)) * 0.5);"],
  leather: ["vec2 k = cells(p * 24.0); return rough4(p, 6.0) * 0.6 + (k.x - 0.5) * 0.25 * clamp(1.6 - foot * 24.0, 0.0, 1.0);", "c *= 1.0 + rough4(p, 5.0) * 0.35;"],
  // black marble with bright veins
  marble: ["return rough4(p, 2.0) * 0.1;", "float w = rough4(p, 1.1); float v = abs(rough4(p + w * 0.9, 1.3)); float u = abs(rough4(p * 1.3 + 7.0 + w, 2.4)); c *= 1.0 + w * 0.8; c = mix(c, uOther, smoothstep(0.035, 0.0, v) * 0.75 + smoothstep(0.02, 0.0, u) * 0.35);"],
  ingot: ["return rough4(p, 2.2) * 0.6 + rough4(p, 12.0) * 0.1;", "float n = rough4(p, 3.0); c *= 1.0 + n * 0.14; r = clamp(r + n * 0.14, 0.05, 1.0);"],
  // thick clouds, drawn out by the wind
  venus: ["return rough4(p * vec3(1.0, 2.2, 1.0), 1.4) * 0.5;", "vec3 q = p * vec3(1.0, 2.5, 1.0); q += vec3(rough4(p, 1.1), rough4(p + 5.0, 1.3) * 0.8, rough4(p + 9.0, 1.2)) * 1.5; float w = rough4(q, 1.25); float f = rough4(q * 1.2 + 3.0, 4.0); c = mix(c, uOther, smoothstep(-0.22, 0.42, w + f * 0.4)); c *= 1.0 + f * 0.4; c = mix(c, vec3(1.0, 0.93, 0.78), smoothstep(0.12, 0.45, -w) * 0.7);"],
  mars: [
    "float h = rough4(p, 1.7) * 0.8 + rough4(p, 8.0) * 0.4; for (int i = 0; i < 2; i++) { float f = i == 0 ? 3.1 : 7.3; vec2 k = cells(p * f + float(i) * 5.0); float s = 0.16 + k.y * 0.2; float d = k.x / s; h += (smoothstep(1.35, 1.0, d) * smoothstep(0.75, 1.0, d) * 0.4 - smoothstep(0.95, 0.5, d) * 0.6) / f; } return h;",
    "float n = rough4(p, 0.95) + rough4(p, 3.6) * 0.3; c *= 1.0 + rough4(p, 5.0) * 0.5; c = mix(c, uOther, smoothstep(0.03, 0.3, n)); c = mix(c, vec3(0.86, 0.6, 0.4), smoothstep(0.1, 0.42, -n) * 0.6); float ice = smoothstep(0.86, 0.91, abs(p.y) + rough4(p, 4.0) * 0.1); c = mix(c, vec3(0.95, 0.95, 0.97), ice);",
  ],
  // a strawberry: a shallow dimple and a seed in every cell
  berry: [
    "vec2 k = cells(p * vec3(6.6, 4.9, 6.6)); return rough4(p, 2.0) * 0.3 - smoothstep(0.62, 0.12, k.x) * 0.75 + smoothstep(0.15, 0.07, k.x) * 0.7;",
    "vec2 k = cells(p * vec3(6.6, 4.9, 6.6)); float n = rough4(p, 2.0); c *= 1.0 + n * 0.4; c = mix(c, uOther, smoothstep(0.62, 1.2, p.y + n * 0.3) * 0.6); c *= 1.0 - smoothstep(0.42, 0.14, k.x) * 0.35; float seed = smoothstep(0.15, 0.11, k.x); c = mix(c, vec3(0.8, 0.52, 0.16) * (0.7 + k.y * 0.5), seed); r = mix(r, 0.5, seed);",
  ],
  peel: ["return rough4(p, 3.0) * 0.4 + rough4(p, 16.0) * 0.12;", "float n = rough4(p, 2.0); c *= 1.0 + n * 0.22; vec2 k = cells(p * 7.0); c = mix(c, uOther, smoothstep(0.16, 0.05, k.x) * step(0.62, k.y) * 0.75); float s = layer(p, 13.0) + layer(p, 29.0) * 0.5; c = mix(c, uOther, smoothstep(0.42, 0.55, s + n * 0.5) * 0.7); r = clamp(r + n * 0.3, 0.2, 1.0);"],
  leaf: ["return rough4(p, 6.0) * 0.6 + rough4(p * vec3(1.0, 0.3, 1.0), 20.0) * 0.3;", "c *= 1.0 + rough4(p, 5.0) * 0.6;"],
  water: ["vec3 q = vec3(p.x, uClock * 0.5, p.z); return layer(q + vec3(uClock * 0.35, 0.0, 0.0), 0.9) * 0.9 + layer(q * vec3(1.0, 1.4, 1.7) - vec3(0.0, 0.0, uClock * 0.4), 2.2) * 0.5 + layer(q * vec3(1.5, 2.0, 1.0), 4.7) * 0.24 + layer(q, 10.0) * 0.1;", ""],
};
const uniformsOf = ({ scale = 1, bump = 0.05, plank = 0, other = "#000000", stretch = [1, 1, 1] }) => ({ uScale: { value: scale }, uBump: { value: bump }, uPlank: { value: plank }, uClock: { value: 0 }, uOther: { value: new THREE.Color(other) }, uStretch: { value: new THREE.Vector3(...stretch) } });

/** A material with a surface of its own; give its meshes to `dress` when the body is built. */
export function real(kind, color, look = {}) {
  const { scale, bump, plank, other, stretch, melt, ...rest } = look;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.7, ...rest });
  const own = uniformsOf({ scale, bump, plank, other, stretch });
  const [height, paint] = KINDS[kind];
  m.userData.real = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 real; varying vec3 vReal;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvReal = real;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}\nfloat relief(vec3 p){ ${height} }\nvoid paint(vec3 p, inout vec3 c, inout float r){ ${paint} }\nfloat painted;`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec3 spot = vReal * uScale; foot = length(fwidth(spot)); painted = roughness; paint(spot, diffuseColor.rgb, painted);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = painted;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float h0 = relief(spot); float hx = (relief(spot + dFdx(spot)) - h0) * uBump, hy = (relief(spot + dFdy(spot)) - h0) * uBump; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * (gl_FrontFacing ? 1.0 : -1.0); vec3 tilt = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - tilt); }")
      .replace("#include <clearcoat_normal_fragment_maps>", "#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.6));\n#endif");
  };
  // its edge can melt into what is behind it
  const plain = m.onBeforeCompile;
  if (melt) m.onBeforeCompile = (s) => {
    plain(s);
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a *= smoothstep(0.12, 0.62, dot(normalize(vNormal), normalize(vViewPosition)));\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "real-" + kind + (melt ? "-melt" : "");
  return m;
}

/** Tells every surface below `root` where on the body it is, so that wood and skin run on from part to part. */
export function dress(root) {
  root.updateWorldMatrix(true, true);
  const back = root.matrixWorld.clone().invert();
  const all = new THREE.Matrix4();
  const p = new THREE.Vector3();
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.material.userData.real || m.geometry.attributes.real) return;
    const g = m.geometry.clone();
    const at = g.attributes.position;
    const out = new Float32Array(at.count * 3);
    all.multiplyMatrices(back, m.matrixWorld);
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i);
      if (m.material.userData.real !== "raw") p.applyMatrix4(all);
      p.toArray(out, i * 3);
    }
    g.setAttribute("real", new THREE.BufferAttribute(out, 3));
    m.geometry = g;
  });
}

// ---- lumps: stones and clouds are never round
const spot = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647 - 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const soft = (x) => x * x * (3 - 2 * x);
export const bumps = (x, y, z) => {
  const [a, b, c] = [x, y, z].map(Math.floor);
  const [u, v, w] = [soft(x - a), soft(y - b), soft(z - c)];
  const row = (j, k) => lerp(spot(a, b + j, c + k), spot(a + 1, b + j, c + k), u);
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w);
};
const globes = new Map();
/** A round body, `rx` by `ry` by `rz`, with lumps `deep` high; `often` says how many. */
export function lump(rx, ry, rz, deep, often, seed = 0, detail = 24) {
  if (!globes.has(detail)) {
    const g = new THREE.IcosahedronGeometry(1, detail);
    g.deleteAttribute("uv");
    g.deleteAttribute("normal");
    globes.set(detail, mergeVertices(g, 1e-5));
  }
  const g = globes.get(detail).clone();
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const n = [1, 2.1, 4.3].reduce((s, f, k) => s + (Math.abs(bumps(x * often * f + seed, y * often * f + seed * 2, z * often * f) - 0.5) * 2) / 2 ** k, 0);
    const r = 1 + (0.8 - n) * deep;
    at.setXYZ(i, x * r * rx, y * r * ry, z * r * rz);
  }
  g.computeVertexNormals();
  return g;
}

// ---- hair
const strands = new Map();
/** A tuft along x from -0.5 to 0.5: `count` hairs, `long`, that lean outwards by `lean` (1 to the right). */
export function tuft(count, long, thick, lean = 0, droop = 0, seed = 1) {
  const key = [count, long, thick, lean, droop, seed].join();
  if (strands.has(key)) return strands.get(key);
  const hairs = Array.from({ length: count }, (_, i) => {
    const x = hash(i + seed) - 0.5;
    const l = long * (0.6 + 0.6 * hash(i + seed + 40)) * (1 - 1.6 * x * x);
    const hair = new THREE.ConeGeometry(thick, l, 5, 5);
    hair.translate(0, l / 2, 0);
    const at = hair.attributes.position;
    for (let n = 0; n < at.count; n++) {
      const up = at.getY(n) / long;
      at.setY(n, at.getY(n) - droop * up * up * long);
      at.setZ(n, at.getZ(n) + up * (0.25 - up * 0.3) * long);
    }
    hair.rotateZ(-(lean + x * 0.9 + (hash(i + seed + 80) - 0.5) * 0.5));
    hair.rotateX((hash(i + seed + 120) - 0.5) * 0.9);
    hair.translate(x, (hash(i + seed + 160) - 0.5) * 0.16 * (1 - 3 * x * x), (hash(i + seed + 200) - 0.5) * 0.08);
    return hair;
  });
  const g = mergeGeometries(hairs);
  g.computeVertexNormals();
  strands.set(key, g);
  return g;
}
export const hairOf = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ffffff") });

// ---- eyes
const eyeLook = (iris) => {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 });
  const own = { look: { value: new THREE.Vector2() }, sizes: { value: new THREE.Vector2(1, 1) }, iris: { value: new THREE.Color(iris) }, shine: { value: 0 } };
  m.userData.real = "raw";
  m.userData.eye = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
uniform vec2 look; uniform vec2 sizes; uniform vec3 iris; uniform float shine; varying vec3 vAt; vec3 lit;
float bit(float n){ return fract(sin(n * 91.7) * 4375.85); }
float fiber(float a, float n){ float x = a * n; float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(bit(mod(i, n)), bit(mod(i + 1.0, n)), f); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
vec2 off = (vAt.xy - look) * vec2(1.0, 1.12); float far = length(off) / (0.6 * sizes.x); float a = atan(off.y, off.x) / 6.28318 + 0.5;
float edge = fwidth(far) * 1.2;
vec3 white = mix(vec3(0.93, 0.92, 0.9), vec3(0.78, 0.6, 0.57), smoothstep(0.72, 1.02, length(vAt.xy))) * (1.0 - 0.3 * smoothstep(0.3, 0.95, vAt.y));
float wave = fiber(a, 90.0) * 0.5 + fiber(a + far * 0.02, 41.0) * 0.5; float hole = 0.44 * sizes.y;
vec3 ring = iris * (0.35 + 0.95 * wave); ring = mix(ring, iris * 1.5 + vec3(0.16, 0.1, 0.02), smoothstep(hole + 0.3, hole + 0.02, far) * 0.55 * (0.5 + wave));
ring *= 0.62 + 0.75 * smoothstep(0.45, -0.75, off.y / (0.6 * sizes.x)); ring *= 1.0 - 0.82 * smoothstep(0.76, 1.0, far);
ring = mix(ring, vec3(0.006), smoothstep(hole + 0.035 + edge, hole - 0.02 - edge, far));
float inside = smoothstep(1.02 + edge, 0.97 - edge, far) * step(0.0, vAt.z);
diffuseColor.rgb = mix(white, ring, inside);
vec2 w = off / (0.6 * sizes.x) - vec2(-0.3, 0.36); float window = smoothstep(0.23 + edge, 0.2 - edge, length(w * vec2(1.0, 0.85))); float small = smoothstep(0.1 + edge, 0.07 - edge, length(off / (0.6 * sizes.x) - vec2(0.34, -0.36)));
lit = vec3(0.95, 0.97, 1.0) * (window * 0.95 + small * 0.4) * step(0.0, vAt.z) + ring * inside * 0.16 + white * (1.0 - inside) * shine;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += lit;");
  };
  m.customProgramCacheKey = () => "real-eye";
  return m;
};
const GLOBE = new THREE.SphereGeometry(1, 56, 40);
const LID = new THREE.SphereGeometry(1.07, 56, 24, 0, TAU, 0, Math.PI / 2);
const LASH = new THREE.TorusGeometry(1.07, 0.05, 12, 72);
LASH.rotateX(Math.PI / 2);

// ---- mouths
const ACROSS = 36;
const AROUND = 8;
const teethMap = () => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#f6f0e2";
  g.fillRect(0, 0, 512, 64);
  for (let i = 0; i <= 8; i++) {
    const s = g.createLinearGradient(i * 64 - 9, 0, i * 64 + 9, 0);
    [[0, 0], [0.5, 0.75], [1, 0]].forEach(([at, v]) => s.addColorStop(at, `rgba(90,60,50,${v})`));
    g.fillStyle = s;
    g.fillRect(i * 64 - 9, 0, 18, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let teethLook = null;

/** A grid of points, `rows` by ACROSS, whose places are set again for every picture. */
const sheet = (parent, rows, material) => {
  const g = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array((ACROSS + 1) * (rows + 1) * 3), 3);
  const uv = new Float32Array((ACROSS + 1) * (rows + 1) * 2);
  const index = [];
  for (let r = 0; r <= rows; r++) {
    for (let i = 0; i <= ACROSS; i++) {
      const n = r * (ACROSS + 1) + i;
      uv.set([i / ACROSS, 1 - r / rows], n * 2);
      if (r < rows && i < ACROSS) index.push(n, n + ACROSS + 1, n + 1, n + 1, n + ACROSS + 1, n + ACROSS + 2);
    }
  }
  g.setAttribute("position", at);
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new THREE.Mesh(g, material);
  m.frustumCulled = false;
  m.receiveShadow = true;
  parent.add(m);
  return {
    mesh: m,
    shape: (place) => {
      for (let r = 0; r <= rows; r++) for (let i = 0; i <= ACROSS; i++) at.setXYZ(r * (ACROSS + 1) + i, ...place((i / ACROSS) * 2 - 1, r / rows));
      at.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
};

const MOUTHS = {
  smile: { w: 0.62, open: 0.035, curve: 0.42 },
  frown: { w: 0.52, open: 0.035, curve: -0.42 },
  oh: { w: 0.36, open: 0.78, curve: 0 },
  happy: { w: 0.68, open: 0.72, curve: 0.34 },
  grit: { w: 0.64, open: 0.4, curve: -0.06, clench: 1 },
};
/**
 * A face on a body: eyes with lids that look around, brows of hair, and one mouth that takes every shape.
 * `lid` is the skin of the lids, `bend` how fast the body curves away behind the mouth.
 */
export function realFace(parent, { size, gap, mouthY, eyeZ, mouthZ, iris, brow, lid, lips = lid, bend = 0, lip = size, bushy = 1 }) {
  const group = (p, x = 0, y = 0, z = 0) => {
    const it = new THREE.Group();
    it.position.set(x, y, z);
    p.add(it);
    return it;
  };
  const add = (p, geometry, material) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = true;
    m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const hair = hairOf(brow);
  const eyes = [-1, 1].map((d) => {
    const at = group(parent, d * gap, 0, eyeZ);
    at.rotation.y = d * 0.22;
    const globe = group(at);
    globe.scale.set(size, size * 1.15, size * 0.56);
    const look = eyeLook(iris);
    add(globe, GLOBE, look).castShadow = false;
    const lidOf = (below) => {
      const tilt = group(globe);
      const turn = group(tilt);
      const cover = add(turn, LID, lid);
      if (below) cover.rotation.x = Math.PI;
      add(turn, LASH, lid);
      return { tilt, turn };
    };
    const line = add(at, tuft(Math.round(150 * bushy), 0.3 * bushy, 0.02, d * 1.15, 0.45, 3 + d), hair);
    line.scale.setScalar(size * 1.5);
    return { look: look.userData.eye, upper: lidOf(false), lower: lidOf(true), line, d };
  });

  const mouth = group(parent, 0, mouthY, mouthZ);
  const u = lip * 1.15;
  teethLook ??= new THREE.MeshPhysicalMaterial({ map: teethMap(), roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide });
  const inside = sheet(mouth, 4, new THREE.MeshStandardMaterial({ color: "#2a060b", roughness: 0.9, side: THREE.DoubleSide }));
  const upperTeeth = sheet(mouth, 3, teethLook);
  const lowerTeeth = sheet(mouth, 3, teethLook);
  const tongue = sheet(mouth, 6, new THREE.MeshPhysicalMaterial({ color: "#c4525c", roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25, side: THREE.DoubleSide }));
  const rims = [1, -1].map((side) => ({ side, ...sheet(mouth, AROUND, lips) }));
  // the lips have the surface of the body, but stay where they are while they move
  for (const r of rims) if (lips.userData.real) r.mesh.geometry.setAttribute("real", new THREE.BufferAttribute(new Float32Array(r.mesh.geometry.attributes.position.array.length), 3));

  /** open: 0 to 1 for each eye, look: -1 to 1, worry: -1 (cross) to 1 (frightened) */
  return ({ open = [1, 1], look = [0, 0], iris: small = 1, worry = 0, lift = 0, mouth: name = "smile", wide = 1, shine = 0 }) => {
    const glad = name === "happy" ? 1 : name === "smile" ? 0.45 : 0;
    eyes.forEach((e, i) => {
      const o = clamp(open[i]);
      e.look.look.value.set(look[0] * 0.34 - e.d * 0.05, look[1] * 0.34);
      e.look.sizes.value.set(lerp(1, small, 0.45), lerp(1, small, 0.9));
      e.look.shine.value = shine;
      const wideOpen = clamp(-0.82 - lift * 0.22 + Math.max(0, -worry) * 0.3, -1.15, -0.4);
      e.upper.turn.rotation.x = lerp(0.36, wideOpen, o);
      e.lower.turn.rotation.x = lerp(0.36, 1.02 - glad * 0.26, o);
      e.upper.tilt.rotation.z = e.d * lerp(0, -worry * 0.2, o);
      e.line.position.set(0, size * (1.42 + lift * 0.34 - (1 - o) * 0.16), size * 0.4);
      e.line.rotation.z = -e.d * worry * 0.42;
    });
    const m = MOUTHS[name];
    const grown = name === "oh" || name === "happy" ? wide : 1;
    const w = m.w * u * (name === "oh" ? lerp(0.85, 1.1, clamp(grown)) : 1);
    const gape = m.open * grown * u;
    const round = (x) => Math.max(0, 1 - x * x) ** (name === "oh" ? 0.5 : 0.62);
    const middle = (x) => m.curve * u * (x * x - 0.45);
    const top = (x) => middle(x) + gape * 0.36 * round(x);
    const low = (x) => middle(x) - gape * 0.64 * round(x);
    const back = (x) => -bend * (x * w) ** 2;
    const lift0 = u * 0.035;
    inside.shape((x, r) => [x * w, lerp(top(x), low(x), r), back(x) + lift0]);
    const tall = (x) => Math.min(u * 0.2, (top(x) - low(x)) * (m.clench ? 0.5 : 0.36));
    upperTeeth.mesh.visible = gape > u * 0.12;
    upperTeeth.shape((x, r) => [x * w * 0.95, top(x * 0.95) - tall(x * 0.95) * r, back(x) + lift0 + u * 0.03 * Math.sin(r * 2.4 + 0.5)]);
    lowerTeeth.mesh.visible = !!m.clench;
    if (m.clench) lowerTeeth.shape((x, r) => [x * w * 0.95, low(x * 0.95) + tall(x * 0.95) * (1 - r), back(x) + lift0 + u * 0.028 * Math.sin(r * 2.4 + 0.4)]);
    tongue.mesh.visible = !m.clench && gape > u * 0.16;
    tongue.shape((x, r) => {
      const part = x * 0.72;
      const hump = (top(part) - low(part)) * 0.46 * Math.sqrt(Math.max(0, 1 - x * x)) * (1 - 0.14 * Math.exp(-x * x * 40));
      return [part * w, low(part) + hump * (1 - r), back(part) + lift0 + u * 0.05 * Math.sin(Math.min(1, r * 1.5 + 0.1) * 1.57)];
    });
    for (const rim of rims) {
      const real = rim.mesh.geometry.attributes.real;
      rim.shape((x, r) => {
        const fat = u * (rim.side > 0 ? 0.062 : 0.078) * (0.35 + 0.65 * Math.max(0, 1 - x * x) ** 0.5);
        const a = r * TAU;
        const y = (rim.side > 0 ? top(x) : low(x)) + rim.side * fat * 0.75 + Math.sin(a) * fat * rim.side;
        return [x * (w + u * 0.03), y, back(x) + lift0 + Math.cos(a) * fat * 0.9];
      });
      if (real && !rim.still) {
        rim.still = true;
        for (let i = 0; i < real.count; i++) real.setXYZ(i, ((i % (ACROSS + 1)) / ACROSS - 0.5) * w * 2, mouthY + rim.side * 0.1 * u + Math.floor(i / (ACROSS + 1)) * 0.02 * u, mouthZ);
        real.needsUpdate = true;
      }
    }
  };
}

/** Blushing skin: strongest in the middle, gone at the edge. */
export function blush(color, strength = 0.6) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, transparent: true, depthWrite: false, opacity: strength });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a *= pow(clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "blush";
  return m;
}

// ---- clouds: hundreds of soft puffs that always face the camera
export function puffs(scene, count) {
  const SIDE = 256;
  const c = document.createElement("canvas");
  c.width = SIDE * 4;
  c.height = SIDE;
  const g = c.getContext("2d");
  const image = g.createImageData(SIDE * 4, SIDE);
  const layers = (x, y, z) => bumps(x, y, z) * 0.6 + bumps(x * 2.1, y * 2.1, z + 7) * 0.26 + bumps(x * 4.3, y * 4.3, z + 13) * 0.1 + bumps(x * 8.7, y * 8.7, z + 19) * 0.04;
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < SIDE; j++) {
      for (let i = 0; i < SIDE; i++) {
        const x = (i / SIDE) * 2 - 1;
        const y = 1 - (j / SIDE) * 2;
        const n = layers(x * 2.6 + 20 + k * 31, y * 2.6 + 20, k * 9 + 3);
        const body = clamp((1 - Math.hypot(x, y * 1.12) - (1 - n) * 0.5 + 0.14) * 1.6);
        // light from above: thinner towards the light means brighter
        const above = layers((x - 0.1) * 2.6 + 20 + k * 31, (y + 0.16) * 2.6 + 20, k * 9 + 3);
        const bright = clamp(0.76 + y * 0.2 + (n - above) * 1.2);
        image.data.set([bright * 255, bright * 255, bright * 255, 255 * body * body * (3 - 2 * body) * clamp((1 - Math.hypot(x, y)) * 6)], (j * SIDE * 4 + k * SIDE + i) * 4);
      }
    }
  }
  g.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const plane = new THREE.PlaneGeometry(2, 2);
  const kind = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  plane.setAttribute("kind", kind);
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float kind;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = vec2((vMapUv.x + kind) * 0.25, vMapUv.y);");
  };
  material.customProgramCacheKey = () => "puffs";
  const all = new THREE.InstancedMesh(plane, material, count);
  all.setColorAt(0, new THREE.Color());
  all.frustumCulled = false;
  all.renderOrder = -1;
  scene.add(all);
  const dummy = new THREE.Object3D();
  return {
    mesh: all,
    /** list: { at: [x, y, z], r, kind, color (THREE.Color) } */
    draw: (list, camera) => {
      const eye = camera.position;
      for (const p of list) p.far = (p.at[0] - eye.x) ** 2 + (p.at[1] - eye.y) ** 2 + (p.at[2] - eye.z) ** 2;
      list.sort((a, b) => b.far - a.far);
      all.count = Math.min(count, list.length);
      for (let i = 0; i < all.count; i++) {
        const p = list[i];
        dummy.position.set(...p.at);
        dummy.quaternion.copy(camera.quaternion);
        dummy.scale.set(p.r * 1.35, p.r, 1);
        dummy.updateMatrix();
        all.setMatrixAt(i, dummy.matrix);
        all.setColorAt(i, p.color);
        kind.setX(i, p.kind);
      }
      all.instanceMatrix.needsUpdate = true;
      all.instanceColor.needsUpdate = true;
      kind.needsUpdate = true;
    },
  };
}

/** What is mirrored in eyes and wet skin: a sky with a moon, and a warm lamp low at one side. */
export function surroundings(renderer, { top, middle, low, moon, lamp }) {
  const world = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { top: { value: new THREE.Color(top) }, middle: { value: new THREE.Color(middle) }, low: { value: new THREE.Color(low) } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 middle; uniform vec3 low; varying vec3 d; void main(){ gl_FragColor = vec4(d.y > 0.0 ? mix(middle, top, pow(d.y, 0.6)) : mix(middle * 0.6, low, min(1.0, -d.y * 4.0)), 1.0); }",
    }),
  );
  world.add(sky);
  const light = (color, power, size, x, y, z) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
    m.position.set(x, y, z);
    world.add(m);
  };
  light("#e6eeff", moon, 7, -18, 26, 24);
  light("#ffcf90", lamp, 5, 26, 8, 20);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(world, 0.01, 0.1, 100).texture;
  pmrem.dispose();
  return map;
}

/** The camera: soft shade in every corner, a lens that is sharp at one distance, and film grain. */
export function lens(renderer, scene, camera, W, H) {
  const depth = new THREE.DepthTexture(W, H, THREE.FloatType);
  const shot = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth });
  const shaded = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const common = { picture: { value: shot.texture }, depth: { value: depth }, near: { value: 0 }, far: { value: 0 }, size: { value: new THREE.Vector2(W, H) }, tall: { value: 1 } };
  const HEAD = "uniform sampler2D picture; uniform sampler2D depth; uniform float near; uniform float far; uniform vec2 size; uniform float tall; varying vec2 at; float away(vec2 p){ float z = texture2D(depth, p).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); } float lot(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }\n";
  const pass = (uniforms, fragment, tone) => {
    const s = new THREE.Scene();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...common, ...uniforms }, vertexShader: "varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: HEAD + fragment, depthTest: false, depthWrite: false, toneMapped: tone }));
    m.frustumCulled = false;
    s.add(m);
    return s;
  };
  const shade = pass({}, `
    vec3 place(vec2 p){ float d = away(p); vec2 n = (p * 2.0 - 1.0) * vec2(size.x / size.y, 1.0) * tall; return vec3(n * d, -d); }
    void main(){
      vec4 c = texture2D(picture, at); float d = away(at);
      if (d > far * 0.6) { gl_FragColor = c; return; }
      vec2 px = 1.0 / size; vec3 o = place(at);
      vec3 l = o - place(at - vec2(px.x, 0.0)), r = place(at + vec2(px.x, 0.0)) - o, b = o - place(at - vec2(0.0, px.y)), t = place(at + vec2(0.0, px.y)) - o;
      vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
      float reach = clamp(d * 0.045, 0.1, 1.6); float wide = reach / (d * tall * 2.0); float turn = lot(gl_FragCoord.xy) * 6.28318; float dark = 0.0;
      for (int i = 0; i < 28; i++) { float k = (float(i) + 0.5) / 28.0; float a = float(i) * 2.39996 + turn; vec2 p = at + vec2(cos(a), sin(a)) * sqrt(k) * wide * vec2(size.y / size.x, 1.0); vec3 v = place(p) - o; float q = length(v); dark += max(0.0, dot(n, v) / (q + 1e-4) - 0.12) * smoothstep(reach * 1.6, reach * 0.3, q); }
      float bright = dot(c.rgb, vec3(0.3, 0.6, 0.1)); float ao = clamp(1.0 - dark / 28.0 * 2.5, 0.0, 1.0);
      gl_FragColor = vec4(c.rgb * mix(vec3(1.0), mix(vec3(ao), vec3(1.0), vec3(0.06, 0.02, 0.0)), smoothstep(1.6, 0.5, bright)), 1.0);
    }`, false);
  const focus = { value: 10 };
  const open = { value: 1 };
  const clock = { value: 0 };
  const develop = pass({ picture: { value: shaded.texture }, focus, open, clock }, `
    uniform float focus; uniform float open; uniform float clock;
    float blur(float d){ return clamp(abs(1.0 - focus / d) * open - 0.6, 0.0, 15.0); }
    void main(){
      float d = away(at); float own = blur(d); vec3 sum = texture2D(picture, at).rgb; float w = 1.0; float turn = lot(gl_FragCoord.xy) * 6.28318;
      for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + 0.5) / 56.0) * 15.0; float a = float(i) * 2.39996 + turn * 0.35; vec2 p = at + vec2(cos(a), sin(a)) * r / size; float e = away(p); float s = blur(e); if (e > d) s = min(s, own); float k = smoothstep(r - 1.2, r + 0.6, s); sum += min(texture2D(picture, p).rgb, vec3(6.0)) * k; w += k; }
      vec3 c = sum / w;
      float l = dot(c, vec3(0.25, 0.65, 0.1)); c = max(vec3(0.0), mix(vec3(l), c, 0.97));
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + fract(clock) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.014;
    }`, true);
  /** Takes the picture; sharp at `sharp` units away, `wide` is how strongly the rest melts away. */
  return (sharp, wide, time) => {
    common.near.value = camera.near;
    common.far.value = camera.far;
    common.tall.value = Math.tan((camera.fov * Math.PI) / 360);
    focus.value = sharp;
    open.value = wide;
    clock.value = time;
    renderer.setRenderTarget(shot);
    renderer.render(scene, camera);
    renderer.setRenderTarget(shaded);
    renderer.render(shade, flat);
    renderer.setRenderTarget(null);
    renderer.render(develop, flat);
  };
}
