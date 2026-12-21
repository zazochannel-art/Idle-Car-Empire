// The 3D story of scripts/story-video.mjs (STORY=button): Button, a little penguin who wants to fly. He tries
// five times and falls five times, then slides into the sea and finds out that under water he flies faster than
// anyone. With that he outswims a hungry orca and saves his friend, a baby seal, from under the ice.
// Every scene is one shot; the picture depends only on the clock it is given.
import * as THREE from "three";
import { clamp, DAY, ease, hash, kit, lerp, spring, TAU } from "./story-kit.js";
import { dress, hairOf, lump, real, realFace, tuft } from "./story-real.js";

export { load, score } from "./story-button-score.js";

const OX = 300; // the sea world lies far off to the side of the land
const SHORE = -8; // where the snow ends and the sea starts
const HOME = [1.5, 0, 0.5];
const MOUND = [-9, 0, -1.5];
const WALRUS = [17, 0, -4.5];
const PUP = [8.5, 0, -6];
const PEAK = [-34, 11.6, 2.2]; // the top of the ice slide
const FOOT = [-34, -0.45, -10.4]; // where the slide meets the sea
const FLOE = [2, -0.42, -13];
const FIN = [-4, 0, -6.4];
const PAL = [-2.4, 0, -6.6]; // Bulk beside him
const GRAN = [1.8, 0, -4.6]; // where Grandpa Walrus comes to stand
const RING = [[-3.6, 0.6], [-2.4, 1.4], [-1.6, -1.2], [3.6, 1.3], [4.4, 0.2], [-5, -0.2], [2.6, -1.2]];
const COLONY = [[-1.5, -4.2, 1.05], [1.8, -5.2, 0.95], [4.6, -4.4, 1.15], [6.8, -5.6, 1], [8.4, -3.6, 0.92], [3.4, -2.6, 1.08], [6.2, -1.8, 0.9]];
const WORDS = {
  ru: { title: ["ПИНГВИН, КОТОРЫЙ", "ХОТЕЛ ЛЕТАТЬ"], try: "ПОПЫТКА", end: "КОНЕЦ", boom: "БУМ!", thud: "БУХ!", splash: "ПЛЮХ!", crack: "КРАК!" },
  en: { title: ["THE PENGUIN WHO", "WANTED TO FLY"], try: "TRY", end: "THE END", boom: "BOOM!", thud: "THUD!", splash: "SPLASH!", crack: "CRACK!" },
};
/** When the falls and splashes happen, in seconds into their scene; the score uses them too. */
export const HITS = { fall1: 0.8, drop: 1.05, splash: 0.55, stuck: 0.75 };

export function make(W, H, timeline) {
  const K = kit(W, H, { sky: DAY, fog: ["#d6f1ff", 60, 200], glow: ["#eaf6ff", "#c9e3ff", 1.15] });
  const { renderer, scene, camera, out, g, picture, mesh, ball, box, tube, group, write, widthOf, shower } = K;
  const sun = scene.children.find((c) => c.isDirectionalLight);
  const hemi = scene.children.find((c) => c.isHemisphereLight);
  scene.add(sun.target);

  // ---- skies
  const gradient = (stops, stars = 0) => picture(64, 1024, (c, w, h) => {
    const air = c.createLinearGradient(0, 0, 0, h);
    stops.forEach(([at, color]) => air.addColorStop(at, color));
    c.fillStyle = air;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < stars; i++) {
      c.fillStyle = `rgba(255,255,255,${0.4 + hash(i + 900) * 0.6})`;
      c.fillRect(hash(i + 901) * w, hash(i + 902) * h * 0.6, 1, 1);
    }
  });
  const MODES = {
    day: { sky: scene.background, fog: ["#d6f1ff", 60, 200], hemi: ["#eaf6ff", "#c9e3ff", 1.15], sun: ["#fff3d6", 2.3], env: 0.55, exp: 1.02 },
    dusk: { sky: gradient([[0, "#4a63e0"], [0.4, "#ff94b8"], [0.72, "#ffc27a"], [1, "#fff0c4"]]), fog: ["#ffd2bf", 55, 200], hemi: ["#ffe2d4", "#b9c6ff", 1.05], sun: ["#ffb27a", 2.3], env: 0.5, exp: 1.03 },
    night: { sky: gradient([[0, "#0a1240"], [0.45, "#1d2c78"], [0.78, "#47409a"], [1, "#7c5bb0"]]), fog: ["#2b3a8a", 80, 240], hemi: ["#aebcff", "#4f60b0", 1.1], sun: ["#cbd8ff", 1.25], env: 0.42, exp: 1.14 },
    storm: { sky: gradient([[0, "#6f77ad"], [0.5, "#a7adda"], [1, "#e0e2f4"]]), fog: ["#bcc1e2", 24, 95], hemi: ["#e6e8ff", "#a6aedb", 1.12], sun: ["#e8ecff", 1.1], env: 0.5, exp: 1.04 },
    deep: { sky: gradient([[0, "#8ff0ff"], [0.25, "#2cb8e0"], [0.65, "#1278b8"], [1, "#0a3f80"]]), fog: ["#1c9ecb", 9, 64], hemi: ["#b9f7ff", "#0d5f92", 1.4], sun: ["#ddfcff", 1.8], env: 0.45, exp: 1.07 },
  };

  // ---- materials
  const snow = new THREE.MeshStandardMaterial({ color: "#f5fbff", roughness: 0.92 });
  const ice = new THREE.MeshPhysicalMaterial({ color: "#bdeeff", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: "#46b6e6", emissiveIntensity: 0.12, sheen: 0.4, sheenColor: new THREE.Color("#ffffff") });
  const sea = real("water", "#1f9fe0", { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, bump: 0.035, scale: 0.6 });
  // feathers and fur with a surface of their own, not plastic
  const navy = real("plume", "#1d2538", { roughness: 0.62, sheen: 0.7, sheenRoughness: 0.35, sheenColor: new THREE.Color("#7f93c8"), bump: 0.006, scale: 2.4 });
  const belly = real("plume", "#f7f8fa", { roughness: 0.7, sheen: 0.9, sheenColor: new THREE.Color("#ffffff"), bump: 0.005, scale: 2.4 });
  const orange = new THREE.MeshPhysicalMaterial({ color: "#ff6a1f", roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const toes = real("leather", "#f2894a", { roughness: 0.6, bump: 0.02, scale: 3 });
  const fur = real("fuzz", "#eef1f7", { roughness: 0.85, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color("#ffffff"), bump: 0.008, scale: 1.4 });
  const plume = new THREE.MeshPhysicalMaterial({ color: "#bcd6ff", roughness: 0.6, sheen: 1, sheenColor: new THREE.Color("#ffffff") });
  const feather = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.6, sheen: 1, sheenColor: new THREE.Color("#dff4ff") });

  // ================= THE LAND =================
  const land = group(scene);
  const ground = mesh(land, new THREE.PlaneGeometry(420, 210), snow, 0, 0, SHORE + 105);
  ground.rotation.x = -Math.PI / 2;
  const water = mesh(land, new THREE.PlaneGeometry(520, 300, 1, 1), sea, 0, -0.45, SHORE - 150);
  water.rotation.x = -Math.PI / 2;
  water.castShadow = false;
  // the edge of the ice shelf, rounded and a little blue
  for (let i = 0; i < 24; i++) box(land, 18, 1.2, 1.6, i % 2 ? ice : snow, -200 + i * 17.5, -0.35, SHORE + 0.2, 0.5);
  // snow hills on the land, behind the camera's side
  for (let i = 0; i < 18; i++) {
    const r = 4 + hash(i + 10) * 6;
    const hill = mesh(land, lump(r, r * (0.35 + hash(i + 11) * 0.35), r, 0.12, 0.6, i), snow, -90 + i * 11 + hash(i + 12) * 5, -0.5, 14 + hash(i + 13) * 14);
    hill.castShadow = false;
  }
  for (const [x, z, r] of [[-22, -1, 4], [26, -2, 5], [-48, 2, 5], [40, 1, 6]]) mesh(land, lump(r, r * 0.55, r * 0.9, 0.14, 0.7, x), snow, x, -0.4, z).castShadow = false;
  // icebergs in the sea, and far white mountains
  for (let i = 0; i < 22; i++) {
    const r = 2 + hash(i + 20) * 5;
    const berg = mesh(land, lump(r, r * (0.6 + hash(i + 21) * 0.9), r * 0.8, 0.22, 0.9, i + 3, 12), ice, -110 + i * 10 + hash(i + 22) * 8, -0.8, -24 - hash(i + 23) * 60);
    berg.rotation.y = hash(i + 24) * TAU;
    berg.castShadow = false;
  }
  for (let i = 0; i < 9; i++) {
    const r = 18 + hash(i + 30) * 16;
    mesh(land, lump(r, r * 0.7, r * 0.5, 0.15, 0.5, i + 40, 10), i % 2 ? snow : ice, -160 + i * 40, -2, -175).castShadow = false;
  }
  // the snow mound of the first try
  mesh(land, lump(2.6, 1.9, 2.6, 0.1, 0.8, 5), snow, MOUND[0], -0.15, MOUND[2]);
  // the ice mountain with its long slide into the sea
  mesh(land, lump(7, 15, 6, 0.14, 0.6, 9, 16), ice, PEAK[0] - 7, 0, PEAK[2] + 7);
  mesh(land, lump(3.6, 2.6, 3.2, 0.12, 0.7, 10), snow, PEAK[0] - 7, 14.2, PEAK[2] + 7);
  tube(land, 1.1, PEAK[1] - 0.3, ice, PEAK[0], (PEAK[1] - 0.3) / 2, PEAK[2] + 0.9, 0.9);
  // posts under the slide, like a playground
  for (const s of [0.3, 0.52, 0.74]) {
    const y = lerp(PEAK[1], FOOT[1], s);
    for (const d of [-1, 1]) tube(land, 0.16, y, ice, PEAK[0] + d * 0.7, y / 2 - 0.3, lerp(PEAK[2], FOOT[2], s));
  }
  const slideLong = Math.hypot(PEAK[1] - FOOT[1], PEAK[2] - FOOT[2]);
  const slide = group(land, PEAK[0], (PEAK[1] + FOOT[1]) / 2 - 0.15, (PEAK[2] + FOOT[2]) / 2);
  slide.rotation.x = -Math.atan2(PEAK[1] - FOOT[1], PEAK[2] - FOOT[2]);
  box(slide, 1.5, 0.22, slideLong, new THREE.MeshPhysicalMaterial({ color: "#8fe0ff", roughness: 0.04, clearcoat: 1 }), 0, 0, 0, 0.1);
  for (const d of [-1, 1]) box(slide, 0.18, 0.4, slideLong, ice, d * 0.8, 0.18, 0, 0.08);
  box(land, 2.2, 0.3, 2.2, snow, PEAK[0], PEAK[1] - 0.2, PEAK[2] + 0.9, 0.12);
  // the ice floe of the storm, in two halves that can drift apart
  const halves = [0, Math.PI].map((from) => {
    const half = group(land, ...FLOE);
    const slab = mesh(half, new THREE.CylinderGeometry(1.7, 1.8, 0.45, 32, 1, false, from, Math.PI), ice, 0, 0, 0);
    slab.castShadow = false;
    return half;
  });
  // feathers the gulls lost, lying on the snow
  const lost = [0, 1, 2, 3, 4].map((i) => {
    const f = ball(land, 0.07, 0.03, 0.34, feather, -3.6 + i * 0.5, 0.04, 0.4 + hash(i + 50));
    f.rotation.y = hash(i + 51) * TAU;
    return f;
  });

  // ---- the night sky: stars and the dancing lights
  const starGeo = new THREE.BufferGeometry();
  const starAt = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = hash(i + 1000) * Math.PI - Math.PI;
    const b = 0.08 + hash(i + 1001) * 1.2;
    starAt.set([Math.cos(a) * Math.cos(b) * 240, Math.sin(b) * 240, Math.sin(a) * Math.cos(b) * 240], i * 3);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starAt, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
  scene.add(stars);
  const auroraPicture = picture(256, 256, (c, w, h) => {
    for (let x = 0; x < w; x++) {
      const streak = 0.45 + 0.55 * Math.abs(Math.sin(x * 0.21) * Math.sin(x * 0.047 + 1));
      const air = c.createLinearGradient(0, h, 0, 0);
      air.addColorStop(0, "rgba(80,255,170,0)");
      air.addColorStop(0.08, `rgba(90,255,170,${0.95 * streak})`);
      air.addColorStop(0.45, `rgba(70,220,255,${0.55 * streak})`);
      air.addColorStop(0.8, `rgba(255,110,220,${0.35 * streak})`);
      air.addColorStop(1, "rgba(255,110,220,0)");
      c.fillStyle = air;
      c.fillRect(x, 0, 1, h);
    }
  });
  auroraPicture.wrapS = THREE.RepeatWrapping;
  const auroras = [0, 1, 2].map((i) => {
    const geo = new THREE.PlaneGeometry(320, 60, 90, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: auroraPicture.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: 0.85 - i * 0.15 }));
    m.material.map.wrapS = THREE.RepeatWrapping;
    m.material.map.repeat.set(2 + i, 1);
    m.position.set(-20 + i * 30, 58 + i * 12, -150 - i * 25);
    m.rotation.x = 0.25;
    scene.add(m);
    return { m, base: Float32Array.from(geo.attributes.position.array) };
  });

  // ---- falling snow
  const DOT = picture(32, 32, (c) => {
    const r = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.6, "rgba(255,255,255,0.8)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = r;
    c.fillRect(0, 0, 32, 32);
  });
  const FLAKES = 2600;
  const flakeGeo = new THREE.BufferGeometry();
  flakeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(FLAKES * 3), 3));
  const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 0.13, map: DOT, transparent: true, depthWrite: false }));
  flakes.frustumCulled = false;
  scene.add(flakes);

  // ================= THE SEA, UNDER THE WATER =================
  const deep = group(scene, OX, 0, 0);
  const surface = mesh(deep, new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: "#c6f7ff", transparent: true, opacity: 0.6, side: THREE.DoubleSide }), 0, 0, 0);
  surface.rotation.x = Math.PI / 2;
  surface.castShadow = false;
  const bed = mesh(deep, new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ color: "#f3d59a", roughness: 1 }), 0, -12, -40);
  bed.rotation.x = -Math.PI / 2;
  const CORAL = ["#ff5d8f", "#ff9f43", "#b26bff", "#ffd23f", "#3ee0c0", "#ff6fd8", "#5bb8ff"];
  const kelps = [];
  for (let i = 0; i < 90; i++) {
    const x = -70 + hash(i + 100) * 140;
    const z = -34 + hash(i + 101) * 30;
    const kind = Math.floor(hash(i + 102) * 4);
    const color = CORAL[Math.floor(hash(i + 103) * CORAL.length)];
    const c = group(deep, x, -12, z);
    if (kind === 0) {
      for (let j = 0; j < 6; j++) {
        const len = 0.9 + hash(i * 7 + j) * 1.4;
        const arm = group(c, 0, 0, 0);
        arm.rotation.set((hash(i * 7 + j + 1) - 0.5) * 1.2, j, (hash(i * 7 + j + 2) - 0.5) * 1.2);
        tube(arm, 0.14, len, color, 0, len / 2, 0, 0.09);
        ball(arm, 0.16, 0.16, 0.16, color, 0, len, 0);
      }
    } else if (kind === 1) {
      mesh(c, lump(0.9, 0.7, 0.9, 0.3, 2.4, i), color, 0, 0.3, 0);
    } else if (kind === 2) {
      const k = group(c);
      for (let j = 0; j < 7; j++) {
        const leaf = mesh(k, new THREE.CapsuleGeometry(0.12, 0.7, 4, 8), j % 2 ? "#34c96a" : "#2fb35e", 0, 0.45 + j * 0.85, 0);
        leaf.rotation.z = Math.sin(j) * 0.2;
      }
      kelps.push({ k, seed: i });
    } else {
      const fan = mesh(c, new THREE.CircleGeometry(1.2, 24, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color("#ffffff") }), 0, 0, 0);
      fan.rotation.y = hash(i + 104) * TAU;
    }
  }
  for (let i = 0; i < 26; i++) mesh(deep, lump(1.5 + hash(i + 120) * 2, 1 + hash(i + 121), 1.5 + hash(i + 122) * 2, 0.25, 1.1, i + 60), "#9b8fc4", -70 + hash(i + 123) * 140, -12, -30 + hash(i + 124) * 26);
  // jellyfish that glow
  const jellies = [];
  for (let i = 0; i < 16; i++) {
    const color = ["#ff8fe0", "#b58bff", "#7fe6ff", "#ffb08f"][i % 4];
    const j = group(deep, -40 + i * 6 + hash(i + 130) * 4, -3 - hash(i + 131) * 6, -6 - hash(i + 132) * 12);
    const glow = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.78, clearcoat: 1 });
    mesh(j, new THREE.SphereGeometry(0.6, 28, 14, 0, TAU, 0, Math.PI / 2), glow, 0, 0, 0).castShadow = false;
    const legs = [];
    for (let k = 0; k < 6; k++) {
      const leg = tube(j, 0.035, 1.4, glow, Math.cos(k) * 0.35, -0.7, Math.sin(k) * 0.35);
      leg.castShadow = false;
      legs.push(leg);
    }
    jellies.push({ j, legs, y: j.position.y, seed: i });
  }
  // rays of light from the surface
  const rayPicture = picture(64, 256, (c, w, h) => {
    const across = c.createLinearGradient(0, 0, w, 0);
    across.addColorStop(0, "rgba(255,255,255,0)");
    across.addColorStop(0.5, "rgba(255,255,255,1)");
    across.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = across;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "destination-in";
    const down = c.createLinearGradient(0, 0, 0, h);
    down.addColorStop(0, "rgba(0,0,0,0.9)");
    down.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = down;
    c.fillRect(0, 0, w, h);
  });
  const rays = Array.from({ length: 14 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4 + hash(i + 140) * 2.5, 34), new THREE.MeshBasicMaterial({ map: rayPicture, color: "#e8fdff", transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    scene.add(m);
    return m;
  });
  // ice arches for the chase, and the one that is too small for an orca
  const ARCHES = [[24, 3.8], [30, 3.8], [36, 3.8], [42, 2.1]];
  for (const [x, r] of ARCHES) {
    const a = mesh(deep, new THREE.TorusGeometry(r, r > 3 ? 0.9 : 0.75, 18, 40, Math.PI), ice, x, -12, -0.2);
    a.rotation.y = Math.PI / 2;
  }
  // the ice roof over the place where the seal is lost, and the hole of light in it
  box(deep, 46.5, 1.4, 44, ice, -36.75, -0.4, -2, 0.4);
  box(deep, 6.5, 1.4, 44, ice, -7.25, -0.4, -2, 0.4);
  const holeLight = mesh(deep, new THREE.PlaneGeometry(3, 44), new THREE.MeshBasicMaterial({ color: "#f4ffff", fog: false }), -12, 0.2, -2);
  holeLight.rotation.x = Math.PI / 2;
  // bubbles and fish
  const bubbleLook = new THREE.MeshPhysicalMaterial({ color: "#e8fdff", roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 });
  const BUBBLES = 90;
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), bubbleLook, BUBBLES);
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const FISH = 72;
  const fishBody = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1 }), FISH);
  const fishTail = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 3), new THREE.MeshPhysicalMaterial({ roughness: 0.4 }), FISH);
  const FISHY = ["#ff6b6b", "#ffd23f", "#3ee0a0", "#ff8fd8", "#6bc8ff", "#ff9f43"];
  for (let i = 0; i < FISH; i++) {
    const c = new THREE.Color(FISHY[i % FISHY.length]);
    fishBody.setColorAt(i, c);
    fishTail.setColorAt(i, c);
  }
  for (const f of [fishBody, fishTail]) {
    f.frustumCulled = false;
    scene.add(f);
  }
  const dummy = new THREE.Object3D();
  const splashDrops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 }), 60);
  splashDrops.frustumCulled = false;
  scene.add(splashDrops);
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), snow, 24);
  puffs.frustumCulled = false;
  scene.add(puffs);
  const flying = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), feather, 26);
  flying.frustumCulled = false;
  scene.add(flying);

  // ================= THE CHARACTERS =================
  const lipsOf = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.5 });
  /** A penguin, looking along +z; Button has a red scarf. */
  const penguin = ({ size = 1, scarf = null, iris = "#3a8fd8" } = {}) => {
    const root = group(scene);
    const body = group(root);
    ball(body, 0.64, 0.86, 0.58, navy, 0, 0.88, -0.05);
    ball(body, 0.54, 0.74, 0.44, belly, 0, 0.8, 0.17);
    ball(body, 0.44, 0.36, 0.42, navy, 0, 1.5, -0.02);
    for (const d of [-1, 1]) {
      const foot = group(body, d * 0.24, 0.05, 0.16);
      foot.rotation.y = d * 0.25;
      ball(foot, 0.15, 0.04, 0.16, toes, 0, 0, 0.06);
      for (const k of [-1, 0, 1]) {
        const toe = ball(foot, 0.045, 0.04, 0.17, toes, k * 0.09, 0.005, 0.16);
        toe.rotation.y = k * 0.35;
        ball(foot, 0.018, 0.018, 0.04, "#2a2a30", k * 0.13, 0, 0.32 - Math.abs(k) * 0.02);
      }
    }
    const head = group(body, 0, 1.7, 0.02);
    ball(head, 0.44, 0.42, 0.45, navy, 0, 0, 0);
    // the white band from eye to eye over the top of the head
    for (const d of [-1, 1]) {
      const band = ball(head, 0.17, 0.08, 0.13, belly, d * 0.22, 0.24, 0.27);
      band.rotation.set(-0.7, 0, -d * 0.55);
    }
    const crown = ball(head, 0.22, 0.06, 0.12, belly, 0, 0.36, 0.17);
    crown.rotation.x = -0.9;
    const beak = mesh(head, new THREE.ConeGeometry(0.085, 0.38, 20), orange, 0, -0.1, 0.58);
    beak.rotation.x = Math.PI / 2;
    beak.scale.set(1, 1, 0.8);
    const tip = mesh(head, new THREE.ConeGeometry(0.035, 0.1, 14), "#24242c", 0, -0.1, 0.76);
    tip.rotation.x = Math.PI / 2;
    const cap = ball(head, 0.42, 0.22, 0.42, snow, 0, 0.4, 0);
    const flippers = [-1, 1].map((d) => {
      const f = group(body, d * 0.6, 1.28, 0);
      const fin = ball(f, 0.07, 0.56, 0.22, navy, d * 0.04, -0.46, 0);
      fin.rotation.z = d * 0.12;
      // the big wings of feathers, for the second try
      const wing = group(f);
      for (let i = 0; i < 6; i++) {
        const plumeOf = ball(wing, 0.11, 0.7, 0.22, i % 2 ? plume : feather, d * (0.18 + i * 0.2), -0.25 - i * 0.04, 0);
        plumeOf.rotation.z = d * (0.5 + i * 0.12);
      }
      return { f, wing };
    });
    let wrap = null;
    let sail = null;
    if (scarf) {
      const cloth = real("cloth", scarf, { roughness: 0.75, bump: 0.01, scale: 3 });
      wrap = mesh(body, new THREE.TorusGeometry(0.44, 0.11, 14, 40), cloth, 0, 1.36, 0.02);
      wrap.rotation.x = Math.PI / 2;
      wrap.scale.set(1, 1.1, 1);
      const end = box(body, 0.22, 0.52, 0.08, cloth, 0.26, 1.08, 0.44, 0.04);
      end.rotation.z = 0.25;
      // the scarf held up like a sail, for the third try
      sail = group(body, 0, 2.75, 0.1);
      box(sail, 2.1, 1.1, 0.05, cloth, 0, 0, 0, 0.03);
      for (const d of [-1, 1]) {
        const rope = tube(sail, 0.015, 1.3, "#ffffff", d * 0.85, -0.85, 0);
        rope.rotation.z = d * 0.2;
      }
    }
    const setFace = realFace(group(head, 0, 0.1, 0), { size: 0.13, gap: 0.2, mouthY: -0.3, eyeZ: 0.36, mouthZ: 0.47, iris, brow: "#1d2538", lid: navy, lips: orange, lip: 0.2, bend: 0.35, bushy: 0.3, teeth: false });
    dress(root);
    root.scale.setScalar(size);
    return { root, body, head, flippers, cap, sail, setFace };
  };
  const button = penguin({ scarf: "#ff3355", iris: "#5a3a22" });
  const colony = COLONY.map(([x, z, size], i) => ({ x, z, i, ...penguin({ size: size * 0.95, iris: ["#3a2414", "#4a2e1a", "#2e2018"][i % 3] }) }));

  /** A gull; Chika has a pink bow. */
  const gull = (bow) => {
    const root = group(scene);
    const body = group(root);
    const white = real("plume", "#fbfcfd", { roughness: 0.65, sheen: 1, sheenColor: new THREE.Color("#e6f4ff"), bump: 0.005, scale: 3.4 });
    const grey = real("plume", "#a3afc0", { roughness: 0.6, sheen: 0.6, bump: 0.006, scale: 3.4 });
    ball(body, 0.34, 0.3, 0.62, white, 0, 0, 0);
    const head = group(body, 0, 0.22, 0.5);
    ball(head, 0.26, 0.25, 0.26, white, 0, 0, 0);
    const beak = mesh(head, new THREE.ConeGeometry(0.055, 0.32, 14), "#f5c21a", 0, -0.04, 0.34);
    beak.rotation.x = Math.PI / 2;
    ball(head, 0.022, 0.03, 0.04, "#e03a2a", 0, -0.075, 0.43);
    box(body, 0.34, 0.06, 0.4, grey, 0, 0.02, -0.72, 0.03);
    const wings = [-1, 1].map((d) => {
      const w = group(body, d * 0.22, 0.12, 0);
      ball(w, 0.72, 0.05, 0.26, grey, d * 0.7, 0, -0.04);
      ball(w, 0.26, 0.055, 0.15, "#2b3148", d * 1.32, 0, -0.1);
      return w;
    });
    let setFace = null;
    if (bow) {
      for (const d of [-1, 1]) ball(head, 0.1, 0.07, 0.05, "#ff5fa8", d * 0.1, 0.26, -0.02);
      ball(head, 0.05, 0.05, 0.05, "#ff5fa8", 0, 0.26, 0);
      setFace = realFace(group(head, 0, 0.06, 0), { size: 0.085, gap: 0.1, mouthY: -0.17, eyeZ: 0.19, mouthZ: 0.25, iris: "#2a2a3a", brow: "#4a4a5a", lid: white, lips: lipsOf("#f5c21a"), lip: 0.16, bend: 0.2, bushy: 0.3, teeth: false });
    }
    dress(root);
    return { root, body, wings, setFace };
  };
  const chika = gull(true);
  chika.root.scale.setScalar(1.25);
  const flock = [0, 1, 2, 3].map(() => gull(false));

  /** Bulk, a baby seal, fluffy and white. */
  const seal = (() => {
    const root = group(scene);
    const body = group(root);
    ball(body, 0.62, 0.5, 0.9, fur, 0, 0.5, 0);
    const head = group(body, 0, 0.78, 0.72);
    ball(head, 0.46, 0.42, 0.42, fur, 0, 0, 0);
    ball(head, 0.22, 0.15, 0.15, "#e6e9f2", 0, -0.12, 0.36);
    ball(head, 0.075, 0.06, 0.05, "#1d1d27", 0, -0.04, 0.5);
    for (const d of [-1, 1]) {
      ball(head, 0.016, 0.012, 0.01, "#000000", d * 0.03, -0.05, 0.548);
      for (let i = 0; i < 4; i++) {
        const w = tube(head, 0.004, 0.42, "#f4f4ee", d * (0.2 + 0.1), -0.1 - i * 0.03, 0.42, 0.004);
        w.rotation.set(0.4, 0, d * (1.35 + i * 0.12));
      }
    }
    const fins = [-1, 1].map((d) => {
      const f = group(body, d * 0.52, 0.28, 0.35);
      ball(f, 0.1, 0.06, 0.26, "#d7dbe8", d * 0.12, 0, 0.1).rotation.y = d * 0.5;
      return f;
    });
    const tail = group(body, 0, 0.32, -0.82);
    for (const d of [-1, 1]) ball(tail, 0.14, 0.05, 0.3, "#d7dbe8", d * 0.16, 0, -0.22).rotation.y = d * 0.4;
    const setFace = realFace(group(head, 0, 0.1, 0), { size: 0.15, gap: 0.17, mouthY: -0.37, eyeZ: 0.33, mouthZ: 0.45, iris: "#22222e", brow: "#b9bfd0", lid: fur, lips: lipsOf("#9ea3b2"), lip: 0.2, bend: 0.3, bushy: 0.4, teeth: false });
    dress(root);
    return { root, body, head, fins, tail, setFace };
  })();

  /** Grandpa Walrus. */
  const walrus = (() => {
    const root = group(scene);
    const body = group(root);
    const skin = real("leather", "#b9805c", { roughness: 0.62, bump: 0.015, scale: 2 });
    const muzzle = real("leather", "#cf9772", { roughness: 0.66, bump: 0.02, scale: 4 });
    ball(body, 1.5, 1.25, 1.35, skin, 0, 1.2, 0);
    const head = group(body, 0, 2.3, 0.95);
    ball(head, 0.86, 0.74, 0.76, skin, 0, 0, 0);
    for (const d of [-1, 1]) {
      ball(head, 0.36, 0.3, 0.3, muzzle, d * 0.3, -0.3, 0.6);
      const whiskers = mesh(head, tuft(70, 0.26, 0.012, 0, 0.2, 7 + d), hairOf("#efe4cc"), d * 0.3, -0.42, 0.78);
      whiskers.rotation.set(1.9, 0, 0);
      whiskers.scale.set(0.55, 1, 0.55);
      const tusk = mesh(head, new THREE.ConeGeometry(0.08, 0.8, 16), "#fffdf2", d * 0.24, -0.82, 0.72);
      tusk.rotation.x = Math.PI;
    }
    const fins = [-1, 1].map((d) => {
      const f = group(body, d * 1.3, 0.6, 0.7);
      ball(f, 0.22, 0.12, 0.55, skin, d * 0.2, 0, 0.2).rotation.y = d * 0.6;
      return f;
    });
    const setFace = realFace(group(head, 0, 0.16, 0), { size: 0.15, gap: 0.33, mouthY: -0.84, eyeZ: 0.66, mouthZ: 0.78, iris: "#3a2412", brow: "#ece6dc", lid: skin, lips: lipsOf("#8a4f36"), lip: 0.26, bend: 0.3, bushy: 1.6, teeth: false });
    dress(root);
    return { root, body, head, fins, setFace };
  })();

  /** The orca: big, black and white, with a grin. */
  const orca = (() => {
    const root = group(scene);
    const body = group(root);
    const dark = real("rubber", "#15171f", { roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2, bump: 0.02, scale: 0.6 });
    const pale = real("rubber", "#f2f3f6", { roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2, bump: 0.02, scale: 0.6 });
    ball(body, 1.4, 1.3, 3.7, dark, 0, 0, 0);
    ball(body, 1.12, 0.85, 3.1, pale, 0, -0.48, 0.35);
    for (const d of [-1, 1]) {
      const patch = ball(body, 0.12, 0.26, 0.6, pale, d * 1.18, 0.42, 1.9);
      patch.rotation.y = d * 0.35;
      const fin = ball(body, 0.12, 0.42, 0.9, dark, d * 1.3, -0.6, 0.9);
      fin.rotation.set(0.4, 0, d * 1.1);
    }
    const fin = mesh(body, new THREE.ConeGeometry(0.42, 1.8, 20), dark, 0, 1.9, -0.4);
    fin.rotation.x = -0.35;
    fin.scale.z = 0.4;
    const tail = group(body, 0, 0, -3.6);
    for (const d of [-1, 1]) ball(tail, 0.95, 0.1, 0.45, dark, d * 0.75, 0, -0.35).rotation.y = d * 0.5;
    const setFace = realFace(group(body, 0, 0.35, 0), { size: 0.2, gap: 0.62, mouthY: -0.85, eyeZ: 3.28, mouthZ: 3.55, iris: "#4a1f10", brow: "#0e1020", lid: dark, lips: lipsOf("#d86a78"), lip: 0.55, bend: 0.4 });
    dress(root);
    return { root, body, tail, setFace };
  })();

  // ================= THE STORY =================
  const blinkOf = (C, seed) => ((C * 0.29 + seed) % 1 < 0.035 ? 0.08 : 1);
  let C = 0;
  let speaker = null;
  let talk = 0;
  const faceOf = (who, name, f = {}, n = 0) => {
    if (!who.setFace) return;
    const speaking = speaker === name && talk > 0;
    who.setFace({
      open: f.open ?? [blinkOf(C, n), blinkOf(C, n)],
      look: f.look ?? [0, 0],
      worry: f.worry ?? 0,
      lift: f.lift ?? 0,
      mouth: speaking ? (f.talk ?? "happy") : (f.mouth ?? "smile"),
      wide: speaking ? 0.35 + 0.65 * Math.abs(Math.sin(talk * 10.5)) : (f.wide ?? 1),
      shine: 0.18,
    });
  };
  /** Puts a penguin where the scene wants it. `p.at` is [x, y, z]; the rest is how it holds itself. */
  const pose = (who, p, name, n = 0) => {
    who.root.visible = !!p;
    if (!p) return;
    const [x, y, z] = p.at;
    who.root.position.set(x, y, z);
    who.root.rotation.set(0, p.yaw ?? 0, p.roll ?? 0);
    const lie = p.lie ?? 0;
    const walk = p.walk ?? 0;
    const hop = Math.abs(Math.sin(C * 6.5 + n * 1.7)) * 0.32 * (p.hop ?? 0);
    who.body.position.set(0, lie * 0.52 + hop + Math.abs(Math.sin(C * 9 + n)) * 0.07 * walk + (p.lift ?? 0), 0);
    who.body.rotation.set(lie * Math.PI / 2 + (p.flip ?? 0) + (p.lean ?? 0), 0, Math.sin(C * 9 + n) * 0.12 * walk + (p.sway ?? 0));
    who.head.rotation.set(-lie * 1.25 - (p.up ?? 0) * 0.6 + (p.down ?? 0) * 0.4, p.turn ?? 0, Math.sin(C * 1.3 + n) * 0.04);
    const amp = p.flap ?? 0.1;
    const speed = p.speed ?? 14;
    who.flippers.forEach(({ f, wing }, i) => {
      const d = i ? 1 : -1;
      const beat = p.wave && i ? 1.9 + Math.sin(C * 9) * 0.35 : 0.18 + amp * (0.75 + 0.75 * Math.sin(C * speed + i * (p.row ? Math.PI : 0)));
      f.rotation.set(p.row ? Math.sin(C * speed) * 0.5 : 0, 0, d * beat);
      wing.visible = !!p.wings;
    });
    who.cap.visible = !!p.cap;
    if (who.sail) {
      who.sail.visible = !!p.sail;
      who.sail.rotation.set(Math.sin(C * 11) * 0.12, 0, Math.sin(C * 7) * 0.08);
    }
    faceOf(who, name, p.face, n * 0.37);
  };
  const glide = (who, p, n = 0) => {
    who.root.visible = !!p;
    if (!p) return;
    who.root.position.set(...p.at);
    who.root.rotation.set(p.pitch ?? 0, p.yaw ?? 0, p.bank ?? 0);
    const beat = Math.sin(C * (p.speed ?? 11) + n) * (p.flap ?? 0.7);
    who.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * beat));
    who.body.position.y = Math.sin(C * 2 + n) * 0.08;
  };

  // ---- the shots
  const render = ({ stage, local, clock }) => {
    C = clock;
    const { step } = stage;
    const t = Math.max(0, local);
    const entry = timeline.find((s) => s.world === stage);
    const k = clamp(t / entry.seconds);
    const v = entry.voiceSeconds;
    speaker = stage.by;
    talk = t < v ? t : 0;
    const S = { mode: "day", B: null, colony: {}, chika: null, flock: true, pup: { at: PUP, yaw: -Math.PI / 2 }, walrus: { at: WALRUS, yaw: -0.35 }, orca: null, snow: 0, wind: 0, fx: {} };
    let cam = [[0, 3, 12], [0, 1, 0]];
    const dolly = (a, b, la, lb, kk = ease(k)) => [a.map((q, i) => lerp(q, b[i], kk)), la.map((q, i) => lerp(q, lb[i], kk))];
    const at = (x, y, z) => [OX + x, y, z];
    const hold = (a, la) => dolly(a, a, la, la);
    const B = (o) => (S.B = o && { face: {}, ...o });
    const LAUNCH = [9.7, 0.38, -6];
    const WAIT = [10.6, 0, -4.4];
    const ONTOP = [17, 2.25, -3.9];
    const arcAt = (s) => [lerp(LAUNCH[0], ONTOP[0], s), lerp(LAUNCH[1], ONTOP[1], s) + Math.sin(Math.PI * s) * 6.5, lerp(LAUNCH[2], ONTOP[2], s)];
    const slideAt = (s) => [PEAK[0], lerp(PEAK[1], FOOT[1], s) + 0.25, lerp(PEAK[2], FOOT[2], s)];
    const swimFace = { mouth: "happy", wide: 0.8, lift: 0.5 };

    switch (step) {
      // ---------- the hook: the end of the story, first
      case "hook": {
        S.mode = "deep";
        const x = lerp(2, 20, k);
        B({ at: at(x, -5 + Math.sin(t * 2) * 0.4, 0), yaw: Math.PI / 2, lie: 1, flap: 0.9, speed: 16, face: swimFace });
        S.fx.trail = 1;
        cam = [at(x - 2.4, -4.3, 5.2), at(x + 1, -4.9, 0)];
        break;
      }
      case "land":
        B({ at: HOME, face: {} });
        S.colony = { hop: 0.2 };
        cam = dolly([4, 7, 24], [4, 4.6, 17], [4, 1.5, -10], [4, 1.2, -6]);
        break;
      case "meet":
        B({ at: HOME, wave: true, face: { mouth: "happy", wide: 0.8, lift: 0.5 } });
        cam = dolly([1.5, 1.8, 5.8], [1.5, 1.6, 4.7], [1.5, 1.5, 0.5], [1.5, 1.45, 0.5]);
        break;
      case "sky":
        B({ at: HOME, up: 1, face: { look: [0, 0.8], mouth: "oh", wide: 0.4, lift: 0.6 } });
        S.flockNear = true;
        cam = dolly([3, 0.8, 4.4], [2.8, 0.9, 4.2], [1, 3.5, -2], [0.6, 4.6, -2]);
        break;
      case "chika":
        B({ at: HOME, up: 0.6, turn: 0.4, face: { look: [0.6, 0.6], lift: 0.6 } });
        S.chika = { at: [3.2, 2.8 + Math.sin(t * 2.4) * 0.15, 0.6], yaw: -Math.PI / 2 + 0.4, flap: 0.9, speed: 14, face: { look: [0, -0.4], lift: 0.5 } };
        cam = dolly([4.6, 2.6, 5.4], [4.3, 2.55, 4.8], [2.6, 2.4, 0.4], [2.6, 2.4, 0.4]);
        break;
      case "dream":
        B({ at: HOME, up: 0.5, turn: 0.35, flap: 0.25, speed: 3, face: { look: [0.5, 0.6], lift: 0.7, worry: 0.3 } });
        S.chika = { at: [3.8, 3.4, -0.5], yaw: -Math.PI / 2, flap: 0.9, speed: 14, face: {} };
        cam = dolly([0.9, 1.75, 4.2], [1.0, 1.7, 3.7], [1.5, 1.65, 0.5], [1.5, 1.65, 0.5]);
        break;
      case "laugh":
        B({ at: HOME, yaw: -0.5, down: 1, face: { mouth: "frown", worry: 0.8, look: [0.5, -0.4] } });
        S.colony = { hop: 1, face: { mouth: "happy", wide: 1, lift: 0.4 }, look: HOME };
        cam = dolly([4, 2.4, 7], [4.2, 2.1, 5.8], [4.4, 1.1, -3.6], [4.4, 1.1, -3.6]);
        break;
      case "decide":
        B({ at: HOME, flap: 1.2, speed: 10, up: 0.25, face: { mouth: "grit", worry: -0.7, lift: 0.2 } });
        cam = dolly([1.0, 0.75, 3.9], [1.1, 0.7, 3.4], [1.5, 1.7, 0.5], [1.5, 1.75, 0.5]);
        break;

      // ---------- try one: jump off the snow mound
      case "try1": {
        const s = ease(clamp(k * 1.15));
        const top = [MOUND[0], 1.72, MOUND[2]];
        B({ at: [lerp(-5, top[0], s), lerp(0, top[1], clamp(s * 1.6 - 0.6)), lerp(0.8, top[2], s)], yaw: -Math.PI / 2 - 0.6, walk: s < 1 ? 1 : 0, face: { mouth: "grit", worry: -0.4 } });
        S.fx.tryNo = 1;
        cam = dolly([-4.6, 2.8, 7.4], [-5.2, 2.7, 6.6], [-7.6, 1.4, -0.6], [-8.4, 1.6, -1]);
        break;
      }
      case "flap1":
        B({ at: [MOUND[0], 1.72, MOUND[2]], flap: 1.3, speed: 24, up: 0.3, face: { mouth: "grit", worry: -0.6, open: [0.5, 0.5] } });
        cam = dolly([-7.4, 2.4, 3.6], [-7.6, 2.5, 3.0], [-9, 2.8, -1.5], [-9, 2.9, -1.5]);
        break;
      case "fall1": {
        const s = clamp(t / HITS.fall1);
        const air = [lerp(MOUND[0], -8.3, s), 1.72 + Math.sin(s * Math.PI) * 1.4 - s * 1.72, lerp(MOUND[2], 1.6, s)];
        if (t < HITS.fall1) B({ at: air, flap: 1.4, speed: 26, lean: s * 1.4, face: { mouth: "oh", wide: 1, lift: 1 } });
        else B({ at: [-8.3, 0, 1.6], flip: Math.PI * 0.94, lift: 1.25, flap: 0.6, speed: 20, face: { open: [0, 0] } });
        S.fx.puff = [[-8.3, 0.2, 1.6], t - HITS.fall1];
        S.fx.word = ["boom", t - HITS.fall1];
        cam = dolly([-6.2, 1.9, 6.4], [-6.4, 1.7, 5.8], [-8.4, 1.0, 0.4], [-8.3, 0.8, 1.2]);
        break;
      }
      case "ok1": {
        const pop = clamp(t * 2.5);
        B({ at: [-8.3, 0, 1.6], cap: true, wave: pop >= 1, lift: (1 - pop) * -0.6, face: { mouth: "happy", wide: 0.7, lift: 0.4, look: [0.2, 0] } });
        cam = dolly([-7.7, 1.55, 4.9], [-7.8, 1.5, 4.4], [-8.3, 1.4, 1.6], [-8.3, 1.45, 1.6]);
        break;
      }

      // ---------- try two: wings of lost feathers
      case "try2": {
        const s = clamp(k * 1.1);
        const x = lerp(-1.6, -3.6, s);
        B({ at: [x, 0, 0.9], yaw: -Math.PI / 2, lean: 0.35 + Math.sin(t * 5) * 0.15, walk: 0.6, face: { look: [0, -0.6], mouth: "smile" } });
        S.fx.tryNo = 2;
        S.fx.feathersTaken = s;
        cam = dolly([-0.6, 1.9, 5.6], [-1.2, 1.8, 5.2], [-2.6, 0.7, 0.8], [-3, 0.7, 0.8]);
        break;
      }
      case "glue":
        B({ at: [-3.6, 0, 0.9], wings: true, flap: 0.5, speed: 4, face: { mouth: "happy", wide: 0.8, lift: 0.6 } });
        S.fx.feathersTaken = 1;
        cam = dolly([-3.0, 1.7, 5.0], [-3.2, 1.65, 4.3], [-3.6, 1.6, 0.9], [-3.6, 1.6, 0.9]);
        break;
      case "run2": {
        const x = lerp(-6, -1.2, ease(k));
        B({ at: [x, 0, 0.9], yaw: Math.PI / 2, wings: true, walk: 1.5, flap: 1.2, speed: 22, face: { mouth: "grit", worry: -0.6 } });
        S.fx.feathersTaken = 1;
        cam = [[x + 0.8, 1.5, 5.6], [x + 0.3, 1.2, 0.9]];
        break;
      }
      case "slide2": {
        const x = lerp(-1.2, 13, ease(k));
        B({ at: [x, 0, 0.9], yaw: Math.PI / 2, lie: 1, wings: k < 0.2, flap: 0.3, face: { mouth: "oh", wide: 0.9, lift: 0.9 } });
        S.colony = { face: { mouth: "oh", wide: 0.6, lift: 0.6 }, look: [x, 0, 0.9] };
        S.fx.feathersTaken = 1;
        S.fx.flying = [[x, 0.6, 0.9], t];
        cam = [[x - 0.5, 1.9, 6.6], [x + 1.2, 0.6, -0.8]];
        break;
      }
      case "laugh2":
        B({ at: [13, 0, 0.9], yaw: Math.PI / 2 - 0.6, lie: 0.9, face: { mouth: "frown", worry: 0.6, look: [-0.6, 0] } });
        S.colony = { hop: 1, face: { mouth: "happy", wide: 1, lift: 0.4 }, look: [13, 0, 0.9] };
        S.fx.feathersTaken = 1;
        S.fx.flying = [[11, 0.6, 0.9], t + 6];
        cam = dolly([9, 2.4, 7.6], [9.4, 2.2, 6.8], [8.6, 1, -1.6], [8.6, 1, -1.6]);
        break;

      // ---------- try three: the scarf as a sail
      case "try3":
        B({ at: [-2, 0, 2.2], sail: true, flap: 0.2, sway: Math.sin(t * 3) * 0.08, face: { mouth: "grit", worry: -0.4, look: [0, 0.4] } });
        S.fx.tryNo = 3;
        S.snow = 0.25;
        S.wind = 6;
        S.fx.feathersTaken = 1;
        cam = dolly([0.6, 1.6, 7.2], [0.4, 1.7, 6.6], [-2, 1.9, 2.2], [-2, 2.0, 2.2]);
        break;
      case "lift": {
        const y = ease(clamp(k * 1.2)) * 2.9;
        B({ at: [-2 + Math.sin(t * 1.4) * 0.3, y, 2.2], sail: true, flap: 0.4, speed: 18, sway: Math.sin(t * 2) * 0.15, face: { mouth: "oh", wide: 0.9, lift: 1 } });
        S.snow = 0.25;
        S.wind = 6;
        S.fx.feathersTaken = 1;
        cam = dolly([1.2, 1.9, 8.2], [1.2, 3.0, 8.0], [-2, 2, 2.2], [-2, 3.7, 2.2]);
        break;
      }
      case "yay":
        B({ at: [-2 + Math.sin(t * 1.4) * 0.3, 2.9 + Math.sin(t * 2) * 0.2, 2.2], sail: true, flap: 0.6, speed: 18, sway: Math.sin(t * 2) * 0.15, face: { lift: 1, look: [0.3, -0.2] } });
        S.snow = 0.25;
        S.wind = 6;
        S.fx.feathersTaken = 1;
        cam = dolly([-0.4, 3.9, 6.2], [-0.6, 3.8, 5.6], [-2, 4.4, 2.2], [-2, 4.5, 2.2]);
        break;
      case "drop": {
        const s = clamp((t - 0.3) / (HITS.drop - 0.3));
        const y = t < HITS.drop ? 2.9 * (1 - s * s) : -0.55;
        B({ at: [-2, y, 2.2], sail: t < 0.4, flap: 1.4, speed: 26, face: t < HITS.drop ? { mouth: "oh", wide: 1, lift: 1 } : { mouth: "frown", worry: 0.4, look: [0, -0.3] } });
        S.fx.puff = [[-2, 0.3, 2.2], t - HITS.drop];
        S.fx.word = ["thud", t - HITS.drop];
        S.fx.feathersTaken = 1;
        cam = dolly([0.6, 2.2, 7.6], [0.5, 1.8, 7.0], [-2, 2.2, 2.2], [-2, 1.0, 2.2]);
        break;
      }

      // ---------- try four: Bulk the seal throws him with his tail
      case "bulk": {
        S.colony = { hide: 1 };
        const s = ease(clamp(k * 1.2));
        B({ at: [lerp(5, WAIT[0], s), 0, lerp(-2, WAIT[2], s)], yaw: lerp(1.2, -2.2, s), walk: s < 1 ? 1 : 0, face: { mouth: "happy", wide: 0.6 } });
        S.pup = { at: PUP, yaw: -Math.PI / 2, wave: 1, face: { mouth: "happy", wide: 0.8, lift: 0.5, look: [0.4, 0] } };
        S.fx.tryNo = 4;
        cam = dolly([12.4, 1.8, 1.2], [12, 1.6, 0.4], [9.4, 0.8, -5.2], [9.4, 0.8, -5.2]);
        break;
      }
      case "bulkSay":
        S.colony = { hide: 1 };
        B({ at: WAIT, yaw: -2.2, face: { look: [-0.3, 0], lift: 0.4 } });
        S.pup = { at: PUP, yaw: -Math.PI / 2 + 0.7, face: { lift: 0.5, look: [0.5, 0.2] } };
        cam = dolly([6.6, 1.3, -2.6], [6.8, 1.25, -3.0], [9.2, 0.9, -5.4], [9.2, 0.9, -5.4]);
        break;
      case "launch": {
        S.colony = { hide: 1 };
        const fire = clamp((k - 0.55) / 0.45);
        B({ at: fire > 0 ? arcAt(fire * 0.22) : [lerp(WAIT[0], LAUNCH[0], ease(clamp(k * 3))), Math.sin(clamp(k * 3) * Math.PI) * 0.8 + ease(clamp(k * 3)) * LAUNCH[1], lerp(WAIT[2], LAUNCH[2], ease(clamp(k * 3)))], yaw: fire > 0 ? 0.7 : 0.4, flap: fire > 0 ? 1.3 : 0.3, speed: 24, face: fire > 0 ? { mouth: "oh", wide: 1, lift: 1 } : { mouth: "grit", worry: -0.3 } });
        S.pup = { at: PUP, yaw: -Math.PI / 2, slap: fire > 0 ? 1 : 0, face: { mouth: "grit", worry: -0.4 } };
        cam = dolly([13, 3.2, 4.4], [13.4, 3.6, 4.6], [11, 1.6, -5], [11.6, 2.6, -5]);
        break;
      }
      case "arc": {
        S.colony = { hide: 1 };
        const s = lerp(0.22, 0.86, k);
        const p = arcAt(s);
        B({ at: p, yaw: 0.6, flap: 0.5, speed: 6, lean: 0.4, face: { mouth: "happy", wide: 1, lift: 1 } });
        cam = [[p[0] - 1.2, p[1] + 0.4, p[2] + 6.4], [p[0] + 0.6, p[1] + 0.6, p[2]]];
        break;
      }
      case "land4": {
        const s = clamp(t / 0.45);
        const p = s < 1 ? arcAt(lerp(0.86, 1, s)) : ONTOP;
        const bounce = s < 1 ? 0 : Math.abs(Math.sin((t - 0.45) * 7)) * Math.exp(-(t - 0.45) * 2.2) * 0.9;
        B({ at: [p[0], p[1] + bounce, p[2]], yaw: -0.3, flap: 0.8, speed: 16, face: { mouth: "oh", wide: 0.8, lift: 0.9 } });
        S.walrus = { at: WALRUS, yaw: -0.35, squash: s < 1 ? 0 : Math.exp(-(t - 0.45) * 3) * Math.sin((t - 0.45) * 12), face: { mouth: "oh", wide: 0.9, lift: 1, look: [0, 0.7] } };
        cam = dolly([19.4, 3.4, 3.8], [19.2, 3.3, 3.2], [17, 2, -4], [17, 2.2, -4]);
        break;
      }
      case "walrus1":
        B({ at: ONTOP, yaw: -0.3, face: { mouth: "smile", look: [0, -0.4], lift: 0.4, worry: 0.3 } });
        S.walrus = { at: WALRUS, yaw: -0.35, laugh: 1, face: { look: [0, 0.6], lift: 0.6 } };
        cam = dolly([18.8, 3.1, 2.2], [18.7, 3.0, 1.6], [17, 2.8, -4], [17, 2.8, -4]);
        break;

      // ---------- grandpa's advice
      case "sad":
        B({ at: [14.6, 0, -1.9], yaw: 0.3, down: 1, flap: 0, face: { mouth: "frown", worry: 0.9, look: [0, -0.6], open: [0.65, 0.65] } });
        S.walrus = { at: WALRUS, yaw: -0.7, face: { look: [-0.6, -0.3], worry: 0.4 } };
        S.mode = "dusk";
        cam = dolly([14.6, 2.2, 4.6], [14.8, 1.9, 3.8], [16.2, 1.4, -3.4], [16.2, 1.4, -3.4]);
        break;
      case "sad2":
        B({ at: [14.6, 0, -1.9], yaw: 0.8, up: 0.5, face: { worry: 1, look: [0.5, 0.5], talk: "oh" } });
        S.walrus = { at: WALRUS, yaw: -0.7, face: { look: [-0.6, -0.3], worry: 0.4 } };
        S.mode = "dusk";
        cam = dolly([14.6, 1.4, 0.6], [14.7, 1.35, 0.1], [15.6, 1.5, -2.6], [15.6, 1.5, -2.6]);
        break;
      case "wise":
        B({ at: [14.6, 0, -1.9], yaw: 0.8, up: 0.6, face: { worry: 0.4, look: [0.5, 0.6] } });
        S.walrus = { at: WALRUS, yaw: -0.7, point: 1, face: { look: [-0.5, -0.4], lift: 0.5 } };
        S.mode = "dusk";
        cam = dolly([17.2, 2.6, 0.4], [17.0, 2.6, -0.1], [16.4, 2.7, -4.4], [16.4, 2.7, -4.4]);
        break;
      case "think":
        B({ at: [14.6, 0, -1.9], yaw: Math.PI + 0.25, face: { look: [0, 0.2], mouth: by("button") ? "happy" : "oh", wide: 0.4, lift: 0.5 } });
        S.walrus = { at: WALRUS, yaw: -0.7, face: { look: [-0.5, -0.4], lift: 0.5 } };
        S.mode = "dusk";
        cam = dolly([14.2, 1.6, 1.6], [14.4, 1.7, 1.0], [16.4, 1.6, -12], [16.8, 1.8, -14]);
        break;
      case "hmm": {
        const s = ease(k);
        B({ at: [lerp(15.4, 6, s), 0, lerp(-2.6, 1, s)], yaw: -Math.PI / 2 - 0.3, walk: 1, down: 0.4, face: { mouth: "smile", worry: 0.2, look: [0, -0.2] } });
        S.mode = "dusk";
        cam = dolly([18, 3.6, 9], [14, 3.2, 10], [13, 1, -2], [7, 1, 0]);
        break;
      }

      // ---------- try five: the ice mountain, under the dancing lights
      case "mount":
        S.mode = "night";
        B({ at: PEAK, yaw: Math.PI, face: { look: [0, 0.4], mouth: "oh", wide: 0.4 } });
        S.fx.tryNo = 5;
        cam = dolly([-27, 8.5, 13], [-28.5, 9.5, 11], [-34, 9, -2], [-34, 10.5, -2]);
        break;
      case "aurora":
        S.mode = "night";
        B({ at: PEAK, yaw: Math.PI, up: 1, face: { look: [0, 0.8], mouth: "oh", wide: 0.5, lift: 0.8 } });
        cam = dolly([-25, 5, 21], [-26, 7, 19], [-33, 13, -30], [-33, 20, -40]);
        break;
      case "jump5":
        S.mode = "night";
        B({ at: PEAK, yaw: 0.25, flap: 0.8, speed: 10, face: { mouth: "grit", worry: -0.7 } });
        cam = dolly([-32.6, 12.7, 5.6], [-32.8, 12.6, 5.0], [-34, 12.4, 2.2], [-34, 12.5, 2.2]);
        break;
      case "slide5": {
        const s = clamp(Math.pow(k, 1.7));
        const p = slideAt(s);
        B({ at: p, yaw: Math.PI, lie: 1, flap: 0.3, face: { mouth: "happy", wide: 1, lift: 1 } });
        S.mode = "night";
        cam = [[p[0] + 5.5, p[1] + 1.6, p[2] + 1.6], [p[0], p[1] + 0.2, p[2] - 1.2]];
        break;
      }
      case "splash": {
        const p = slideAt(1);
        const gone = t > HITS.splash;
        B(gone ? null : { at: [p[0], p[1], p[2] - t * 2], yaw: Math.PI, lie: 1, face: { mouth: "oh", wide: 1, lift: 1 } });
        S.mode = "night";
        S.fx.splash = [[p[0], -0.3, p[2] - 1.2], t - HITS.splash];
        S.fx.word = ["splash", t - HITS.splash];
        cam = dolly([-27.5, 2.6, -2.2], [-27.8, 2.4, -2.8], [-34, 0.4, -10.4], [-34, 0.3, -10.8]);
        break;
      }

      // ---------- under the water
      case "under": {
        S.mode = "deep";
        const open = t > entry.seconds - 1.1;
        B({ at: at(0, -2.6 - k * 0.6, 0), flap: 0.3, speed: 3, up: 0.2, face: open ? { mouth: "oh", wide: 0.8, lift: 1 } : { open: [0.04, 0.04], mouth: "grit", worry: 0.2 } });
        S.fx.bubbleBurst = t;
        S.far = 1.6;
        cam = dolly(at(0, -2.9, 4.6), at(0, -3.3, 3.9), at(0, -2.4, 0), at(0, -2.9, 0));
        break;
      }
      case "wow":
        S.mode = "deep";
        B({ at: at(0, -4, 0), turn: Math.sin(t * 0.9) * 0.7, up: 0.2, flap: 0.3, speed: 3, face: { mouth: "oh", wide: 0.9, lift: 1, look: [Math.sin(t * 0.9) * 0.7, 0] } });
        cam = dolly(at(7, -3.2, 15), at(3, -4.4, 10.5), at(0, -6, -6), at(0, -5, -2));
        break;
      case "fly": {
        S.mode = "deep";
        const x = lerp(-3, 9, ease(k));
        B({ at: at(x, -4.5 + Math.sin(t * 2.2) * 0.6, 0), yaw: Math.PI / 2, lie: 1, flap: 1, speed: 15, face: swimFace });
        S.fx.trail = 1;
        cam = [at(x - 2.5, -4.1, 5.8), at(x + 0.2, -4.6, 0)];
        break;
      }
      case "joy": {
        S.mode = "deep";
        const x = lerp(9, 17, k);
        B({ at: at(x, -4.5 + Math.sin(t * 2.2) * 0.6, 0), yaw: Math.PI / 2, lie: 1, flap: 1, speed: 15, face: { lift: 0.7 } });
        S.fx.trail = 1;
        cam = [at(x + 1.6, -4.2, 3.6), at(x, -4.5, 0)];
        break;
      }
      case "loop": {
        S.mode = "deep";
        const a = ease(k) * TAU * 1.25;
        const p = at(18 + Math.sin(a) * 1.6, -6 + Math.cos(a) * 1.6, 0);
        B({ at: p, yaw: Math.PI / 2, lie: 1, lean: -a, flap: 1, speed: 15, face: swimFace });
        S.fx.trail = 1;
        cam = hold(at(18, -6, 11), at(18, -6, 0));
        break;
      }

      // ---------- the orca
      case "shadow":
        S.mode = "deep";
        B({ at: at(10, -7, 0), up: 1, turn: 0.2, flap: 0.3, speed: 3, face: { mouth: "oh", wide: 0.5, worry: 0.8, look: [0, 0.9] } });
        S.orca = { at: at(lerp(-2, 22, k), -1.8, -1.5), yaw: Math.PI / 2 };
        S.dim = 0.4;
        cam = dolly(at(13, -11, 6.6), at(12.8, -10.8, 6.2), at(10.4, -4.2, -1), at(11, -3.8, -1));
        break;
      case "orca":
        S.mode = "deep";
        S.orca = { at: at(10, -6.6, lerp(-14, -9, ease(k))), yaw: 0, face: { mouth: "happy", wide: 1, worry: -0.6, lift: 0.2 } };
        B({ at: at(8.4, -7.8, 2.6), yaw: Math.PI - 0.5, face: { mouth: "oh", wide: 1, worry: 0.9, lift: 1 } });
        cam = dolly(at(12.5, -6.4, 9), at(12, -6.4, 8), at(10, -6.4, -6), at(10, -6.4, -5));
        break;
      case "chase": {
        S.mode = "deep";
        const x = lerp(12, 33, k);
        const y = lerp(-6, -10.2, ease(clamp(k * 1.4)));
        B({ at: at(x, y, Math.sin(t * 3) * 0.5), yaw: Math.PI / 2, lie: 1, flap: 1.4, speed: 24, face: { mouth: "grit", worry: 0.8, open: [1.2, 1.2] } });
        S.orca = { at: at(x - 7.5, y + 0.6, 0), yaw: Math.PI / 2, face: { mouth: "happy", wide: 1, worry: -0.6 } };
        S.fx.trail = 1;
        S.far = 1;
        cam = [at(x + 3.6, y + 2.4, 7.4), at(x - 3, y, 0)];
        break;
      }
      case "arches": {
        S.mode = "deep";
        const x = lerp(33, 45.5, k);
        B({ at: at(x, -10.2 + Math.sin(t * 5) * 0.35, Math.sin(t * 4) * 0.6), yaw: Math.PI / 2 + Math.cos(t * 4) * 0.3, lie: 1, flap: 1.4, speed: 24, face: { mouth: "grit", worry: 0.6 } });
        S.orca = { at: at(Math.min(x - 6.5, 39.2), -10.2, 0), yaw: Math.PI / 2, face: { mouth: "happy", wide: 1, worry: -0.6 } };
        S.fx.trail = 1;
        S.far = 1;
        cam = [at(x + 3.4, -7.6, 7.6), at(x - 3, -10.1, 0)];
        break;
      }
      case "stuck": {
        S.mode = "deep";
        const bump = t < HITS.stuck ? 0 : Math.exp(-(t - HITS.stuck) * 2) * Math.sin((t - HITS.stuck) * 20) * 0.3;
        S.orca = { at: at(39.2 + bump, -10.2, 0), yaw: Math.PI / 2, wiggle: 1, face: t < HITS.stuck ? { mouth: "happy", wide: 1 } : { mouth: "oh", wide: 0.8, worry: 1, lift: 0.8, look: [0.4, 0.2] } };
        B({ at: at(46.5, -10, 0.4), yaw: -Math.PI / 2 + 0.6, flap: 0.5, speed: 6, face: { mouth: "happy", wide: 0.8, look: [-0.5, 0] } });
        cam = dolly(at(46, -8.8, 8), at(45.4, -9, 7.2), at(42.5, -10, 0), at(43, -10, 0));
        break;
      }
      case "bye":
        S.mode = "deep";
        S.orca = { at: at(39.2, -10.2, 0), yaw: Math.PI / 2, wiggle: 1, face: { mouth: "frown", worry: 1, look: [0.5, 0] } };
        B({ at: at(46.5, -10, 0.4), yaw: -0.4, wave: true, lie: 0.25, face: { mouth: "happy", lift: 0.5, look: [-0.3, 0] } });
        cam = dolly(at(47.6, -9.6, 4.4), at(47.4, -9.6, 3.8), at(46.3, -9.0, 0.3), at(46.3, -9.0, 0.3));
        break;
      case "shore": {
        S.mode = "dusk";
        const s = clamp(t / 0.9);
        const p = [FIN[0], -0.45 + Math.sin(s * Math.PI) * 1.6 + s * 0.45, lerp(-10.2, -6.8, s)];
        B({ at: p, yaw: 0, flap: s < 1 ? 1 : 0.2, face: { mouth: "happy", wide: 0.6, lift: 0.4 } });
        S.colony = { sleep: 1, yawAll: Math.PI };
        S.fx.splash = [[FIN[0], -0.3, -10.2], t];
        cam = dolly([-5.6, 1.8, -2.6], [-5.4, 1.7, -3.0], [-4, 0.9, -8], [-4, 0.9, -7.6]);
        break;
      }

      // ---------- the storm, and the rescue
      case "storm":
        S.mode = "storm";
        S.snow = 1;
        S.wind = 4;
        S.colony = { huddle: 1, face: { worry: 0.6, mouth: "frown" } };
        B({ at: [3.4, 0, -1], face: { worry: 0.6, mouth: "frown", look: [0, 0.2] } });
        S.pup = { at: [FLOE[0], 0, FLOE[2]], onFloe: true, yaw: 0.3, face: { worry: 0.4 } };
        cam = dolly([3, 4, 10], [3, 3.2, 8.5], [2, 1, -8], [2, 0.8, -9]);
        break;
      case "crack": {
        S.mode = "storm";
        S.snow = 1;
        S.wind = 4;
        const split = clamp((t - v * 0.45) / 1.2);
        S.split = split;
        S.pup = { at: [FLOE[0] + Math.sin(t * 8) * split * 0.1, 0, FLOE[2]], onFloe: true, yaw: 0.3, face: { mouth: "oh", wide: split > 0 ? 1 : 0.4, worry: 1, lift: 1 } };
        S.fx.word = ["crack", t - v * 0.45];
        cam = dolly([4.6, 1.8, -6.2], [4.4, 1.6, -7], [2, 0.2, -13], [2, 0.1, -13]);
        break;
      }
      case "fall":
        S.mode = "storm";
        S.snow = 1;
        S.wind = 4;
        S.split = 1;
        S.pup = { at: [FLOE[0], -ease(clamp(t / 1.4)) * 2.2, FLOE[2] - clamp(t / 1.4) * 0.5], onFloe: true, yaw: 0.3, roll: clamp(t / 1.4) * 0.6, face: { mouth: "oh", wide: 1, worry: 1, lift: 1 } };
        S.fx.splash = [[FLOE[0], -0.3, FLOE[2]], t - 0.6];
        cam = dolly([4.4, 1.6, -7.2], [4.2, 1.5, -7.8], [2, 0, -13], [2, -0.2, -13]);
        break;
      case "help":
        S.mode = "deep";
        S.cave = 1;
        S.pup = { at: at(-30 + Math.sin(t * 0.7) * 0.4, -3.4, 0), yaw: 0.5, roll: Math.sin(t * 1.5) * 0.25, swim: 1, face: { worry: 1, lift: 1, look: [0.3, 0.6], talk: "oh" } };
        S.fx.bubbleBurst = t;
        cam = dolly(at(-28, -3.8, 4.8), at(-28.4, -3.7, 4.2), at(-30, -3.2, 0), at(-30, -3.2, 0));
        break;
      case "gull":
        S.mode = "storm";
        S.snow = 1;
        S.wind = 4;
        S.split = 1;
        S.pup = null;
        S.flock = false;
        S.chika = { at: [2.2 + Math.sin(t * 3) * 0.4, 2.6 + Math.sin(t * 5) * 0.2, -12], yaw: 0.4, bank: Math.sin(t * 3) * 0.3, flap: 1, speed: 18, face: { worry: 1, lift: 0.8, look: [0, -0.6] } };
        cam = dolly([4.2, 3.0, -6.8], [4.0, 2.9, -7.4], [2.2, 2.6, -12], [2.2, 2.6, -12]);
        break;
      case "dive": {
        S.mode = "storm";
        S.snow = 1;
        S.wind = 4;
        S.split = 1;
        S.pup = null;
        const go = clamp((t - v * 0.8) / 0.9);
        const run = ease(clamp(t / (v * 0.8)));
        const p = go > 0 ? [FIN[0], lerp(0, -0.6, go) + Math.sin(go * Math.PI) * 1.4, lerp(-7.2, -11, go)] : [FIN[0], 0, lerp(-3, -7.2, run)];
        B(go >= 1 ? null : { at: p, yaw: Math.PI, walk: go > 0 ? 0 : 1.4, lie: go * 0.9, flap: 1, speed: 20, face: { mouth: "grit", worry: -0.6 } });
        S.colony = { huddle: 1, face: { mouth: "oh", wide: 0.6, worry: 0.6 }, look: [FIN[0], 0, -9] };
        S.fx.splash = [[FIN[0], -0.3, -10.6], t - v * 0.8 - 0.8];
        cam = dolly([-1.2, 1.9, -1.2], [-1.4, 1.8, -2], [-4, 0.8, -6.6], [-4, 0.6, -8.4]);
        break;
      }
      case "rescue": {
        S.mode = "deep";
        S.cave = 1;
        const x = lerp(-11, -27, ease(k));
        B({ at: at(x, -3 + Math.sin(t * 3) * 0.3, 0), yaw: -Math.PI / 2, lie: 1, flap: 1.4, speed: 24, face: { mouth: "grit", worry: -0.5 } });
        S.pup = { at: at(-30, -3.4, 0), yaw: 0.5, swim: 1, face: { worry: 1 } };
        S.fx.trail = 1;
        cam = [at(x + 2.6, -2.6, 6), at(x - 0.3, -3, 0)];
        break;
      }
      case "find":
        S.mode = "deep";
        S.cave = 1;
        B({ at: at(-28.4, -3.1, 0.2), yaw: -Math.PI / 2 + 0.3, lie: 0.6, wave: true, face: { mouth: "happy", wide: 0.7, lift: 0.5, look: [-0.4, 0] } });
        S.pup = { at: at(-30, -3.3, 0), yaw: Math.PI / 2 - 0.3, swim: 1, face: { mouth: "oh", wide: 0.5, lift: 0.8, look: [0.4, 0] } };
        S.far = 1.7;
        cam = dolly(at(-28.6, -2.6, 4.6), at(-28.8, -2.6, 4.0), at(-29.2, -3, 0), at(-29.2, -3, 0));
        break;
      case "out": {
        S.mode = "storm";
        S.snow = lerp(1, 0.2, k);
        S.wind = 2;
        S.split = 1;
        const s = clamp(t / 1);
        const s2 = clamp((t - 0.4) / 1);
        S.colony = { huddle: 1, face: { mouth: "oh", wide: 0.6, lift: 0.6 }, look: FIN };
        B({ at: [FIN[0], -0.45 + Math.sin(s * Math.PI) * 1.4 + s * 0.45, lerp(-10, FIN[2], s)], flap: s < 1 ? 1 : 0.3, face: { mouth: "happy", wide: 0.8, lift: 0.5 } });
        S.pup = { at: [FIN[0] + 1.6, -0.45 + Math.sin(s2 * Math.PI) * 1.1 + s2 * 0.45, lerp(-10, FIN[2] - 0.2, s2)], yaw: -0.3, face: { mouth: "happy", wide: 0.8, lift: 0.6 } };
        S.fx.splash = [[FIN[0] + 0.8, -0.3, -10], t];
        cam = dolly([-1.6, 1.6, -2.4], [-1.8, 1.5, -2.8], [-3.2, 0.8, -7.4], [-3.2, 0.8, -7.2]);
        break;
      }

      // ---------- everyone sees it
      case "cheer":
        B({ at: FIN, hop: 1, flap: 1, speed: 12, face: { mouth: "happy", wide: 1, lift: 0.8 } });
        S.pup = { at: PAL, yaw: -0.3, hop: 1, face: { mouth: "happy", wide: 1, lift: 0.6 } };
        S.colony = { ring: 1, hop: 1, cheer: 1, face: { mouth: "happy", wide: 1, lift: 0.6 }, look: FIN };
        S.chika = { at: [FIN[0] + Math.cos(t * 1.6) * 2.6, 4.4 + Math.sin(t * 3) * 0.2, FIN[2] + 1 + Math.sin(t * 1.6) * 1.4], yaw: -t * 1.6, bank: -0.4, flap: 0.9, speed: 12, face: { mouth: "happy", wide: 0.8 } };
        S.rain = t;
        cam = dolly([-3.4, 3.4, 5], [-3.4, 2.6, 2.6], [-3.4, 1.3, -6.2], [-3.4, 1.2, -6.4]);
        break;
      case "sorry":
        B({ at: FIN, yaw: -0.5, face: { look: [-0.6, 0], lift: 0.4 } });
        S.pup = { at: PAL, yaw: -0.3 };
        S.colony = { ring: 1, face: { mouth: "smile", worry: 0.7, lift: 0.3 }, look: FIN, down: 0.5 };
        S.rain = t + 6;
        cam = dolly([-3.2, 1.8, -5.4], [-3.4, 1.75, -5.6], [-7.4, 1.1, -5.6], [-7.4, 1.1, -5.6]);
        break;
      case "chika2":
        B({ at: FIN, up: 0.6, face: { look: [0.3, 0.7], mouth: "happy", wide: 0.6, lift: 0.6 } });
        S.pup = { at: PAL, yaw: -0.3 };
        S.colony = { ring: 1, face: { mouth: "happy", wide: 0.5 }, look: FIN };
        S.chika = { at: [FIN[0] + 0.9, 2.8 + Math.sin(t * 2.4) * 0.15, FIN[2] + 1.2], yaw: -Math.PI / 2 - 0.5, flap: 0.9, speed: 14, face: { lift: 0.5, look: [0, -0.5] } };
        S.far = 1.8;
        cam = dolly([-2.6, 2.4, -2.4], [-2.8, 2.35, -2.8], [-3.3, 2.0, -5.6], [-3.3, 2.0, -5.6]);
        break;
      case "walrus2":
        B({ at: FIN, yaw: 1.1, face: { look: [0.6, 0.3], mouth: "happy", wide: 0.5 } });
        S.pup = { at: PAL, yaw: 1.1 };
        S.colony = { ring: 1, face: { mouth: "happy", wide: 0.5 }, look: GRAN };
        S.walrus = { at: GRAN, yaw: -1.25, laugh: 0.5, face: { lift: 0.5, look: [0, -0.2] } };
        cam = dolly([-1.6, 2.6, -1.8], [-1.4, 2.55, -2.2], [1.0, 2.3, -4.4], [1.0, 2.3, -4.4]);
        break;
      case "thanks":
        B({ at: FIN, yaw: 0.6, face: { look: [0.6, 0], mouth: "happy", wide: 0.6, lift: 0.5 } });
        S.pup = { at: [FIN[0] + 1.05, 0, FIN[2] - 0.1], yaw: -Math.PI / 2 + 0.6, hug: 1, face: { lift: 0.7, look: [-0.3, 0.2] } };
        S.colony = { ring: 1, face: { mouth: "happy", wide: 0.6 }, look: FIN };
        S.walrus = { at: GRAN, yaw: -2.0 };
        S.far = 1.8;
        cam = dolly([-3.0, 1.15, -3.6], [-3.1, 1.1, -3.9], [-3.5, 0.95, -6.4], [-3.5, 0.95, -6.4]);
        break;
      case "night":
        S.mode = "night";
        B({ at: [FIN[0], 0, FIN[2] - 0.5], yaw: Math.PI, up: 0.8, face: {} });
        S.pup = { at: [FIN[0] + 1.3, 0, FIN[2] - 0.6], yaw: Math.PI };
        S.walrus = { at: GRAN, yaw: Math.PI - 0.5 };
        S.colony = { yawAll: Math.PI };
        S.flock = false;
        cam = dolly([-3.4, 1.4, -3], [-3.4, 1.6, -3.6], [-3.4, 4, -30], [-3.4, 8, -30]);
        break;
      case "moral":
        S.mode = "night";
        B({ at: [FIN[0], 0, FIN[2] - 0.5], yaw: Math.PI, up: 0.8, face: {} });
        S.pup = { at: [FIN[0] + 1.3, 0, FIN[2] - 0.6], yaw: Math.PI };
        S.walrus = { at: GRAN, yaw: Math.PI - 0.5 };
        S.colony = { yawAll: Math.PI };
        S.flock = false;
        S.far = 1;
        cam = dolly([-3, 2.6, 2.4], [-2, 10, 20], [-3.4, 1.4, -6.9], [-3, 6, -26]);
        break;
      case "end": {
        S.mode = "night";
        const turn = ease(clamp(t / 1.2));
        B({ at: [FIN[0], 0, FIN[2] - 0.5], yaw: lerp(Math.PI, 0.15, turn), wave: turn >= 1, face: { mouth: "happy", wide: 0.8, lift: 0.5, open: t > entry.seconds - 1.2 ? [0.06, 1] : null } });
        S.pup = { at: [FIN[0] + 1.3, 0, FIN[2] - 0.6], yaw: lerp(Math.PI, -0.3, turn), face: { mouth: "happy", wide: 0.8, lift: 0.5 } };
        S.walrus = { at: GRAN, yaw: -2.0 };
        S.colony = { yawAll: Math.PI };
        S.flock = false;
        cam = dolly([-3.6, 1.5, -3.6], [-3.6, 2.2, -1.8], [-3.6, 1.2, -6.9], [-3.6, 1.6, -7.2]);
        break;
      }
    }

    {
      const [e, a] = cam;
      const far = S.far ?? 1.35;
      cam = [e.map((q, i) => a[i] + (q - a[i]) * far), a];
    }

    function by(who) {
      return stage.by === who && t < v;
    }

    // ---- the world for this mode
    const M = MODES[S.mode];
    const under = S.mode === "deep";
    scene.background = M.sky;
    scene.fog.color.set(M.fog[0]);
    scene.fog.near = M.fog[1] * (S.cave ? 0.7 : 1);
    scene.fog.far = M.fog[2] * (S.cave ? 0.7 : 1);
    hemi.color.set(M.hemi[0]);
    hemi.groundColor.set(M.hemi[1]);
    hemi.intensity = M.hemi[2] * (S.cave ? 0.75 : 1) * (1 - (S.dim ?? 0) * Math.sin(k * Math.PI));
    sun.color.set(M.sun[0]);
    sun.intensity = M.sun[1] * (S.cave ? 0.6 : 1);
    scene.environmentIntensity = M.env;
    renderer.toneMappingExposure = M.exp;
    land.visible = !under;
    deep.visible = under;
    stars.visible = S.mode === "night";
    auroras.forEach(({ m, base }, i) => {
      m.visible = S.mode === "night";
      if (!m.visible) return;
      const p = m.geometry.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const x = base[j * 3];
        p.setZ(j, Math.sin(x * 0.025 + C * 0.35 + i * 2) * 16 + Math.sin(x * 0.07 - C * 0.6 + i) * 4);
        p.setY(j, base[j * 3 + 1] + Math.sin(x * 0.04 + C * 0.5 + i) * 3);
      }
      p.needsUpdate = true;
      m.material.map.offset.x = C * 0.015 * (i + 1);
      m.material.opacity = (0.8 - i * 0.15) * (0.85 + 0.15 * Math.sin(C * 0.8 + i));
    });
    sea.userData.real.uClock.value = C * (S.mode === "storm" ? 2.2 : 1);
    ice.emissiveIntensity = S.mode === "night" ? 0.35 : 0.12;
    lost.forEach((f, i) => (f.visible = (S.fx.feathersTaken ?? 0) < (i + 1) / 5 && !under));
    halves.forEach((h, i) => {
      const d = i ? 1 : -1;
      const s = S.split ?? 0;
      h.position.set(FLOE[0] + d * s * 1.6, FLOE[1] - s * 0.15 + Math.sin(C * 2 + i) * 0.05, FLOE[2] + d * s * 0.4);
      h.rotation.set(Math.sin(C * 1.6 + i) * 0.05, d * s * 0.3, d * s * 0.25);
    });

    // ---- the characters
    pose(button, S.B, "button", 0);
    colony.forEach((p) => {
      const c = S.colony;
      const show = !under && !c.hide;
      if (!show) return (p.root.visible = false);
      const huddle = c.huddle ?? 0;
      let x = lerp(p.x, 3.6 + (p.x - 3.6) * 0.55, huddle);
      let z = lerp(p.z, -3.6 + (p.z + 3.6) * 0.55, huddle);
      if (c.ring) [x, z] = [FIN[0] + RING[p.i][0], FIN[2] + RING[p.i][1]];
      const look = c.look ? Math.atan2(c.look[0] - x, c.look[2] - z) : c.yawAll ?? 0.15 * Math.sin(p.i * 2.3);
      pose(p, { at: [x, 0, z], yaw: look, hop: c.hop ?? 0, flap: c.cheer ? 1.2 : 0.1, speed: 12, down: c.down ?? (c.sleep ? 1 : 0), face: c.sleep ? { open: [0.05, 0.05] } : c.face ?? {} }, "kids", p.i + 1);
    });
    glide(chika, S.chika, 0);
    if (S.chika) faceOf(chika, "gull", S.chika.face, 3);
    flock.forEach((f, i) => {
      if (!S.flock || under) return (f.root.visible = false);
      const a = C * (0.35 + i * 0.05) + i * 1.6;
      const near = S.flockNear ? 1 : 0;
      const cx = near ? (S.B?.at[0] ?? 0) - 0.6 : -2 + i * 7;
      const p = [cx + Math.cos(a) * (near ? 1 + i * 0.5 : 9), (near ? 5.4 : 9) + i * 0.9 + Math.sin(a * 2) * 0.4, (near ? -2.8 : -16) + Math.sin(a) * (near ? 1.6 : 5)];
      glide(f, { at: p, yaw: -a, bank: -0.35, flap: 0.6, speed: 9 }, i);
    });
    // the seal
    seal.root.visible = !!S.pup;
    if (S.pup) {
      const p = S.pup;
      seal.root.position.set(...(p.swim ? p.at : [p.at[0], p.at[1] + (p.onFloe ? FLOE[1] + 0.2 : 0), p.at[2]]));
      seal.root.rotation.set(0, p.yaw ?? 0, p.roll ?? 0);
      seal.body.position.y = Math.abs(Math.sin(C * 6.5 + 2)) * 0.3 * (p.hop ?? 0) + Math.sin(C * 2) * 0.02;
      seal.body.rotation.set(p.swim ? Math.sin(C * 2) * 0.1 : 0, 0, (p.hug ?? 0) * -0.25);
      seal.fins.forEach((f, i) => (f.rotation.z = (i ? 1 : -1) * (p.wave && i ? 0.9 + Math.sin(C * 9) * 0.5 : p.swim ? Math.sin(C * 8 + i) * 0.5 : (p.hug ?? 0) * 0.9)));
      seal.tail.rotation.x = p.slap ? -1.1 : Math.sin(C * 3) * 0.12 + (p.swim ? Math.sin(C * 7) * 0.3 : 0);
      seal.head.rotation.set(Math.sin(C * 1.2) * 0.05, 0, Math.sin(C * 1.7) * 0.06);
      faceOf(seal, "pup", p.face ?? { mouth: "smile", lift: 0.3 }, 5);
    }
    // grandpa
    walrus.root.visible = !!S.walrus && !under;
    if (walrus.root.visible) {
      const w = S.walrus;
      walrus.root.position.set(...w.at);
      walrus.root.rotation.set(0, w.yaw ?? 0, 0);
      const squash = w.squash ?? 0;
      walrus.body.scale.set(1 + squash * 0.06, 1 + Math.sin(C * 1.8) * 0.015 - squash * 0.1 + Math.abs(Math.sin(C * 8)) * 0.03 * (w.laugh ?? 0), 1);
      walrus.head.rotation.set(-0.1 + Math.abs(Math.sin(C * 8)) * 0.08 * (w.laugh ?? 0), 0, Math.sin(C * 0.9) * 0.05);
      walrus.fins.forEach((f, i) => (f.rotation.x = w.point && i ? -0.9 + Math.sin(C * 2) * 0.1 : Math.sin(C * 1.4 + i) * 0.08));
      faceOf(walrus, "walrus", w.face ?? { look: [0, 0], lift: 0.3, open: [0.75, 0.75] }, 7);
    }
    // the orca
    orca.root.visible = !!S.orca;
    if (S.orca) {
      const o = S.orca;
      orca.root.position.set(...o.at);
      orca.root.rotation.set(0, o.yaw ?? 0, 0);
      orca.body.rotation.set(Math.sin(C * 2.2) * 0.05, (o.wiggle ? Math.sin(C * 10) * 0.08 : 0), 0);
      orca.tail.rotation.x = Math.sin(C * (o.wiggle ? 12 : 4)) * 0.35;
      faceOf(orca, "orca", o.face ?? { mouth: "smile", worry: -0.3 }, 9);
    }

    // ---- the sea world moves
    if (under) {
      for (const { k: kelp, seed } of kelps) kelp.rotation.set(Math.sin(C * 0.9 + seed) * 0.12, 0, Math.sin(C * 0.7 + seed) * 0.18);
      for (const j of jellies) {
        j.j.position.y = j.y + Math.sin(C * 0.8 + j.seed) * 0.6;
        j.j.scale.set(1 + Math.sin(C * 2.4 + j.seed) * 0.08, 1 - Math.sin(C * 2.4 + j.seed) * 0.08, 1 + Math.sin(C * 2.4 + j.seed) * 0.08);
        j.legs.forEach((l, i) => (l.rotation.z = Math.sin(C * 2 + i + j.seed) * 0.25));
      }
    }
    const [eyeAt, aim] = cam;
    rays.forEach((r, i) => {
      r.visible = under;
      if (!under) return;
      const span = 44;
      const x = aim[0] - span / 2 + ((i * 3.4 + hash(i + 150) * 3 - aim[0] * 0.3) % span + span) % span;
      r.position.set(S.cave ? lerp(x, OX - 12, 0.85) : x, -14, -4 - hash(i + 151) * 10);
      r.lookAt(eyeAt[0], r.position.y, eyeAt[2]);
      r.rotateZ(0.18 + Math.sin(C * 0.4 + i) * 0.05);
      r.material.opacity = (S.cave ? 0.35 : 0.2) * (0.7 + 0.3 * Math.sin(C * 0.9 + i * 1.7));
    });
    holeLight.visible = !!S.cave;
    // fish swim in schools around what we look at
    for (let i = 0; i < FISH; i++) {
      if (!under || S.cave) {
        dummy.scale.setScalar(0);
      } else {
        const school = i % 4;
        const a = C * (0.5 + school * 0.1) * (school % 2 ? 1 : -1) + (i / FISH) * TAU * 3 + school;
        const r = 2.5 + school * 0.9 + hash(i + 160) * 1.2;
        const cx = aim[0] + [-5, 6, -2, 9][school];
        const cy = aim[1] + [1.5, -1, -2.5, 2][school] + Math.sin(C + i) * 0.4;
        const cz = aim[2] + [-6, -9, -3, -12][school];
        dummy.position.set(cx + Math.cos(a) * r, cy + Math.sin(a * 2) * 0.5, cz + Math.sin(a) * r * 0.7);
        dummy.rotation.set(0, -a + (school % 2 ? 0 : Math.PI), 0);
        dummy.scale.set(0.16, 0.2, 0.34);
      }
      dummy.updateMatrix();
      fishBody.setMatrixAt(i, dummy.matrix);
      dummy.translateZ(-0.36);
      dummy.rotateX(Math.PI / 2);
      dummy.scale.set(dummy.scale.x * 1.2, dummy.scale.z * 0.9, dummy.scale.y * 0.6);
      dummy.updateMatrix();
      fishTail.setMatrixAt(i, dummy.matrix);
    }
    fishBody.instanceMatrix.needsUpdate = fishTail.instanceMatrix.needsUpdate = true;
    // bubbles: a trail behind a swimmer, a burst, or a few drifting up
    const swimmer = S.B?.at ?? aim;
    for (let i = 0; i < BUBBLES; i++) {
      if (!under) {
        dummy.scale.setScalar(0);
      } else {
        const age = (C * 0.6 + hash(i + 170)) % 1;
        let p;
        if (S.fx.trail && i < 50) {
          const back = (i / 50) * 3;
          const dir = S.B ? Math.sin(S.B.yaw ?? 0) : 1;
          p = [swimmer[0] - dir * back * 1.2 + (hash(i + 171) - 0.5) * 0.5, swimmer[1] + 0.4 + age * 0.6 + (hash(i + 172) - 0.5) * 0.4, swimmer[2] + (hash(i + 173) - 0.5) * 0.6];
        } else if (S.fx.bubbleBurst !== undefined && i < 70) {
          const from = S.pup?.swim ? S.pup.at : swimmer;
          p = [from[0] + (hash(i + 174) - 0.5) * 1.6, from[1] + 0.6 + age * 4, from[2] + 0.4 + (hash(i + 175) - 0.5) * 1.2];
        } else {
          p = [aim[0] + (hash(i + 176) - 0.5) * 22, aim[1] - 6 + age * 14, aim[2] - 2 - hash(i + 177) * 10];
        }
        dummy.position.set(...p);
        dummy.scale.setScalar(0.05 + hash(i + 178) * 0.12);
      }
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    // snow that falls; in the wind it flies sideways
    const flakePos = flakeGeo.attributes.position;
    const flakesOn = Math.round(FLAKES * (S.snow || (S.mode === "night" ? 0.12 : 0)));
    flakes.visible = !under && flakesOn > 0;
    if (flakes.visible) {
      for (let i = 0; i < FLAKES; i++) {
        if (i >= flakesOn) {
          flakePos.setXYZ(i, 0, -50, 0);
          continue;
        }
        const fall = (hash(i + 200) * 16 + C * (1.1 + hash(i + 201) * 0.8) * (S.wind ? 2 : 1)) % 16;
        const span = 30;
        const x = ((hash(i + 202) * span + C * (S.wind ?? 0) * (0.6 + hash(i + 203) * 0.6)) % span) - span / 2;
        flakePos.setXYZ(i, aim[0] + x + Math.sin(C + i) * 0.3, aim[1] + 10 - fall, aim[2] + (hash(i + 204) - 0.5) * 24);
      }
      flakePos.needsUpdate = true;
    }
    // splashes, snow puffs and flying feathers
    const burst = (mesh, count, from, age, speed, size, gravity) => {
      for (let i = 0; i < mesh.count; i++) {
        if (i >= count || age === undefined || age < 0 || age > 1.8) {
          dummy.scale.setScalar(0);
        } else {
          const a = hash(i + 220) * TAU;
          const up = speed * (0.6 + hash(i + 221) * 0.8);
          const out = speed * 0.45 * (0.4 + hash(i + 222));
          const y = from[1] + up * age - gravity * age * age;
          dummy.position.set(from[0] + Math.cos(a) * out * age, y, from[2] + Math.sin(a) * out * age);
          dummy.scale.setScalar(y < from[1] - 0.3 ? 0 : size * (0.6 + hash(i + 223) * 0.8) * (1 - age / 2));
        }
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    burst(splashDrops, 60, S.fx.splash?.[0] ?? [0, 0, 0], S.fx.splash?.[1], 6, 0.16, 4.9);
    burst(puffs, 24, S.fx.puff?.[0] ?? [0, 0, 0], S.fx.puff?.[1], 2.6, 0.3, 2.2);
    for (let i = 0; i < flying.count; i++) {
      const f = S.fx.flying;
      if (!f) dummy.scale.setScalar(0);
      else {
        const [[x, y, z], age] = f;
        const life = (age * 0.5 + hash(i + 240)) % 3;
        dummy.position.set(x - 1 - life * (1 + hash(i + 241)) + Math.sin(C * 2 + i) * 0.4, y + 2.6 - life * 0.9 + Math.sin(C * 3 + i) * 0.2, z + (hash(i + 242) - 0.5) * 3);
        dummy.rotation.set(C * 2 + i, i, Math.sin(C * 3 + i));
        dummy.scale.set(0.05, 0.02, 0.24);
      }
      dummy.updateMatrix();
      flying.setMatrixAt(i, dummy.matrix);
    }
    flying.instanceMatrix.needsUpdate = true;
    shower(S.rain ?? -1);

    // ---- camera, and the sun that follows it so the shadows stay
    camera.position.set(...eyeAt);
    camera.lookAt(...aim);
    sun.position.set(aim[0] + (under ? 4 : 9), aim[1] + (under ? 30 : 20), aim[2] + (under ? 6 : 13));
    sun.target.position.set(aim[0], aim[1] - 1, aim[2]);
    sun.target.updateMatrixWorld();
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0);

    // ---- words that belong to the picture
    const words = WORDS[stage.lang];
    if (step === "hook") words.title.forEach((row, i) => write(row, 540, 1440 + i * 150, Math.min(124, (124 * 960) / widthOf(row, 124)), i ? "#ffd028" : "#6fe0ff", spring(t * 1.7 + 0.2 - i * 0.22)));
    if (S.fx.tryNo && t < 2.6) {
      const label = `${words.try} ${S.fx.tryNo}`;
      write(label, 540, 330, 120, ["#ff4a8a", "#ffd028", "#2fcf4a", "#4ab8ff", "#b77bff"][S.fx.tryNo - 1], spring(t * 1.8) * (t > 2.2 ? 1 - (t - 2.2) / 0.4 : 1), Math.sin(C * 3) * 0.03);
    }
    if (S.fx.word && S.fx.word[1] > 0 && S.fx.word[1] < 1.6) write(words[S.fx.word[0]], 540, 700, 210, "#ffffff", spring(S.fx.word[1] * 2.2) * (S.fx.word[1] > 1.3 ? 1 - (S.fx.word[1] - 1.3) / 0.3 : 1), -0.08);
    if (step === "end") write(words.end, 540, 380, 160, "#ffd028", spring((t - 1.2) * 1.2), Math.sin(C * 1.6) * 0.02);
    return out;
  };
  return { render };
}
