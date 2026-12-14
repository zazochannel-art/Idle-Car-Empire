// A narrated cartoon story for TikTok and Shorts: "you" want a car, fail to get one, and end up making
// the game. The pictures are drawn here on a canvas, the game appears as frames that
// scripts/store-screens.mjs filmed (run its "video winter tour race offline" first), the voice is a
// Windows voice and the music is the game's own.
//   node scripts/story-video.mjs            writes e2e-results/story/idle-car-empire-story.mp4
//   STILLS=1 node scripts/story-video.mjs   only e2e-results/story/stills.png, one picture per scene
// CHROMIUM_PATH: a Chrome or Edge on this machine. Windows only (the voice).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const ROOT = join(import.meta.dirname, "..");
const WORK = join(ROOT, "e2e-results", "story");
const CLIPS = join(ROOT, "e2e-results", "store-screens", "video");
const VOICE = process.env.VOICE || "Microsoft Pavel";

/** `big` is a headline shown instead of the caption, `full` fills the screen with the clip.
 *  `say` is what the voice reads and the caption shows; `voice` replaces it where the voice would
 *  mispronounce. `clip` is filmed gameplay shown on a phone, from `from` seconds. */
const SCENES = [
  // the hook: the crash, then what came out of it, both with a headline that reads with the sound off
  { art: "crash", big: ["ИЗ ЭТОГО", "ХЛАМА…"], say: "Из этого хлама", sfx: "boom", min: 1.4 },
  { clip: "growth/now", full: true, big: ["…ВЫРОС", "АВТОЗАВОД?!"], say: "вырос целый автозавод?!", sfx: "boom", min: 1.8 },
  { art: "showroom", say: "Всё началось с того, что новая машина стоит как квартира." },
  { art: "dream", say: "А тебе хочется такую, чтобы все обзавидовались." },
  { art: "dealer", say: "Ты идёшь в автосалон," },
  { art: "price", say: "смотришь на ценник," },
  { art: "wallet", say: "потом в свой кошелёк," },
  { art: "coins", say: "а там три монетки и чек из столовой.", sfx: "coins" },
  { art: "garage", say: "Поэтому ты идёшь в дедушкин гараж, собирать машину самому." },
  { art: "parts", say: "Берёшь табуретку, колёса от тележки и мотор от стиралки.", sfx: "pops" },
  { art: "drive", say: "Машина проезжает ровно два метра" },
  { art: "crash", say: "и разваливается.", sfx: "crash", min: 1.8 },
  { art: "idea", say: "Тут до тебя доходит: нужна не машина. Нужен целый завод!", sfx: "ding" },
  { art: "factoryPrice", say: "Но завод стоит ещё дороже." },
  { art: "code", say: "Тогда ты садишься за компьютер и строишь завод в игре." },
  { art: "empty", say: "Сначала там пустое поле." },
  { clip: "winter/summer", say: "Потом появляются дороги, цеха и грузовики." },
  { clip: "tour/tour", from: 5, say: "Конвейер, который выпускает машину за машиной." },
  { clip: "race/follow", from: 8, say: "Гонки, чтобы проверить, чья быстрее." },
  { clip: "offline/back", from: 4.6, say: "И завод, который зарабатывает, пока ты спишь." },
  { art: "bike", say: "Настоящей машины у тебя всё ещё нет." },
  { art: "logo", say: "Зато ты создал игру Idle Car Empire!", voice: "Зато ты создал игру Айдл Кар Эмпайр!", sfx: "fanfare", tail: 0.4 },
  { art: "play", say: "Бесплатно в Google Play.", voice: "Бесплатно в Гугл Плей.", tail: 1.6 },
];

/** Each line as a WAV file, read by a Windows voice. */
function speak() {
  writeFileSync(join(WORK, "lines.json"), JSON.stringify(SCENES.map((s) => s.voice ?? s.say)));
  writeFileSync(join(WORK, "speak.ps1"), `
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime] | Out-Null
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' } | Select-Object -First 1
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object DisplayName -eq '${VOICE}'
if (-not $voice) { throw "no voice ${VOICE}" }
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$synth.Voice = $voice
$synth.Options.SpeakingRate = 1.28
$lines = Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'lines.json') | ConvertFrom-Json
$i = 0
foreach ($line in $lines) {
  $task = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($synth.SynthesizeTextToStreamAsync($line)))
  $task.Wait()
  $reader = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($task.Result)
  $file = [System.IO.File]::Create((Join-Path $PSScriptRoot "$i.wav"))
  $reader.CopyTo($file)
  $file.Close()
  $i++
}
`);
  execFileSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(WORK, "speak.ps1")], { stdio: "inherit" });
}

const music = await build({
  stdin: { contents: `export * from "./src/lib/music"; export * from "./src/lib/music-score";`, resolveDir: ROOT, loader: "ts" },
  bundle: true,
  write: false,
  format: "iife",
  globalName: "Game",
  tsconfig: join(ROOT, "tsconfig.json"),
});

mkdirSync(WORK, { recursive: true });
speak();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--autoplay-policy=no-user-gesture-required"] });
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const TYPES = { ".jpg": "image/jpeg", ".json": "application/json", ".wav": "audio/wav", ".webp": "image/webp" };
await ctx.route("https://story.test/**", (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname.slice(1));
  if (!path) return route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><canvas width="1080" height="1920"></canvas>` });
  const [root, ...rest] = path.split("/");
  const file = root === "logo.webp" ? join(ROOT, "public", "logo.webp") : join(root === "clips" ? CLIPS : WORK, normalize(rest.join("/")));
  return route.fulfill({ contentType: TYPES[extname(file)], body: readFileSync(file) });
});
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("page error: " + e.message));
await page.goto("https://story.test/");
await page.addScriptTag({ content: music.outputFiles[0].text });
await page.addScriptTag({ path: join(ROOT, "scripts", "story-art.js") });
const result = await page.evaluate(
  async ({ scenes, stills, bitrate }) => window.makeStory(scenes, { stills, bitrate }),
  { scenes: SCENES, stills: !!process.env.STILLS, bitrate: Number(process.env.VIDEO_BPS) || 1_350_000 },
);
const name = process.env.STILLS ? "stills.png" : "idle-car-empire-story.mp4";
writeFileSync(join(WORK, name), Buffer.from(result.data, "base64"));
console.log(`story: ${name} written, ${result.seconds.toFixed(1)} s`);
await browser.close();
