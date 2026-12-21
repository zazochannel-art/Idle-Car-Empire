// A long animated film, 1920x1080, with a narrator, many voices and film music: "Finn and the Fallen Star".
// Unlike story-video.mjs nothing is recorded while it plays: every picture is drawn and encoded on its own,
// so a slow computer only takes longer.
//   STORY_LANG=en|ru node scripts/story-film.mjs    writes e2e-results/story/finn-fallen-star-<lang>.mp4
//   STILLS=1 ...        only test frames, one per shot (STILLS=0.2 is early in the shot), 24 on a page
//   BIG=1 ...           with STILLS: four big frames on a page
//   SHOTS=a,b ...       with STILLS: only these shots (names in story-nova-lines.mjs)
//   SECONDS=8           only the beginning
//   (each film is also written as a 960x540 copy under 20 MB, to send around: -small.mp4)
//   VIDEO_BPS=3000000   bits per second of the picture
// CHROMIUM_PATH: a Chrome or Edge on this machine. The voices: see TTS in story-video.mjs; the music:
// story-score.py, the chosen takes as e2e-results/story/film-score/<cue>.wav.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { mp4 } from "./story-mp4.mjs";
import { CAST, LINES, WORDS } from "./story-nova-lines.mjs";

const ROOT = join(import.meta.dirname, "..");
const OUT = join(ROOT, "e2e-results", "story");
const SPOKEN = join(OUT, "film-spoken");
const TTS = join(ROOT, "e2e-results", "tts");
const LANG = process.env.STORY_LANG === "en" ? "en" : "ru";

const FPS = 30;

/** Every line is spoken once and kept, so that each run has the same timing. */
async function speak() {
  mkdirSync(SPOKEN, { recursive: true });
  let model = null;
  const styles = {};
  const files = [];
  for (const { by, [LANG]: text } of LINES) {
    if (!by) {
      files.push(null);
      continue;
    }
    const who = CAST[by];
    const name = createHash("sha1").update(JSON.stringify([LANG, who, text])).digest("hex") + ".wav";
    files.push(name);
    if (existsSync(join(SPOKEN, name))) continue;
    const helper = await import(pathToFileURL(join(TTS, "runtime", "helper.js")).href);
    model ??= await helper.loadTextToSpeech(join(TTS, "model", "onnx"));
    styles[who.voice] ??= helper.loadVoiceStyle([join(TTS, "model", "voice_styles", who.voice + ".json")]);
    const { wav, duration } = await model.call(text, LANG, styles[who.voice], 16, who.pace / who.pitch);
    // played faster, a voice sounds smaller
    helper.writeWavFile(join(SPOKEN, name), wav.slice(0, Math.floor(model.sampleRate * duration[0])), Math.round(model.sampleRate * who.pitch));
  }
  return files;
}

const files = await speak();
const world = await build({ entryPoints: [join(ROOT, "scripts", "story-nova.js")], bundle: true, write: false, format: "iife", globalName: "World" });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
await page.route("https://story.test/**", (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname.slice(1));
  if (!path) return route.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><meta charset=utf-8>" });
  return route.fulfill({ contentType: "audio/wav", body: readFileSync(join(OUT, normalize(path))) });
});
page.on("pageerror", (e) => console.log("page error: " + e.message));
page.on("console", (m) => m.type() === "log" && console.log(m.text()));

const packets = { video: [], audio: [], smallVideo: [], smallAudio: [] };
const config = {};
await page.exposeFunction("keep", (kind, sizes, keys, base64, description) => {
  const data = Buffer.from(base64, "base64");
  let at = 0;
  sizes.forEach((size, i) => {
    packets[kind].push({ data: data.subarray(at, at + size), key: keys[i] });
    at += size;
  });
  if (description) config[kind] = Buffer.from(description, "base64");
});
const sheets = [];
await page.exposeFunction("sheet", (base64) => {
  const file = join(OUT, `film-stills-${LANG}-${sheets.length + 1}.png`);
  writeFileSync(file, Buffer.from(base64, "base64"));
  sheets.push(file);
});
await page.goto("https://story.test/");
await page.addScriptTag({ content: world.outputFiles[0].text });

const seconds = await page.evaluate(
  async ({ lines, files, words, stills, shots, fps, bitrate, only, big }) => {
    const W = 1920;
    const H = 1080;
    const RATE = 48_000;
    const base64 = (buffer) => new Promise((r) => {
      const reader = new FileReader();
      reader.onload = () => r(reader.result.slice(reader.result.indexOf(",") + 1));
      reader.readAsDataURL(buffer instanceof Blob ? buffer : new Blob([buffer]));
    });
    const decoder = new OfflineAudioContext(1, RATE, RATE);
    // the voices, without the silence around them
    const voices = await Promise.all(
      files.map(async (file) => {
        if (!file) return null;
        const d = (await decoder.decodeAudioData(await (await fetch("film-spoken/" + file)).arrayBuffer())).getChannelData(0);
        let a = 0;
        let b = d.length - 1;
        while (a < b && Math.abs(d[a]) < 0.01) a++;
        while (b > a && Math.abs(d[b]) < 0.01) b--;
        a = Math.max(0, a - 1200);
        b = Math.min(d.length, b + 2400);
        const peak = d.slice(a, b).reduce((m, v) => Math.max(m, Math.abs(v)), 0.01);
        const cut = decoder.createBuffer(1, b - a, RATE);
        cut.copyToChannel(d.slice(a, b).map((v) => (v * 0.85) / peak), 0);
        return cut;
      }),
    );
    let start = 0;
    const timeline = lines.map((s, i) => {
      const voice = voices[i];
      const spoken = voice?.duration ?? 0;
      const length = Math.max(s.min ?? 1.1, 0.12 + spoken + s.tail);
      // how loud the voice is, 60 times a second: the mouths follow it
      const env = [];
      if (voice) {
        const d = voice.getChannelData(0);
        for (let n = 0; n < d.length; n += 800) {
          let sum = 0;
          for (let m = n; m < Math.min(d.length, n + 800); m++) sum += d[m] * d[m];
          env.push(Math.min(1, Math.sqrt(sum / 800) * 4));
        }
      }
      const entry = { ...s, start, seconds: length, voiceSeconds: spoken, env };
      start += length;
      return entry;
    });
    const total = start;
    console.log(`film: ${timeline.length} shots, ${Math.floor(total / 60)} min ${(total % 60).toFixed(1)} s`);
    const film = window.World.make(W, H, timeline, words);
    if (stills) {
      const some = timeline.filter((s) => !shots || shots.includes(s.id));
      const [across, page, wide, tall] = big ? [2, 4, 960, 540] : [4, 24, 480, 270];
      for (let p = 0; p < some.length; p += page) {
        const sheet = document.createElement("canvas");
        const on = some.slice(p, p + page);
        sheet.width = across * wide;
        sheet.height = Math.ceil(on.length / across) * tall;
        const c = sheet.getContext("2d");
        on.forEach((s, i) => {
          const x = (i % across) * wide;
          const y = Math.floor(i / across) * tall;
          c.drawImage(film.render(s.start + s.seconds * stills), x, y, wide, tall);
          c.font = "16px sans-serif";
          c.fillStyle = "#fff";
          c.fillText(`${s.id} ${s.start.toFixed(0)}s`, x + 6, y + tall - 6);
        });
        await window.sheet(await base64(await new Promise((r) => sheet.toBlob(r, "image/png"))));
      }
      return total;
    }

    // ---- the sound
    const length = Math.min(total, only || total);
    const mix = new OfflineAudioContext(2, Math.ceil(RATE * length), RATE);
    await window.World.load(mix);
    window.World.score(mix, mix.destination, timeline, total);
    timeline.forEach((s, i) => {
      if (!voices[i]) return;
      const src = mix.createBufferSource();
      src.buffer = voices[i];
      src.connect(mix.destination);
      src.start(s.start + 0.12);
    });
    const sound = await mix.startRendering();
    const sides = [sound.getChannelData(0), sound.getChannelData(1)];
    const peak = sides.reduce((m, d) => d.reduce((n, v) => Math.max(n, Math.abs(v)), m), 0);
    const down = Math.min(1, 0.89 / peak);
    console.log(`sound: peak ${peak.toFixed(2)}, played at ${down.toFixed(2)}`);

    const bin = (kind) => {
      let held = [];
      let about = null;
      const flush = async () => {
        if (!held.length) return;
        const now = held;
        held = [];
        const description = about && (await base64(about));
        about = null;
        await window.keep(kind, now.map((p) => p.data.byteLength), now.map((p) => p.key), await base64(new Blob(now.map((p) => p.data))), description);
      };
      const output = (chunk, meta) => {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        held.push({ data, key: chunk.type === "key" });
        if (meta?.decoderConfig?.description) about = new Uint8Array(ArrayBuffer.isView(meta.decoderConfig.description) ? meta.decoderConfig.description.buffer.slice(0) : meta.decoderConfig.description.slice(0));
      };
      return { output, flush };
    };
    let failed = null;
    const error = (e) => (failed = e);
    for (const [name, rate] of [["audio", 160_000], ["smallAudio", 96_000]]) {
      const heard = bin(name);
      const ears = new AudioEncoder({ output: heard.output, error });
      ears.configure({ codec: "mp4a.40.2", sampleRate: RATE, numberOfChannels: 2, bitrate: rate });
      for (let at = 0; at < sound.length; at += RATE) {
        const n = Math.min(RATE, sound.length - at);
        const data = new Float32Array(n * 2);
        sides.forEach((d, side) => data.set(d.subarray(at, at + n).map((v) => v * down), side * n));
        const piece = new AudioData({ format: "f32-planar", sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((at / RATE) * 1e6), data });
        ears.encode(piece);
        piece.close();
      }
      await ears.flush();
      await heard.flush();
    }

    // ---- the pictures
    const copy = new OffscreenCanvas(W / 2, H / 2);
    const shrink = copy.getContext("2d");
    shrink.imageSmoothingQuality = "high";
    const sizes = [["video", W, H, bitrate], ["smallVideo", W / 2, H / 2, 350_000]].map(([name, width, height, rate]) => {
      const seen = bin(name);
      const eyes = new VideoEncoder({ output: seen.output, error });
      eyes.configure({ codec: "avc1.640028", width, height, bitrate: rate, framerate: fps, latencyMode: "quality", avc: { format: "avc" } });
      return { seen, eyes };
    });
    const frames = Math.floor(length * fps);
    for (let f = 0; f < frames; f++) {
      const picture = film.render(f / fps);
      shrink.drawImage(picture, 0, 0, copy.width, copy.height);
      for (const [i, { eyes }] of sizes.entries()) {
        const frame = new VideoFrame(i ? copy : picture, { timestamp: Math.round((f / fps) * 1e6), duration: Math.round(1e6 / fps) });
        eyes.encode(frame, { keyFrame: f % (fps * 2) === 0 });
        frame.close();
      }
      while (sizes.some(({ eyes }) => eyes.encodeQueueSize > 6)) await new Promise((r) => setTimeout(r, 4));
      if (f % 60 === 59) for (const { seen } of sizes) await seen.flush();
      if (f % 1800 === 1799) console.log(`drawn ${(f + 1) / fps} s of ${total.toFixed(0)}`);
      if (failed) throw failed;
    }
    for (const { eyes, seen } of sizes) {
      await eyes.flush();
      await seen.flush();
    }
    if (failed) throw failed;
    return length;
  },
  { lines: LINES.map(({ id, by, tail, min }) => ({ id, by, tail, min })), files, words: WORDS[LANG], stills: Number(process.env.STILLS) === 1 ? 0.8 : Number(process.env.STILLS) || 0, shots: process.env.SHOTS?.split(",") ?? null, fps: FPS, bitrate: Number(process.env.VIDEO_BPS) || 3_000_000, big: !!process.env.BIG, only: Number(process.env.SECONDS) || 0 },
);
await browser.close();
if (sheets.length) console.log(sheets.join("\n"));
else {
  for (const [tag, width, height, video, audio] of [["", 1920, 1080, "video", "audio"], ["-small", 960, 540, "smallVideo", "smallAudio"]]) {
    const file = join(OUT, `finn-fallen-star-${LANG}${process.env.SECONDS ? "-start" : ""}${tag}.mp4`);
    writeFileSync(file, mp4({ width, height, fps: FPS, config: config[video], packets: packets[video] }, { rate: 48_000, channels: 2, config: config[audio], packets: packets[audio] }));
    console.log(`${file} written, ${seconds.toFixed(1)} s`);
  }
}
