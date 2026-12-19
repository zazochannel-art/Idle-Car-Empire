// The cartoon look for the quiz in scripts/story-video.mjs (STORY=toon): a sunny world with an owl
// who asks, and one animal per question that acts out the answer. story-art.js hands over its canvas
// and drawing helpers; everything here depends only on the clock.
window.Toon = ({ g, outline, box, disc, shape, line, limb, at, pop, sky, INK }) => {
  const W = 1080;
  const H = 1920;
  const TAU = Math.PI * 2;
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => {
    const k = clamp(x);
    return k * k * (3 - 2 * k);
  };
  const mix = (a, b, k) => {
    const part = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
    return "rgb(" + [0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * k)).join(",") + ")";
  };
  const oval = (x, y, rx, ry, fill, width = 9, turn = 0) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, turn, 0, TAU);
    if (width) outline(fill, width);
    else {
      g.fillStyle = fill;
      g.fill();
    }
  };
  const curve = (points, color, width) => {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    g.bezierCurveTo(...points.slice(2));
    g.lineCap = "round";
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  };
  const FACE = '"Segoe UI Black", "Arial Black", sans-serif';
  const write = (s, x, y, px, fill, edge = 0, stroke = INK) => {
    g.font = `900 ${px}px ${FACE}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    if (edge) {
      g.lineWidth = edge;
      g.strokeStyle = stroke;
      g.strokeText(s, x, y);
    }
    g.fillStyle = fill;
    g.fillText(s, x, y);
  };
  const fit = (rows, px, room) => {
    g.font = `900 100px ${FACE}`;
    return Math.min(px, ...rows.map((r) => Math.floor((100 * room) / g.measureText(r).width)));
  };
  /** A title whose letters hop in one after another and keep swaying. */
  const hop = (s, x, y, px, fill, t, delay) => {
    g.font = `900 ${px}px ${FACE}`;
    const wide = g.measureText(s).width;
    let left = x - wide / 2;
    [...s].forEach((c, i) => {
      const w = g.measureText(c).width;
      const size = pop(t, delay + i * 0.03, 0.35);
      if (size > 0) at(left + w / 2, y + Math.sin(t * 4 + i * 0.6) * 7, size, Math.sin(t * 3 + i) * 0.04, () => write(c, 0, 0, px, fill, px * 0.24));
      left += w;
      g.font = `900 ${px}px ${FACE}`;
    });
  };

  // ---- faces
  const blinkAt = (now, seed) => (now + seed * 1.7) % 3.1 < 0.13;
  const eye = (x, y, r, now, { look = [0, 0], glad = false, seed = 0, white = "#fff" } = {}) => {
    if (glad) {
      g.beginPath();
      g.arc(x, y + r * 0.35, r * 0.75, Math.PI * 1.1, Math.PI * 1.9);
      outline(null, r * 0.32);
      return;
    }
    if (blinkAt(now, seed)) return line([[x - r * 0.8, y], [x + r * 0.8, y]], INK, r * 0.28);
    disc(x, y, r, white, Math.max(5, r * 0.18));
    oval(x + look[0] * r * 0.3, y + look[1] * r * 0.3, r * 0.6, r * 0.66, INK, 0);
    oval(x + look[0] * r * 0.3 - r * 0.2, y + look[1] * r * 0.3 - r * 0.24, r * 0.22, r * 0.22, "#fff", 0);
    oval(x + look[0] * r * 0.3 + r * 0.2, y + look[1] * r * 0.3 + r * 0.22, r * 0.1, r * 0.1, "#fff", 0);
  };
  const blush = (x, y, r) => oval(x, y, r, r * 0.6, "rgba(255,92,122,.45)", 0);
  /** A smile that opens while the voice speaks. */
  const mouth = (x, y, w, open) => {
    g.beginPath();
    g.moveTo(x - w, y);
    g.quadraticCurveTo(x, y + w * 0.35, x + w, y);
    g.quadraticCurveTo(x, y + w * (0.75 + open * 1.5), x - w, y);
    outline("#8c2038", 7);
    if (open > 0.25) {
      g.save();
      g.clip();
      oval(x, y + w * (0.85 + open * 0.5), w * 0.55, w * 0.42, "#ff7d92", 0);
      g.restore();
    }
  };
  const look = (now) => [Math.sin(now * 1.1) * 0.8, 0.5 + Math.sin(now * 0.7) * 0.4];

  // ---- the animals; (0, 0) is where they stand
  const flamingo = (now, { talk = 0, glad = false, pink = 1 } = {}) => {
    const body = mix("#d9dbe2", "#ff86b6", pink);
    const dark = mix("#b3b7c4", "#f0559a", pink);
    const sway = Math.sin(now * 2.4);
    // legs: one to stand on, one tucked up
    limb([[10, -170], [14, -90], [8, 0]], "#ff9d6b", 16);
    limb([[8, 0], [50, 4]], "#ff9d6b", 14);
    limb([[-30, -170], [-74, -110], [-6, -92]], "#ff9d6b", 16);
    at(0, -260, 1, sway * 0.03, () => {
      for (const [a, l] of [[-0.35, 118], [0, 132], [0.35, 112]])
        at(-118, -6, 1, a + sway * 0.07, () => {
          oval(-l * 0.42, 0, l * 0.6, 30, dark, 9);
        });
      oval(0, 0, 164, 112, body, 10);
      // neck: an S that bends with the sway
      const hx = 152 + sway * 10;
      const hy = -292;
      const neck = [104, -40, 250, -120, 10 + sway * 14, -220, hx - 24, hy];
      curve(neck, INK, 76);
      curve(neck, body, 58);
      oval(70, -20, 74, 60, body, 0);
      // wing
      at(-20, 4, 1, glad ? Math.sin(now * 16) * 0.35 - 0.25 : sway * 0.05, () => {
        oval(-24, 0, 98, 62, dark, 8, 0.15);
        for (const i of [0, 1, 2]) curve([-96 + i * 34, 26, -80 + i * 34, 44, -58 + i * 34, 44, -44 + i * 34, 24], INK, 6);
      });
      at(hx, hy, 1, sway * 0.06 + (glad ? Math.sin(now * 10) * 0.07 : 0), () => {
        // the bent beak, its tip black
        const drop = talk * 22;
        g.beginPath();
        g.moveTo(40, 14);
        g.quadraticCurveTo(116, 24 + drop, 112, 80 + drop);
        g.quadraticCurveTo(64, 66 + drop, 34, 44);
        g.closePath();
        outline("#f7b26b", 8);
        g.beginPath();
        g.moveTo(42, -22);
        g.quadraticCurveTo(152, -22, 138, 96);
        g.quadraticCurveTo(98, 58, 42, 34);
        g.closePath();
        outline("#ffe3c2", 8);
        g.beginPath();
        g.moveTo(134, 36);
        g.quadraticCurveTo(146, 66, 138, 96);
        g.quadraticCurveTo(118, 76, 100, 62);
        g.closePath();
        outline(INK, 6);
        disc(0, 0, 64, body, 10);
        for (const a of [-0.5, 0, 0.5]) at(-20, -52, 1, a - 0.3 + sway * 0.1, () => oval(0, -24, 11, 28, dark, 6));
        eye(14, -12, 25, now, { look: look(now), glad, seed: 1 });
        blush(8, 30, 19);
      });
    });
  };
  const shrimp = (s) =>
    at(0, 0, s, 0, () => {
      g.beginPath();
      g.arc(0, 0, 36, Math.PI * 0.75, Math.PI * 2.15);
      g.lineCap = "round";
      g.lineWidth = 44;
      g.strokeStyle = INK;
      g.stroke();
      g.lineWidth = 28;
      g.strokeStyle = "#ff7a4d";
      g.stroke();
      for (const a of [1.1, 1.4, 1.7]) line([[Math.cos(Math.PI * a) * 24, Math.sin(Math.PI * a) * 24], [Math.cos(Math.PI * a) * 48, Math.sin(Math.PI * a) * 48]], "#ffd2b8", 6);
      disc(34, 12, 6, INK, 1);
      line([[42, 4], [74, -22]], INK, 5);
      line([[44, 12], [80, 2]], INK, 5);
    });

  /** The neck grows by `stretch`, and `bones` numbers its seven bones one by one. */
  const giraffe = (now, { talk = 0, glad = false, stretch = 0, bones = 0 } = {}) => {
    const sway = Math.sin(now * 1.8) * (1 - stretch * 0.5);
    const long = 330 + stretch * 210;
    const SPOT = "#c9772b";
    const SKIN = "#ffcf57";
    // shoulders, hidden below the answers
    oval(0, 70, 210, 130, SKIN, 10);
    for (const [x, y, r] of [[-120, 30, 34], [118, 40, 38], [-40, 86, 30]]) oval(x, y, r, r * 0.8, SPOT, 0, 0.4);
    at(0, 0, 1, sway * 0.045, () => {
      g.beginPath();
      g.moveTo(-104, 20);
      g.quadraticCurveTo(-72, -long * 0.5, -60, -long);
      g.lineTo(60, -long);
      g.quadraticCurveTo(72, -long * 0.5, 104, 20);
      g.closePath();
      outline(SKIN, 10);
      g.save();
      g.clip();
      for (let i = 0; i < 9; i++) oval((i % 2 ? 1 : -1) * (46 + hash(i) * 16), -i * long * 0.12, 30, 26, SPOT, 0, hash(i + 4));
      g.restore();
      // the mane
      for (let i = 0; i < 9; i++) oval(-66 - 26 * (1 - i / 9) ** 2, -long * (0.12 + i * 0.1), 15, 20, "#a85a1f", 6);
      for (let i = 0; i < 7; i++) {
        const s = clamp((bones - i) * 1.4);
        if (s <= 0) continue;
        const y = -30 - ((long - 112) * (i + 0.2)) / 6.6;
        at(4, y, pop(s, 0, 1), 0, () => {
          box(-44, -26, 88, 52, 24, "#fff", 8);
          write(String(7 - i), 0, -2, 38, "#ff3d57");
        });
      }
      at(0, -long - 60, 1, sway * 0.06 + (glad ? Math.sin(now * 9) * 0.06 : 0), () => {
        for (const d of [-1, 1]) {
          limb([[d * 34, -60], [d * 42, -122]], SKIN, 17);
          disc(d * 43, -130, 20, "#a85a1f", 8);
          at(d * 96, -38, 1, d * (0.35 + Math.sin(now * 3 + d) * 0.12), () => {
            oval(d * 34, 0, 52, 24, SKIN, 9);
            oval(d * 34, 2, 30, 11, "#ffa5a5", 0);
          });
        }
        g.beginPath();
        g.moveTo(-92, -40);
        g.bezierCurveTo(-92, -112, 92, -112, 92, -40);
        g.bezierCurveTo(92, 10, 84, 40, 80, 66);
        g.lineTo(-80, 66);
        g.bezierCurveTo(-84, 40, -92, 10, -92, -40);
        g.closePath();
        outline(SKIN, 10);
        oval(-8, -84, 20, 12, SPOT, 0);
        oval(0, 62, 100, 60, "#ffe9b8", 10);
        oval(-34, 38, 9, 12, "#8a4a1c", 0);
        oval(34, 38, 9, 12, "#8a4a1c", 0);
        mouth(0, 70, 42, talk * 0.7 + (glad ? 0.35 : 0));
        eye(-46, -28, 30, now, { look: look(now), glad, seed: 2 });
        eye(46, -28, 30, now, { look: look(now), glad, seed: 2 });
        blush(-76, 18, 19);
        blush(76, 18, 19);
      });
    });
  };

  /** `lens` from 0 to 1 slides a magnifying glass over the belly: the skin under the fur is black. */
  const bear = (now, { talk = 0, glad = false, lens = 0 } = {}) => {
    const FUR = "#f7fbff";
    const breathe = 1 + Math.sin(now * 2.2) * 0.012;
    at(0, 0, 1, Math.sin(now * 1.6) * 0.015, () => {
      for (const d of [-1, 1]) {
        oval(d * 176, -18, 84, 58, FUR, 10);
        oval(d * 190, -14, 44, 30, "#b9c8d8", 0);
      }
      g.save();
      g.scale(breathe, 1);
      oval(0, -150, 212, 186, FUR, 10);
      oval(0, -110, 136, 126, "#e4eef8", 0);
      g.restore();
      // arms: a wave when the answer is out
      limb([[-176, -230], [-236, -160], [-190, -80]], FUR, 70);
      if (glad) limb([[176, -230], [262, -290], [270 + Math.sin(now * 12) * 22, -400]], FUR, 70);
      else limb([[176, -230], [236, -160], [190, -80]], FUR, 70);
      at(0, -370, 1, Math.sin(now * 1.9) * 0.05, () => {
        for (const d of [-1, 1]) {
          disc(d * 112, -96, 46, FUR, 10);
          oval(d * 110, -90, 24, 24, "#9fb3c8", 0);
        }
        oval(0, 0, 162, 138, FUR, 10);
        oval(0, 48, 82, 60, "#fff", 8);
        oval(0, 22, 34, 24, INK, 0);
        oval(-10, 14, 10, 6, "#8fa0b5", 0);
        mouth(0, 58, 36, talk * 0.7 + (glad ? 0.3 : 0));
        eye(-62, -22, 27, now, { look: look(now), glad, seed: 3 });
        eye(62, -22, 27, now, { look: look(now), glad, seed: 3 });
        blush(-108, 30, 23);
        blush(108, 30, 23);
      });
      // a red scarf
      g.beginPath();
      g.moveTo(-142, -274);
      g.quadraticCurveTo(0, -214, 142, -274);
      g.quadraticCurveTo(150, -236, 132, -222);
      g.quadraticCurveTo(0, -160, -132, -222);
      g.quadraticCurveTo(-150, -236, -142, -274);
      outline("#ff4d5e", 9);
      at(-74, -206, 1, 0.12 + Math.sin(now * 3) * 0.08, () => {
        box(-28, -6, 56, 112, 14, "#ff4d5e", 9);
        line([[-18, 70], [18, 70]], "#fff", 10);
      });
      if (lens > 0) {
        const x = 300 - 250 * ease(lens);
        const y = -110 + Math.sin(now * 2.6) * 16 * lens;
        limb([[x + 74, y + 74], [x + 150, y + 150]], "#ffb52e", 30);
        g.save();
        g.beginPath();
        g.arc(x, y, 104, 0, TAU);
        g.fillStyle = "#cfe9ff";
        g.fill();
        g.clip();
        g.save();
        g.scale(breathe, 1);
        oval(0, -150, 212, 186, "#2b2d3a", 0);
        g.restore();
        // clear hairs standing on the dark skin
        for (let i = 0; i < 26; i++) {
          const hx = x - 96 + hash(i) * 192;
          const hy = y - 84 + hash(i + 40) * 180;
          curve([hx, hy, hx + 4, hy - 14, hx + 10, hy - 22, hx + 18 + Math.sin(now * 3 + i) * 3, hy - 34], "rgba(220,240,255,.55)", 5);
        }
        g.restore();
        disc(x, y, 104, null, 30);
        g.beginPath();
        g.arc(x, y, 104, 0, TAU);
        g.lineWidth = 14;
        g.strokeStyle = "#ffcf4d";
        g.stroke();
        g.beginPath();
        g.arc(x, y, 80, Math.PI * 1.1, Math.PI * 1.4);
        g.lineWidth = 10;
        g.strokeStyle = "rgba(255,255,255,.75)";
        g.stroke();
      }
    });
  };

  const owl = (now, { talk = 0, glad = false, wave = false } = {}) => {
    const flap = glad ? Math.sin(now * 14) * 0.5 : Math.sin(now * 2) * 0.06;
    for (const d of [-1, 1]) for (const i of [-1, 0, 1]) limb([[d * 62, -20], [d * 62 + i * 26, 8]], "#ffa630", 13);
    const wing = (d, a) =>
      at(d * 156, -250, 1, a, () => {
        oval(d * 26, 86, 54, 118, "#7a4a2a", 10, d * -0.12);
        for (const i of [0, 1, 2]) curve([d * 6, 62 + i * 38, d * 14, 84 + i * 38, d * 36, 84 + i * 38, d * 46, 62 + i * 38], INK, 6);
      });
    wing(-1, 0.16 + Math.max(0, flap) * 1.6);
    wing(1, wave ? -2.1 + Math.sin(now * 9) * 0.28 : -0.16 - Math.max(0, flap) * 1.6);
    oval(0, -206, 178, 206, "#a0683c", 10);
    oval(0, -140, 118, 128, "#ffe0ad", 8);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r === 2 ? 1 : 0); i++) {
      const x = (i - (r === 2 ? 0.5 : 1)) * 58;
      curve([x - 22, -176 + r * 42, x - 12, -152 + r * 42, x + 12, -152 + r * 42, x + 22, -176 + r * 42], "#d99a55", 8);
    }
    at(0, -330, 1, Math.sin(now * 2) * 0.05, () => {
      for (const d of [-1, 1]) shape([[d * 60, -96], [d * 152, -150], [d * 140, -40]], "#7a4a2a", 10);
      oval(0, 0, 176, 130, "#a0683c", 10);
      for (const d of [-1, 1]) {
        disc(d * 70, 0, 78, "#ffe9c7", 9);
        eye(d * 66, 2, 48, now, { look: look(now), glad, seed: 4 });
        // round glasses
        g.beginPath();
        g.arc(d * 70, 0, 78, 0, TAU);
        g.lineWidth = 12;
        g.strokeStyle = "#3b6cff";
        g.stroke();
      }
      line([[-8, -8], [8, -8]], "#3b6cff", 12);
      if (talk > 0.1) shape([[-20, 52], [20, 52], [0, 78 + talk * 34]], "#e07b12", 8);
      shape([[-30, 34], [30, 34], [0, 78]], "#ffa630", 9);
      // the cap
      shape([[-96, -104], [96, -104], [84, -154], [-84, -154]], "#3a2f6b", 10);
      shape([[0, -222], [184, -166], [0, -112], [-184, -166]], "#4d3f91", 10);
      const s = Math.sin(now * 3.4) * 14;
      line([[0, -168], [136, -152], [146 + s, -76]], "#ffd93d", 9);
      disc(146 + s, -66, 16, "#ffd93d", 7);
    });
  };

  // ---- the places
  const sun = (x, y, now, r = 92) => {
    at(x, y, 1, now * 0.25, () => {
      for (let i = 0; i < 12; i++) at(0, 0, 1, (i / 12) * TAU, () => shape([[-22, -r - 14], [22, -r - 14], [0, -r - 62 - (i % 2) * 16]], "#ffb52e", 7));
    });
    disc(x, y, r, "#ffdd4a", 10);
    eye(x - 32, y - 12, 17, now, { glad: true });
    eye(x + 32, y - 12, 17, now, { glad: true });
    mouth(x, y + 18, 26, 0.2);
    blush(x - 58, y + 18, 14);
    blush(x + 58, y + 18, 14);
  };
  const cloud = (x, y, s, color = "#fff") =>
    at(x, y, s, 0, () => {
      const puffs = [[-92, 10, 54], [-34, -30, 72], [46, -22, 64], [100, 14, 48]];
      g.fillStyle = INK;
      for (const [a, b, r] of puffs) oval(a, b, r + 8, r + 8, INK, 0);
      g.beginPath();
      g.roundRect(-146, 6, 296, 66, 33);
      g.fill();
      g.fillStyle = color;
      for (const [a, b, r] of puffs) oval(a, b, r, r, color, 0);
      g.beginPath();
      g.roundRect(-138, 8, 280, 56, 28);
      g.fill();
    });
  const clouds = (now, y, color) => {
    for (let i = 0; i < 3; i++) cloud(((hash(i + 2) * 1500 + now * (16 + i * 9)) % 1500) - 200, y + i * 130, 0.62 + hash(i) * 0.4, color);
  };
  const hill = (y, height, shift, color) => {
    g.beginPath();
    g.moveTo(-60, H + 60);
    g.lineTo(-60, y);
    for (let x = -60; x <= W + 60; x += 30) g.lineTo(x, y - Math.sin(x * 0.0052 + shift) * height);
    g.lineTo(W + 60, H + 60);
    g.closePath();
    outline(color, 9);
  };
  const flower = (x, y, s, color, now) =>
    at(x, y, s, Math.sin(now * 2 + x) * 0.12, () => {
      limb([[0, 0], [0, -62]], "#3aa655", 9);
      for (let i = 0; i < 5; i++) oval(Math.cos((i / 5) * TAU) * 24, -76 + Math.sin((i / 5) * TAU) * 24, 18, 18, color, 6);
      disc(0, -76, 15, "#ffd93d", 6);
    });
  const butterfly = (now, seed, color) => {
    const x = 540 + Math.sin(now * 0.7 + seed * 2.1) * 440;
    const y = 900 + Math.sin(now * 1.3 + seed) * 220;
    const f = 0.35 + 0.65 * Math.abs(Math.sin(now * 11 + seed));
    for (const d of [-1, 1]) {
      oval(x + d * 22 * f, y - 10, 24 * f, 26, color, 6, d * 0.3);
      oval(x + d * 16 * f, y + 18, 16 * f, 18, "#fff", 6, d * -0.3);
    }
    line([[x, y - 22], [x, y + 26]], INK, 9);
  };
  const PLACES = {
    meadow(now) {
      sky("#4fc3ff", "#d6f6ff");
      sun(890, 170, now, 84);
      clouds(now, 430, "#fff");
      hill(1120, 60, 0.6 + Math.sin(now * 0.2) * 0.1, "#8fdc6a");
      hill(1260, 46, 2.8, "#63c655");
      for (let i = 0; i < 9; i++) flower(i < 5 ? 36 + i * 44 : 872 + (i - 5) * 56, 1480 + ((i * 2) % 5) * 84, 0.9 + hash(i + 5) * 0.5, ["#ff7ab8", "#fff", "#ff9d3d", "#b98cff"][i % 4], now);
      butterfly(now, 1, "#ff9d3d");
      butterfly(now, 4, "#b98cff");
    },
    lagoon(now) {
      sky("#ff9a8b", "#ffe29a");
      sun(200, 560, now, 84);
      clouds(now, 480, "#fff1e6");
      hill(930, 40, 1.2, "#5cc98a");
      g.fillStyle = "#3cc7d9";
      g.fillRect(0, 970, W, H - 970);
      line([[0, 970], [W, 970]], INK, 9);
      for (let i = 0; i < 26; i++) {
        const y = 1000 + hash(i) * 900;
        const x = ((hash(i + 30) * 1300 + now * 22 * (i % 2 ? 1 : -1) + 2600) % 1300) - 100;
        curve([x, y, x + 24, y - 16, x + 48, y + 16, x + 72, y], "rgba(255,255,255,.6)", 8);
      }
      for (const [x, n] of [[940, 4], [1010, 3]])
        for (let i = 0; i < n; i++) {
          const lean = (i - 1.5) * 22 + Math.sin(now * 1.6 + i) * 10;
          limb([[x + i * 14, 1030], [x + i * 14 + lean, 780 - i * 18]], "#2f9e5a", 12);
          oval(x + i * 14 + lean, 776 - i * 18, 15, 38, "#8a5a2b", 7);
        }
    },
    savanna(now) {
      sky("#ffb33f", "#fff0b0");
      sun(880, 600, now, 84);
      clouds(now, 500, "#fff6de");
      hill(960, 30, 0.2, "#eab64a");
      // an umbrella tree
      limb([[170, 960], [186, 800], [130, 720]], "#8a5a2b", 24);
      limb([[186, 800], [250, 720]], "#8a5a2b", 18);
      oval(180, 700, 190, 56, "#6dbb4b", 9);
      oval(150, 660, 120, 44, "#84d05c", 9);
      hill(1080, 24, 2.2, "#f5cd62");
      for (let i = 0; i < 14; i++) {
        const x = hash(i) * W;
        const y = 1120 + hash(i + 9) * 780;
        for (const d of [-12, 0, 12]) line([[x + d * 0.4, y], [x + d + Math.sin(now * 2 + i) * 5, y - 40]], "#c98f22", 8);
      }
    },
    arctic(now) {
      sky("#3556c9", "#a8ecff");
      // northern lights
      for (let b = 0; b < 3; b++) {
        g.beginPath();
        for (let x = -20; x <= W + 20; x += 30) g.lineTo(x, 560 + b * 46 + Math.sin(x * 0.006 + now * 0.7 + b) * 70);
        g.lineWidth = 60;
        g.strokeStyle = ["rgba(120,255,190,.32)", "rgba(120,220,255,.3)", "rgba(220,150,255,.28)"][b];
        g.stroke();
      }
      for (const [x, s] of [[140, 1], [930, 1.25]])
        at(x, 960, s, 0, () => {
          shape([[-170, 0], [-70, -190], [-20, -130], [50, -260], [170, 0]], "#d9f4ff", 9);
          shape([[50, -260], [80, -150], [40, 0], [170, 0]], "#a6dcf5", 7);
        });
      g.fillStyle = "#2f8fd0";
      g.fillRect(0, 960, W, 120);
      line([[0, 960], [W, 960]], INK, 9);
      hill(1050, 18, 1, "#f4fbff");
      for (let i = 0; i < 46; i++) {
        const y = (hash(i) * 2000 + now * (70 + hash(i + 3) * 90)) % 2000;
        oval(hash(i + 60) * W + Math.sin(now + i) * 30, y, 5 + hash(i + 5) * 8, 5 + hash(i + 5) * 8, "rgba(255,255,255,.9)", 0);
      }
    },
  };

  // ---- the cards
  const star = (x, y, r, fill, turn = 0) =>
    at(x, y, 1, turn, () => {
      const points = [];
      for (let i = 0; i < 10; i++) points.push([Math.sin((i / 10) * TAU) * r * (i % 2 ? 0.5 : 1), -Math.cos((i / 10) * TAU) * r * (i % 2 ? 0.5 : 1)]);
      shape(points, fill, 8);
    });
  const BUTTONS = [["#ff6b81", "#d63a56"], ["#ffc83d", "#dd9410"], ["#4db5ff", "#1c7fd1"]];
  const answers = (scene, t, now, reveal) =>
    scene.opts.forEach((o, i) => {
      const right = i === scene.answer;
      const size = reveal ? (right ? 1.04 + 0.1 * Math.max(0, 1 - t / 0.5) ** 2 * Math.cos(t * 28) : 1 - 0.08 * ease(t * 4)) : pop(t, 0.2 + i * 0.14, 0.35);
      if (size <= 0) return;
      const tilt = reveal && !right ? Math.sin(t * 50) * 0.02 * Math.max(0, 1 - t / 0.4) : Math.sin(now * 2 + i * 2) * 0.008;
      at(540, 1160 + i * 156, size, tilt, () => {
        const [top, low] = reveal ? (right ? ["#45d982", "#1b9d55"] : ["#c9ced8", "#9aa1b0"]) : BUTTONS[i];
        box(-440, -54, 880, 128, 56, low, 10);
        box(-440, -66, 880, 122, 56, top, 10);
        g.beginPath();
        g.roundRect(-400, -54, 800, 26, 13);
        g.fillStyle = "rgba(255,255,255,.35)";
        g.fill();
        disc(-364, -5, 44, "#fff", 8);
        write(reveal && right ? "✓" : "ABC"[i], -364, -8, 52, low);
        write(o, 30, -8, fit([o], 66, 640), "#fff", 16);
      });
    });
  /** An alarm clock that counts down and rattles on the last second. */
  const clock = (left, t, now) => {
    const n = Math.max(1, Math.min(3, Math.ceil(left - 0.02)));
    const frac = left - Math.floor(left - 0.001);
    const hot = n === 1 ? "#ff3d57" : n === 2 ? "#ffb52e" : "#45d982";
    const shake = n === 1 ? Math.sin(now * 70) * 0.09 : Math.sin(now * 8) * 0.04;
    at(540, 1718, 0.88 + 0.18 * clamp((frac - 0.75) / 0.25), shake, () => {
      for (const d of [-1, 1]) {
        limb([[d * 70, 90], [d * 92, 124]], hot, 18);
        at(d * 74, -106, 1, d * 0.6, () => oval(0, 0, 46, 30, "#ffd93d", 9));
      }
      disc(0, 0, 118, hot, 11);
      disc(0, 0, 90, "#fff", 8);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 84, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(left / 3));
      g.closePath();
      g.globalAlpha = 0.3;
      g.fillStyle = hot;
      g.fill();
      g.globalAlpha = 1;
      write(String(n), 0, -6, 124, hot, 18);
    });
  };
  const confetti = (t, x, y) => {
    if (t > 2.8) return;
    const colors = ["#ff6b81", "#ffd93d", "#4db5ff", "#45d982", "#fff", "#b98cff"];
    for (let i = 0; i < 80; i++) {
      const a = -Math.PI / 2 + (hash(i) - 0.5) * 2.8;
      const v = 700 + hash(i + 7) * 1000;
      const cx = x + Math.cos(a) * v * t * 0.75;
      const cy = y + Math.sin(a) * v * t * 0.75 + 800 * t * t;
      if (cy > H + 40) continue;
      if (i % 5 === 0) star(cx, cy, 22, colors[i % 6], t * 5 + i);
      else at(cx, cy, 1, t * 7 + i, () => box(-11, -8, 22, 16, 4, colors[i % 6], 4));
    }
  };

  return (t, scene) => {
    const now = scene.start + t;
    const mode = scene.mode ?? "ask";
    // the mouth moves while the voice is heard
    const speaks = t > 0.05 && t < scene.voiceSeconds;
    const talk = speaks ? clamp(0.5 + 0.5 * Math.sin(now * 17) * Math.sin(now * 7.3 + 1)) : 0;

    if (mode === "intro" || mode === "outro") {
      PLACES.meadow(now);
      const jump = (d) => -Math.abs(Math.sin(now * 5 + d)) * 46;
      at(140, 1320 + jump(0.5), 0.56, 0, () => flamingo(now, { glad: mode === "outro" }));
      at(905, 1340 + jump(1.6), 0.56, 0, () => bear(now, { glad: mode === "outro" }));
      at(540, 1400 + (mode === "outro" ? jump(0) : 0), 1.12 * (mode === "intro" ? 0.6 + 0.4 * pop(t, 0, 0.4) : 1), 0, () => owl(now, { talk, wave: true }));
      const rows = scene.title;
      const px = fit(rows, 132, 960);
      rows.forEach((r, i) => hop(r, 540, 400 + i * px * 1.25, px, i ? "#ffd93d" : "#fff", t + (mode === "intro" ? 0.5 : 0), i * 0.2));
      if (mode === "outro") {
        const size = pop(t, 0.5) * (1 + Math.sin(t * 6) * 0.025);
        at(540, 1600, size, 0, () => {
          box(-470, -66, 940, 158, 70, "#c4233f", 11);
          box(-470, -82, 940, 152, 70, "#ff4d63", 11);
          write(scene.button, 0, -8, fit([scene.button], 64, 840), "#fff", 14);
        });
      } else
        for (let i = 0; i < 3; i++) at(300 + i * 240, 1620 + Math.sin(now * 5 + i) * 12, pop(t, 0.4 + i * 0.15, 0.35), 0, () => star(0, 0, 84, ["#ff6b81", "#ffd93d", "#4db5ff"][i], Math.sin(now * 3 + i) * 0.2));
      return;
    }

    const reveal = mode === "reveal";
    PLACES[{ flamingo: "lagoon", giraffe: "savanna", bear: "arctic" }[scene.pet]](now);
    const bounce = reveal ? -Math.abs(Math.sin(t * 6)) * 24 * Math.max(0, 1 - t / 2.4) : 0;
    if (scene.pet === "flamingo") {
      // gray first, then the shrimp is eaten, then pink
      const eaten = reveal ? clamp(t / 0.9) : 0;
      const pink = reveal ? ease((t - 0.9) / 0.8) : 1;
      at(500, 1064 + bounce, 0.85, 0, () => flamingo(now, { talk: reveal && t < 0.9 ? 1 : talk, glad: reveal && t > 1.5, pink }));
      if (reveal && eaten < 1) at(960 - 190 * ease(eaten), 600 - Math.sin(eaten * Math.PI) * 120, 1, eaten * 5, () => shrimp(1.5 * (1 - eaten * 0.5)));
    } else if (scene.pet === "giraffe") {
      const grow = reveal ? pop(t, 0.1, 0.6) : 0;
      g.save();
      g.beginPath();
      g.rect(0, 0, W, 1150);
      g.clip();
      at(540, 1080, 1 - 0.14 * grow, 0, () => giraffe(now, { talk, glad: reveal && t > 2.2, stretch: grow * 0.45, bones: reveal ? (t - 0.5) * 5 : 0 }));
      g.restore();
    } else at(540, 1070 + bounce, 0.92, 0, () => bear(now, { talk, glad: reveal && t > 1.6, lens: reveal ? clamp((t - 0.15) / 0.8) : 0 }));

    // the question on a speech bubble, with a star for every round
    const size = reveal ? 1 : pop(t, 0.05, 0.35);
    const px = fit(scene.q, 84, 880);
    const tall = scene.q.length * px * 1.2 + 62;
    at(540, 190 + tall / 2, size, 0, () => {
      box(-490, -tall / 2, 980, tall, 56, "#fff", 11);
      scene.q.forEach((r, i) => write(r, 0, (i - (scene.q.length - 1) / 2) * px * 1.2 - 4, px, i === scene.q.length - 1 ? "#ff3d7f" : "#2b2b4a"));
    });
    const round = Number(scene.round[0]);
    for (let i = 0; i < 3; i++) {
      const done = i + 1 < round || (i + 1 === round && reveal);
      const here = i + 1 === round;
      star(430 + i * 110, 118, here ? 50 + Math.sin(now * 6) * 4 : 42, done ? "#45d982" : here ? "#ffd93d" : "#e8edf5", here ? Math.sin(now * 3) * 0.15 : 0);
    }
    answers(scene, t, now, reveal);
    if (reveal) {
      const rows = scene.fact;
      at(540, 1700, pop(t, 0.35, 0.4), 0, () => {
        box(-470, -134, 940, 268, 50, "#fff7d6", 11);
        rows.forEach((r, i) => write(r, 0, (i - 1) * 76 - 2, fit([r], i ? 48 : 64, 860), i ? "#2b2b4a" : "#ff3d7f"));
      });
      confetti(t, 540, 1160 + scene.answer * 156);
    } else {
      const left = scene.seconds - t;
      if (left <= 3.02) clock(left, t, now);
      else write(scene.think, 540, 1700, fit([scene.think], 72, 900), "#fff", 18);
    }
  };
};
