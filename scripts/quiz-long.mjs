// A long quiz for YouTube (16:9, about 12 minutes): "Only Seniors Born Before 1970 Know These 25 Classic Cars",
// in the loud stripes of color of scripts/story-punch.js. The words are in scripts/quiz-long-cars.mjs, the photos
// are downloaded from Wikimedia Commons (free licenses, credited in the description), the voice is Supertonic
// (see TTS in scripts/story-video.mjs), the cards are drawn by a browser and FFmpeg puts it all together.
//   node scripts/quiz-long.mjs            e2e-results/quiz-long/classic-cars-en.mp4, thumbnail.png, description.txt
//   STILLS=1 node scripts/quiz-long.mjs   only e2e-results/quiz-long/stills/*.png, one of each card (no voice needed)
//   NO_VOICE=1 ...                        silence instead of the voice, as long as the words would take (a timing test)
//   ONLY=3 ...                            the opening and the first 3 cars only (a quick check)
// CHROMIUM_PATH: a Chrome or Edge on this machine. FFMPEG: ffmpeg, if it is not on the PATH. VOICE: M1 to M5, F1 to F5.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { CARS, CHANNEL, LEVELS, SAY, SCORES, TITLE } from "./quiz-long-cars.mjs";

const ROOT = join(import.meta.dirname, "..");
const WORK = join(ROOT, "e2e-results", "quiz-long");
const TTS = join(ROOT, "e2e-results", "tts");
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const VOICE = process.env.VOICE || "M1";
/** Supertonic's speed: a little slower than in the Shorts, for an older audience. */
const PACE = Number(process.env.PACE) || 1.08;
const STILLS = !!process.env.STILLS;
const NO_VOICE = !!process.env.NO_VOICE;
const ONLY = Number(process.env.ONLY) || CARS.length;
const W = 1920;
const H = 1080;
const FPS = 30;
const WAIT = 10;
const RATE = 48000;
const AGENT = "IdleCarEmpireQuiz/1.0 (https://github.com/zazochannel-art/idle-car-empire)";

for (const dir of ["photos", "voice", "cards", "clips", "sfx", "stills"]) mkdirSync(join(WORK, dir), { recursive: true });
const ff = (...args) => execFileSync(FFMPEG, ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });

// The fact box keeps its two lines: a longer line gets a smaller font, so it never wraps onto the photo.
const factSize = (car) => Math.min(36, Math.floor((36 * 32) / Math.max(...car.fact.map((f) => f.length))));

// ---- the photos, with their authors and licenses
async function photos() {
  const credits = [];
  for (const [i, car] of CARS.slice(0, ONLY).entries()) {
    const out = join(WORK, "photos", `${i + 1}.jpg`);
    const meta = join(WORK, "photos", `${i + 1}.json`);
    if (!existsSync(out) || !existsSync(meta)) {
      const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1600&titles=${encodeURIComponent("File:" + car.file)}`;
      const info = Object.values((await (await fetch(api, { headers: { "User-Agent": AGENT } })).json()).query.pages)[0];
      if (!info.imageinfo) throw new Error("no such file on Commons: " + car.file);
      const ii = info.imageinfo[0];
      const res = await fetch(ii.thumburl || ii.url, { headers: { "User-Agent": AGENT } });
      if (!res.ok) throw new Error(`photo ${car.file}: HTTP ${res.status}`);
      writeFileSync(out, Buffer.from(await res.arrayBuffer()));
      const m = ii.extmetadata ?? {};
      const plain = (v) => (v?.value ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      writeFileSync(meta, JSON.stringify({ file: car.file, page: ii.descriptionurl, id: info.pageid, author: plain(m.Artist) || "unknown", license: plain(m.LicenseShortName) || "see page" }, null, 1));
    }
    const credit = JSON.parse(readFileSync(meta, "utf8"));
    if (!credit.id) { // saved by an older run: look up the page id for the short link
      const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent("File:" + car.file)}`;
      credit.id = Object.values((await (await fetch(api, { headers: { "User-Agent": AGENT } })).json()).query.pages)[0].pageid;
      writeFileSync(meta, JSON.stringify(credit, null, 1));
    }
    credits.push(credit);
  }
  return credits;
}

// ---- the voice: one WAV per line, read by Supertonic
const lines = [];
const line = (text) => (lines.push(text), lines.length - 1);
let seconds = [];
async function voice() {
  const st = !NO_VOICE && (await import(pathToFileURL(join(TTS, "runtime", "helper.js")).href));
  const tts = st && (await st.loadTextToSpeech(join(TTS, "model", "onnx")));
  const style = st && st.loadVoiceStyle([join(TTS, "model", "voice_styles", VOICE + ".json")]);
  seconds = [];
  for (const [i, text] of lines.entries()) {
    const file = join(WORK, "voice", `${i}.wav`);
    if (!st) {
      // as long as it would take to say: about 2.6 words a second
      const length = Math.max(1, text.split(/\s+/).length / 2.6);
      writeWav(file, new Float32Array(Math.round(length * RATE)), RATE);
      seconds.push(length);
      continue;
    }
    const { wav, duration } = await tts.call(text, "en", style, 16, PACE);
    const samples = Float32Array.from(wav.slice(0, Math.floor(tts.sampleRate * duration[0])));
    writeWav(file, samples, tts.sampleRate);
    seconds.push(samples.length / tts.sampleRate);
  }
}

/** Mono 16 bit WAV. */
function writeWav(file, samples, rate) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(data.length, 40);
  writeFileSync(file, Buffer.concat([head, data]));
}

// ---- the sounds and the music, made here
function sounds(total) {
  const make = (name, length, fn) => {
    const s = new Float32Array(Math.round(length * RATE));
    for (let i = 0; i < s.length; i++) s[i] = fn(i / RATE);
    writeWav(join(WORK, "sfx", name + ".wav"), s, RATE);
  };
  const tone = (f, t) => Math.sin(2 * Math.PI * f * t);
  make("tick", 0.09, (t) => 0.5 * tone(1500, t) * Math.exp(-t * 60) + 0.25 * tone(3000, t) * Math.exp(-t * 90));
  make("tock", 0.12, (t) => 0.6 * tone(900, t) * Math.exp(-t * 40));
  make("ding", 1.6, (t) => 0.35 * (tone(1046.5, t) * Math.exp(-t * 3) + (t > 0.09 ? tone(1568, t - 0.09) * Math.exp(-(t - 0.09) * 3) : 0) + 0.4 * tone(2093, t) * Math.exp(-t * 6)));
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let low = 0;
  make("whoosh", 0.9, (t) => {
    low += (noise() - low) * (0.02 + 0.25 * Math.sin(Math.PI * Math.min(1, t / 0.9)));
    return 0.9 * low * Math.sin(Math.PI * Math.min(1, t / 0.9));
  });
  // a soft, warm bed: four slow chords (C, A minor, F, G), pads and a gentle plucked arpeggio
  const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  const bar = 4;
  make("music", Math.max(bar * 4, Math.min(total, 60 * 30)), (t) => {
    const k = Math.floor(t / bar) % 4;
    const at = t % bar;
    const swell = Math.min(1, at / 0.8) * Math.min(1, (bar - at) / 0.6);
    let v = 0;
    for (const f of chords[k]) v += 0.06 * (tone(f / 2, t) + 0.5 * tone(f * 1.003, t)) * swell;
    const step = Math.floor(at / 0.5);
    const f = chords[k][step % 3] * (step % 6 < 3 ? 2 : 1);
    const since = at - step * 0.5;
    v += 0.07 * tone(f, t) * Math.exp(-since * 5);
    return v;
  });
}

// ---- the cards, drawn as web pages
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const INKS = {
  purple: ["#7b2ff7", "#5a14d6"], teal: ["#12c8b4", "#06a08f"], amber: ["#ffb81a", "#ff9800"],
  rose: ["#ff4d8d", "#ec1f68"], blue: ["#2b8cff", "#0f68e0"], green: ["#1fcf6b", "#0fb257"],
};
const STRIPES = ["purple", "teal", "amber"];
const LETTERS = ["A", "B", "C"];
let fontCss = "";
async function fonts() {
  const cache = join(WORK, "fonts.css");
  if (!existsSync(cache)) {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&display=block", { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36" } })).text();
    // keep only the latin faces, and put the font files inside the page
    let out = "";
    for (const block of css.split("/* ").filter((b) => b.startsWith("latin */"))) {
      const url = block.match(/url\((https:[^)]+)\)/)[1];
      const font = Buffer.from(await (await fetch(url)).arrayBuffer()).toString("base64");
      out += block.replace(/^latin \*\//, "").replace(url, "data:font/woff2;base64," + font);
    }
    writeFileSync(cache, out);
  }
  fontCss = readFileSync(cache, "utf8");
}
const photo = (i) => "data:image/jpeg;base64," + readFileSync(join(WORK, "photos", `${i + 1}.jpg`)).toString("base64");
const rays = (a, b, x = "50%", y = "50%") => `repeating-conic-gradient(from 0deg at ${x} ${y}, ${a} 0deg 7.5deg, ${b} 7.5deg 15deg)`;
/** Pieces of confetti, the same every time. */
const confetti = (n, seed = 1) => {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const colors = ["#ffd21f", "#ff2d6b", "#12c8b4", "#ffffff", "#2b8cff"];
  return Array.from({ length: n }, () => {
    const round = r() < 0.3;
    return `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;width:${round ? 16 : 30}px;height:${round ? 16 : 12}px;border-radius:${round ? 50 : 2}%;background:${colors[Math.floor(r() * colors.length)]};transform:rotate(${Math.floor(r() * 180)}deg)"></i>`;
  }).join("");
};

const BASE = () => `
${fontCss}
*{box-sizing:border-box;margin:0;padding:0}
body{width:${W}px;height:${H}px;overflow:hidden;font-family:Montserrat,"Segoe UI Black","Arial Black",sans-serif;font-weight:900;color:#2b0a6b}
.out{color:#fff;-webkit-text-stroke:12px #2b0a6b;paint-order:stroke fill;text-shadow:0 8px 0 #2b0a6b}
.sun{color:#ffd21f;-webkit-text-stroke:16px #2b0a6b;paint-order:stroke fill;text-shadow:0 10px 0 #2b0a6b}
.pink{color:#ff2d6b}
.tile{display:inline-flex;align-items:center;justify-content:center;width:92px;height:92px;background:#fff;font-size:64px;box-shadow:8px 8px 0 #2b0a6b;transform:rotate(-4deg)}
.frame{position:absolute;background:#fff;padding:14px;border-radius:22px;box-shadow:16px 18px 0 rgba(43,10,107,.55)}
.frame img{display:block;width:100%;height:100%;object-fit:cover;border-radius:12px}
.conf i{position:absolute;display:block}
.pill{position:absolute;background:#fff;border-radius:999px;padding:14px 34px;font-size:40px;box-shadow:6px 6px 0 #2b0a6b}
`;

/** The page of one card. `kind` is title, rules, level, ask, reveal, halfway, score, end or thumb. */
function card(kind, o = {}) {
  const css = BASE();
  if (kind === "ask" || kind === "reveal") {
    const car = CARS[o.i];
    const level = LEVELS[Math.floor(o.i / 5)];
    const reveal = kind === "reveal";
    const stripes = car.opts.map((opt, k) => {
      const right = k === car.answer;
      const ink = INKS[reveal ? (right ? "green" : "gray") : STRIPES[k]] ?? ["#8c86a6", "#6f6a8a"];
      return `<div class="stripe" style="top:${300 + k * 260}px;background:${rays(ink[0], ink[1], "0%", "50%")};${reveal && !right ? "filter:saturate(.25) brightness(.8)" : ""}">
        <span class="tile" style="color:${ink[1]}">${reveal && right ? "✓" : LETTERS[k]}</span><span class="opt out" style="font-size:${opt.length > 21 ? 46 : opt.length > 15 ? 52 : 58}px">${esc(opt)}</span></div>`;
    }).join("");
    const ring = o.left ?? WAIT;
    return `<style>${css}
      .left{position:absolute;inset:0 760px 0 0;background:${rays("#7b2ff7", "#5a14d6", "45%", "55%")}}
      .right{position:absolute;inset:0 0 0 1160px;background:#fff}
      .q{position:absolute;left:1190px;top:56px;width:700px;font-size:76px;line-height:1.02;text-align:center}
      .stripe{position:absolute;left:1120px;width:840px;height:250px;transform:skewY(-4deg);display:flex;align-items:center;gap:30px;padding-left:80px}
      .stripe>*{transform:skewY(4deg)}
      .opt{line-height:1.05;max-width:540px;text-wrap:balance}
      .count{position:absolute;left:1036px;top:120px;width:190px;height:190px;border-radius:50%;background:conic-gradient(#ffd21f ${(ring / WAIT) * 360}deg, #2b0a6b 0);display:flex;align-items:center;justify-content:center;box-shadow:8px 8px 0 rgba(43,10,107,.5)}
      .count b{width:150px;height:150px;border-radius:50%;background:#2b0a6b;color:#fff;font-size:88px;display:flex;align-items:center;justify-content:center}
      .name{position:absolute;left:60px;top:880px;width:1060px;text-align:center;font-size:${car.name.length > 20 ? 62 : car.name.length > 16 ? 72 : 92}px;line-height:1.05;text-wrap:balance}
      .fact{position:absolute;left:150px;top:60px;width:880px;background:#fff;padding:18px 30px;text-align:center;white-space:nowrap;font-size:${factSize(car)}px;line-height:1.2;box-shadow:10px 10px 0 #2b0a6b;transform:rotate(-1.5deg)}
    </style>
    <div class="left"></div>${reveal ? `<div class="conf">${confetti(46, o.i + 3)}</div>` : ""}<div class="right"></div>
    <div class="frame" style="left:80px;top:${reveal ? 210 : 160}px;width:1000px;height:${reveal ? 630 : 700}px;transform:rotate(-2deg)"><img src="${photo(o.i)}"></div>
    <div class="q">${reveal ? `<span style="font-size:46px">THE ANSWER IS ${LETTERS[car.answer]}</span><br><span class="pink" style="font-size:96px">${esc(car.year)}</span>` : `WHAT IS<br>THIS <span class="pink">CAR?</span>`}</div>
    ${stripes}
    ${reveal ? `<div class="fact">${esc(car.fact[0])}<br><span class="pink">${esc(car.fact[1])}</span></div><div class="name sun">${esc(car.name)}!</div>`
      : `<div class="count"><b>${ring}</b></div>
         <div class="pill" style="left:70px;top:900px">CAR <span class="pink">${o.i + 1}</span> / ${CARS.length}</div>
         <div class="pill" style="left:440px;top:900px;background:#ff2d6b;color:#fff">LEVEL ${Math.floor(o.i / 5) + 1}: ${level.name}</div>`}`;
  }
  if (kind === "level") {
    const l = LEVELS[o.l];
    const ink = INKS[l.ink];
    const stars = Array.from({ length: 5 }, (_, k) => `<span style="color:${k <= o.l ? "#ffd21f" : "rgba(255,255,255,.35)"}">★</span>`).join("");
    return `<style>${css}body{background:${rays(ink[0], ink[1])}}
      .t{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}</style>
      <div class="conf">${confetti(30, 50 + o.l)}</div>
      <div class="t"><div class="out" style="font-size:110px">LEVEL ${o.l + 1}</div><div class="sun" style="font-size:230px;line-height:1">${l.name}</div>
      <div class="out" style="font-size:110px;letter-spacing:12px;-webkit-text-stroke:10px #2b0a6b">${stars}</div>
      <div class="out" style="font-size:52px;margin-top:10px">CARS ${o.l * 5 + 1}–${o.l * 5 + 5}</div></div>`;
  }
  if (kind === "title" || kind === "thumb") {
        const thumb = kind === "thumb";
    return `<style>${css}body{background:${rays("#7b2ff7", "#5a14d6", "50%", "70%")}}
      .top{position:absolute;left:0;right:0;top:0;height:${thumb ? 230 : 280}px;background:#fff;transform:skewY(-2deg);transform-origin:0 0;box-shadow:0 12px 0 #2b0a6b}
      .h1{position:absolute;left:0;right:0;top:${thumb ? 34 : 34}px;text-align:center;font-size:${thumb ? 140 : 92}px;line-height:1.05}
      .h2{position:absolute;left:0;right:0;bottom:${thumb ? 36 : 50}px;text-align:center;font-size:${thumb ? 140 : 120}px;line-height:1}</style>
      <div class="conf">${confetti(26, 9)}</div><div class="top"></div>
      <div class="h1">${thumb ? `BORN BEFORE <span class="pink">1970?</span>` : `ONLY SENIORS BORN<br>BEFORE <span class="pink">1970</span> KNOW...`}</div>
      ${(thumb ? [[0, 70, 290, 860, 560, -4], [5, 990, 300, 860, 560, 4]] : [[1, 90, 350, 540, 360, -5], [5, 690, 350, 540, 360, 2], [0, 1290, 350, 540, 360, 5]]).map(([p, x, y, w, h, r]) => `<div class="frame" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${r}deg)"><img src="${photo(p)}"></div>`).join("")}
      ${thumb ? `<div class="sun" style="position:absolute;left:830px;top:340px;font-size:300px;transform:rotate(8deg)">?</div>` : ""}
      <div class="h2 sun">${thumb ? "NAME THESE 25 CARS" : "THESE 25 CLASSIC CARS"}</div>`;
  }
  if (kind === "rules" || kind === "score" || kind === "halfway") {
    const rows = kind === "rules" ? [["25", "CLASSIC CARS"], ["10", "SECONDS EACH"], ["5", "LEVELS"]]
      : kind === "halfway" ? [["12", "CARS DONE"], ["13", "TO GO"], ["?", "YOUR SCORE?"]]
      : SCORES.slice(0, 3);
    const head = kind === "rules" ? `HOW <span class="pink">SHARP</span><br>IS YOUR MEMORY?` : kind === "halfway" ? `<span class="pink">HALFWAY</span><br>THERE!` : `WHAT'S YOUR<br><span class="pink">SCORE?</span>`;
    return `<style>${css}body{background:#fff}
      .head{position:absolute;left:0;right:0;top:40px;text-align:center;font-size:84px;line-height:1.05}
      .stripe{position:absolute;left:-40px;right:-40px;height:250px;transform:skewY(-3deg);display:flex;align-items:center;justify-content:center;gap:50px}
      .stripe>*{transform:skewY(3deg)}</style>
      <div class="head">${head}</div>
      ${rows.map(([big, small], k) => { const ink = INKS[STRIPES[k]]; return `<div class="stripe" style="top:${280 + k * 260}px;background:${rays(ink[0], ink[1], "20%", "50%")}"><span class="sun" style="font-size:140px">${esc(big)}</span><span class="out" style="font-size:96px">${esc(small)}</span></div>`; }).join("")}`;
  }
  if (kind === "end") {
    return `<style>${css}body{background:${rays("#7b2ff7", "#5a14d6")}}
      .t{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;text-align:center}</style>
      <div class="conf">${confetti(40, 77)}</div>
      <div class="t"><div class="out" style="font-size:86px">COMMENT YOUR SCORE 👇</div>
      <div class="sun" style="font-size:150px;line-height:1.05">+ THE CAR YOUR<br>FAMILY HAD!</div>
      <div class="pill" style="position:static;font-size:56px;padding:22px 60px;background:#ff2d6b;color:#fff">SUBSCRIBE: ${esc(CHANNEL.toUpperCase())}</div>
      <div class="out" style="font-size:52px">A NEW QUIZ EVERY WEEK</div></div>`;
  }
  throw new Error("no card " + kind);
}

let page;
async function draw(name, kind, o, size = [W, H]) {
  const file = join(WORK, "cards", name + ".png");
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.setContent(`<!doctype html><meta charset="utf-8">${card(kind, o)}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  return file;
}

// ---- the timeline: every piece is a picture (or a picture per second) and the sounds that go with it
function plan() {
  const parts = [];
  parts.push({ card: ["title", "title"], voice: line(SAY.hook), sfx: [["whoosh", 0]], zoom: true, tail: 0.6 });
  parts.push({ card: ["rules", "rules"], voice: line(SAY.rules), sfx: [["whoosh", 0]], tail: 0.6 });
  for (let i = 0; i < ONLY; i++) {
    if (i % 5 === 0) parts.push({ card: [`level-${i / 5}`, "level", { l: i / 5 }], voice: line(LEVELS[i / 5].say), sfx: [["whoosh", 0]], zoom: true, tail: 0.5, chapter: `Level ${i / 5 + 1}: ${LEVELS[i / 5].name[0] + LEVELS[i / 5].name.slice(1).toLowerCase()}` });
    if (i === 12) parts.push({ card: ["halfway", "halfway"], voice: line(SAY.halfway), sfx: [["whoosh", 0]], tail: 0.6 });
    parts.push({ ask: i, voice: line(SAY.asks[i % SAY.asks.length].replace("{n}", i + 1)) });
    parts.push({ card: [`reveal-${i}`, "reveal", { i }], voice: line(CARS[i].tell), sfx: [["ding", 0]], zoom: true, lead: 0.5, tail: 0.9 });
  }
  parts.push({ card: ["score", "score"], voice: line(SAY.score), sfx: [["whoosh", 0]], tail: 0.6, chapter: "Your score" });
  parts.push({ card: ["end", "end"], voice: line(SAY.end), sfx: [["ding", 0]], zoom: true, tail: 2 });
  return parts;
}

/** One piece as an MP4 of its own, with the same settings for all, so they can be joined without encoding again. */
function clip(n, part) {
  const out = join(WORK, "clips", `${String(n).padStart(3, "0")}.mp4`);
  const lead = part.lead ?? 0.25;
  const talk = seconds[part.voice];
  const inputs = [];
  const sounds = [[join(WORK, "voice", `${part.voice}.wav`), lead]];
  let video;
  let length;
  if (part.ask !== undefined) {
    // the question is read, then ten seconds on the clock: one picture per second
    const asked = lead + talk + 0.3;
    length = asked + WAIT + 0.2;
    const list = join(WORK, "clips", `${n}.txt`);
    const frames = [[`ask-${part.ask}-${WAIT}`, asked]];
    for (let s = WAIT - 1; s >= 0; s--) frames.push([`ask-${part.ask}-${s}`, s ? 1 : 1.2]);
    writeFileSync(list, "ffconcat version 1.0\n" + frames.map(([f, d]) => `file '${join(WORK, "cards", f + ".png").replace(/\\/g, "/")}'\nduration ${d.toFixed(3)}`).join("\n") + `\nfile '${join(WORK, "cards", frames.at(-1)[0] + ".png").replace(/\\/g, "/")}'\n`);
    inputs.push("-f", "concat", "-safe", "0", "-i", list);
    video = `[0:v]fps=${FPS},format=yuv420p,setsar=1[v]`;
    for (let s = 0; s < WAIT; s++) sounds.push([join(WORK, "sfx", s >= WAIT - 3 ? "tock.wav" : "tick.wav"), asked + s]);
  } else {
    length = lead + talk + (part.tail ?? 0.5);
    inputs.push("-loop", "1", "-framerate", String(FPS), "-t", length.toFixed(3), "-i", join(WORK, "cards", part.card[0] + ".png"));
    // a slow push in, on a picture twice as big so that it moves smoothly
    const frames = Math.ceil(length * FPS);
    video = part.zoom
      ? `[0:v]scale=${W * 2}:${H * 2},zoompan=z='1+0.04*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS},format=yuv420p,setsar=1[v]`
      : `[0:v]fps=${FPS},format=yuv420p,setsar=1[v]`;
    for (const [name, at] of part.sfx ?? []) sounds.push([join(WORK, "sfx", name + ".wav"), at]);
  }
  for (const [file] of sounds) inputs.push("-i", file);
  const mix = sounds.map(([, at], k) => `[${k + 1}:a]aformat=sample_rates=${RATE}:channel_layouts=stereo,adelay=${Math.round(at * 1000)}:all=1[a${k}]`).join(";");
  const graph = `${video};${mix};${sounds.map((_, k) => `[a${k}]`).join("")}amix=inputs=${sounds.length}:normalize=0,apad,atrim=0:${length.toFixed(3)}[a]`;
  ff(...inputs, "-filter_complex", graph, "-map", "[v]", "-map", "[a]", "-t", length.toFixed(3), "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", String(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", String(RATE), out);
  return { out, length };
}

const stamp = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

// ---- go
await fonts();
const credits = await photos();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
page = await browser.newPage({ viewport: { width: W, height: H } });
if (STILLS) {
  rmSync(join(WORK, "stills"), { recursive: true, force: true });
  mkdirSync(join(WORK, "stills"));
  const shots = [["title"], ["rules"], ["level", { l: 1 }], ["ask", { i: 5, left: 7 }], ["reveal", { i: 5 }], ["ask", { i: 0, left: 10 }], ["reveal", { i: 0 }], ["reveal", { i: 3 }], ["reveal", { i: 21 }], ["reveal", { i: 23 }], ["halfway"], ["score"], ["end"]];
  for (const [k, [kind, o]] of shots.entries()) {
    const f = await draw(`still-${k}`, kind, o);
    writeFileSync(join(WORK, "stills", `${k}-${kind}.png`), readFileSync(f));
  }
  await draw("thumbnail", "thumb", {});
  await browser.close();
  console.log("stills: " + join(WORK, "stills"));
  process.exit();
}
const parts = plan();
await voice();
for (const part of parts) {
  if (part.ask !== undefined) for (let s = 0; s <= WAIT; s++) await draw(`ask-${part.ask}-${s}`, "ask", { i: part.ask, left: s });
  else await draw(part.card[0], part.card[1], part.card[2]);
}
await draw("thumbnail", "thumb", {});
await browser.close();

rmSync(join(WORK, "clips"), { recursive: true, force: true });
mkdirSync(join(WORK, "clips"));
sounds(0);
let at = 0;
const chapters = [["0:00", "Intro"]];
const made = parts.map((part, n) => {
  if (part.chapter) chapters.push([stamp(at), part.chapter]);
  const c = clip(n, part);
  at += c.length;
  return c;
});
sounds(at);
writeFileSync(join(WORK, "clips", "all.txt"), made.map((c) => `file '${c.out.replace(/\\/g, "/")}'`).join("\n"));
const joined = join(WORK, "joined.mp4");
ff("-f", "concat", "-safe", "0", "-i", join(WORK, "clips", "all.txt"), "-c", "copy", joined);
const final = join(WORK, "classic-cars-en.mp4");
// the music under everything, quiet, then the whole sound brought to YouTube's loudness
ff("-i", joined, "-stream_loop", "-1", "-i", join(WORK, "sfx", "music.wav"),
  "-filter_complex", `[1:a]aformat=sample_rates=${RATE}:channel_layouts=stereo,volume=0.35,afade=t=out:st=${(at - 3).toFixed(2)}:d=3[m];[0:a][m]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
  "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", String(RATE), "-movflags", "+faststart", final);
ff("-i", join(WORK, "cards", "thumbnail.png"), "-vf", "scale=1280:720", join(WORK, "thumbnail.png"));

const description = `Were you born before 1970? Then you saw these 25 classic cars on every street. Can you still name them? Five levels, ten seconds for each car. Keep score and write it in the comments, together with the car your family had when you were young!

${chapters.map(([t, c]) => `${t} ${c}`).join("\n")}

Subscribe to ${CHANNEL} for a new quiz every week.

#classiccars #carquiz #trivia #quiz #nostalgia

Voice: AI-generated (Supertonic 3). Photos: Wikimedia Commons, free licenses:
${credits.map((c, i) => `${i + 1}. ${CARS[i].name}: ${c.author.length > 40 ? c.author.slice(0, 38) + "…" : c.author}, ${c.license}, ${c.id ? "commons.wikimedia.org/?curid=" + c.id : c.page}`).join("\n")}
`;
writeFileSync(join(WORK, "description.txt"), description);
// YouTube refuses a description over 5000 characters
if (description.length > 5000) console.warn(`description is ${description.length} characters, over YouTube's 5000`);
writeFileSync(join(WORK, "title.txt"), TITLE + "\n");
console.log(`quiz: ${final}, ${stamp(at)} (${at.toFixed(1)} s)`);
console.log(readdirSync(WORK).join(" "));
