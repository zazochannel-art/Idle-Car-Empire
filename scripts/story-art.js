// The browser half of scripts/story-video.mjs: draws the cartoon on the canvas and records it
// with the voice and the music.
(() => {
  const INK = "#20202c";
  const W = 1080;
  const H = 1920;
  let g;
  let words; // the words inside the pictures, in the video's language

  // ---- drawing helpers
  const outline = (fill, width = 9) => {
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    g.lineWidth = width;
    g.strokeStyle = INK;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.stroke();
  };
  const box = (x, y, w, h, r, fill, width) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    outline(fill, width);
  };
  const disc = (x, y, r, fill, width) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    outline(fill, width);
  };
  const shape = (points, fill, width) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    outline(fill, width);
  };
  const line = (points, color = INK, width = 9) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.lineWidth = width;
    g.strokeStyle = color;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.stroke();
  };
  /** A thick coloured stroke with an ink edge: arms and legs. */
  const limb = (points, color, width) => {
    line(points, INK, width + 16);
    line(points, color, width);
  };
  const text = (s, x, y, px, fill, { stroke = INK, width = 0, align = "center" } = {}) => {
    g.font = `900 ${px}px "Arial Black", "Segoe UI Black", sans-serif`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.lineJoin = "round";
    if (width) {
      g.lineWidth = width;
      g.strokeStyle = stroke;
      g.strokeText(s, x, y);
    }
    g.fillStyle = fill;
    g.fillText(s, x, y);
  };
  const at = (x, y, s, rot, draw) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(s, s);
    draw();
    g.restore();
  };
  /** 0→1 with a little overshoot, `delay` seconds after the scene starts. */
  const pop = (t, delay = 0, dur = 0.35) => {
    const k = Math.min(1, Math.max(0, (t - delay) / dur));
    return Math.max(0, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
  };
  const sky = (top, bottom) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, top);
    bg.addColorStop(1, bottom);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
  };
  const floor = (y, color) => {
    g.fillStyle = color;
    g.fillRect(0, y, W, H - y);
    line([[0, y], [W, y]]);
  };
  /** A starburst behind something surprising. */
  const rays = (x, y, t, color) => {
    g.save();
    g.translate(x, y);
    g.rotate(t * 0.15);
    g.fillStyle = color;
    for (let i = 0; i < 16; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 1500, (i / 16) * Math.PI * 2, ((i + 0.45) / 16) * Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  // ---- the hero: a young man in an orange cap and a blue hoodie, feet at (0, 0)
  const hero = (x, y, s, t, { mood = "happy", arms = "down", soot = false, legs = true } = {}) =>
    at(x, y + Math.sin(t * 5) * 5, s, 0, () => {
      if (legs) {
        limb([[-55, -210], [-62, -40]], "#3d4a6b", 62);
        limb([[55, -210], [62, -40]], "#3d4a6b", 62);
        box(-125, -55, 115, 55, 26, "#e8e4da");
        box(10, -55, 115, 55, 26, "#e8e4da");
      }
      const reach = {
        down: [[[-105, -430], [-150, -330], [-140, -230]], [[105, -430], [150, -330], [140, -230]]],
        up: [[[-105, -430], [-190, -520], [-200, -640]], [[105, -430], [190, -520], [200, -640]]],
        wave: [[[-105, -430], [-150, -330], [-140, -230]], [[105, -430], [210, -470], [225, -590]]],
        hold: [[[-105, -430], [-160, -310], [-40, -300]], [[105, -430], [160, -310], [40, -300]]],
      }[arms];
      for (const a of reach) limb(a, "#2f6fd6", 58);
      for (const a of reach) disc(a[2][0], a[2][1], 36, "#f2b98f");
      box(-130, -470, 260, 290, 90, "#2f6fd6");
      box(-72, -300, 144, 70, 30, "#2861bd", 7);
      line([[-34, -460], [-38, -380]], "#fff", 8);
      line([[34, -460], [38, -380]], "#fff", 8);
      // head
      disc(-168, -610, 34, "#f2b98f");
      disc(168, -610, 34, "#f2b98f");
      g.beginPath();
      g.ellipse(0, -620, 172, 168, 0, 0, Math.PI * 2);
      outline("#f7c49b");
      // cap over dark hair
      g.beginPath();
      g.ellipse(0, -724, 176, 112, 0, Math.PI, Math.PI * 2);
      outline("#ff8a2b");
      box(-178, -742, 356, 44, 22, "#e56f12");
      shape([[60, -714], [235, -692], [216, -666], [70, -679]], "#e56f12");
      line([[-150, -696], [-135, -660], [-118, -692]], "#4a2c1d", 16);
      // eyes
      const blink = (t + 0.7) % 2.6 < 0.12 || mood === "sleep";
      const wide = mood === "shock" ? 1.35 : 1;
      for (const side of [-1, 1]) {
        const ex = side * 66;
        if (blink && mood !== "shock") line([[ex - 36, -610], [ex + 36, -610]]);
        else {
          g.beginPath();
          g.ellipse(ex, -610, 42 * wide, 50 * wide, 0, 0, Math.PI * 2);
          outline("#fff", 7);
          const look = mood === "sad" ? [0, 16] : mood === "idea" ? [0, -16] : [side * -6, 4];
          g.beginPath();
          g.arc(ex + look[0], -610 + look[1], mood === "shock" ? 11 : 19, 0, Math.PI * 2);
          g.fillStyle = INK;
          g.fill();
          disc(ex + look[0] + 7, -618 + look[1], 3, "#fff", 0.01);
        }
        const lift = mood === "sad" ? [18, 0] : mood === "focus" ? [-14, 8] : mood === "shock" ? [0, -10] : [0, -2];
        line([[ex - 36, -682 + (side < 0 ? lift[0] : -lift[0]) * 0.6 + lift[1]], [ex + 36, -682 + (side < 0 ? -lift[0] : lift[0]) * 0.6 + lift[1]]], "#4a2c1d", 15);
      }
      line([[-4, -590], [-14, -552], [8, -548]], INK, 7);
      // mouth
      g.beginPath();
      if (mood === "happy" || mood === "idea") {
        g.moveTo(-62, -520);
        g.quadraticCurveTo(0, -450, 62, -520);
        g.closePath();
        outline("#8c2f39", 8);
      } else if (mood === "shock") {
        g.ellipse(0, -500, 36, 48, 0, 0, Math.PI * 2);
        outline("#8c2f39", 8);
      } else {
        g.moveTo(-50, mood === "sad" ? -488 : -505);
        g.quadraticCurveTo(0, mood === "sad" ? -535 : -505, 50, mood === "sad" ? -488 : -505);
        outline(null, 9);
      }
      if (soot) for (const [sx, sy, r] of [[-105, -555, 34], [95, -530, 27], [20, -720, 30], [-60, -400, 40], [80, -330, 24]]) {
        g.beginPath();
        g.arc(sx, sy, r, 0, Math.PI * 2);
        g.fillStyle = "rgba(30,28,36,.55)";
        g.fill();
      }
    });

  // ---- the hero's date: auburn hair with a bow and a purple dress, feet at (0, 0)
  const girl = (x, y, s, t, { mood = "happy", arms = "down" } = {}) =>
    at(x, y + Math.sin(t * 5 + 2) * 5, s, 0, () => {
      g.beginPath();
      g.ellipse(0, -565, 215, 245, 0, 0, Math.PI * 2);
      outline("#9c3f1f");
      const reach = {
        down: [[[-95, -430], [-150, -330], [-120, -230]], [[95, -430], [150, -330], [120, -230]]],
        hold: [[[-95, -430], [-160, -310], [-40, -300]], [[95, -430], [160, -310], [40, -300]]],
        cross: [[[-95, -420], [-150, -300], [80, -330]], [[95, -420], [150, -300], [-80, -350]]],
        throw: [[[-95, -430], [-200, -460], [-300, -520]], [[95, -430], [150, -330], [120, -230]]],
      }[arms];
      shape([[-105, -470], [105, -470], [185, -120], [-185, -120]], "#8e5bd6");
      for (const a of reach) limb(a, "#f7c49b", 46);
      for (const a of reach) disc(a[2][0], a[2][1], 32, "#f7c49b");
      g.beginPath();
      g.ellipse(0, -610, 160, 165, 0, 0, Math.PI * 2);
      outline("#f7c49b");
      g.beginPath();
      g.ellipse(0, -690, 172, 105, 0, Math.PI * 0.95, Math.PI * 2.05);
      g.quadraticCurveTo(40, -690, -163, -673);
      outline("#9c3f1f");
      shape([[105, -790], [185, -840], [190, -750]], "#ff5c9a", 8);
      shape([[105, -790], [40, -850], [30, -760]], "#ff5c9a", 8);
      disc(105, -790, 24, "#ff5c9a", 8);
      const angry = mood === "angry";
      for (const side of [-1, 1]) {
        const ex = side * 62;
        disc(ex, -600, 38, "#fff", 7);
        disc(ex - side * 4, -596, mood === "shock" ? 10 : 17, INK, 0.01);
        line([[ex + side * 26, -630], [ex + side * 52, -650]], INK, 7);
        line(angry ? [[ex - 34, -668 - side * 20], [ex + 34, -668 + side * 20]] : [[ex - 32, -662], [ex + 32, -668]], "#5a2413", angry ? 16 : 11);
        g.globalAlpha = 0.45;
        g.fillStyle = "#ff6f8f";
        g.beginPath();
        g.arc(side * 108, -538, 26, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
      }
      g.beginPath();
      if (mood === "happy") {
        g.moveTo(-50, -525);
        g.quadraticCurveTo(0, -468, 50, -525);
        g.closePath();
      } else g.ellipse(0, -498, angry ? 44 : 30, angry ? 30 + Math.abs(Math.sin(t * 14)) * 16 : 40, 0, 0, Math.PI * 2);
      outline("#b02a4c", 8);
    });
  const handset = (x, y, rot = 0) =>
    at(x, y, 1, rot, () => {
      box(-70, -105, 140, 190, 24, "#14151f", 10);
      text("$", 0, -10, 80, "#6cc788");
    });
  const heart = (x, y, r, color = "#ff5c7a") => {
    g.beginPath();
    g.moveTo(x, y + r);
    g.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.9, y - r * 1.5, x, y - r * 0.5);
    g.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 1.9, y - r * 0.2, x, y + r);
    outline(color, 7);
  };

  const wheel = (x, y, r, spin) => {
    disc(x, y, r, "#2c2c38");
    disc(x, y, r * 0.55, "#c9ced8", 7);
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI) / 3;
      line([[x - Math.cos(a) * r * 0.5, y - Math.sin(a) * r * 0.5], [x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5]], INK, 6);
    }
  };
  /** A sports car from the side, wheels on (0, 0). */
  const car = (x, y, s, color, spin = 0) =>
    at(x, y, s, 0, () => {
      g.beginPath();
      g.moveTo(-390, -70);
      g.quadraticCurveTo(-395, -170, -270, -185);
      g.quadraticCurveTo(-150, -310, 40, -305);
      g.quadraticCurveTo(160, -300, 225, -195);
      g.quadraticCurveTo(390, -180, 395, -100);
      g.lineTo(385, -50);
      g.lineTo(-375, -50);
      g.closePath();
      outline(color);
      shape([[-200, -190], [-110, -270], [-15, -272], [-15, -190]], "#bfe6ff", 7);
      shape([[20, -272], [110, -262], [170, -190], [20, -190]], "#bfe6ff", 7);
      box(340, -150, 48, 34, 12, "#fff2a8", 6);
      box(-388, -145, 34, 34, 10, "#ff5d5d", 6);
      line([[-120, -165], [260, -165]], "rgba(255,255,255,.55)", 12);
      wheel(-230, -45, 88, spin);
      wheel(240, -45, 88, spin);
    });

  const priceTag = (x, y, s, label, t) =>
    at(x, y, s, Math.sin(t * 3) * 0.08, () => {
      line([[0, -190], [0, -80]], INK, 8);
      shape([[0, -110], [250, -30], [250, 140], [-250, 140], [-250, -30]], "#ffd93d");
      disc(0, -60, 22, "#fff");
      text(label, 0, 55, label.length > 9 ? 56 : 76, INK);
    });

  const coin = (x, y, r, rot) =>
    at(x, y, 1, rot, () => {
      disc(0, 0, r, "#ffcf3f");
      disc(0, 0, r * 0.66, "#f2b01e", 6);
      text("1", 0, 2, r * 0.8, INK);
    });

  /** The homemade car: a stool on a plank with cart wheels and a washing machine motor. */
  const junker = (x, y, s, spin, t) =>
    at(x, y + Math.sin(t * 26) * 4, s, Math.sin(t * 13) * 0.02, () => {
      box(-330, -130, 660, 60, 18, "#c98a4b");
      line([[-260, -100], [-100, -100]], "#9c6330", 8);
      // the drum
      box(120, -330, 220, 200, 30, "#e9eef5");
      disc(230, -225, 62, "#9fc7e8");
      disc(230, -225, 30, "#6f98bd", 6);
      disc(150, -300, 12, "#ff5d5d", 5);
      // the stool
      line([[-170, -130], [-150, -260]], "#8a5a2b", 26);
      line([[-40, -130], [-60, -260]], "#8a5a2b", 26);
      box(-200, -300, 190, 48, 16, "#b5763a");
      // the wheel to steer: a pot lid
      line([[60, -130], [20, -300]], INK, 14);
      disc(10, -320, 60, "#d9dde6");
      disc(10, -320, 14, "#20202c");
      wheel(-240, -55, 72, spin);
      wheel(240, -55, 72, spin);
    });

  const laptop = (x, y, s, screen) =>
    at(x, y, s, 0, () => {
      box(-420, -560, 840, 560, 34, "#3a3f55");
      g.save();
      g.beginPath();
      g.roundRect(-385, -525, 770, 490, 12);
      g.clip();
      screen();
      g.restore();
      box(-385, -525, 770, 490, 12, null, 7);
      shape([[-520, 60], [-420, 0], [420, 0], [520, 60]], "#c9ced8");
      box(-520, 60, 1040, 44, 20, "#aab1c0");
    });

  /** A phone with a frame of the game on it. */
  const phone = (img, t) => {
    const k = Math.min(1, t * 3);
    const h = 1290;
    const w = (h * 1080) / 1920;
    at(540, 700 + (1 - pop(t)) * 300, 0.96 + 0.04 * k, Math.sin(t * 1.4) * 0.012, () => {
      box(-w / 2 - 28, -h / 2 - 28, w + 56, h + 56, 80, "#2c2f40", 12);
      g.save();
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 54);
      g.clip();
      g.drawImage(img, -w / 2, -h / 2, w, h);
      g.restore();
      box(-95, -h / 2 + 16, 190, 44, 22, "#14151f", 4);
    });
  };

  // ---- Otto Kaiser, a rich CEO in a grey suit with a monocle, feet at (0, 0)
  const boss = (x, y, s, t, { mood = "laugh", point = false } = {}) =>
    at(x, y - (mood === "laugh" ? Math.abs(Math.sin(t * 9)) * 14 : 0), s, 0, () => {
      limb([[-50, -200], [-55, -40]], "#3b3f4a", 66);
      limb([[50, -200], [55, -40]], "#3b3f4a", 66);
      box(-125, -55, 115, 55, 26, "#16161e");
      box(10, -55, 115, 55, 26, "#16161e");
      const arms = point
        ? [[[-125, -430], [-180, -340], [-150, -250]], [[125, -430], [235, -480], [340, -540]]]
        : [[[-125, -430], [-185, -330], [-60, -270]], [[125, -430], [185, -330], [60, -270]]];
      for (const a of arms) limb(a, "#4a4f5e", 60);
      for (const a of arms) disc(a[2][0], a[2][1], 36, "#f2b98f");
      box(-170, -490, 340, 310, 100, "#4a4f5e");
      shape([[-55, -490], [55, -490], [0, -350]], "#fff", 6);
      shape([[0, -480], [-24, -410], [0, -330], [24, -410]], "#e8333f", 6);
      disc(-185, -640, 32, "#f2b98f");
      disc(185, -640, 32, "#f2b98f");
      g.beginPath();
      g.ellipse(0, -650, 185, 170, 0, 0, Math.PI * 2);
      outline("#f7c49b");
      disc(-150, -765, 38, "#c4c9d4", 7);
      disc(150, -765, 38, "#c4c9d4", 7);
      for (const side of [-1, 1]) {
        if (mood === "laugh") {
          g.beginPath();
          g.arc(side * 68, -645, 34, Math.PI * 1.1, Math.PI * 1.9);
          g.lineWidth = 12;
          g.strokeStyle = INK;
          g.lineCap = "round";
          g.stroke();
        } else {
          g.beginPath();
          g.ellipse(side * 68, -655, 44, 52, 0, 0, Math.PI * 2);
          outline("#fff", 7);
          disc(side * 68, -650, 11, INK, 0.01);
        }
        const up = mood === "laugh" ? 0 : -16;
        line([[side * 68 - 40, -722 + up], [side * 68 + 40, -722 + up + (mood === "laugh" ? 0 : side * -8)]], "#8f94a3", 16);
      }
      disc(68, -655, 58, "rgba(200,235,255,.35)", 9);
      line([[124, -630], [150, -520], [120, -440]], "#c9a227", 6);
      line([[-4, -615], [-18, -575], [10, -570]], INK, 7);
      g.beginPath();
      g.ellipse(-50, -558, 66, 26, 0.3, 0, Math.PI * 2);
      outline("#c4c9d4", 7);
      g.beginPath();
      g.ellipse(50, -558, 66, 26, -0.3, 0, Math.PI * 2);
      outline("#c4c9d4", 7);
      g.beginPath();
      if (mood === "laugh") {
        g.moveTo(-72, -528);
        g.quadraticCurveTo(0, -430, 72, -528);
        g.closePath();
      } else g.ellipse(0, -508, 30, 40, 0, 0, Math.PI * 2);
      outline("#8c2f39", 8);
    });

  const bill = (x, y, rot) =>
    at(x, y, 1, rot, () => {
      box(-85, -45, 170, 90, 12, "#6cc788", 7);
      disc(0, 0, 26, "#4aa86a", 5);
      text("$", 0, 2, 38, INK);
    });
  const factory = (x, y, s, wall, roof, t, windowColor = "#fff2a8") =>
    at(x, y, s, 0, () => {
      for (const cx of [-380, -250, 330]) {
        box(cx, -620, 90, 620, 10, "#e8333f");
        box(cx, -620, 90, 70, 4, "#fff", 7);
        for (let i = 0; i < 3; i++) disc(cx + 45 + Math.sin(t * 2 + i) * 18, -700 - i * 70 - ((t * 25) % 70), 38 + i * 10, "rgba(255,255,255,.7)", 0.01);
      }
      shape([[-470, 0], [-470, -290], [-260, -420], [-260, -290], [-30, -420], [-30, -290], [200, -420], [200, -290], [470, -290], [470, 0]], wall);
      box(-470, -300, 940, 40, 8, roof, 7);
      for (let i = 0; i < 6; i++) box(-420 + i * 145, -200, 90, 110, 10, windowColor, 7);
    });

  // ---- the scenes: t seconds in, k the part done
  let toon = null;
  const ART = {
    /** The same quiz as a cartoon (scripts/story-toon.js). */
    quizToon(t, k, scene) {
      toon ??= window.Toon({ g, outline, box, disc, shape, line, limb, at, pop, sky, INK });
      toon(t, scene);
    },

    /** A quiz card: the question, three answers, a countdown, then the answer, confetti and a fact. */
    quiz(t, k, scene) {
      const [c1, c2] = scene.hue ?? ["#3b2a8c", "#14103a"];
      const mode = scene.mode ?? "ask";
      const hash = (n) => {
        const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return x - Math.floor(x);
      };
      const now = scene.start + t; // a clock that keeps running across the cuts
      sky(c1, c2);
      // a soft light that drifts, and bubbles that float up
      const glow = g.createRadialGradient(540 + Math.sin(now * 0.6) * 260, 620, 0, 540, 700, 1100);
      glow.addColorStop(0, "rgba(255,255,255,.22)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);
      rays(540, 640, now, "rgba(255,255,255,.06)");
      for (let i = 0; i < 26; i++) {
        const r = 14 + hash(i) * 44;
        const x = hash(i + 50) * W + Math.sin(now * 0.8 + i) * 30;
        const y = H + 80 - (((now * (40 + hash(i + 9) * 90)) + hash(i + 20) * H * 2) % (H + 200));
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = "rgba(255,255,255," + (0.05 + hash(i + 3) * 0.08) + ")";
        g.fill();
      }
      const bob = Math.sin(now * 3) * 14;
      const emoji = (e, x, y, px, sc = 1, spin = 0) => {
        const halo = g.createRadialGradient(x, y + bob, 10, x, y + bob, px * 0.9);
        halo.addColorStop(0, "rgba(255,255,255,.35)");
        halo.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = halo;
        g.fillRect(x - px, y + bob - px, px * 2, px * 2);
        g.save();
        g.translate(x, y + bob);
        g.rotate(spin);
        g.scale(sc, sc);
        g.font = px + 'px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(e, 0, 0);
        g.restore();
      };
      if (mode === "intro" || mode === "outro") {
        emoji(scene.emoji, 540, 1000, 440, pop(t, 0.15, 0.5), Math.sin(now * 2.2) * 0.12);
        if (mode === "outro") {
          const sc = pop(t, 0.6) * (1 + Math.sin(t * 6) * 0.025);
          g.font = "700 60px " + FACE;
          const wide = Math.min(1000, g.measureText(scene.button).width + 150);
          g.save();
          g.translate(540, 1500);
          g.scale(sc, sc);
          g.shadowColor = "rgba(255,61,87,.7)";
          g.shadowBlur = 40;
          panel(-wide / 2, -90, wide, 180, 90, "#ff3d57");
          g.shadowColor = "transparent";
          label(scene.button, 0, 4, 60, "#fff");
          g.restore();
        } else {
          // three question marks that bounce in
          for (let i = 0; i < 3; i++) {
            const sc = pop(t, 0.5 + i * 0.18, 0.3);
            g.save();
            g.translate(300 + i * 240, 1400 + Math.sin(now * 5 + i) * 10);
            g.scale(sc, sc);
            text("?", 0, 0, 170, ["#ff5c7a", "#ffd93d", "#4aa8ff"][i], { width: 24 });
            g.restore();
          }
          label(scene.sub, 540, 1620, 80, "#fff");
        }
        return;
      }
      // the round: three dots, the ones done lit up
      const round = Number(scene.round[0]);
      panel(340, 80, 400, 100, 50, "rgba(0,0,0,.3)");
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(430 + i * 110, 130, 26, 0, Math.PI * 2);
        g.fillStyle = i + 1 < round || (i + 1 === round && mode === "reveal") ? "#31e08a" : i + 1 === round ? "#ffd93d" : "rgba(255,255,255,.25)";
        g.fill();
        if (i + 1 === round) {
          g.lineWidth = 6;
          g.strokeStyle = "#fff";
          g.stroke();
        }
      }
      if (scene.flag) {
        // a flag, drawn: stripes, or the red disc of Japan
        const FL = { nl: ["h", "#ae1c28", "#ffffff", "#21468b"], it: ["v", "#009246", "#ffffff", "#ce2b37"], jp: ["d", "#ffffff", "#bc002d"] };
        const fl = FL[scene.flag];
        const fw = 450;
        const fh = 300;
        const sc = pop(t, 0.05, 0.45);
        g.save();
        g.translate(540, 385 + bob * 0.4);
        g.rotate(Math.sin(now * 2) * 0.04);
        g.scale(sc, sc);
        g.shadowColor = "rgba(0,0,0,.5)";
        g.shadowBlur = 40;
        g.shadowOffsetY = 18;
        g.fillStyle = "#fff";
        g.fillRect(-fw / 2 - 10, -fh / 2 - 10, fw + 20, fh + 20);
        g.shadowColor = "transparent";
        g.save();
        g.beginPath();
        g.rect(-fw / 2, -fh / 2, fw, fh);
        g.clip();
        if (fl[0] === "d") {
          g.fillStyle = fl[1];
          g.fillRect(-fw / 2, -fh / 2, fw, fh);
          g.beginPath();
          g.arc(0, 0, fh * 0.3, 0, Math.PI * 2);
          g.fillStyle = fl[2];
          g.fill();
        } else
          for (let i = 0; i < 3; i++) {
            g.fillStyle = fl[i + 1];
            if (fl[0] === "h") g.fillRect(-fw / 2, -fh / 2 + (fh / 3) * i, fw, fh / 3 + 1);
            else g.fillRect(-fw / 2 + (fw / 3) * i, -fh / 2, fw / 3 + 1, fh);
          }
        // a little light sweeping over the cloth
        const sheen = g.createLinearGradient(-fw / 2, 0, fw / 2, 0);
        const p = (now * 0.5) % 1.6 - 0.3;
        sheen.addColorStop(Math.max(0, Math.min(1, p - 0.15)), "rgba(255,255,255,0)");
        sheen.addColorStop(Math.max(0, Math.min(1, p)), "rgba(255,255,255,.28)");
        sheen.addColorStop(Math.max(0, Math.min(1, p + 0.15)), "rgba(255,255,255,0)");
        g.fillStyle = sheen;
        g.fillRect(-fw / 2, -fh / 2, fw, fh);
        g.restore();
        g.restore();
      } else emoji(scene.emoji, 540, 360, 250, pop(t, 0.05, 0.4), Math.sin(now * 2) * 0.1);
      // the question, as large as it fits
      g.font = '900 100px "Arial Black", "Segoe UI Black", sans-serif';
      const px = Math.min(100, ...scene.q.map((r) => Math.floor((100 * 940) / g.measureText(r).width)));
      const top = 620;
      g.save();
      const qs = mode === "ask" ? pop(t, 0.05, 0.35) : 1;
      g.translate(540, top + ((scene.q.length - 1) * px * 1.18) / 2);
      g.scale(qs, qs);
      scene.q.forEach((row, i) => text(row, 0, (i - (scene.q.length - 1) / 2) * px * 1.18, px, i === scene.q.length - 1 ? "#ffd93d" : "#fff", { width: 22 }));
      g.restore();
      // the answers
      const letters = ["A", "B", "C"];
      const colors = ["#ff5c7a", "#ffd93d", "#4aa8ff"];
      const reveal = mode === "reveal";
      scene.opts.forEach((o, i) => {
        const y = 1010 + i * 170;
        const right = i === scene.answer;
        const hit = reveal && right ? 1 + 0.07 * Math.max(0, 1 - t / 0.5) ** 2 * Math.cos(t * 28) + 0.03 : 1;
        const sc = pop(t, 0.15 + i * 0.16, 0.3) * hit;
        const shake = reveal && !right ? Math.sin(t * 60) * 7 * Math.max(0, 1 - t / 0.4) : 0;
        g.save();
        g.translate(540 + shake, y);
        g.scale(sc, sc);
        g.globalAlpha = reveal && !right ? 0.35 : 1;
        if (reveal && right) {
          g.shadowColor = "rgba(49,224,138,.9)";
          g.shadowBlur = 50;
        }
        const fill = g.createLinearGradient(0, -68, 0, 68);
        if (reveal && right) {
          fill.addColorStop(0, "#4be59a");
          fill.addColorStop(1, "#1f9d5c");
        } else {
          fill.addColorStop(0, "rgba(255,255,255,.30)");
          fill.addColorStop(1, "rgba(255,255,255,.10)");
        }
        panel(-440, -68, 880, 136, 68, fill);
        g.shadowColor = "transparent";
        g.lineWidth = 4;
        g.strokeStyle = "rgba(255,255,255,.45)";
        g.beginPath();
        g.roundRect(-440, -68, 880, 136, 68);
        g.stroke();
        g.beginPath();
        g.arc(-360, 0, 46, 0, Math.PI * 2);
        g.fillStyle = reveal && right ? "#fff" : colors[i];
        g.fill();
        label(letters[i], -360, 4, 56, reveal && right ? "#1f9d5c" : "#141830");
        g.font = "700 66px " + FACE;
        label(o, 20, 4, Math.min(66, Math.floor((66 * 600) / g.measureText(o).width)), "#fff");
        if (reveal && right) label("✓", 380, 4, 74, "#fff");
        g.restore();
      });
      if (!reveal) {
        // the countdown in the last three seconds
        const left = scene.seconds - t;
        if (left <= 3.05 && left > 0) {
          const n = Math.min(3, Math.ceil(left - 0.02));
          const frac = left - Math.floor(left - 0.001);
          const grow = 1 + 0.3 * Math.max(0, frac - 0.75) / 0.25;
          const hot = n === 1 ? "#ff3d57" : n === 2 ? "#ffb81c" : "#31e08a";
          g.save();
          g.translate(540, 1700);
          g.scale(grow, grow);
          g.shadowColor = hot;
          g.shadowBlur = 40;
          g.beginPath();
          g.arc(0, 0, 130, 0, Math.PI * 2);
          g.fillStyle = "rgba(0,0,0,.45)";
          g.fill();
          g.beginPath();
          g.arc(0, 0, 130, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, left / 3));
          g.lineWidth = 26;
          g.strokeStyle = hot;
          g.lineCap = "round";
          g.stroke();
          g.shadowColor = "transparent";
          text(String(Math.max(1, n)), 0, 8, 140, "#fff", { width: 16 });
          g.restore();
        } else if (left > 3.05) {
          label(scene.think, 540, 1700, 76, "rgba(255,255,255," + (0.65 + 0.3 * Math.sin(now * 6)) + ")");
        }
      } else {
        // the fact, and confetti from the right answer
        const sc = pop(t, 0.35, 0.4);
        g.save();
        g.translate(540, 1700);
        g.scale(sc, sc);
        const rows = scene.fact;
        panel(-460, -(rows.length * 36 + 40), 920, rows.length * 72 + 80, 50, "rgba(12,16,34,.82)");
        rows.forEach((r, i) => label(r, 0, -(rows.length * 36) + 36 + i * 72, 54, i === 0 ? "#ffd93d" : "#fff"));
        g.restore();
        const cc = ["#ff5c7a", "#ffd93d", "#4aa8ff", "#31e08a", "#fff", "#c77dff"];
        for (let i = 0; i < 110; i++) {
          const ang = -Math.PI / 2 + (hash(i) - 0.5) * 2.6;
          const speed = 700 + hash(i + 7) * 1100;
          const x = 540 + Math.cos(ang) * speed * t * 0.75 + Math.sin(t * 6 + i) * 18;
          const y = 1010 + scene.answer * 170 + Math.sin(ang) * speed * t * 0.75 + 1500 * t * t * 0.5;
          if (y > H + 40 || t > 2.8) continue;
          g.save();
          g.translate(x, y);
          g.rotate(t * (4 + hash(i + 3) * 8) + i);
          g.fillStyle = cc[i % cc.length];
          g.globalAlpha = Math.max(0, 1 - t / 2.8);
          g.fillRect(-10, -5, 20, 10);
          g.restore();
        }
      }
    },
    showroom(t) {
      sky("#1c2350", "#4a3b7c");
      rays(540, 800, t, "rgba(255,255,255,.06)");
      floor(1150, "#2b2450");
      g.beginPath();
      g.ellipse(540, 1150, 500, 90, 0, 0, Math.PI * 2);
      outline("#6c5fc7");
      car(540, 1120, 1.12, "#e8333f");
      priceTag(740, 520, 1.1 * pop(t, 0.6), "$999 999", t);
      for (const [x, y, d] of [[180, 560, 0], [300, 420, 0.4], [900, 820, 0.8], [130, 900, 1.2]]) {
        const s = 20 + Math.sin((t + d) * 6) * 14;
        shape([[x, y - s * 2], [x + s / 2, y - s / 2], [x + s * 2, y], [x + s / 2, y + s / 2], [x, y + s * 2], [x - s / 2, y + s / 2], [x - s * 2, y], [x - s / 2, y - s / 2]], "#fff6b0", 5);
      }
    },
    dream(t) {
      sky("#7fc8ff", "#d8f0ff");
      floor(1270, "#8fcf6a");
      const s = pop(t, 0.15);
      at(600, 440, s, 0, () => {
        for (const [x, y, r] of [[-260, 0, 170], [-60, -90, 220], [190, -50, 200], [300, 80, 150], [40, 100, 220], [-160, 120, 170]]) disc(x, y, r, "#fff");
        for (const [x, y, r] of [[-260, 0, 165], [-60, -90, 215], [190, -50, 195], [300, 80, 145], [40, 100, 215], [-160, 120, 165]]) {
          g.beginPath();
          g.arc(x, y, r, 0, Math.PI * 2);
          g.fillStyle = "#fff";
          g.fill();
        }
        car(20, 130, 0.72, "#e8333f", t * 8);
        // sunglasses on whoever is driving
        box(-28, -92, 52, 28, 12, INK, 4);
        box(34, -92, 52, 28, 12, INK, 4);
      });
      disc(330, 760, 34 * pop(t, 0.05), "#fff");
      disc(390, 690, 55 * pop(t, 0.1), "#fff");
      hero(290, 1500, 0.95, t, { mood: "happy" });
    },
    dealer(t, k) {
      sky("#ffcf8a", "#ffe9c9");
      box(120, 330, 840, 870, 20, "#4f6d8f");
      box(160, 380, 760, 150, 24, "#22304a");
      text(words.dealer, 540, 457, 84, "#ffd93d");
      for (let i = 0; i < 8; i++) shape([[120 + i * 105, 560], [225 + i * 105, 560], [225 + i * 105, 640], [172 + i * 105, 680], [120 + i * 105, 640]], i % 2 ? "#fff" : "#e8333f", 7);
      box(180, 720, 450, 420, 12, "#bfe6ff");
      car(405, 1110, 0.5, "#31b36b");
      box(680, 720, 230, 480, 12, "#8ed0f5");
      disc(720, 960, 14, "#ffd93d", 5);
      floor(1200, "#9aa0ae");
      hero(120 + k * 660, 1500, 0.8, t * 2, { mood: "happy", arms: "wave" });
    },
    price(t) {
      sky("#ffd36b", "#ff9f55");
      rays(540, 650, t, "rgba(255,255,255,.22)");
      priceTag(540, 520, 1.75 * pop(t), "$999 999", t);
      hero(540, 1720, 1.15, t, { mood: "shock" });
    },
    wallet(t) {
      sky("#3f8f86", "#256b69");
      rays(540, 780, t, "rgba(255,255,255,.07)");
      at(540, 820 + Math.sin(t * 4) * 6, pop(t), -0.05, () => {
        box(-390, -330, 780, 250, 50, "#7a4a2a");
        box(-350, -270, 700, 160, 30, "#2b1a12");
        box(-390, -170, 780, 430, 60, "#a5673a");
        g.setLineDash([26, 20]);
        box(-355, -135, 710, 360, 44, null, 5);
        g.setLineDash([]);
        box(210, -20, 200, 130, 40, "#8b522c");
        disc(270, 45, 26, "#ffd93d");
      });
      // two hands holding it
      for (const side of [-1, 1]) {
        limb([[540 + side * 520, 1500], [540 + side * 390, 1010]], "#2f6fd6", 150);
        disc(540 + side * 385, 970, 95, "#f7c49b");
        for (let i = 0; i < 3; i++) box(540 + side * 385 - (side > 0 ? 120 : 0), 900 + i * 55, 120, 48, 24, "#f7c49b", 7);
      }
    },
    coins(t) {
      sky("#3f8f86", "#256b69");
      box(60, 1080, 960, 300, 30, "#b5763a");
      [[320, 0.1], [540, 0.3], [760, 0.5]].forEach(([x, d], i) => {
        const k = Math.min(1, Math.max(0, (t - d) / 0.45));
        coin(x, 200 + 790 * k * k - Math.abs(Math.sin(Math.max(0, t - d - 0.45) * 9)) * 90 * Math.max(0, 1 - (t - d - 0.45) * 2), 105, (1 - k) * 5 + i * 0.3);
      });
      at(560, 520, pop(t, 0.9), 0.12 + Math.sin(t * 3) * 0.05, () => {
        shape([[-190, -250], [190, -250], [190, 240], [140, 210], [95, 250], [45, 210], [0, 250], [-50, 210], [-95, 250], [-145, 210], [-190, 240]], "#fffdf2");
        text(words.canteen, 0, -180, 46, INK);
        words.menu.forEach((s, i) => text(s, 0, -80 + i * 75, 34, "#4a4a58"));
        text(words.total, 0, 160, 48, "#e8333f");
      });
      // a moth that had been living there
      const mx = 170 + Math.sin(t * 4) * 70;
      const my = 760 - t * 130 + Math.sin(t * 11) * 30;
      const flap = Math.abs(Math.sin(t * 24));
      for (const side of [-1, 1]) {
        g.beginPath();
        g.ellipse(mx + side * 38, my, 40, 16 + flap * 30, side * 0.6, 0, Math.PI * 2);
        outline("#d9cbb0", 6);
      }
      disc(mx, my, 18, "#8b7a63", 6);
    },
    garage(t) {
      sky("#6d5a4a", "#4f4036");
      for (let y = 120; y < 1200; y += 120) line([[0, y], [W, y]], "rgba(0,0,0,.18)", 6);
      box(90, 330, 420, 330, 16, "#c98a4b");
      // tools on the board
      line([[170, 390], [170, 580]], "#c9ced8", 26);
      disc(170, 390, 34, "#c9ced8", 7);
      box(260, 390, 130, 60, 10, "#8d96a8");
      line([[325, 450], [325, 600]], "#8a5a2b", 24);
      shape([[420, 390], [470, 390], [450, 600], [435, 600]], "#ff8a2b", 7);
      box(640, 380, 340, 40, 8, "#b5763a");
      for (const [x, c] of [[660, "#e8333f"], [760, "#31b36b"], [860, "#3b82f6"]]) box(x, 300, 90, 80, 12, c, 7);
      disc(810, 700, 120, "#2c2c38");
      disc(810, 700, 55, "#4f4036", 7);
      box(300, 180, 480, 110, 20, "#22304a");
      text(words.garage, 540, 237, words.garage.length > 12 ? 34 : 56, "#ffd93d");
      floor(1200, "#7d7f87");
      box(700, 1010, 290, 190, 20, "#e8333f");
      box(780, 960, 130, 60, 16, null, 9);
      hero(400, 1460, 1, t, { mood: "focus", arms: "wave" });
      at(625, 870, 1, -0.6 + Math.sin(t * 9) * 0.35, () => {
        limb([[0, 40], [0, -130]], "#c9ced8", 34);
        disc(0, -160, 52, "#c9ced8");
        box(-20, -235, 40, 80, 6, "#4f4036", 6);
      });
    },
    parts(t) {
      sky("#8ec5ff", "#cfe6ff");
      rays(540, 700, t, "rgba(255,255,255,.25)");
      const card = (x, y, d, label, draw) =>
        at(x, y, pop(t, d), Math.sin(t * 2 + d * 5) * 0.03, () => {
          box(-220, -220, 440, 440, 50, "#fff");
          draw();
          box(-200, 170, 400, 100, 30, "#ffd93d");
          text(label, 0, 222, 44, INK);
        });
      card(290, 420, 0, words.stool, () => {
        line([[-90, -40], [-120, 130]], "#8a5a2b", 34);
        line([[90, -40], [120, 130]], "#8a5a2b", 34);
        line([[0, -40], [0, 140]], "#8a5a2b", 34);
        box(-140, -110, 280, 80, 24, "#b5763a");
      });
      card(790, 720, 0.9, words.wheels, () => {
        wheel(-80, -30, 100, t * 3);
        wheel(95, 45, 80, -t * 3);
      });
      card(330, 1060, 1.8, words.motor, () => {
        box(-140, -150, 280, 290, 30, "#e9eef5");
        line([[-140, -80], [140, -80]], INK, 7);
        disc(0, 30, 90, "#9fc7e8");
        disc(0, 30, 45, "#6f98bd", 7);
        disc(-90, -115, 16, "#ff5d5d", 5);
        disc(-40, -115, 16, "#31b36b", 5);
      });
    },
    drive(t, k) {
      sky("#8ec5ff", "#dff1ff");
      floor(1080, "#8fcf6a");
      g.fillStyle = "#6b6e78";
      g.fillRect(0, 1090, W, 220);
      line([[0, 1090], [W, 1090]]);
      line([[0, 1310], [W, 1310]]);
      for (let x = 40; x < W; x += 190) line([[x, 1200], [x + 90, 1200]], "#fff", 16);
      // the measured two metres
      line([[200, 1320], [860, 1320]], "#fff", 12);
      for (const x of [200, 530, 860]) line([[x, 1295], [x, 1345]], "#fff", 12);
      text("0 " + words.metre, 200, 1378, 46, "#fff", { width: 12 });
      text("1 " + words.metre, 530, 1378, 46, "#fff", { width: 12 });
      text("2 " + words.metre, 860, 1378, 46, "#fff", { width: 12 });
      const x = 290 + Math.min(1, k * 1.15) * 480;
      for (let i = 0; i < 4; i++) disc(x - 330 - i * 75 - ((t * 200) % 75), 900 - i * 30, 30 + i * 14, "rgba(255,255,255,.85)", 6);
      hero(x - 90, 990, 0.66, t * 3, { mood: "happy", arms: "up", legs: false });
      junker(x, 1140, 0.9, t * 9, t);
    },
    crash(t, k, scene) {
      // as the hook it opens already exploding, and the headline takes the place of "БАХ!"
      if (scene.big) t += 0.25;
      const shake = Math.max(0, 0.5 - t) * 60;
      g.translate(Math.sin(t * 90) * shake, Math.cos(t * 70) * shake);
      sky("#ffb04a", "#ff6a3d");
      rays(540, 850, t * 3, "rgba(255,255,255,.2)");
      const burst = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = (i % 2 ? 300 : 520) * pop(t, 0, 0.25);
        burst.push([540 + Math.cos(a) * r, 850 + Math.sin(a) * r * 0.9]);
      }
      shape(burst, "#ffe36e", 12);
      const fly = (dx, dy, spin, draw) => at(540 + dx * Math.min(1.2, t * 1.6), 850 + dy * Math.min(1.2, t * 1.6) + 260 * t * t, 1, spin * t, draw);
      fly(-360, -420, 7, () => wheel(0, 0, 80, 0));
      fly(380, -340, -6, () => wheel(0, 0, 80, 0));
      fly(-330, 190, -4, () => box(-95, -28, 190, 56, 16, "#b5763a"));
      fly(330, 230, 5, () => {
        box(-90, -90, 180, 180, 26, "#e9eef5");
        disc(0, 0, 52, "#9fc7e8");
      });
      fly(40, -520, 9, () => {
        disc(0, 0, 66, "#d9dde6");
        disc(0, 0, 16, INK);
      });
      if (!scene.big) text(words.bang, 540, 330, 190 * pop(t, 0.05), "#fff", { width: 30 });
      hero(540, 1330, 0.95, t * 0.3, { mood: "shock", soot: true, arms: "up" });
    },
    idea(t) {
      const lit = t > 1.6;
      sky(lit ? "#ffdf7a" : "#33406b", lit ? "#ffb347" : "#222a4a");
      if (lit) rays(540, 500, t, "rgba(255,255,255,.3)");
      // the factory rises behind him
      const up = (1 - pop(t, 2.3, 0.6)) * 900;
      at(540, 1150 + up, 1, 0, () => {
        for (const x of [-380, -250]) {
          box(x, -600, 90, 600, 10, "#e8333f");
          box(x, -600, 90, 70, 4, "#fff", 7);
        }
        shape([[-470, 0], [-470, -270], [-260, -400], [-260, -270], [-30, -400], [-30, -270], [200, -400], [200, -270], [470, -270], [470, 0]], "#7fb2e8");
        for (let i = 0; i < 6; i++) box(-420 + i * 145, -190, 90, 110, 10, "#fff2a8", 7);
      });
      floor(1150 + 0, "#4b4f5c");
      if (lit) {
        at(540, 330, pop(t, 1.6), 0, () => {
          disc(0, -40, 130, "#fff6a0");
          box(-60, 70, 120, 90, 16, "#aab1c0");
          line([[-60, 100], [60, 100]]);
          line([[-60, 130], [60, 130]]);
          line([[-40, -30], [0, 70], [40, -30]], "#e59a12", 12);
        });
      }
      hero(540, 1480, 1, t, { mood: lit ? "idea" : "focus", arms: lit ? "up" : "down", soot: !lit });
    },
    factoryPrice(t) {
      sky("#9fb4d8", "#d5deef");
      at(540, 940, 1, 0, () => {
        for (const x of [-360, -230]) box(x, -590, 90, 590, 10, "#e8333f");
        shape([[-440, 0], [-440, -260], [-230, -390], [-230, -260], [0, -390], [0, -260], [230, -390], [230, -260], [440, -260], [440, 0]], "#7fb2e8");
        for (let i = 0; i < 5; i++) box(-390 + i * 170, -180, 100, 110, 10, "#fff2a8", 7);
      });
      floor(940, "#8a8f9c");
      priceTag(600, 330, 1.45 * pop(t, 0.3), "$999 999 999", t);
      hero(330, 1480, 0.85, t, { mood: "sad" });
    },
    code(t) {
      sky("#141a38", "#252c58");
      box(640, 130, 340, 380, 16, "#0d1230");
      disc(880, 230, 55, "#fff2c0");
      for (const [x, y] of [[690, 200], [760, 320], [920, 380], [700, 440]]) disc(x, y, 5 + Math.sin(t * 5 + x) * 2, "#fff", 0.01);
      line([[810, 130], [810, 510]]);
      line([[640, 320], [980, 320]]);
      hero(540, 1190, 1.05, t, { mood: "focus", legs: false });
      // symbols flying off the keyboard
      ["{ }", "</>", ";", "if", "++", "( )"].forEach((s, i) => {
        const k = (t * 0.55 + i / 6) % 1;
        text(s, 540 + (i - 2.5) * 170 + Math.sin(k * 6 + i) * 30, 950 - k * 620, 64, `rgba(120,255,190,${1 - k})`);
      });
      box(-20, 1180, W + 40, 90, 14, "#8a5a2b");
      g.fillStyle = "#6e4520";
      g.fillRect(0, 1275, W, H - 1275);
      // the back of his laptop
      shape([[270, 1180], [320, 800], [760, 800], [810, 1180]], "#c9ced8");
      disc(540, 990, 46, "#ff8a2b");
      for (const side of [-1, 1]) disc(540 + side * 330, 1170 + Math.sin(t * 22 + side) * 14, 48, "#f7c49b");
      box(880, 1060, 110, 130, 20, "#fff");
      line([[900, 1040 - Math.sin(t * 3) * 10], [915, 990], [900, 950]], "rgba(255,255,255,.7)", 10);
    },
    empty(t, k) {
      sky("#d9794a", "#b85a34");
      laptop(540, 1010, pop(t) * 1.02, () => {
        g.fillStyle = "#8fcf6a";
        g.fillRect(-385, -525, 770, 490);
        for (let x = -385; x < 385; x += 96) line([[x, -525], [x, -35]], "rgba(255,255,255,.35)", 4);
        for (let y = -525; y < -35; y += 96) line([[-385, y], [385, y]], "rgba(255,255,255,.35)", 4);
        // a tumbleweed rolls through
        const x = -450 + k * 900;
        at(x, -150 - Math.abs(Math.sin(t * 6)) * 60, 1, t * 7, () => {
          for (let i = 0; i < 7; i++) {
            g.beginPath();
            g.ellipse(0, 0, 58, 26 + i * 4, (i * Math.PI) / 7, 0, Math.PI * 2);
            g.lineWidth = 5;
            g.strokeStyle = "#8a6a3a";
            g.stroke();
          }
        });
        const cx = Math.sin(t * 2) * 200;
        const cy = -320 + Math.cos(t * 3) * 80;
        shape([[cx, cy], [cx + 70, cy + 60], [cx + 34, cy + 62], [cx + 52, cy + 108], [cx + 24, cy + 118], [cx + 8, cy + 72], [cx - 16, cy + 96]], "#fff", 6);
      });
      disc(880, 1270, 110, "#fff");
      disc(880, 1270, 72, "#7a4a2a", 7);
    },
    bike(t, k) {
      sky("#9ad2ff", "#e6f5ff");
      for (const [x, h] of [[30, 420], [230, 300], [820, 380], [940, 260]]) {
        box(x, 1080 - h, 170, h, 10, "#8c9ec4");
        for (let y = 1110 - h; y < 1040; y += 80) box(x + 35, y, 100, 40, 6, "#fff2a8", 5);
      }
      floor(1080, "#8fcf6a");
      g.fillStyle = "#6b6e78";
      g.fillRect(0, 1180, W, 220);
      line([[0, 1180], [W, 1180]]);
      line([[0, 1400], [W, 1400]]);
      const x = 200 + k * 620;
      // a red car overtakes him
      car(-500 + k * 2400, 1140, 0.6, "#e8333f", t * 20);
      hero(x, 1196, 0.6, t * 3, { mood: "sad", legs: false, arms: "hold" });
      for (const side of [-1, 1]) wheel(x + side * 170, 1270, 105, t * 7);
      line([[x - 170, 1270], [x - 40, 1270], [x + 90, 1110], [x - 90, 1110], [x - 40, 1270]], "#e8333f", 20);
      line([[x + 90, 1110], [x + 170, 1270]], "#e8333f", 20);
      line([[x + 90, 1110], [x + 70, 1030], [x + 130, 1020]], INK, 18);
      line([[x - 130, 1095], [x - 50, 1095]], INK, 24);
      limb([[x - 40, 1080], [x + 30, 1160], [x - 30 + Math.cos(t * 7) * 30, 1260 + Math.sin(t * 7) * 30]], "#3d4a6b", 40);
    },
    night(t) {
      sky("#0f1638", "#232b63");
      for (const [x, y, d] of [[150, 300, 0], [330, 180, 0.5], [620, 260, 1], [940, 620, 1.5], [560, 120, 2], [200, 560, 2.5]]) {
        const s = 10 + Math.abs(Math.sin((t + d) * 3)) * 12;
        disc(x, y, s, "#fff6b0", 3);
      }
      disc(870, 600, 110, "#fff2a8");
      disc(838, 572, 22, "#f0dc84", 4);
      disc(905, 640, 15, "#f0dc84", 4);
      floor(1330, "#2b2450");
      box(40, 880, 80, 460, 20, "#6b4423");
      box(40, 1180, 980, 160, 24, "#8a5a2b");
      box(80, 1010, 900, 190, 40, "#e9eef5");
      box(200, 920, 240, 120, 48, "#fff");
      g.save();
      g.translate(640, 972);
      g.rotate(-Math.PI / 2);
      hero(0, 0, 0.55, t, { mood: "sleep" });
      g.restore();
      box(400, 930, 340, 185, 50, "#e8333f");
      line([[490, 950], [490, 1095]], "#c92735", 14);
      line([[580, 950], [580, 1095]], "#c92735", 14);
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.7 + i / 3) % 1;
        g.globalAlpha = Math.sin(Math.PI * p);
        text("Z", 340 + p * 230, 830 - p * 330, 50 + p * 80, "#fff", { width: 10 });
      }
      g.globalAlpha = 1;
    },
    clock(t, k, scene) {
      sky("#2f6fd6", "#12306b");
      rays(540, 760, t, "rgba(255,255,255,.08)");
      at(540, 760, pop(t), 0, () => {
        disc(0, 0, 390, "#fff", 14);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          line([[Math.sin(a) * 320, -Math.cos(a) * 320], [Math.sin(a) * 362, -Math.cos(a) * 362]], INK, 14);
        }
        const h = t * 1.3;
        const m = t * 15.6;
        line([[0, 0], [Math.sin(h) * 190, -Math.cos(h) * 190]], INK, 26);
        line([[0, 0], [Math.sin(m) * 290, -Math.cos(m) * 290]], "#e8333f", 16);
        disc(0, 0, 26, INK);
      });
      text(scene.label ?? words.hours, 540, 1270, 150, "#ffd93d", { width: 22 });
    },
    morning(t, k, scene) {
      sky("#ffe29a", "#ffb066");
      rays(540, 520, t, "rgba(255,255,255,.28)");
      disc(540, 480, 190, "#fff6a0", 9);
      hero(540, 1580, 1.05, t, { mood: "shock", arms: "hold" });
      at(540, 1255, pop(t, 0.3), 0, () => {
        box(-125, -150, 250, 300, 34, "#14151f", 10);
        box(-104, -128, 208, 256, 18, "#2a2f45");
        text(scene.label ?? "$617M", 0, -30, 48, "#ffd93d");
        text("+", 0, 50, 70, "#6cc788");
      });
    },
    zeros(t) {
      sky("#2e8b57", "#16603a");
      rays(540, 800, t, "rgba(255,255,255,.08)");
      for (let i = 0; i < 16; i++) {
        const x = 90 + ((i * 197) % 900);
        const y = ((t * (320 + (i % 4) * 90) + i * 190) % 2100) - 160;
        if (i % 3) bill(x, y, t * 2.5 + i);
        else coin(x, y, 60, t * 4 + i);
      }
      hero(540, 1560, 1.0, t * 2, { mood: "happy", arms: "up" });
    },
    ceoVsYou(t) {
      sky("#e3e9f5", "#bcc8e0");
      box(520, 700, 520, 780, 12, "#6f7f9f");
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) box(560 + c * 150, 750 + r * 135, 110, 90, 8, (r + c) % 3 ? "#fff2a8" : "#bfe6ff", 6);
      floor(1400, "#8a8f9c");
      at(120, 1400, 1, 0, () => {
        box(-110, -150, 220, 150, 10, "#7fb2e8");
        box(55, -250, 40, 110, 6, "#e8333f");
        box(-80, -100, 50, 60, 8, "#fff2a8", 6);
        for (let i = 0; i < 2; i++) disc(75 + Math.sin(t * 3 + i) * 10, -290 - i * 40 - ((t * 20) % 40), 22 + i * 6, "rgba(255,255,255,.8)", 0.01);
      });
      hero(310, 1400, 0.5, t, { mood: "sad" });
      g.save();
      g.translate(800, 0);
      g.scale(-1, 1);
      boss(0, 1400, 0.78, t, { point: true });
      g.restore();
      at(330, 880, 0.95 + Math.abs(Math.sin(t * 9)) * 0.12, -0.12, () => text(words.haha, 0, 0, 78, "#e8333f", { stroke: "#fff", width: 16 }));
    },
    ceo(t) {
      sky("#cfd8e6", "#eef2f8");
      factory(540, 1400, 1.1, "#7a869c", "#5b6680", t, "#bfe6ff");
      box(190, 360, 700, 120, 16, "#22304a");
      text("KAISER WERKE", 540, 420, 76, "#ffd93d");
      floor(1400, "#8a8f9c");
      boss(540, 1500, 0.95, t, { mood: "laugh" });
    },
    tiny(t) {
      sky("#dfe6f2", "#c3cde3");
      floor(1400, "#8a8f9c");
      at(650, 1400, 1.25, 0, () => {
        box(-110, -150, 220, 150, 10, "#7fb2e8");
        box(55, -250, 40, 110, 6, "#e8333f");
        box(-80, -100, 50, 60, 8, "#fff2a8", 6);
        for (let i = 0; i < 2; i++) disc(75 + Math.sin(t * 3 + i) * 10, -290 - i * 40 - ((t * 20) % 40), 22 + i * 6, "rgba(255,255,255,.8)", 0.01);
      });
      hero(270, 1400, 0.85, t, { mood: "sad" });
      [[420, 480, 0.2, -0.15], [600, 330, 0.7, 0.1], [700, 640, 1.2, -0.05]].forEach(([x, y, d, r]) => {
        at(x, y, pop(t, d), r, () => text(words.haha, 0, 0, 66, "#e8333f", { stroke: "#fff", width: 14 }));
      });
    },
    ceoWorried(t) {
      sky("#cfd8e6", "#eef2f8");
      factory(540, 1400, 1.1, "#7a869c", "#5b6680", t, "#bfe6ff");
      floor(1400, "#8a8f9c");
      boss(600, 1450, 0.95, t, { mood: "worried" });
      for (const [x, y, d] of [[330, 760, 0], [850, 700, 0.4], [880, 900, 0.8]]) {
        const p = (t * 1.4 + d) % 1;
        at(x, y + p * 90, 1, 0, () => {
          g.beginPath();
          g.moveTo(0, -40);
          g.quadraticCurveTo(34, 5, 0, 30);
          g.quadraticCurveTo(-34, 5, 0, -40);
          outline("#7fd0ff", 6);
        });
      }
      // a spy in the bush with a camera
      disc(140, 1330, 130, "#3f9b4a");
      shape([[60, 1190], [220, 1190], [195, 1120], [85, 1120]], "#3b3f4a");
      box(40, 1175, 200, 26, 10, "#3b3f4a");
      disc(140, 1240, 62, "#f7c49b");
      box(70, 1215, 140, 40, 14, INK, 5);
      const flash = Math.sin(t * 8) > 0.6;
      box(180, 1270, 120, 80, 14, "#aab1c0");
      disc(240, 1310, 26, flash ? "#fff" : "#6f98bd", 6);
      if (flash) shape([[240, 1230], [262, 1290], [320, 1310], [262, 1330], [240, 1390], [218, 1330], [160, 1310], [218, 1290]], "#fff6b0", 4);
    },
    invite(t) {
      sky("#ffd36b", "#ff9f55");
      rays(540, 760, t, "rgba(255,255,255,.25)");
      hero(420, 1480, 1.05, t * 2, { mood: "happy", arms: "wave" });
      at(860, 1000 + Math.sin(t * 6) * 22, pop(t, 0.2), 0, () => shape([[-60, -130], [60, -130], [60, -20], [130, -20], [0, 110], [-130, -20], [-60, -20]], "#31b36b"));
    },
    date(t, k, scene) {
      sky("#4a1f3f", "#1d0f24");
      for (const [x, y, d] of [[130, 640, 0], [950, 560, 1.3], [540, 500, 2.2]]) disc(x, y, 14 + Math.sin((t + d) * 4) * 4, "#ffd98a", 3);
      hero(280, 1390, 0.82, t, { mood: scene.phones ? "happy" : scene.lie ? "idea" : "happy", arms: scene.lie ? "down" : "hold", legs: false });
      girl(805, 1390, 0.82, t, { mood: "happy", arms: scene.phones ? "hold" : "down" });
      if (!scene.lie) handset(280, 1140, -0.06);
      if (scene.phones) {
        handset(805, 1140, 0.06);
        for (let i = 0; i < 4; i++) {
          const p = (t * 0.45 + i / 4) % 1;
          heart(540 + Math.sin(p * 7 + i) * 80, 900 - p * 500, 22 + p * 30);
        }
      }
      box(40, 1190, 1000, 90, 30, "#fff");
      box(70, 1275, 940, 700, 20, "#d8364a");
      box(515, 1060, 50, 140, 10, "#fff2d0", 7);
      g.beginPath();
      g.ellipse(540, 1015, 24, 44 + Math.sin(t * 17) * 8, 0, 0, Math.PI * 2);
      outline("#ffb02e", 6);
    },
    askface(t, k, scene) {
      sky(scene.angry ? "#7c1f2c" : "#6a2a5c", "#1d0f24");
      rays(540, 950, t, "rgba(255,255,255,.07)");
      const shake = scene.angry ? Math.sin(t * 45) * 9 * Math.max(0, 1 - t) : 0;
      girl(540 + shake, 1860, 1.45, t, { mood: scene.angry ? "angry" : "happy", arms: scene.angry ? "cross" : "down" });
      if (!scene.angry) for (const [x, y, d] of [[170, 700, 0.1], [900, 640, 0.3], [950, 1000, 0.5]]) heart(x, y + Math.sin((t + d) * 4) * 14, 46 * pop(t, d));
    },
    think(t) {
      sky("#24306a", "#0a0e1e");
      rays(540, 950, t * 2, "rgba(255,255,255,.07)");
      hero(540, 1800, 1.4, t, { mood: "focus", arms: "down", legs: false });
      for (const [x, y, d] of [[180, 700, 0], [890, 620, 0.25], [520, 440, 0.5]]) at(x, y, pop(t, d), Math.sin(t * 3 + d * 9) * 0.2, () => text("?", 0, 0, 240, "#ffd93d", { width: 30 }));
    },
    splash(t) {
      sky("#4a1f3f", "#1d0f24");
      girl(930, 1460, 0.75, t, { mood: "angry", arms: "throw" });
      hero(430, 1800, 1.3, t, { mood: t < 0.35 ? "shock" : "sad", arms: "down", legs: false });
      const k = Math.min(1, t / 0.35);
      at(760 - 120 * k, 1060 - 80 * k, 1, -1.9 * k, () => shape([[-55, -80], [55, -80], [38, 80], [-38, 80]], "rgba(215,240,255,.9)"));
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const r = Math.max(0, t - 0.3) * (500 + (i % 4) * 130) + 90;
        const fall = Math.max(0, t - 0.3) ** 2 * 260;
        if (t > 0.3) disc(430 + Math.cos(a) * r, 960 + Math.sin(a) * r * 0.75 + fall, 16 + (i % 3) * 11, "#58c4ff", 6);
      }
      at(470, 440, pop(t, 0.3, 0.25), -0.08, () => text(words.splash, 0, 0, 170, "#9fe0ff", { width: 30 }));
    },
    week(t) {
      sky("#ffd9a0", "#ff9a7a");
      rays(540, 900, t, "rgba(255,255,255,.18)");
      girl(540, 1700, 1.35, t, { mood: "happy", arms: "hold" });
      handset(540, 1270, -0.05);
      for (let i = 0; i < 9; i++) {
        const x = 90 + ((i * 263) % 900);
        const y = ((i * 211 + t * 420) % 1100) + 240;
        if (x > 270 && x < 810 && y > 660) continue;
        disc(x, y, 46, "#ffd93d", 7);
        text("$", x, y + 3, 54, "#a06a00");
      }
    },
    phonebed(t) {
      sky("#0f1638", "#232b63");
      for (const [x, y, d] of [[140, 420, 0], [320, 250, 0.7], [780, 330, 1.4], [930, 560, 2.1]]) disc(x, y, 9 + Math.abs(Math.sin((t + d) * 3)) * 10, "#fff6b0", 3);
      box(70, 640, 940, 900, 60, "#6b4423");
      box(160, 720, 760, 420, 110, "#fff");
      hero(540, 1500, 1.0, t, { mood: "shock", arms: "hold", legs: false });
      box(100, 1270, 880, 700, 80, "#e8333f");
      line([[170, 1340], [910, 1340]], "#c92735", 18);
      const glow = g.createRadialGradient(540, 1150, 40, 540, 1050, 430);
      glow.addColorStop(0, "rgba(150,210,255,.55)");
      glow.addColorStop(1, "rgba(150,210,255,0)");
      g.fillStyle = glow;
      g.fillRect(100, 650, 880, 900);
      at(540, 1200, 1, Math.sin(t * 9) * 0.04, () => {
        box(-110, -80, 220, 160, 26, "#14151f", 10);
        text("$", 0, 0, 90, "#6cc788");
      });
      for (const side of [-1, 1]) disc(540 + side * 108, 1225 + Math.sin(t * 18 + side) * 8, 40, "#f2b98f");
    },
    mom(t) {
      sky("#2a2148", "#40305f");
      box(220, 380, 640, 1100, 16, "#ffe9a8");
      floor(1420, "#2b2450");
      at(540, 1440 + Math.abs(Math.sin(t * 11)) * -16, 1, 0, () => {
        // robe
        shape([[-150, -430], [150, -430], [240, 0], [-240, 0]], "#f27ab0");
        line([[0, -400], [0, -20]], "#d85c95", 14);
        limb([[-130, -400], [-250, -300], [-130, -210]], "#f27ab0", 66);
        disc(-130, -210, 38, "#f7c49b");
        // the arm with the slipper
        const swing = Math.sin(t * 13) * 50;
        limb([[130, -400], [290, -500], [300 + swing, -690]], "#f27ab0", 66);
        at(320 + swing * 1.2, -760, 1, 0.5 + swing / 120, () => {
          box(-60, -120, 120, 230, 60, "#4f8fe0");
          box(-64, -30, 128, 62, 30, "#ffd93d", 7);
        });
        disc(300 + swing, -690, 40, "#f7c49b");
        // head with curlers
        g.beginPath();
        g.ellipse(0, -610, 180, 175, 0, 0, Math.PI * 2);
        outline("#f7c49b");
        g.beginPath();
        g.ellipse(0, -700, 185, 105, 0, Math.PI, Math.PI * 2);
        outline("#8a4b2a");
        for (const x of [-140, -50, 50, 140]) box(x - 42, -840 + Math.abs(x) * 0.35, 84, 62, 30, "#7fd0ff", 7);
        for (const side of [-1, 1]) {
          disc(side * 66, -610, 42, "#fff", 7);
          disc(side * 66, -605, 13, INK, 0.01);
          line([[side * 20, -650], [side * 120, -700]], INK, 18);
        }
        g.beginPath();
        g.ellipse(0, -505, 62, 50 + Math.abs(Math.sin(t * 15)) * 16, 0, 0, Math.PI * 2);
        outline("#8c2f39", 8);
      });
    },
    slipper(t) {
      sky("#0f1638", "#232b63");
      box(70, 700, 940, 900, 60, "#6b4423");
      const hit = t > 0.55;
      if (hit) {
        rays(420, 900, t * 3, "rgba(255,217,61,.35)");
        at(420, 900, pop(t, 0.55, 0.2), t, () => shape(Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 150 : 320; const a = (i / 24) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }), "#ffd93d"));
      }
      hero(420, 1500 + (hit ? 40 : 0), 1.0, t, { mood: hit ? "sad" : "shock", arms: hit ? "up" : "down", legs: false });
      box(100, 1300, 880, 700, 80, "#e8333f");
      const k = Math.min(1, t / 0.55);
      const x = hit ? 600 + (t - 0.55) * 260 : 1250 - 660 * k;
      const y = hit ? 760 - (t - 0.55) * 120 : 500 + 330 * k;
      at(x, y, 1.5, t * 14, () => {
        box(-60, -120, 120, 230, 60, "#4f8fe0");
        box(-64, -30, 128, 62, 30, "#ffd93d", 7);
      });
      if (hit) at(690, 420, pop(t, 0.55, 0.25), 0.12, () => text(words.bang, 0, 0, 170, "#fff", { width: 30 }));
    },
    desk(t, k, scene) {
      sky("#cfe4ff", "#eef5ff");
      box(90, 360, 330, 330, 16, "#9fd0ff");
      line([[255, 360], [255, 690]], "#fff", 14);
      line([[90, 525], [420, 525]], "#fff", 14);
      const asleep = !scene.awake;
      g.save();
      g.translate(330, 1210);
      g.rotate(asleep ? -0.32 : 0);
      hero(0, asleep ? 310 : 210, 0.82, t, { mood: asleep ? "sleep" : "happy", arms: asleep ? "down" : "up", legs: false });
      g.restore();
      g.save();
      g.translate(830, 0);
      g.scale(-1, 1);
      boss(0, 1420, 0.82, t, { mood: "worried", point: asleep });
      g.restore();
      box(40, 1200, 620, 70, 20, "#b5763a");
      box(80, 1270, 540, 330, 16, "#8a5a2b");
      box(450, 1110, 90, 90, 14, "#fff");
      if (asleep) for (let i = 0; i < 3; i++) {
        const p = (t * 0.8 + i / 3) % 1;
        g.globalAlpha = Math.sin(Math.PI * p);
        text("Z", 180 - p * 60, 780 - p * 250, 60 + p * 60, "#3a4a8a", { stroke: "#fff", width: 10 });
      }
      g.globalAlpha = 1;
    },
    laugh(t) {
      sky("#ffd36b", "#ff9f55");
      rays(540, 700, t, "rgba(255,255,255,.22)");
      at(450, 380, 1 + Math.abs(Math.sin(t * 8)) * 0.1, Math.sin(t * 4) * 0.05, () => text(words.haha, 0, 0, 100, "#fff", { width: 20 }));
      hero(540, 1520, 1.05, t * 2, { mood: "happy", arms: "up" });
    },
    logo(t, k, scene, logo) {
      sky("#2f6fd6", "#0a0e1e");
      rays(540, 640, t, "rgba(255,255,255,.08)");
      const w = 800 * pop(t, 0, 0.5);
      g.drawImage(logo, 540 - w / 2, 640 - (w * logo.height) / logo.width / 2, w, (w * logo.height) / logo.width);
      for (let i = 0; i < 70; i++) {
        const x = (i * 157) % W;
        const y = ((i * 89 + t * (260 + (i % 5) * 60)) % 1800) - 80;
        at(x, y, 1, t * 4 + i, () => {
          g.fillStyle = ["#ffd93d", "#e8333f", "#31b36b", "#ffffff", "#ff8a2b"][i % 5];
          g.fillRect(-10, -18, 20, 36);
        });
      }
      hero(540, 1410, 0.6, t * 2, { mood: "happy", arms: "up" });
    },
    play(t, k, scene, logo) {
      sky("#2f6fd6", "#0a0e1e");
      rays(540, 640, t + 3, "rgba(255,255,255,.08)");
      const w = 800;
      g.drawImage(logo, 540 - w / 2, 640 - (w * logo.height) / logo.width / 2, w, (w * logo.height) / logo.width);
      at(540, 1190, pop(t, 0.15) * (1 + Math.sin(t * 7) * 0.025), 0, () => {
        box(-360, -100, 720, 200, 100, "#31b36b", 12);
        shape([[-280, -50], [-190, 0], [-280, 50]], "#fff", 7);
        text(words.download, 55, 0, words.download.length > 7 ? 66 : 76, "#fff", { width: 12 });
      });
    },
  };

  /** The line near the bottom: each word appears as it is said, the current one yellow and popping.
   *  The voice is cut into words by their length, which is close enough within one short line. */
  const caption = (scene, t) => {
    const words = scene.say.split(" ");
    const weight = (w) => w.length + 1 + (/[,:]$/.test(w) ? 3 : /[.!?…]$/.test(w) ? 5 : 0);
    const total = words.reduce((n, w) => n + weight(w), 0);
    g.save();
    g.font = '900 66px "Arial Black", "Segoe UI Black", sans-serif';
    g.textBaseline = "middle";
    g.textAlign = "left";
    const space = g.measureText(" ").width * 1.7;
    const rows = [{ items: [], width: 0 }];
    let before = 0;
    for (const word of words) {
      const width = g.measureText(word).width;
      let row = rows[rows.length - 1];
      if (row.items.length && row.width + space + width > 900) rows.push((row = { items: [], width: 0 }));
      const at = row.items.length ? row.width + space : 0;
      row.items.push({ word, x: at, width, start: 0.05 + (scene.voiceSeconds * 0.96 * before) / total });
      row.width = at + width;
      before += weight(word);
    }
    const top = 1510 - ((rows.length - 1) * 84) / 2;
    let now = -1;
    for (const row of rows) for (const it of row.items) if (t >= it.start) now = Math.max(now, it.start);
    rows.forEach((row, r) => {
      const left = 540 - row.width / 2;
      for (const it of row.items) {
        if (t < it.start) continue;
        const current = it.start === now;
        const k = Math.min(1, (t - it.start) / 0.14);
        const pop = current ? 1 + 0.28 * (1 - k) ** 2 : 1;
        g.save();
        g.translate(left + it.x + it.width / 2, top + r * 84);
        g.scale(pop, pop);
        g.lineJoin = "round";
        g.lineWidth = 17;
        g.strokeStyle = INK;
        g.strokeText(it.word, -it.width / 2, 0);
        g.fillStyle = current ? "#ffd93d" : "#fff";
        g.fillText(it.word, -it.width / 2, 0);
        g.restore();
      }
    });
    g.restore();
  };

  // ---- the 3D look: a glass money counter on top, the words in a dark pill
  const FACE = 'Bahnschrift, "Segoe UI", sans-serif';
  const panel = (x, y, w, h, r, fill) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = fill;
    g.fill();
  };
  const label = (s, x, y, px, fill, align = "center") => {
    g.font = `700 ${px}px ${FACE}`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = fill;
    g.fillText(s, x, y);
  };
  const pill = (scene, t) => {
    g.save();
    g.font = `700 68px ${FACE}`;
    const space = 20;
    const weight = (w) => w.length + 1 + (/[,:]$/.test(w) ? 3 : /[.!?…]$/.test(w) ? 5 : 0);
    const said = scene.say.split(" ");
    const total = said.reduce((n, w) => n + weight(w), 0);
    const rows = [{ items: [], width: 0 }];
    let before = 0;
    for (const word of said) {
      const width = g.measureText(word).width;
      let row = rows[rows.length - 1];
      if (row.items.length && row.width + space + width > 860) rows.push((row = { items: [], width: 0 }));
      const x = row.items.length ? row.width + space : 0;
      row.items.push({ word, x, width, start: (scene.voiceSeconds * 0.96 * before) / total });
      row.width = x + width;
      before += weight(word);
    }
    const top = 1500 - ((rows.length - 1) * 90) / 2;
    const wide = Math.max(...rows.map((r) => r.width)) + 80;
    panel(540 - wide / 2, top - 66, wide, rows.length * 90 + 42, 44, "rgba(12,16,34,.78)");
    let now = 0;
    for (const row of rows) for (const it of row.items) if (t >= it.start) now = Math.max(now, it.start);
    rows.forEach((row, r) => {
      for (const it of row.items) {
        const x = 540 - row.width / 2 + it.x;
        const y = top + r * 90;
        if (it.start === now) panel(x - 10, y - 42, it.width + 20, 84, 20, "#ffd93d");
        label(it.word, x, y + 3, 68, it.start === now ? "#141830" : t >= it.start ? "#fff" : "rgba(255,255,255,.35)", "left");
      }
    });
    g.restore();
  };
  const sum = (n) => "$" + Math.round(n).toLocaleString(words.locale);
  /** The counter climbs from the last stage's total to this one's. */
  const hud = (scene, t) => {
    const k = Math.min(1, t / Math.min(1.8, scene.seconds * 0.8));
    const [from, to] = scene.money;
    const value = from <= 0 ? to * k ** 3 : from * (to / from) ** k;
    g.save();
    g.shadowColor = "rgba(0,0,0,.25)";
    g.shadowBlur = 30;
    g.shadowOffsetY = 10;
    panel(110, 130, 860, 170, 85, "rgba(255,255,255,.95)");
    g.shadowColor = "transparent";
    g.beginPath();
    g.arc(198, 215, 58, 0, Math.PI * 2);
    g.fillStyle = "#ffcf2e";
    g.fill();
    label("$", 198, 219, 74, "#8a5800");
    const shown = sum(value);
    g.font = `700 104px ${FACE}`;
    label(shown, 585, 220, Math.min(104, (104 * 650) / g.measureText(shown).width), "#141830");
    const level = Math.round(scene.level[0] + (scene.level[1] - scene.level[0]) * k);
    panel(330, 322, 420, 74, 37, "rgba(12,16,34,.78)");
    panel(338, 330, Math.max(58, 404 * (level / 99)), 58, 29, "#31b36b");
    label(words.level + " " + level, 540, 361, 44, "#fff");
    g.restore();
  };
  const title = (rows, t) => {
    g.save();
    const s = 1 + 0.3 * Math.max(0, 1 - t / 0.25) ** 2;
    g.translate(540, 300);
    g.scale(s, s);
    rows.forEach((row, i) => {
      g.font = `700 ${i ? 130 : 96}px ${FACE}`;
      const px = Math.min(i ? 130 : 96, ((i ? 130 : 96) * 960) / g.measureText(row).width);
      g.shadowColor = "rgba(0,0,0,.55)";
      g.shadowBlur = 24;
      g.shadowOffsetY = 8;
      label(row, 0, i * 135, px, i ? "#ffd93d" : "#fff");
    });
    g.restore();
  };
  /** The last shot: the logo and the button over the whole island. */
  const card = (t, logo) => {
    const w = 620 * pop(t, 0.1, 0.45);
    g.drawImage(logo, 540 - w / 2, 420 - (w * logo.height) / logo.width / 2, w, (w * logo.height) / logo.width);
    const s = pop(t, 0.5) * (1 + Math.sin(t * 7) * 0.025);
    g.save();
    g.translate(540, 1230);
    g.scale(s, s);
    g.shadowColor = "rgba(0,0,0,.35)";
    g.shadowBlur = 26;
    panel(-390, -92, 780, 184, 92, "#31b36b");
    g.shadowColor = "transparent";
    label("▶  " + words.download, 0, 6, words.download.length > 7 ? 80 : 92, "#fff");
    g.restore();
  };

  const EMOJI = { date: "🌹", askface: "💕", think: "🤔", week: "📞", phonebed: "📱", mom: "😡", desk: "💼", invite: "👉", night: "😴", clock: "⏰", morning: "😲", zeros: "🤑", ceo: "💼", tiny: "😢", ceoVsYou: "😏", ceoWorried: "😰", laugh: "😂", showroom: "💸", dealer: "🚗", price: "😱", wallet: "👛", coins: "🪙", garage: "🔧", parts: "🧰", factoryPrice: "😭", code: "💻", bike: "🚲", logo: "🎉" };
  /** A sticker that bounces in at the top right, out of the way of the app's buttons. */
  const sticker = (scene, t) => {
    const emoji = scene.emoji ?? EMOJI[scene.art];
    if (!emoji || scene.big || scene.art?.startsWith("quiz") || t < 0.12) return;
    g.save();
    g.translate(880, 270);
    const s = pop(t, 0.12, 0.3);
    g.scale(s, s);
    g.rotate(Math.sin(t * 5) * 0.12);
    g.font = '190px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(emoji, 0, 0);
    g.restore();
  };

  /** The hook's headline: large, high on the screen, slamming in. */
  const headline = (rows, t) => {
    const s = 1 + 0.15 * Math.max(0, 1 - t / 0.25);
    g.save();
    g.translate(540, 330);
    g.scale(s, s);
    g.rotate(-0.03);
    g.font = '900 112px "Arial Black", "Segoe UI Black", sans-serif';
    const px = Math.min(112, Math.floor((112 * 900) / Math.max(...rows.map((r) => g.measureText(r).width))));
    rows.forEach((row, i) => text(row, 0, i * px * 1.2, px, i ? "#ffd93d" : "#fff", { width: 30 }));
    g.restore();
  };

  // ---- sounds, scheduled on an offline context
  const tone = (a, dest, at, { type = "sine", from, to = from, dur, gain }) => {
    const o = a.createOscillator();
    const v = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + dur);
    v.gain.setValueAtTime(gain, at);
    v.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(v).connect(dest);
    o.start(at);
    o.stop(at + dur);
  };
  const noise = (a, dest, at, dur, gain) => {
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const src = a.createBufferSource();
    const low = a.createBiquadFilter();
    const v = a.createGain();
    low.type = "lowpass";
    low.frequency.value = 1400;
    v.gain.value = gain;
    src.buffer = buf;
    src.connect(low).connect(v).connect(dest);
    src.start(at);
  };
  const SFX = {
    whoosh: (a, d, t) => {
      const buf = a.createBuffer(1, Math.ceil(a.sampleRate * 0.25), a.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length);
      const src = a.createBufferSource();
      const band = a.createBiquadFilter();
      const v = a.createGain();
      band.type = "bandpass";
      band.Q.value = 1.2;
      band.frequency.setValueAtTime(500, t);
      band.frequency.exponentialRampToValueAtTime(3200, t + 0.22);
      v.gain.value = 0.35;
      src.buffer = buf;
      src.connect(band).connect(v).connect(d);
      src.start(t);
    },
    boom: (a, d, t) => {
      tone(a, d, t, { from: 160, to: 35, dur: 0.55, gain: 0.8 });
      noise(a, d, t, 0.4, 0.5);
    },
    coins: (a, d, t) => [0.55, 0.75, 0.95].forEach((s) => tone(a, d, t + s, { type: "triangle", from: 1900, to: 2500, dur: 0.18, gain: 0.25 })),
    pops: (a, d, t) => [0, 0.9, 1.8].forEach((s) => tone(a, d, t + s, { from: 300, to: 900, dur: 0.12, gain: 0.4 })),
    crash: (a, d, t) => {
      noise(a, d, t, 1.1, 0.9);
      tone(a, d, t, { type: "square", from: 140, to: 40, dur: 0.6, gain: 0.25 });
    },
    pop: (a, d, t) => tone(a, d, t, { from: 330, to: 990, dur: 0.1, gain: 0.35 }),
    tick: (a, d, t) => tone(a, d, t, { type: "square", from: 1200, to: 900, dur: 0.07, gain: 0.22 }),
    riser: (a, d, t) => {
      const buf = a.createBuffer(1, Math.ceil(a.sampleRate * 1.8), a.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (i / data.length) ** 1.5;
      const src = a.createBufferSource();
      const band = a.createBiquadFilter();
      const v = a.createGain();
      band.type = "bandpass";
      band.Q.value = 2;
      band.frequency.setValueAtTime(300, t);
      band.frequency.exponentialRampToValueAtTime(6000, t + 1.8);
      v.gain.value = 0.55;
      src.buffer = buf;
      src.connect(band).connect(v).connect(d);
      src.start(t);
      tone(a, d, t, { type: "sawtooth", from: 110, to: 880, dur: 1.8, gain: 0.12 });
    },
    ding: (a, d, t) => [1568, 2093].forEach((f, i) => tone(a, d, t + 1.6 + i * 0.09, { type: "triangle", from: f, dur: 0.7, gain: 0.3 })),
    fanfare: (a, d, t) => [523, 659, 784, 1047].forEach((f, i) => tone(a, d, t + i * 0.11, { type: "triangle", from: f, dur: i === 3 ? 0.9 : 0.2, gain: 0.25 })),
  };

  const base64 = (blob) =>
    new Promise((r) => {
      const reader = new FileReader();
      reader.onload = () => r(reader.result.split(",")[1]);
      reader.readAsDataURL(blob);
    });

  window.makeStory = async (scenes, { words: inPictures, stills, cover, bitrate, demo, recorded }) => {
    words = inPictures;
    const canvas = document.querySelector("canvas");
    g = canvas.getContext("2d");
    const logo = await createImageBitmap(await (await fetch("logo.webp")).blob());
    const rate = 48_000;
    const decoder = new OfflineAudioContext(1, rate, rate);
    // the voice, without the silence around it
    const voices = await Promise.all(
      scenes.map(async (_, i) => {
        const full = await decoder.decodeAudioData(await (await fetch(`work/${i}.wav`)).arrayBuffer());
        const d = full.getChannelData(0);
        let a = 0;
        let b = d.length - 1;
        while (a < b && Math.abs(d[a]) < 0.01) a++;
        while (b > a && Math.abs(d[b]) < 0.01) b--;
        a = Math.max(0, a - 1200);
        b = Math.min(d.length, b + 2400);
        const cut = decoder.createBuffer(1, b - a, full.sampleRate);
        cut.copyToChannel(d.slice(a, b), 0);
        return cut;
      }),
    );
    let start = 0;
    const timeline = scenes.map((s, i) => {
      const seconds = Math.max(s.min ?? 1.1, voices[i].duration + 0.08 + (s.tail ?? 0));
      const entry = { ...s, start, seconds, voiceSeconds: voices[i].duration };
      start += seconds;
      return entry;
    });
    const total = start;

    const clips = {};
    for (const s of timeline.filter((s) => s.clip)) {
      const times = await (await fetch(`clips/${s.clip}/times.json`)).json();
      clips[s.clip] = { times };
    }
    let shown = null;
    let key = "";
    const world = timeline.some((s) => s.world) ? window.World.make(W, H, timeline) : null;
    const shot = (s, local) => world.render({ stage: s.world, local: s.built ? local + 3 : local, night: s.night ? Math.min(1, s.night[0] + (s.night[1] - s.night[0]) * (local / 1.4)) : 0, clock: s.start + local, swoop: !!s.swoop && !(local < 0), money: !s.end && !s.swoop });
    // the 3D frames are too slow to draw while recording: draw them ahead
    const FPS = 30;
    if (world && !stills && !demo)
      for (const s of timeline.filter((s) => s.world)) {
        s.frames = [];
        for (let f = 0; f <= Math.ceil(s.seconds * FPS); f++) {
          const picture = shot(s, f / FPS);
          s.frames.push(await new Promise((r) => picture.toBlob(r, "image/jpeg", 0.92)));
        }
      }
    const draw = async (t) => {
      const scene = [...timeline].reverse().find((s) => t >= s.start) ?? timeline[0];
      const local = t - scene.start;
      const k = Math.min(1, local / scene.seconds);
      g.save();
      // every cut starts a little close up and settles
      if (!scene.big && !scene.world) {
        const settle = 1 + 0.07 * Math.max(0, 1 - local / 0.22) ** 3;
        g.translate(540, 960);
        g.scale(settle, settle);
        g.translate(-540, -960);
      }
      // the hook hits: each of its shots starts close up and snaps out
      if (scene.big && !scene.world) {
        const punch = 1 + 0.35 * Math.max(0, 1 - local / 0.35) ** 3;
        g.translate(540, 960);
        g.scale(punch, punch);
        g.translate(-540, -960);
      }
      if (scene.world) {
        if (!scene.frames) g.drawImage(shot(scene, local), 0, 0);
        else {
          const i = Math.min(scene.frames.length - 1, Math.floor(local * FPS));
          if (key !== scene.start + ":" + i) {
            key = scene.start + ":" + i;
            shown = await createImageBitmap(scene.frames[i]);
          }
          g.drawImage(shown, 0, 0);
        }
      } else if (scene.clip) {
        const clip = clips[scene.clip];
        const time = (scene.from ?? 0) + local;
        let i = 0;
        while (i + 1 < clip.times.length && clip.times[i + 1] <= time) i++;
        if (key !== scene.clip + i) {
          key = scene.clip + i;
          shown = await createImageBitmap(await (await fetch(`clips/${scene.clip}/${i}.jpg`)).blob());
        }
        if (scene.full) {
          const grow = scene.clean ? 1 + 0.05 * k : 1.04 + 0.1 * k;
          g.drawImage(shown, 540 - 540 * grow, 960 - 960 * grow, W * grow, H * grow);
        } else {
          sky("#22304a", "#10182c");
          rays(540, 700, t, "rgba(255,255,255,.05)");
          phone(shown, local);
        }
      } else {
        // a slow push in
        g.translate(540, 860);
        g.scale(1 + 0.05 * k, 1 + 0.05 * k);
        g.translate(-540, -860);
        ART[scene.art === "quiz" ? "quiz" : scene.art](local, k, scene, logo);
      }
      g.restore();
      const shade = g.createLinearGradient(0, 1330, 0, H);
      shade.addColorStop(0, "rgba(0,0,0,0)");
      shade.addColorStop(0.35, "rgba(0,0,0,.45)");
      shade.addColorStop(1, "rgba(0,0,0,.6)");
      g.fillStyle = shade;
      if (!scene.look && !scene.clean) g.fillRect(0, 1330, W, H - 1330);
      if (scene.big && scene.clip && !scene.clean) {
        const top = g.createLinearGradient(0, 0, 0, 520);
        top.addColorStop(0, "rgba(0,0,0,.78)");
        top.addColorStop(0.7, "rgba(0,0,0,.5)");
        top.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = top;
        g.fillRect(0, 0, W, 520);
      }
      if (scene.look === "space" || scene.look === "own") {
        // these pictures write their own words
      } else if (scene.look) {
        if (scene.big) title(scene.big, local);
        else if (scene.money) hud(scene, local);
        if (scene.end) card(local, logo);
        if (!scene.big) pill(scene, local);
      } else if (scene.big) headline(scene.big, scene.keep ? 9 : local);
      else if (!scene.art?.startsWith("quiz")) caption(scene, local);
      sticker(scene, local);
      if (scene.mark && local > 0.5) {
        const k = Math.min(1, (local - 0.5) / 0.5);
        g.save();
        g.globalAlpha = k;
        g.font = '700 36px "Segoe UI", Arial, sans-serif';
        const wide = g.measureText(words.mark).width + 130;
        panel(540 - wide / 2, 1790, wide, 76, 38, "rgba(10,12,28,.82)");
        g.drawImage(logo, 540 - wide / 2 + 14, 1798, 60, (60 * logo.height) / logo.width);
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.fillStyle = "#fff";
        g.fillText(words.mark, 540 - wide / 2 + 86, 1830);
        g.restore();
      }
      if (!scene.clean) {
        g.fillStyle = "#ffd93d";
        g.fillRect(0, 0, (W * t) / total, 10);
      }
      // a quick flash between scenes
      if (scene.loop && t > total - 0.15) {
        g.fillStyle = `rgba(255,255,255,${0.7 * (1 - (total - t) / 0.15)})`;
        g.fillRect(0, 0, W, H);
      }
      if (scene.start > 0 && local < 0.12 && !(scene.world && timeline[timeline.indexOf(scene) - 1].world && !scene.cut)) {
        g.fillStyle = `rgba(255,255,255,${0.6 * (1 - local / 0.12)})`;
        g.fillRect(0, 0, W, H);
      }
    };

    if (typeof cover === "number") {
      await draw(cover);
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      return { data: await base64(blob), seconds: total };
    }
    if (stills) {
      const cols = 7;
      const times = Array.isArray(stills) ? stills : timeline.map((s) => s.start + s.seconds * 0.8);
      const sheet = document.createElement("canvas");
      sheet.width = cols * 360;
      sheet.height = Math.ceil(times.length / cols) * 640;
      for (let i = 0; i < times.length; i++) {
        await draw(times[i]);
        sheet.getContext("2d").drawImage(canvas, (i % cols) * 360, Math.floor(i / cols) * 640, 360, 640);
      }
      const blob = await new Promise((r) => sheet.toBlob(r, "image/png"));
      return { data: await base64(blob), seconds: total };
    }

    // voice, effects and quiet music, mixed ahead
    const mix = new OfflineAudioContext(2, Math.ceil(rate * (total + 0.3)), rate);
    const { buildGraph, playBar, barNotes, BAR_SECONDS } = window.Game;
    const bed = mix.createGain();
    bed.gain.value = timeline.every((s) => s.silent) ? 0.6 : 0.3;
    bed.connect(mix.destination);
    const graph = buildGraph(mix, bed);
    graph.out.gain.value = 1;
    if (window.World?.load) await window.World.load(mix, { recorded });
    if (window.World?.score) window.World.score(mix, mix.destination, timeline, total, { demo });
    else for (let i = 0; i * BAR_SECONDS < total; i++) playBar(mix, graph, barNotes(7, 40 + i), i * BAR_SECONDS);
    timeline.forEach((s, i) => {
      let peak = 0;
      for (const v of voices[i].getChannelData(0)) peak = Math.max(peak, Math.abs(v));
      const src = mix.createBufferSource();
      const loud = mix.createGain();
      src.buffer = voices[i];
      if (peak > 0) {
        loud.gain.value = 0.85 / peak;
        src.connect(loud).connect(mix.destination);
        src.start(s.start + 0.05);
      }
      if (i > 0 && !(s.world && timeline[i - 1].world && !s.cut)) SFX.whoosh(mix, mix.destination, s.start - 0.05);
      for (const name of [].concat(s.sfx ?? [])) SFX[name](mix, mix.destination, s.start);
      for (let n = 0; n < (s.ticks ?? 0); n++) SFX.tick(mix, mix.destination, s.start + s.seconds - (s.ticks - n) + 0.02);
    });
    const song = await mix.startRendering();
    if (demo) return { data: await base64(new Blob([song.getChannelData(0), song.getChannelData(1)])), seconds: total };
    const sound = new AudioContext({ sampleRate: rate });
    const track = sound.createMediaStreamDestination();
    const player = sound.createBufferSource();
    player.buffer = song;
    player.connect(track);
    const stream = canvas.captureStream(30);
    stream.addTrack(track.stream.getAudioTracks()[0]);
    const recorder = new MediaRecorder(stream, { mimeType: "video/mp4;codecs=avc1.640028,mp4a.40.2", videoBitsPerSecond: bitrate, audioBitsPerSecond: 128_000 });
    const parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    await draw(0);
    recorder.start(1000);
    player.start();
    const t0 = performance.now();
    for (let t = 0; t < total; t = (performance.now() - t0) / 1000) {
      await draw(t);
      await new Promise((r) => requestAnimationFrame(r));
    }
    await new Promise((r) => {
      recorder.onstop = r;
      recorder.stop();
    });
    return { data: await base64(new Blob(parts, { type: "video/mp4" })), seconds: total };
  };
})();
