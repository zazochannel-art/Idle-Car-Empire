// A narrated cartoon story for TikTok and Shorts: "you" want a car, fail to get one, and end up making
// the game. The pictures are drawn here on a canvas, the game appears as frames that
// scripts/store-screens.mjs filmed (run its "video winter tour race offline" first), the voice is a
// Windows voice and the music is the game's own.
//   node scripts/story-video.mjs            writes e2e-results/story/idle-car-empire-story-ru.mp4
//   STORY_LANG=en node scripts/story-video.mjs      the English one, -en.mp4
//   STILLS=1 node scripts/story-video.mjs   only e2e-results/story/stills-ru.png, one picture per scene
// CHROMIUM_PATH: a Chrome or Edge on this machine. Windows only (the voice).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const ROOT = join(import.meta.dirname, "..");
const WORK = join(ROOT, "e2e-results", "story");
const CLIPS = join(ROOT, "e2e-results", "store-screens", "video");
// (not LANG: the shell already sets that)
const STORY_LANG = process.env.STORY_LANG === "en" ? "en" : "ru";
const VOICE = process.env.VOICE || (STORY_LANG === "en" ? "Microsoft Mark" : "Microsoft Pavel");

/** The words drawn inside the pictures. */
const WORDS = {
  ru: { dealer: "АВТОСАЛОН", canteen: "СТОЛОВАЯ", menu: ["Борщ ........ 3$", "Котлета ..... 4$", "Компот ...... 1$"], total: "ИТОГО: 8$", garage: "ГАРАЖ ДЕДА", stool: "ТАБУРЕТКА", wheels: "КОЛЁСА", motor: "МОТОР", metre: "м", bang: "БАХ!", download: "СКАЧАТЬ" },
  en: { dealer: "CAR DEALER", canteen: "CANTEEN", menu: ["Soup ........ $3", "Burger ...... $4", "Juice ....... $1"], total: "TOTAL: $8", garage: "GRANDPA'S GARAGE", stool: "STOOL", wheels: "WHEELS", motor: "MOTOR", metre: "m", bang: "BOOM!", download: "DOWNLOAD" },
};

/** `big` is a headline shown instead of the caption, `full` fills the screen with the clip.
 *  `say` is what the voice reads and the caption shows; `voice` replaces it where the voice would
 *  mispronounce. `clip` is filmed gameplay shown on a phone, from `from` seconds. */
const SCENES = [
  // the hook: the crash, then what came out of it, both with a headline that reads with the sound off
  { art: "crash", big: ["ИЗ ЭТОГО", "ХЛАМА…"], bigEn: ["FROM THIS", "JUNK…"], say: "Из этого хлама", en: "From this pile of junk", sfx: "boom", min: 1.4 },
  { clip: "growth/now", full: true, big: ["…ВЫРОС", "АВТОЗАВОД?!"], bigEn: ["…CAME A", "CAR FACTORY?!"], say: "вырос целый автозавод?!", en: "came a whole car factory?!", sfx: "boom", min: 1.8 },
  { art: "showroom", say: "Всё началось с того, что новая машина стоит как квартира.", en: "It all started when a new car cost as much as a house." },
  { art: "dream", say: "А тебе хочется такую, чтобы все обзавидовались.", en: "And you want one that makes all your friends jealous." },
  { art: "dealer", say: "Ты идёшь в автосалон,", en: "So you walk into a car dealer," },
  { art: "price", say: "смотришь на ценник,", en: "look at the price tag," },
  { art: "wallet", say: "потом в свой кошелёк,", en: "then into your wallet," },
  { art: "coins", say: "а там три монетки и чек из столовой.", en: "and find three coins and a lunch receipt.", sfx: "coins" },
  { art: "garage", say: "Поэтому ты идёшь в дедушкин гараж, собирать машину самому.", en: "So you head to grandpa's garage to build your own car." },
  { art: "parts", say: "Берёшь табуретку, колёса от тележки и мотор от стиралки.", en: "You grab a stool, some cart wheels and a washing machine motor.", sfx: "pops" },
  { art: "drive", say: "Машина проезжает ровно два метра", en: "The car makes it exactly two meters" },
  { art: "crash", say: "и разваливается.", en: "and falls apart.", sfx: "crash", min: 1.8 },
  { art: "idea", say: "Тут до тебя доходит: нужна не машина. Нужен целый завод!", en: "Then it hits you: you don't need a car. You need a whole factory!", sfx: "ding" },
  { art: "factoryPrice", say: "Но завод стоит ещё дороже.", en: "But a factory costs even more." },
  { art: "code", say: "Тогда ты садишься за компьютер и строишь завод в игре.", en: "So you sit down at your computer and build one in a game." },
  { art: "empty", say: "Сначала там пустое поле.", en: "At first it's just an empty field." },
  { clip: "winter/summer", say: "Потом появляются дороги, цеха и грузовики.", en: "Then come the roads, the plants and the trucks." },
  { clip: "tour/tour", from: 5, say: "Конвейер, который выпускает машину за машиной.", en: "An assembly line that rolls out car after car." },
  { clip: "race/follow", from: 8, say: "Гонки, чтобы проверить, чья быстрее.", en: "Races to see whose car is faster." },
  { clip: "offline/back", from: 4.6, say: "И завод, который зарабатывает, пока ты спишь.", en: "And a factory that earns money while you sleep." },
  { art: "bike", say: "Настоящей машины у тебя всё ещё нет.", en: "You still don't have a real car." },
  { art: "logo", say: "Зато ты создал игру Idle Car Empire!", en: "But you made a game: Idle Car Empire!", voice: "Зато ты создал игру Айдл Кар Эмпайр!", sfx: "fanfare", tail: 0.4 },
  { art: "play", say: "Бесплатно в Google Play.", en: "Free on Google Play.", voice: "Бесплатно в Гугл Плей.", tail: 1.6 },
].map((s) => (STORY_LANG === "en" ? { ...s, say: s.en, voice: undefined, big: s.bigEn } : s));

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
  async ({ scenes, words, stills, bitrate }) => window.makeStory(scenes, { words, stills, bitrate }),
  { scenes: SCENES, words: WORDS[STORY_LANG], stills: !!process.env.STILLS, bitrate: Number(process.env.VIDEO_BPS) || 1_350_000 },
);
const name = process.env.STILLS ? `stills-${STORY_LANG}.png` : `idle-car-empire-story-${STORY_LANG}.mp4`;
writeFileSync(join(WORK, name), Buffer.from(result.data, "base64"));
console.log(`story: ${name} written, ${result.seconds.toFixed(1)} s`);
await browser.close();
