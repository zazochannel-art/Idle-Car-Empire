// The 3D nursery song of scripts/story-video.mjs (STORY=sea): a little submarine counts its friends, one
// whale, two crabs, three fish and four starfish; in the chorus they all dance together. The picture
// depends only on the clock it is given.
import * as THREE from "three";
import { band, clamp, ease, hash, kit, lerp, PAINT, spring, TAU } from "./story-kit.js";

export { load } from "./story-kit.js";

const CHORUS = 72; // the beat it starts on
/** Where each friend stands when it is counted, and where it goes when the others come. */
const FRIENDS = [
  [{ kind: "whale", stage: [0, 3.5, 1], home: [-4.6, 9.4, -13], dance: [-0.4, 9.2, -7] }],
  [-1.25, 1.25].map((x) => ({ kind: "crab", stage: [x, 0, 4.2], home: [x * 3.1, 0, -7], dance: [x * 1.2, 0, 4.6] })),
  [-1.75, 0, 1.75].map((x, i) => ({ kind: "fish", stage: [x, 3 + (i % 2) * 1.15, 2.4], home: [x * 1.5, 7.2 + (i % 2) * 0.9, -5], dance: [[-2.75, 5.5, 1], [2.75, 6.9, 0], [2.85, 5, 1]][i] })),
  [-1.8, -0.66, 0.66, 1.8].map((x, i) => ({ kind: "star", stage: [x, i % 3 ? 3.7 : 2.1, 3.2], home: [x, 2, 0], dance: [[-2.7, 3.5, 2.6], [-0.85, 3.05, 3], [0.85, 3.05, 3], [2.7, 3.3, 2.6]][i] })),
];

export function make(W, H) {
  const { renderer, scene, camera, out, g, picture, gloss, mesh, ball, tube, pill, group, eye, laugh, dummy, shower, write, widthOf, title, lyrics } = kit(W, H, {
    sky: [[0, "#d2fbff"], [0.16, "#7fe9fb"], [0.5, "#2fb4ee"], [1, "#1577cf"]],
    fog: ["#3fb9ec", 20, 74],
    glow: ["#d8fbff", "#ffdca0", 1.35],
  });

  // ---- the sand, with the light of the waves on it, and what grows there
  const sand = mesh(scene, new THREE.PlaneGeometry(220, 220, 90, 90), new THREE.MeshStandardMaterial({ color: "#ffe2a0", roughness: 1 }), 0, 0, -50);
  const hump = sand.geometry.attributes.position;
  for (let i = 0; i < hump.count; i++) {
    const x = hump.getX(i);
    hump.setZ(i, Math.abs(x) < 7 ? 0 : Math.sin(x * 0.4) * Math.cos(hump.getY(i) * 0.3) * 0.5 - 0.1);
  }
  sand.geometry.computeVertexNormals();
  sand.rotation.x = -Math.PI / 2;
  const ripples = picture(512, 512, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "rgba(255,255,255,.75)";
    c.filter = "blur(3px)";
    // rings around a grid of points that repeats at the edges
    for (let i = 0; i < 25; i++) {
      const x = ((i % 5) + 0.5 + (hash(i) - 0.5) * 0.5) * 102.4;
      const y = (Math.floor(i / 5) + 0.5 + (hash(i + 50) - 0.5) * 0.5) * 102.4;
      c.lineWidth = 5 + hash(i + 9) * 6;
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        c.beginPath();
        for (let p = 0; p <= 24; p++) {
          const a = (p / 24) * TAU;
          const r = 52 + 10 * Math.sin(a * 3 + i) + 6 * Math.sin(a * 5 + i * 2);
          c.lineTo(x + dx + Math.cos(a) * r, y + dy + Math.sin(a) * r);
        }
        c.stroke();
      }
    }
  });
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
  ripples.repeat.set(14, 14);
  const waves = mesh(scene, new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: ripples, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.05, -40);
  waves.rotation.x = -Math.PI / 2;
  waves.castShadow = waves.receiveShadow = false;

  const passing = [];
  const LOOP = 76;
  const CORAL = ["#ff5c9a", "#ff8a3d", "#a66bff", "#ffcf2e", "#ff5050", "#35d6b0"];
  for (let i = 0; i < 50; i++) {
    const side = i % 2 ? 1 : -1;
    const it = group(scene, side * (4.6 + hash(i) * 8), 0, 0);
    const kind = Math.floor(i / 2) % 5;
    const s = 0.8 + hash(i + 1) * 0.7;
    const color = CORAL[Math.floor(hash(i + 2) * 6)];
    const weeds = [];
    if (kind === 0) {
      // a branching coral
      for (let n = 0; n < 6; n++) {
        const arm = group(it, 0, 0, 0);
        arm.rotation.set((hash(i + n) - 0.5) * 0.9, n, (hash(i + n + 9) - 0.5) * 1.1);
        pill(arm, 0.2 * s, (1.2 + hash(n + i) * 1.1) * s, color, 0, 0.9 * s, 0);
        ball(arm, 0.28 * s, 0.28 * s, 0.28 * s, color, 0, (1.75 + hash(n + i) * 0.5) * s, 0);
      }
    } else if (kind === 1 || kind === 3) {
      // weeds that swing
      for (let n = 0; n < 4; n++) {
        const weed = [];
        let on = group(it, (n - 1.5) * 0.45, 0, (hash(i + n) - 0.5) * 0.8);
        for (let p = 0; p < 6; p++) {
          const leaf = ball(on, 0.19 * s, 0.36 * s, 0.08 * s, ["#2fcf6a", "#17a86a", "#8ae04a"][(i + n) % 3], 0, 0.3 * s, 0);
          leaf.rotation.y = p * 0.5;
          const next = group(on, 0, 0.52 * s, 0);
          weed.push(on);
          on = next;
        }
        weeds.push(weed);
      }
    } else if (kind === 2) {
      for (const [x, z, r] of [[0, 0, 1], [0.9, 0.3, 0.6], [-0.7, 0.5, 0.5]]) ball(it, r * s, r * 0.75 * s, r * s, new THREE.MeshStandardMaterial({ color: ["#8f8bd0", "#7aa6d8"][i % 2], roughness: 0.9 }), x * s, r * 0.3 * s, z * s);
      for (let n = 0; n < 5; n++) ball(it, 0.16, 0.16, 0.16, CORAL[(n + i) % 6], (hash(n + i) - 0.5) * 1.4 * s, (0.75 + hash(n) * 0.2) * s, 0.45 * s);
    } else {
      // an anemone
      tube(it, 0.55 * s, 0.6 * s, color, 0, 0.3 * s, 0, 0.45 * s);
      for (let n = 0; n < 14; n++) {
        const a = (n / 14) * TAU;
        const arm = pill(it, 0.09 * s, 0.6 * s, "#fff0f6", Math.cos(a) * 0.42 * s, 0.9 * s, Math.sin(a) * 0.42 * s);
        arm.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
        ball(it, 0.13 * s, 0.13 * s, 0.13 * s, color, Math.cos(a) * 0.66 * s, 1.22 * s, Math.sin(a) * 0.66 * s);
      }
    }
    passing.push({ it, weeds, z: (i / 50) * LOOP, sway: hash(i + 70) * TAU });
  }
  for (let i = 0; i < 12; i++) {
    const r = 7 + hash(i) * 8;
    ball(scene, r, r * (0.5 + hash(i + 3) * 0.5), r * 0.7, new THREE.MeshStandardMaterial({ color: ["#3f8fd8", "#4aa6e0", "#5a7fd0"][i % 3], roughness: 1 }), (i % 2 ? 1 : -1) * (12 + hash(i + 8) * 16), -1, -38 - hash(i + 5) * 18).castShadow = false;
  }

  const BUBBLES = 90;
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshPhysicalMaterial({ color: "#e8fcff", roughness: 0.05, transparent: true, opacity: 0.42, clearcoat: 1, emissive: "#bff2ff", emissiveIntensity: 0.25, depthWrite: false }), BUBBLES);
  bubbles.frustumCulled = false;
  scene.add(bubbles);

  // ---- the submarine
  const sub = group(scene);
  const hull = group(sub);
  ball(hull, 1.75, 1.6, 2.5, "#ff5c9a", 0, 0, 0);
  const belly = mesh(hull, new THREE.SphereGeometry(1, 40, 20, 0, TAU, Math.PI * 0.62, Math.PI * 0.38), "#fff3d6", 0, 0, 0);
  belly.scale.set(1.78, 1.63, 2.53);
  mesh(hull, new THREE.TorusGeometry(1.63, 0.1, 14, 60), "#ffcf1f", 0, 0, -0.7).scale.set(1.03, 0.95, 1);
  tube(hull, 0.75, 0.9, "#ffcf1f", 0, 1.7, -0.4, 0.66);
  tube(hull, 0.82, 0.18, "#ffffff", 0, 2.15, -0.4);
  const scope = group(hull, 0.15, 2.2, -0.4);
  tube(scope, 0.13, 1, "#35b8ff", 0, 0.5, 0);
  const lens = tube(scope, 0.2, 0.5, "#35b8ff", 0, 1, 0.16, 0.26);
  lens.rotation.x = Math.PI / 2;
  ball(scope, 0.2, 0.2, 0.08, "#ffffff", 0, 1, 0.42);
  for (const d of [-1, 1]) for (const z of [-0.5, 0.75]) {
    const ring = mesh(hull, new THREE.TorusGeometry(0.34, 0.09, 12, 36), "#ffffff", d * 1.66, 0.2, z);
    ring.rotation.y = Math.PI / 2 - d * z * 0.2;
    ball(hull, 0.1, 0.32, 0.32, gloss("#8fe6ff", { roughness: 0.08 }), d * 1.63, 0.2, z);
  }
  const subEyes = [-0.6, 0.6].map((x) => {
    const e = eye(hull, 0.5, x, 0.5, 2.06, "#2a8fe0");
    e.rotation.set(-0.15, x * 0.45, 0);
    return e;
  });
  const subMouth = group(hull, 0, -0.16, 2.46);
  const subLaugh = mesh(subMouth, laugh, "#7d1630", 0, 0, 0);
  subLaugh.scale.set(0.72, 0.85, 0.8);
  ball(subMouth, 0.2, 0.1, 0.05, "#ff6f88", 0, -0.27, 0.06);
  for (const d of [-1, 1]) {
    ball(hull, 0.26, 0.17, 0.1, "#ffc0d4", d * 1.06, 0.02, 2).rotation.y = d * 0.6;
    const fin = ball(hull, 0.95, 0.12, 0.5, "#35b8ff", d * 1.95, -0.35, -0.6);
    fin.rotation.z = -d * 0.35;
  }
  const screw = group(hull, 0, 0, -2.7);
  for (let n = 0; n < 4; n++) {
    const blade = group(screw);
    blade.rotation.z = (n / 4) * TAU;
    ball(blade, 0.26, 0.62, 0.09, "#35b8ff", 0, 0.6, 0);
  }
  ball(screw, 0.24, 0.24, 0.3, "#ffffff", 0, 0, 0);

  // ---- the friends
  const mouthOf = (parent, x, y, z, s) => {
    const jaw = group(parent, x, y, z);
    mesh(jaw, laugh, "#7d1630", 0, 0, 0).scale.set(s, s * 1.1, 0.6);
    ball(jaw, s * 0.28, s * 0.15, 0.03, "#ff6f88", 0, -s * 0.36, 0.05);
    return jaw;
  };
  const BUILD = {
    whale: (it) => {
      const skin = gloss("#2f8cff");
      ball(it, 1.75, 1.45, 2.1, skin, 0, 0, 0);
      const front = mesh(it, new THREE.SphereGeometry(1, 40, 20, 0, TAU, Math.PI * 0.6, Math.PI * 0.4), "#eaf8ff", 0, 0, 0);
      front.scale.set(1.78, 1.48, 2.13);
      const tail = group(it, 0, 0.15, -1.6);
      for (let n = 0; n < 6; n++) ball(tail, 0.95 - n * 0.13, 0.85 - n * 0.12, 0.6, skin, 0, n * n * 0.085, -n * 0.34);
      const fluke = group(tail, 0, 2.3, -1.75);
      for (const d of [-1, 1]) ball(fluke, 0.85, 0.2, 0.46, skin, d * 0.66, 0.15, 0).rotation.z = d * 0.4;
      const arms = [-1, 1].map((d) => {
        const a = group(it, d * 1.55, -0.45, 0.5);
        ball(a, 0.75, 0.15, 0.42, skin, d * 0.55, 0, 0);
        return a;
      });
      const eyes = [-1, 1].map((d) => {
        const e = eye(it, 0.36, d * 0.86, 0.35, 1.72, "#1c5fc0");
        e.rotation.y = d * 0.4;
        ball(it, 0.25, 0.15, 0.1, "#ff9ab4", d * 1.2, -0.12, 1.52).rotation.y = d * 0.6;
        return e;
      });
      return { tail, arms, eyes, jaw: mouthOf(it, 0, -0.05, 2.03, 0.9), top: 2.6, size: 1 };
    },
    crab: (it, i) => {
      const skin = gloss(["#ff4438", "#ff7a1f"][i]);
      ball(it, 0.92, 0.6, 0.66, skin, 0, 0.75, 0);
      ball(it, 0.6, 0.3, 0.2, "#ffd9b8", 0, 0.5, 0.5);
      const eyes = [-1, 1].map((d) => {
        tube(it, 0.07, 0.5, skin, d * 0.32, 1.4, 0.18);
        ball(it, 0.16, 0.1, 0.06, "#ff9ab4", d * 0.58, 0.78, 0.53);
        return eye(it, 0.24, d * 0.32, 1.72, 0.22, "#3a8f4a");
      });
      const legs = [];
      for (const d of [-1, 1]) for (let n = 0; n < 3; n++) {
        const leg = group(it, d * 0.72, 0.6, 0.25 - n * 0.28);
        ball(leg, 0.36, 0.09, 0.09, skin, d * 0.25, 0.04, 0);
        const shin = ball(leg, 0.08, 0.3, 0.08, skin, d * 0.55, -0.22, 0);
        shin.rotation.z = -d * 0.2;
        legs.push(leg);
      }
      const arms = [-1, 1].map((d) => {
        const a = group(it, d * 0.8, 0.95, 0.2);
        ball(a, 0.12, 0.34, 0.12, skin, 0, 0.25, 0);
        const claw = group(a, 0, 0.72, 0);
        const halves = [-1, 1].map((k) => {
          const h = group(claw);
          ball(h, 0.2, 0.4, 0.17, skin, k * 0.14, 0.22, 0);
          return h;
        });
        a.userData.halves = halves;
        return a;
      });
      return { arms, legs, eyes, jaw: mouthOf(it, 0, 0.74, 0.64, 0.42), top: 2.4, size: 1.08 };
    },
    fish: (it, i) => {
      const skin = gloss(["#ff8a1f", "#b06bff", "#2fd0a8"][i]);
      const fin = gloss(["#ffd028", "#ff8ac4", "#ffe23d"][i]);
      ball(it, 0.62, 0.66, 0.85, skin, 0, 0, 0);
      for (const z of [-0.28, 0.16]) mesh(it, new THREE.TorusGeometry(0.62, 0.08, 10, 40), "#ffffff", 0, 0, z).scale.set(0.97 - Math.abs(z) * 0.2, 1.03 - Math.abs(z) * 0.2, 1);
      const tail = group(it, 0, 0, -0.75);
      for (const d of [-1, 1]) ball(tail, 0.09, 0.5, 0.3, fin, 0, d * 0.3, -0.25).rotation.x = d * 0.6;
      ball(it, 0.08, 0.36, 0.42, fin, 0, 0.68, -0.1).rotation.x = -0.4;
      const arms = [-1, 1].map((d) => {
        const a = group(it, d * 0.58, -0.12, 0.1);
        ball(a, 0.3, 0.2, 0.07, fin, d * 0.22, 0, 0);
        return a;
      });
      const eyes = [-1, 1].map((d) => {
        const e = eye(it, 0.24, d * 0.3, 0.2, 0.66, ["#7a3a10", "#2f5fd0", "#8a3fb0"][i]);
        e.rotation.y = d * 0.3;
        ball(it, 0.13, 0.08, 0.06, "#ff9ab4", d * 0.42, -0.08, 0.64);
        return e;
      });
      return { tail, arms, eyes, jaw: mouthOf(it, 0, -0.14, 0.82, 0.36), top: 1.25, size: 1.05 };
    },
    star: (it, i) => {
      const color = ["#ff5c9a", "#ffd028", "#ff8a2b", "#7be04a"][i];
      const skin = gloss(color, { emissive: color, emissiveIntensity: 0 });
      const flat = new THREE.Shape();
      const at = (p) => [Math.sin((p / 10) * TAU) * (p % 2 ? 0.46 : 0.86), Math.cos((p / 10) * TAU) * (p % 2 ? 0.46 : 0.86)];
      flat.moveTo(...at(0.5).map((v) => v * 0.8));
      for (let p = 0; p < 10; p++) {
        // round points, round corners
        const [x, y] = at(p + 1);
        const [nx, ny] = at(p + 2);
        flat.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
      }
      const m = mesh(it, new THREE.ExtrudeGeometry(flat, { depth: 0.16, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 8, curveSegments: 10 }), skin, 0, 0, -0.1);
      m.scale.setScalar(1);
      for (let p = 0; p < 10; p += 2) for (const r of [0.52, 0.72]) ball(it, 0.06, 0.06, 0.04, "#fff6dc", Math.sin((p / 10) * TAU) * r, Math.cos((p / 10) * TAU) * r, 0.27);
      const eyes = [-1, 1].map((d) => {
        ball(it, 0.1, 0.06, 0.05, "#ff8fa8", d * 0.36, -0.06, 0.28);
        return eye(it, 0.17, d * 0.19, 0.12, 0.27, "#5a3a1a");
      });
      return { eyes, arms: [], skin, jaw: mouthOf(it, 0, -0.1, 0.3, 0.3), top: 1.35, size: 0.82 };
    },
  };
  const friends = FRIENDS.map((list, verse) =>
    list.map((f, i) => {
      const it = group(scene);
      return { ...f, verse, i, it, ...BUILD[f.kind](it, i) };
    }),
  );

  const DROPS = 40;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), gloss("#dff8ff", { emissive: "#9fe6ff", emissiveIntensity: 0.4 }), DROPS);
  drops.frustumCulled = false;
  scene.add(drops);

  const point = new THREE.Vector3();
  const onPicture = (x, y, z) => {
    point.set(x, y, z).project(camera);
    return [(point.x + 1) * 540, (1 - point.y) * 960];
  };

  const render = ({ stage, local, clock }) => {
    const { part, song } = stage;
    const T = clock / song.beat;
    const t = Math.max(0, local);
    const b = t / song.beat;
    const verse = part >= 1 && part <= 4 ? part - 1 : -1;
    const party = part >= 5;
    const far = clock * 2.6;
    const bounce = Math.abs(Math.sin(T * Math.PI * 0.5 + Math.PI / 2)) ** 0.8;
    const beatHit = Math.max(0, 1 - (T % 1) / 0.45); // strong right on every beat

    // ---- the sea bed
    for (const p of passing) {
      p.it.position.z = 12 - ((p.z + far) % LOOP);
      p.it.scale.y = 1 + 0.05 * bounce;
      for (const weed of p.weeds) weed.forEach((leaf, n) => (leaf.rotation.z = Math.sin(clock * 2 + p.sway - n * 0.5) * 0.13));
    }
    ripples.offset.set(Math.sin(clock * 0.5) * 0.06, (far / 120) * 14 + Math.cos(clock * 0.7) * 0.05);
    for (let i = 0; i < BUBBLES; i++) {
      const life = (hash(i + 3) * 16 + clock * (1.6 + hash(i) * 2)) % 16;
      const s = (0.07 + hash(i + 8) ** 3 * 0.4) * clamp(life);
      dummy.position.set((hash(i + 21) - 0.5) * 17 + Math.sin(clock * 2 + i) * 0.25, life - 0.3, 8 - hash(i + 33) * 26);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s * (1 + 0.08 * Math.sin(clock * 6 + i)), s);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;

    // ---- the submarine dives in, then swims behind its friends
    const dive = part === 0 ? spring(t * 0.9) : 1;
    const behind = verse >= 0 ? 1 : part === 0 ? ease((b - 6.4) / 1.6) : 1 - ease(b / 2);
    const bob = Math.sin(T * Math.PI * 0.5) * 0.22;
    const center = party ? [0, 5.3, -1.4] : [0, 4.3, 1.6];
    const roll = part === 5 ? ease((b - 8) / 3) * TAU : 0;
    sub.position.set(lerp(center[0], 1.7, behind), lerp(center[1], 7.3, behind) + bob + (1 - dive) * 7, lerp(center[2], -6.5, behind));
    sub.rotation.set(0.04 * Math.sin(T * Math.PI * 0.25), 0.28 + Math.sin(clock * 0.9) * 0.16, Math.sin(T * Math.PI * 0.5) * 0.06 + (1 - dive) * 0.4 + roll);
    hull.scale.set(1 + 0.02 * (1 - bounce), 1 + 0.04 * bounce, 1);
    screw.rotation.z = clock * 9;
    scope.rotation.y = Math.sin(clock * 1.3) * 0.9;
    const calls = part === 0 && b > 0.3 && b < 5;
    subMouth.scale.set(1, calls ? 0.9 + 0.5 * Math.abs(Math.sin(clock * 11)) : 0.75 + 0.35 * bounce, 1);
    subEyes.forEach((e) => {
      e.scale.y = (clock + 0.4) % 2.9 < 0.12 ? 0.08 : 1;
      e.rotation.x = verse >= 0 ? 0.25 : -0.1;
    });

    // ---- the friends: each comes in on its beat, dances, then makes room for the next
    const singing = (stage.rows ?? []).flat().some((c) => c.notes.some((n) => clock >= n.at && clock < n.at + n.long * 0.75));
    const act = verse >= 0 && b >= 8 && b < 11 ? Math.max(0, 1 - ((b - 8) % 1) / 0.7) : 0; // the three sounds of the second line
    const called = part === 5 && b < 8 ? Math.floor(b / 2) : -1; // "one and two and three and four"
    for (const f of friends.flat()) {
      const mine = verse === f.verse;
      f.it.visible = party || verse > f.verse || (mine && b > f.i - 0.05);
      if (!f.it.visible) continue;
      const enter = mine ? spring((b - f.i) * song.beat * 1.7 + 0.04) : 1;
      const away = verse > f.verse ? (verse === f.verse + 1 ? ease(b / 2.2) : 1) : 0;
      const join = party ? ease((T - CHORUS) / 2.4) : 0;
      const p = f.stage.map((v, n) => lerp(lerp(v, f.home[n], f.verse === 3 ? 0 : party ? 1 : away), f.dance[n], join));
      const phase = f.i * 0.5 + f.verse * 0.3;
      const dance = Math.sin((T + phase * 0.4) * Math.PI);
      const star = mine || party;
      const jump = called === f.verse ? Math.sin(clamp((b - called * 2) / 1.3) * Math.PI) * (f.kind === "whale" ? 0.5 : 0.8) : 0;
      const x = p[0] + (mine ? (1 - Math.min(1, enter)) * (f.i % 2 ? 5 : -5) : 0);
      const front = mine && b > 8 ? 1 : 0;
      let y = p[1] + jump;
      if (f.kind === "crab") y += Math.abs(dance) * (star ? 0.32 : 0.12);
      else y += Math.sin(clock * 2.2 + phase * 3) * 0.16 + dance * (star ? 0.12 : 0.05);
      const step = f.kind === "crab" ? Math.sin(T * Math.PI * 0.5 + f.i * Math.PI) * 0.22 : f.kind === "fish" ? Math.sin(T * Math.PI * 0.5) * 0.2 : 0;
      f.it.position.set(x + step, y, p[2]);
      f.it.scale.setScalar(f.size * (mine ? Math.max(0.01, enter) : 1) * (1 + (f.kind === "star" ? 0.16 : 0.06) * (mine ? act : 0)) * (party && f.kind === "star" ? 0.85 : 1));
      const turn = { whale: -0.5, crab: 0, fish: -0.62, star: 0 }[f.kind];
      f.it.rotation.set(0, turn + Math.sin(clock * 1.4 + phase) * 0.14, dance * (f.kind === "star" ? 0.2 : 0.07));
      if (f.kind === "star" && front) f.it.rotation.z += ease((b - 11) / 2.4) * TAU;
      if (f.kind === "fish" && front) f.it.rotation.y += ease((b - 11) / 2.4) * TAU;
      if (f.kind === "fish" && party) f.it.rotation.y = f.i === 0 ? 0.6 : -0.6;

      f.jaw.scale.set(1, singing && star ? 0.8 + 0.6 * Math.abs(Math.sin(clock * 12 + f.i)) : 0.6, 1);
      f.eyes.forEach((e) => (e.scale.y = (clock + phase) % 3.1 < 0.12 || (f.kind === "star" && mine && act > 0.55) ? 0.08 : 1));
      if (f.tail) f.tail.rotation.y = Math.sin(clock * (f.kind === "whale" ? 3 : 10) + f.i) * 0.35;
      if (f.kind === "whale") {
        f.tail.rotation.x = Math.sin(clock * 3) * 0.1 - (mine ? act * 0.35 : 0);
        f.tail.rotation.z = mine && b > 8 ? Math.sin(T * Math.PI) * 0.45 : 0;
      }
      f.arms.forEach((a, n) => {
        const s = n ? 1 : -1;
        if (f.kind === "crab") {
          a.rotation.z = -s * (0.75 + Math.sin(T * Math.PI + n) * 0.2);
          const open = star ? (mine && b >= 8 && b < 11 ? act : 0.5 + 0.5 * Math.sin(T * TAU)) : 0.3;
          a.userData.halves.forEach((h, k) => (h.rotation.z = (k ? -1 : 1) * (0.08 + 0.42 * open)));
        } else a.rotation.z = s * (0.25 + Math.sin(clock * 7 + n + f.i) * 0.35);
      });
      f.legs?.forEach((l, n) => (l.rotation.z = Math.sin(clock * 12 + n * 1.3) * 0.16));
      if (f.skin) f.skin.emissiveIntensity = mine ? (b > 8 ? 0.2 + act * 0.75 : 0.12) : 0.15 + 0.25 * beatHit;
    }

    // ---- water from the whale, bubbles from the fish
    const whale = friends[0][0];
    const fishes = friends[2];
    const spout = (verse === 0 && b > 8) || part === 5 || (part === 6 && b < 4);
    const blub = verse === 2 && b > 8;
    drops.visible = spout || blub;
    if (drops.visible) {
      for (let i = 0; i < DROPS; i++) {
        const age = (clock * 1.1 + i / DROPS) % 1;
        if (spout) {
          const a = hash(i) * TAU;
          const wide = 0.5 + hash(i + 5) * 1.3;
          dummy.position.set(whale.it.position.x + Math.cos(a) * wide * age, whale.it.position.y + 1.35 + (6.4 * age - 6.6 * age * age) * (0.7 + hash(i + 2) * 0.35), whale.it.position.z + 0.1 + Math.sin(a) * wide * age);
          dummy.scale.setScalar(0.17 * (1 - age * 0.55));
        } else {
          const f = fishes[i % 3].it.position;
          dummy.position.set(f.x - 0.5 - age * 0.35 + Math.sin(clock * 5 + i) * 0.14, f.y + age * 3.4, f.z + 0.75);
          dummy.scale.setScalar((0.07 + hash(i) * 0.14) * Math.min(1, age * 6) * (1 - age ** 4));
        }
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        drops.setMatrixAt(i, dummy.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    }
    shower(party ? clock - song.starts[5] : -1);

    // ---- the camera
    const drift = Math.sin(clock * 0.45);
    const start = part === 0 ? 1 - ease(t / 2) : 0;
    const eyeAt = new THREE.Vector3(1.2 + drift * 1.2, 5 - start * 1.6, 19.5 + start * 3);
    const aim = new THREE.Vector3(0, 5.2, 0);
    if (verse >= 0) {
      const low = verse === 1 ? 1 : 0;
      const close = ease((b - 7.4) / 1.4) * (1 - ease((b - 14) / 2));
      const inAt = part === 1 ? ease(b / 2) : 1;
      aim.lerp(new THREE.Vector3(0, low ? 4.2 : 5, 0), inAt);
      eyeAt.lerp(new THREE.Vector3(1 + drift, low ? 4 : 4.6, 18.4), close);
      aim.lerp(new THREE.Vector3(0, low ? 3.6 : 4.5, 1), close);
    }
    if (party) {
      const k = ease((clock - song.starts[5]) / 1.6);
      eyeAt.lerp(new THREE.Vector3(Math.sin((clock - song.starts[5]) * 0.7) * 3, 5.4, 23.5), k);
      aim.lerp(new THREE.Vector3(0, 5.6, 0), k);
    }
    camera.position.copy(eyeAt);
    camera.lookAt(aim);
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0);
    // sunlight falls through the water
    g.save();
    g.globalCompositeOperation = "screen";
    for (let i = 0; i < 6; i++) {
      const x = 60 + i * 210 + Math.sin(clock * 0.5 + i * 2) * 60;
      const ray = g.createLinearGradient(0, 0, 0, 1500);
      ray.addColorStop(0, `rgba(230,255,255,${0.2 + 0.07 * Math.sin(clock * 1.1 + i)})`);
      ray.addColorStop(1, "rgba(200,245,255,0)");
      g.fillStyle = ray;
      g.beginPath();
      g.moveTo(x - 40, -10);
      g.lineTo(x + 55, -10);
      g.lineTo(x + 10 - i * 30 + 190, 1500);
      g.lineTo(x - 130 - i * 30, 1500);
      g.fill();
    }
    g.restore();

    // ---- the numbers and the words
    const TINT = ["#2f8cff", "#ff4438", "#a04bff", "#ff9d00"];
    if (verse >= 0 && b < 7.9)
      for (const f of friends[verse]) {
        const at = b - f.i;
        if (at < 0) continue;
        const [x, y] = onPicture(f.it.position.x, f.it.position.y + f.top * f.size, f.it.position.z);
        write(String(f.i + 1), x, y - 40, verse === 0 ? 260 : 170, TINT[verse], spring(at * song.beat * 2 + 0.05) * (1 - ease((b - 7.3) / 0.6)), Math.sin(clock * 5 + f.i) * 0.1);
      }
    if (called >= 0 && called < 4) {
      const list = friends[called];
      const x = list.reduce((s, f) => s + f.it.position.x, 0) / list.length;
      const top = Math.max(...list.map((f) => f.it.position.y + f.top * f.size * 0.8));
      const [px, py] = onPicture(called === 2 ? 0 : x, called === 2 ? 5.2 : top, list[0].it.position.z);
      const k = b - called * 2;
      write(String(called + 1), px, Math.max(620, py), 330, TINT[called], spring(k * song.beat * 1.9 + 0.05) * (1 - ease((k - 1.6) / 0.4)), -0.06);
    }
    if (stage.title) title(stage.title, t, clock, part === 0);
    if (stage.rows) {
      lyrics(stage.rows, b, clock, song.beat, verse >= 0 ? TINT[verse] : PAINT[3]);
      if (verse >= 0 && b > 8 && b < 15) {
        const s = spring((b - 8) * song.beat * 1.8) * (1 - ease((b - 14.2) / 0.8)) * (1 + 0.09 * (1 - bounce));
        const word = `${verse + 1} ${song.names[verse]}!`;
        if (s > 0.01) write(word, 540, 1590, Math.min(180, (180 * 900) / widthOf(word, 180)), TINT[verse], s, Math.sin(T * Math.PI * 0.5) * 0.05);
      }
    }
    return out;
  };
  return { render };
}

/** The band, with the sounds of the story. */
export const score = (a, dest, timeline, total, options) =>
  band(a, dest, timeline, options, ({ note, noise, hz, song, B }) => {
    const blop = (at, f, level = 0.3) => note(f, at, 0.13, level, "sine", f * 2.1);
    // the dive
    noise(0.02, 0.7, 0.6, "lowpass", 2600, 260);
    for (let n = 0; n < 9; n++) blop(0.35 + n * 0.1, 300 + hash(n) * 500, 0.2);
    for (let v = 1; v <= 4; v++) {
      const from = song.starts[v];
      for (let n = 0; n < v; n++) {
        blop(from + n * B, 330 + n * 70, 0.45);
        note(hz([0, 4, 7, 12][n] + 24 + song.keys[v]), from + n * B, 0.5, 0.16, "sine");
      }
      for (let n = 0; n < 3; n++) {
        const at = from + (8 + n) * B;
        if (v === 1) noise(at, 0.3, 0.3, "bandpass", 900, 2600);
        if (v === 2) for (const d of [0, 0.07]) note(1900, at + d, 0.035, 0.22, "square", 1500);
        if (v === 3) for (const d of [0, 0.09, 0.17]) blop(at + d, 380 + d * 1500, 0.26);
        if (v === 4) for (const [d, h] of [[0, 24], [0.06, 31]]) note(hz(h + song.keys[v]), at + d, 0.6, 0.12, "sine");
      }
    }
    for (const s of [song.starts[5], song.starts[6]]) {
      noise(s, 0.9, 0.35, "highpass", 5000);
      [0, 4, 7, 12, 16, 19].forEach((h, i) => note(hz(h + 12 + song.keys[5]), s + i * 0.05, 0.5, 0.14, "triangle"));
    }
  });
