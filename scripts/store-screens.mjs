// The Google Play phone screenshots: the real game (the production build, a late-game save made by
// scripts/goal-bot.ts, a June noon, a made-up leaderboard and alliance) with a headline over each,
// in the six store languages. Writes fastlane/metadata/android/<locale>/images/phoneScreenshots/.
//   NEXT_PUBLIC_SUPABASE_URL=https://e2e.supabase.test NEXT_PUBLIC_SUPABASE_ANON_KEY=e2e-public-key npm run build
//   npx tsx scripts/goal-bot.ts 8 full e2e-results/store-screens/save.json
//   node scripts/store-screens.mjs [en ro ru es pt de]     (CHROMIUM_PATH: a Chrome or Edge on this machine)
//   node scripts/store-screens.mjs feature                 the 1024×500 feature graphic
//   node scripts/store-screens.mjs video [name ...]        vertical MP4s for TikTok and Shorts with the game's
//                                                          own music, in e2e-results/store-screens/video/
//                                                          (names: the keys of VIDEOS, all without a name;
//                                                          "growth" also needs a second, early save:
//                                                          npx tsx scripts/goal-bot.ts 0.25 quiet e2e-results/store-screens/early.json)
// VIDEO_BPS=3800000 keeps a video under 10 MB, for upload tools with that limit.
// ONLY=map,racing redoes some captures; CAPTURE_ONLY / COMPOSE_ONLY=1 run half the work.
import { createServer } from "node:http";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const ROOT = join(import.meta.dirname, "..");
const OUT = join(ROOT, "out");
const WORK = join(ROOT, "e2e-results", "store-screens");
const FONTS = join(ROOT, "marketing", "video-creator", "assets", "fonts");
const SUPABASE = "https://e2e.supabase.test";
const NOW = new Date("2027-06-15T12:00:00").getTime();

/** One headline (and a line under it) per shot, in the order of the store page. */
const SHOTS = ["factory", "map", "offline", "models", "racing", "research", "alliance", "leaderboard"];
const TEXT = {
  en: [["Build your car factory", "Watch every car roll off the line"], ["Grow a car city", "21 kinds of factories"], ["Earn while offline", "Your plants keep working"], ["Design your cars", "24 models to unlock"], ["Race and win", "Tune your car, take the cup"], ["Research new tech", "From better engines to electric"], ["Team up", "A new alliance goal every week"], ["Be number one", "Weekly world leaderboard"]],
  ro: [["Construiește fabrica ta", "Vezi cum ies mașinile de pe linie"], ["Crește un oraș auto", "21 de tipuri de fabrici"], ["Câștigi și offline", "Fabricile lucrează fără tine"], ["Proiectează mașini", "24 de modele de deblocat"], ["Concurează și câștigă", "Reglează mașina și ia cupa"], ["Descoperă tehnologii", "De la motoare mai bune la electrice"], ["Joacă în alianță", "Un obiectiv nou în fiecare săptămână"], ["Fii numărul unu", "Clasament mondial săptămânal"]],
  ru: [["Постройте автозавод", "Смотрите, как машины сходят с конвейера"], ["Растите автогород", "21 вид заводов"], ["Доход и офлайн", "Заводы работают без вас"], ["Создавайте машины", "24 модели автомобилей"], ["Гонки и победы", "Настройте машину и берите кубок"], ["Новые технологии", "От моторов до электромобилей"], ["Играйте в альянсе", "Новая цель каждую неделю"], ["Станьте первым", "Недельный мировой рейтинг"]],
  es: [["Crea tu fábrica", "Mira salir cada coche de la línea"], ["Haz crecer tu ciudad", "21 tipos de fábricas"], ["Gana sin conexión", "Tus fábricas siguen trabajando"], ["Diseña tus coches", "24 modelos por desbloquear"], ["Corre y gana", "Ajusta tu coche y llévate la copa"], ["Investiga tecnología", "De mejores motores a eléctricos"], ["Juega en alianza", "Una meta nueva cada semana"], ["Sé el número uno", "Clasificación mundial semanal"]],
  pt: [["Monte sua fábrica", "Veja cada carro sair da linha"], ["Faça a cidade crescer", "21 tipos de fábricas"], ["Lucre até offline", "Suas fábricas continuam produzindo"], ["Projete seus carros", "24 modelos para desbloquear"], ["Corra e vença", "Ajuste o carro e leve a taça"], ["Pesquise tecnologia", "De motores melhores a elétricos"], ["Jogue em aliança", "Uma meta nova toda semana"], ["Seja o número um", "Ranking mundial semanal"]],
  de: [["Baue deine Autofabrik", "Jedes Auto rollt vom Band"], ["Lass die Stadt wachsen", "21 Arten von Fabriken"], ["Verdiene auch offline", "Deine Werke arbeiten weiter"], ["Entwirf deine Autos", "24 Modelle zum Freischalten"], ["Fahr und gewinne", "Tune dein Auto, hol den Pokal"], ["Erforsche Technik", "Vom Motor bis zum Stromer"], ["Spiele in der Allianz", "Jede Woche ein neues Ziel"], ["Werde die Nummer eins", "Wöchentliche Weltrangliste"]],
};
const LOCALES = { en: ["en-US", "en-US"], ro: ["ro", "ro-RO"], ru: ["ru-RU", "ru-RU"], es: ["es-ES", "es-ES"], pt: ["pt-BR", "pt-BR"], de: ["de-DE", "de-DE"] };
// the game's own words, to press its buttons
const PLAY_NOW = { en: "Play now", ro: "Joacă acum", ru: "Играть сейчас", es: "Jugar ahora", pt: "Jogar agora", de: "Jetzt spielen" };
const FLOOR = { en: "Factory floor", ro: "Interiorul fabricii", ru: "Цех завода", es: "Planta de fábrica", pt: "Chão de fábrica", de: "Werkshalle" };
/** The Empire menu's tiles, by place. */
const TILE = { story: 1, economy: 2, racing: 3, leaderboard: 5, alliance: 6, models: 7, research: 8 };

// ---- the build, served as the app's web view would load it
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".txt": "text/plain", ".mp3": "audio/mpeg" };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(OUT, path);
  try {
    if (statSync(file).isDirectory()) file = join(file, "index.html");
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// ---- the company in the pictures
const base = JSON.parse(readFileSync(join(WORK, "save.json"), "utf8")).state;
function company(lang, awayHours, save, now) {
  const s = structuredClone(save ? JSON.parse(readFileSync(join(WORK, save), "utf8")).state : base);
  const cash = s.cash;
  Object.assign(s.settings, { lang, sound: false, music: false, autoRecall: "pay" });
  s.brand.name = "Apex Motors";
  s.cash = 48_600_000;
  s.login = { day: new Date(now).toLocaleDateString("sv"), streak: 3, claimed: true };
  s.createdAt = now - 12 * 86400e3;
  s.runStartedAt = now - 2 * 86400e3;
  s.lastActiveAt = now - awayHours * 3600e3;
  // a second save is shown as it is: its own money, not the late game's
  if (save) s.cash = cash;
  return s;
}

// ---- the fake Supabase
const UID = "0e2e0e2e-1111-4222-8333-444455556666";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(NOW / 1000) + 3600;
const token = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: UID, exp, role: "authenticated", aud: "authenticated" })}.e2e`;
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "alex@example.com", is_anonymous: false, app_metadata: { provider: "email" }, user_metadata: {}, created_at: new Date(NOW - 12 * 86400e3).toISOString() };
const profile = { id: UID, username: "Alex_M", avatar: "🦊", listed: true };
const PLAYERS = [["Kart_Kaiser", "🦁", "Kaiser Werke", 245e9], ["Mira V.", "👩‍🔧", "Velocity Labs", 177e9], ["TurboTom", "🏎️", "Tom & Sons Auto", 135e9], ["Alex_M", "🦊", "Apex Motors", 97.5e9], ["Ana_Dragomir", "👩‍💼", "Carpați Cars", 65e9], ["Ivan Petrov", "🐻", "Volga Drive", 47.5e9], ["LunaGarage", "🐺", "Luna Works", 27.5e9], ["Diego R.", "🐯", "Rueda Motors", 19e9], ["PistonPro", "🦅", "Piston Pro", 12e9], ["Sofia_K", "🐼", "Nova Auto", 8.4e9]];
const board = PLAYERS.map(([username, avatar, name, value], i) => ({ rank: i + 1, user_id: username === "Alex_M" ? UID : `p${i}`, username, avatar, company: name, value, me: username === "Alex_M" }));
const alliance = { id: "a1", name: "Iron Horses", tag: "IRON", emblem: "🐎", leader: false, size: 8, week: "2027-06-14", points: 312, tiers: [100, 250, 500], claimed: [], claimFrom: new Date(NOW - 86400e3).toISOString(), serverNow: new Date(NOW).toISOString(), members: [["Kart_Kaiser", "🦁", 80, true], ["Mira V.", "👩‍🔧", 71], ["Alex_M", "🦊", 64], ["TurboTom", "🏎️", 42], ["Ana_Dragomir", "👩‍💼", 31], ["LunaGarage", "🐺", 24]].map(([username, avatar, points, leader], i) => ({ userId: username === "Alex_M" ? UID : `p${i}`, username, avatar, points, leader: !!leader, me: username === "Alex_M" })) };

function fakeSupabase(state) {
  return async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (path === "/auth/v1/signup" || path === "/auth/v1/token") return json({ access_token: token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "e2e-refresh", user });
    if (path === "/auth/v1/user") return json(user);
    if (path.startsWith("/auth/v1/")) return json({});
    if (path === "/rest/v1/profiles") return json((req.headers().accept || "").includes("vnd.pgrst.object") ? profile : [profile]);
    const fn = path.split("/rpc/")[1] ?? "";
    const now = new Date(NOW).toISOString();
    if (fn === "ensure_profile") return json([profile]);
    if (fn === "load_game") return json([{ data: state, save_version: state.version, revision: 1, updated_at: new Date(state.lastActiveAt).toISOString(), server_now: now }]);
    if (fn === "save_game") return json([{ ok: true, revision: 2, updated_at: now }]);
    if (fn === "leaderboard") return json(board);
    if (fn === "my_alliance") return json(alliance);
    if (fn === "list_alliances") return json([]);
    return json(null);
  };
}

// ---- the player
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--autoplay-policy=no-user-gesture-required"] });

async function open(lang, awayHours, size = { viewport: { width: 390, height: 609 }, deviceScaleFactor: 2.4 }, tweak = (s) => s, save, { date, time } = {}) {
  // another date brings the season's looks (December: snow); keep it before NOW, so the sign-in is still good
  const now = date ? new Date(date).getTime() : NOW;
  // 390×609 at 2.4 is the 936×1462 the picture's frame takes
  const ctx = await browser.newContext({ ...size, isMobile: true, hasTouch: true, locale: LOCALES[lang][1] });
  await ctx.addInitScript((now) => {
    const Real = Date;
    const off = now - Real.now();
    window.Date = class extends Real {
      constructor(...a) {
        if (a.length) super(...a);
        else super(Real.now() + off);
      }
      static now() {
        return Real.now() + off;
      }
    };
  }, now);
  // the map's lights: "evening" or "night" instead of the clock's noon
  if (time) await ctx.addInitScript((t) => localStorage.setItem("idle-car-empire:time", t), time);
  await ctx.route(`${SUPABASE}/**`, fakeSupabase(tweak(company(lang, awayHours, save, now))));
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (e) => console.log(`page error: ${e.message}`));
  await page.goto(BASE, { timeout: 120_000 });
  await page.getByRole("button", { name: PLAY_NOW[lang], exact: false }).first().click({ timeout: 120_000 });
  await page.waitForTimeout(12_000);
  return { ctx, page };
}

const dialog = (page) => page.getByRole("dialog").last();
async function popups(page) {
  for (let i = 0; i < 10; i++) {
    const d = dialog(page);
    if (!(await d.isVisible().catch(() => false))) return;
    console.log(`   popup: ${(await d.innerText()).split("\n").filter(Boolean).slice(0, 2).join(" | ")}`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
    if (await d.isVisible().catch(() => false)) await d.getByRole("button").last().click().catch(() => {});
    await page.waitForTimeout(700);
  }
}
/** The dock's five buttons, by place: Build, Upgrade, Missions, Staff, Menu. */
const menu = async (page, tile) => {
  const dock = page.locator("button").filter({ visible: true });
  await dock.nth((await dock.count()) - 1).click();
  await page.waitForTimeout(900);
  await page.locator(".grid-cols-4 > button").nth(tile).click();
  await page.waitForTimeout(2500);
};

async function capture(lang) {
  const dir = join(WORK, lang);
  mkdirSync(dir, { recursive: true });
  const only = process.env.ONLY?.split(",");
  const want = (name) => !only || only.includes(name);
  const shot = async (page, name) => {
    await page.screenshot({ path: join(dir, `${name}.png`) });
    console.log(`${lang}: ${name}`);
  };
  const run = async (name, awayHours, fn) => {
    if (!want(name)) return;
    const { ctx, page } = await open(lang, awayHours);
    try {
      await fn(page);
      await shot(page, name);
    } catch (e) {
      console.log(`FAIL ${lang} ${name}: ${e.message.split("\n")[0]}`);
      await shot(page, `${name}-failed`);
      process.exitCode = 1;
    }
    await ctx.close();
  };

  await run("offline", 8, async (page) => {
    await dialog(page).waitFor();
    // smaller, so the card shows down to its collect button
    await page.addStyleTag({ content: `[role="dialog"]{zoom:.63;max-height:146dvh!important}` });
    await page.waitForTimeout(1500);
  });
  await run("map", 0, async (page) => {
    await popups(page);
    await page.waitForTimeout(6000);
  });
  await run("factory", 0, async (page) => {
    await popups(page);
    await menu(page, TILE.economy);
    await page.locator("button", { hasText: "🏭" }).last().click();
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: FLOOR[lang] }).click();
    await page.waitForTimeout(12_000);
  });
  for (const name of ["models", "racing", "research", "alliance", "leaderboard"]) {
    await run(name, 0, async (page) => {
      await popups(page);
      await menu(page, TILE[name]);
      // the panel nearly full height, so the picture shows its content rather than the map above it
      await page.addStyleTag({ content: `[class*="72dvh"]{max-height:94dvh!important;height:94dvh!important}` });
      await page.waitForTimeout(800);
      const center = (text) => page.getByText(text).first().evaluate((el) => el.scrollIntoView({ block: "center" }));
      if (name === "leaderboard") await center("Alex_M");
      if (name === "racing") {
        // a race running right now
        await page.locator("button", { hasText: "👁" }).first().click();
        await page.waitForTimeout(9000);
      }
      if (name === "models") {
        // the second tab: the car platforms with their stats
        await page.locator(".grid-cols-4").first().locator("button").nth(1).click().catch(() => {});
        await page.waitForTimeout(1500);
      }
    });
  }
}

// ---- the picture: a headline over the capture
const url = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const fontFace = ["Bold:700", "ExtraBold:800", "Black:900"].map((f) => {
  const [name, weight] = f.split(":");
  return `@font-face{font-family:"Barlow Store";font-weight:${weight};src:url(${url(join(FONTS, `BarlowCondensed-${name}.ttf`), "font/ttf")})}`;
}).join("");

function frame(lang, title, sub, image) {
  // Barlow has no Cyrillic: Russian takes Windows' condensed face
  const family = lang === "ru" ? `"Bahnschrift","Roboto Condensed",sans-serif` : `"Barlow Store",sans-serif`;
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${fontFace}
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1080px;height:1920px;overflow:hidden;font-family:${family};font-stretch:condensed;
    background:radial-gradient(900px 600px at 50% 8%,#2f6fd6 0%,#164696 40%,#0a0e1e 100%)}
  header{height:420px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 40px;gap:18px}
  h1{color:#ffc828;font-weight:900;font-style:italic;text-transform:uppercase;font-size:150px;line-height:.92;white-space:nowrap;text-shadow:0 8px 0 rgba(0,0,0,.35)}
  p{color:#fff;font-weight:700;font-size:52px;line-height:1.1;white-space:nowrap}
  .shot{position:absolute;left:62px;top:420px;width:956px;height:1482px;border-radius:52px;border:10px solid #fff;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.55);background:#000}
  img{display:block;width:936px;height:1462px}
  </style><header><h1>${title}</h1><p>${sub}</p></header><div class="shot"><img src="${image}"></div></html>`;
}

async function compose(lang) {
  const dir = join(ROOT, "fastlane", "metadata", "android", LOCALES[lang][0], "images", "phoneScreenshots");
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const [i, name] of SHOTS.entries()) {
    const [title, sub] = TEXT[lang][i];
    await page.setContent(frame(lang, title, sub, url(join(WORK, lang, `${name}.png`), "image/png")));
    await page.evaluate(async () => {
      await document.fonts.ready;
      // each line as big as fits; a long headline takes two lines instead of getting small
      const fit = (el, min) => {
        let size = parseFloat(getComputedStyle(el).fontSize);
        while (el.scrollWidth > 1000 && size > min) el.style.fontSize = `${(size -= 2)}px`;
        return el.scrollWidth <= 1000;
      };
      const h = document.querySelector("h1");
      if (!fit(h, 112)) {
        const words = h.textContent.split(" ");
        let best = 1;
        const longest = (k) => Math.max(words.slice(0, k).join(" ").length, words.slice(k).join(" ").length);
        for (let k = 2; k < words.length; k++) if (longest(k) < longest(best)) best = k;
        h.innerHTML = "";
        h.append(words.slice(0, best).join(" "), document.createElement("br"), words.slice(best).join(" "));
        h.style.fontSize = "136px";
        fit(h, 60);
      }
      fit(document.querySelector("p"), 30);
    });
    await page.screenshot({ path: join(dir, `${i + 1}.jpg`), type: "jpeg", quality: 90 });
  }
  console.log(`${lang}: composed`);
  await ctx.close();
}

// ---- the feature graphic (1024×500): the factory and the city behind the logo
async function feature() {
  const dir = join(WORK, "feature");
  mkdirSync(dir, { recursive: true });
  if (!process.env.COMPOSE_ONLY) {
    for (const name of ["factory", "map"]) {
      const { ctx, page } = await open("en", 0, { viewport: { width: 760, height: 560 }, deviceScaleFactor: 2 });
      await popups(page);
      if (name === "factory") {
        await menu(page, TILE.economy);
        await page.locator("button", { hasText: "🏭" }).last().click();
        await page.waitForTimeout(1500);
        await page.getByRole("button", { name: FLOOR.en }).click();
      }
      await page.waitForTimeout(12_000);
      // the scene alone: no panels, buttons or labels
      await page.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important} canvas ~ canvas{visibility:hidden!important}" });
      await page.waitForTimeout(800);
      await page.screenshot({ path: join(dir, name + ".png") });
      console.log("feature: " + name);
      await ctx.close();
    }
  }
  if (process.env.CAPTURE_ONLY) return;
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const scene = url(join(dir, (process.env.SCENE || "map") + ".png"), "image/png");
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${fontFace}
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1024px;height:500px;overflow:hidden;background:#0a0e1e;font-family:"Barlow Store",sans-serif;position:relative}
  .scene{position:absolute;left:310px;top:-80px;width:880px;height:auto}
  .fade{position:absolute;inset:0;background:linear-gradient(90deg,#0a0e1e 0%,#0a0e1e 30%,rgba(22,70,150,.82) 40%,rgba(22,70,150,0) 58%)}
  .logo{position:absolute;left:54px;top:18px;width:330px;height:auto}
  .tag{position:absolute;left:0;width:440px;text-align:center;bottom:24px;color:#ffc828;font-weight:900;font-style:italic;font-size:48px;line-height:.95;text-transform:uppercase;text-shadow:0 4px 0 rgba(0,0,0,.5)}
  .tag span{display:block;color:#fff;font-weight:800}
  </style><img class="scene" src="${scene}"><div class="fade"></div><img class="logo" src="${url(join(ROOT, "public", "logo.webp"), "image/webp")}"><div class="tag"><span>Idle factory tycoon</span>Build. Race. Earn.</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(ROOT, "fastlane", "metadata", "android", "en-US", "images", "featureGraphic.png") });
  console.log("feature: composed");
  await ctx.close();
}

// ---- the short vertical videos (TikTok, Shorts): the game moving, a line over each scene

/** For the videos: room in every plant's store, so the lines run while they are filmed. */
function running(s) {
  for (const b of Object.values(s.city.buildings ?? {})) if (b.plant) Object.assign(b.plant, { out: b.type === "assemblyPlant" ? 4 : 0, status: "ok", wear: 0 });
  return s;
}
const hide = (page, ...names) =>
  page.evaluate((names) => {
    for (const b of document.querySelectorAll("button")) {
      const label = (b.innerText || b.getAttribute("aria-label") || "").trim().toLowerCase();
      // an empty name stands for the round close button, which has an icon and no words
      if (names.some((n) => (n ? label.includes(n) : !b.innerText.trim()))) b.style.visibility = "hidden";
    }
  }, names);
const floor = async (page) => {
  await popups(page);
  await menu(page, TILE.economy);
  await page.locator("button", { hasText: "🏭" }).last().click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: FLOOR.en }).click();
  await page.waitForTimeout(8000);
};
const tour = async (page) => {
  await floor(page);
  await page.getByRole("button", { name: "Tour" }).click();
  await page.waitForTimeout(600);
  await hide(page, "stop tour", "exit factory");
};
const race = (camera) => async (page) => {
  await popups(page);
  await menu(page, TILE.racing);
  await page.locator("button", { hasText: "👁" }).first().click();
  await page.waitForTimeout(3000);
  await page.getByRole("button", { name: camera }).click();
  await page.waitForTimeout(2500);
  await hide(page, "isometric", "follow", "overhead", "");
};
const map = async (page) => {
  await popups(page);
  await page.waitForTimeout(6000);
};
const flow = async (page) => {
  await map(page);
  await page.getByText("Delivery flow", { exact: false }).first().click();
  await page.waitForTimeout(2500);
};
const panel = (tile, tab) => async (page) => {
  await popups(page);
  await menu(page, tile);
  await page.addStyleTag({ content: `[class*="72dvh"]{max-height:94dvh!important;height:94dvh!important}` });
  if (tab !== undefined) await page.locator(".grid-cols-4").first().locator("button").nth(tab).click();
  await page.waitForTimeout(1500);
};

/** The map alone, a little closer: no panels, buttons or labels. */
const scenery = async (page) => {
  await map(page);
  await page.mouse.move(216, 384);
  await page.mouse.wheel(0, -520);
  await page.waitForTimeout(2500);
  await page.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important} canvas ~ canvas{visibility:hidden!important}" });
  // the minimap is a canvas too
  await page.evaluate(() => {
    for (const c of document.querySelectorAll("canvas")) if (c.clientWidth < innerWidth / 2) c.style.setProperty("visibility", "hidden", "important");
  });
  await page.waitForTimeout(1500);
};
/** Kaiser's card alone, in the middle of the screen and in big letters. */
const rivalCard = async (page) => {
  await panel(TILE.story)(page);
  await page.getByText("Otto Kaiser", { exact: false }).first().evaluate((el) => {
    const card = el.closest(".rounded-xl:not(.bg-white)");
    card.id = "rival";
    // out of the sheet, which is moved by a transform and would hold a fixed card inside it
    for (let p = card.parentElement; p; p = p.parentElement) p.style.setProperty("transform", "none", "important");
  });
  await page.addStyleTag({ content: `#rival{position:fixed!important;left:10px;right:10px;top:230px;z-index:2147483647;box-shadow:0 0 0 200vmax #141b30!important}
  #rival .bg-white{font-size:25px!important;padding:14px!important}
  #rival [class*="text-[11px]"]{font-size:15px!important}
  #rival .size-14{width:76px;height:76px;font-size:44px}
  #rival button{height:56px;font-size:22px}` });
  await page.waitForTimeout(1000);
};
/** A slow drag while filming, so the city glides past. */
const glide = async (page) => {
  await page.mouse.move(300, 440);
  await page.mouse.down();
  for (let i = 1; i <= 90; i++) {
    await page.mouse.move(300 - i * 1.6, 440 - i * 0.5);
    await page.waitForTimeout(45);
  }
  await page.mouse.up();
};
const WINTER_DAY = "2026-12-15T12:00:00";
const WINTER_NIGHT = "2026-12-15T22:00:00";

/**
 * A video: its clips (recorded from the game, or one still picture) and its scenes, in order. A
 * scene shows a clip from `from` seconds on, with a slow zoom (held on `focus`, a point of the
 * picture in halves, thirds…) and two lines at height `y`; a clip's `act` plays while it is filmed;
 * the last one is the end card. `bar` is where the game's music starts.
 */
const VIDEOS = {
  short: {
    bar: 12,
    clips: {
      factory: { setup: floor, seconds: 4 },
      map: { setup: map, seconds: 4 },
      race: { setup: async (page) => { await popups(page); await menu(page, TILE.racing); await page.locator("button", { hasText: "👁" }).first().click(); await page.waitForTimeout(7000); }, seconds: 4.5 },
      offline: { away: 8, still: true, setup: async (page) => { await dialog(page).waitFor(); await page.addStyleTag({ content: `[role="dialog"]{zoom:.74;max-height:126dvh!important}` }); await page.waitForTimeout(1500); } },
    },
    scenes: [
      { clip: "factory", seconds: 4, lines: ["I built my own", "car factory"] },
      { clip: "map", seconds: 4, zoom: [1, 1.12], lines: ["Trucks feed", "every plant"] },
      { clip: "race", seconds: 4.5, lines: ["Then I race", "my own cars"] },
      { clip: "offline", seconds: 3.5, zoom: [1, 1.06], y: 150, lines: ["It even earns", "while you sleep"] },
      { seconds: 3, lines: ["Free on", "Google Play"] },
    ],
  },
  tour: {
    bar: 16,
    clips: { tour: { setup: tour, seconds: 13.5 } },
    scenes: [
      { clip: "tour", from: 0, seconds: 3.5, lines: ["POV: this car", "factory is yours"] },
      { clip: "tour", from: 3.5, seconds: 3.5, lines: ["Engines, wheels,", "paint and glass"] },
      { clip: "tour", from: 7, seconds: 3.5, lines: ["Every car rolls", "off this line"] },
      { clip: "tour", from: 10.5, seconds: 3, lines: ["Then trucks take", "them to dealers"] },
      { seconds: 3, lines: ["Build yours free", "on Google Play"] },
    ],
  },
  race: {
    bar: 24,
    clips: {
      follow: { setup: race("Follow"), seconds: 8 },
      over: { setup: race("Overhead"), seconds: 4 },
      models: { setup: panel(TILE.models, 1), still: true },
    },
    scenes: [
      { clip: "follow", from: 0, seconds: 4, y: 1380, lines: ["I built this car", "in my own factory"] },
      { clip: "follow", from: 4, seconds: 4, y: 1380, zoom: [1.06, 1.14], lines: ["Now it has to", "win the race"] },
      { clip: "over", seconds: 4, y: 1380, lines: ["Can you take", "first place?"] },
      { clip: "models", seconds: 3, zoom: [1, 1.05], y: 1500, lines: ["24 car models", "to unlock"] },
      { seconds: 3, lines: ["Race yours free", "on Google Play"] },
    ],
  },
  growth: {
    bar: 20,
    clips: {
      start: { save: "early.json", setup: map, seconds: 3.5 },
      now: { setup: flow, seconds: 4 },
      line: { setup: tour, seconds: 4 },
      money: { setup: panel(TILE.economy), still: true },
    },
    scenes: [
      { clip: "start", seconds: 3.5, zoom: [1, 1.08], lines: ["I started with", "1.5 cars a minute"] },
      { clip: "now", seconds: 4, zoom: [1, 1.1], lines: ["Now my city makes", "236 a minute"] },
      { clip: "line", seconds: 4, lines: ["Robots, trucks,", "one huge factory"] },
      { clip: "money", seconds: 3.5, zoom: [1, 1.06], y: 1500, lines: ["$1.5M profit", "every minute"] },
      { seconds: 3.5, lines: ["How big can yours", "get? Free to play"] },
    ],
  },
  winter: {
    bar: 32,
    clips: {
      summer: { setup: scenery, act: glide, seconds: 4 },
      snow: { date: WINTER_DAY, setup: scenery, act: glide, seconds: 4 },
      night: { date: WINTER_NIGHT, setup: scenery, act: glide, seconds: 4.5 },
    },
    scenes: [
      { clip: "summer", seconds: 3.5, y: 300, lines: ["This is my", "car city"] },
      { clip: "snow", seconds: 4, y: 300, lines: ["Then December", "came"] },
      { clip: "night", seconds: 4.5, y: 300, zoom: [1, 1.12], lines: ["And at night", "it lights up"] },
      { seconds: 3, lines: ["Build yours free", "on Google Play"] },
    ],
  },
  offline: {
    bar: 40,
    clips: {
      back: {
        away: 8,
        setup: async (page) => {
          await dialog(page).waitFor();
          await page.waitForTimeout(500);
        },
        act: async (page) => {
          await page.waitForTimeout(3500);
          // down to the profit and the button, as a player would
          await dialog(page).evaluate((d) => {
            const box = [d, ...d.querySelectorAll("*")].find((e) => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY));
            box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
          });
          await page.waitForTimeout(3500);
          await dialog(page).getByRole("button", { name: /collect/i }).first().click();
          await page.waitForTimeout(2000);
          await page.getByRole("button", { name: /^\s*upgrade/i }).filter({ visible: true }).last().click();
          await page.waitForTimeout(1500);
          for (let i = 0; i < 7; i++) {
            await page.getByRole("button", { name: /upgrade\s*\$/i }).filter({ visible: true }).first().click();
            await page.waitForTimeout(600);
          }
        },
        seconds: 15,
      },
    },
    scenes: [
      { clip: "back", from: 0, seconds: 3.5, y: 1500, lines: ["I closed the game", "for 8 hours"] },
      { clip: "back", from: 3.5, seconds: 3, y: 1200, lines: ["My factory never", "stopped"] },
      { clip: "back", from: 6.5, seconds: 3, y: 1240, lines: ["One tap and it's", "all mine"] },
      { clip: "back", from: 9.5, seconds: 5, y: 330, lines: ["Then I upgraded", "everything"] },
      { seconds: 3, lines: ["Earn while you", "sleep. Free"] },
    ],
  },
  rival: {
    bar: 48,
    clips: {
      story: {
        setup: rivalCard,
        act: async (page) => {
          for (let i = 0; i < 3; i++) {
            await page.waitForTimeout(3000);
            await page.getByRole("button", { name: "Claim reward" }).click();
          }
        },
        seconds: 12,
      },
      line: { setup: tour, seconds: 3.5 },
    },
    scenes: [
      { clip: "story", from: 0, seconds: 3, y: 330, zoom: [1, 1.04], lines: ["This CEO laughed", "at my factory"] },
      { clip: "line", seconds: 3.5, lines: ["So I kept", "building"] },
      { clip: "story", from: 3.6, seconds: 2.6, y: 330, zoom: [1.01, 1.04], lines: ["He started to", "notice"] },
      { clip: "story", from: 6.7, seconds: 2.6, y: 330, zoom: [1.01, 1.04], lines: ["Then he got", "worried"] },
      { clip: "story", from: 10.3, seconds: 2.6, y: 330, zoom: [1.01, 1.04], lines: ["Now he sends", "spies"] },
      { seconds: 3, lines: ["Can you beat", "Kaiser? Free"] },
    ],
  },
  research: {
    bar: 56,
    clips: {
      lab: {
        save: "early.json",
        state: (s) => Object.assign(s, { rp: 420 }),
        setup: panel(TILE.research),
        act: async (page) => {
          await page.waitForTimeout(3800);
          // Smart Conveyors, the one on screen that the lab can pay for
          await page.getByRole("button", { name: "150 RP" }).first().click();
          await page.waitForTimeout(2500);
        },
        seconds: 8,
      },
      tree: {
        setup: panel(TILE.research),
        act: async (page) => {
          await page.waitForTimeout(1200);
          await page.evaluate(() => {
            const box = [...document.querySelectorAll("*")].find((e) => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.innerText.includes("Research Lab"));
            box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
          });
        },
        seconds: 5,
      },
      line: { setup: tour, seconds: 3.5 },
    },
    scenes: [
      { clip: "lab", from: 0, seconds: 3.5, y: 1700, lines: ["Every car I build", "earns research"] },
      { clip: "lab", from: 3.8, seconds: 4, y: 1700, lines: ["Smart Conveyors:", "+40% delivery rate"] },
      { clip: "tree", from: 0.5, seconds: 4, y: 330, lines: ["From engines", "to electric cars"] },
      { clip: "line", seconds: 3.5, lines: ["And my factory", "gets faster"] },
      { seconds: 3, lines: ["Research yours", "free on Google Play"] },
    ],
  },
};

async function record(page, dir, seconds) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ data, at: metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: 1080, maxHeight: 1920 });
  await page.waitForTimeout(seconds * 1000 + 500);
  await cdp.send("Page.stopScreencast");
  mkdirSync(dir, { recursive: true });
  const t0 = frames[0]?.at ?? 0;
  frames.forEach((f, i) => writeFileSync(join(dir, i + ".jpg"), Buffer.from(f.data, "base64")));
  writeFileSync(join(dir, "times.json"), JSON.stringify(frames.map((f) => f.at - t0)));
  console.log("video: " + frames.length + " frames");
}

/** The game's own music (src/lib/music.ts), as a script the composing page can run. */
async function musicScript() {
  const out = await build({
    stdin: { contents: `export * from "./src/lib/music"; export * from "./src/lib/music-score";`, resolveDir: ROOT, loader: "ts" },
    bundle: true,
    write: false,
    format: "iife",
    globalName: "Game",
    tsconfig: join(ROOT, "tsconfig.json"),
  });
  return out.outputFiles[0].text;
}

async function video(key) {
  const { clips, scenes, bar } = VIDEOS[key];
  const dir = join(WORK, "video", key);
  mkdirSync(dir, { recursive: true });
  const size = { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 };
  if (!process.env.COMPOSE_ONLY) {
    for (const [name, clip] of Object.entries(clips)) {
      // a clip's `state` changes the company before the game loads it
      const { ctx, page } = await open("en", clip.away ?? 0, size, (s) => (clip.state ? clip.state(running(s)) : running(s)), clip.save, clip);
      await clip.setup(page);
      if (clip.still) await page.screenshot({ path: join(dir, name + ".png") });
      else await Promise.all([record(page, join(dir, name), clip.seconds), clip.act?.(page)]);
      await ctx.close();
    }
  }
  if (process.env.CAPTURE_ONLY) return;
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await ctx.route("https://video.test/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (!path) return route.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><style>${fontFace}body{margin:0}</style><canvas width="1080" height="1920"></canvas>` });
    const file = path === "logo.webp" ? join(ROOT, "public", "logo.webp") : join(dir, normalize(path));
    return route.fulfill({ contentType: TYPES[extname(file)], body: readFileSync(file) });
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("page error: " + e.message));
  await page.goto("https://video.test/");
  await page.addScriptTag({ content: await musicScript() });
  const stills = Object.keys(clips).filter((n) => clips[n].still);
  const moving = Object.keys(clips).filter((n) => !clips[n].still);
  const base64 = await page.evaluate(async ({ scenes, stills, moving, bar, bitrate }) => {
    await Promise.all([900, 800].map((w) => document.fonts.load(w + " 100px \"Barlow Store\"")));
    const canvas = document.querySelector("canvas");
    const g = canvas.getContext("2d");
    const bitmap = async (url) => createImageBitmap(await (await fetch(url)).blob());
    const logo = await bitmap("logo.webp");
    const pictures = {};
    for (const name of stills) pictures[name] = await bitmap(name + ".png");
    const clips = {};
    for (const name of moving) {
      const times = await (await fetch(name + "/times.json")).json();
      const blobs = await Promise.all(times.map(async (_, i) => (await fetch(name + "/" + i + ".jpg")).blob()));
      clips[name] = { times, blobs };
    }
    const total = scenes.reduce((n, s) => n + s.seconds, 0);
    // the game's music, rendered ahead, brought to a peak of -3 dB and faded out at the end
    const rate = 48_000;
    const offline = new OfflineAudioContext(2, Math.ceil(rate * (total + 0.5)), rate);
    const { buildGraph, playBar, barNotes, BAR_SECONDS } = window.Game;
    const graph = buildGraph(offline, offline.destination);
    graph.out.gain.value = 1;
    for (let i = 0; i * BAR_SECONDS < total; i++) playBar(offline, graph, barNotes(7, bar + i), i * BAR_SECONDS);
    const song = await offline.startRendering();
    let peak = 0;
    for (let c = 0; c < 2; c++) for (const v of song.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
    for (let c = 0; c < 2; c++) {
      const d = song.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= (0.7 / peak) * Math.min(1, Math.max(0, (total - i / rate) / 1.2));
    }
    // a hit on the first frame, to stop the thumb that is scrolling
    for (let c = 0; c < 2; c++) {
      const d = song.getChannelData(c);
      for (let i = 0; i < rate * 0.6; i++) {
        const s = i / rate;
        const thump = Math.sin(2 * Math.PI * (150 - 100 * s) * s) * Math.exp(-6 * s);
        const snap = (Math.random() * 2 - 1) * Math.exp(-18 * s);
        d[i] = Math.max(-1, Math.min(1, d[i] + 0.65 * thump + 0.3 * snap));
      }
    }
    const sound = new AudioContext({ sampleRate: rate });
    const track = sound.createMediaStreamDestination();
    const player = sound.createBufferSource();
    player.buffer = song;
    player.connect(track);
    const type = "video/mp4;codecs=avc1.640028,mp4a.40.2";
    if (!MediaRecorder.isTypeSupported(type)) throw new Error("no MP4 recording in this browser");
    const stream = canvas.captureStream(30);
    stream.addTrack(track.stream.getAudioTracks()[0]);
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate, audioBitsPerSecond: 160_000 });
    const parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const title = (lines, y, k, slam = 0) => {
      g.save();
      g.textAlign = "center";
      let px = 124;
      const font = () => (g.font = "italic 900 " + px + "px \"Barlow Store\"");
      font();
      while (lines.some((l) => g.measureText(l.toUpperCase()).width > 960)) {
        px -= 4;
        font();
      }
      const pop = (0.85 + 0.15 * Math.min(1, k * 5)) * (1 + 0.28 * slam);
      g.translate(540, y);
      g.scale(pop, pop);
      lines.forEach((line, i) => {
        const text = line.toUpperCase();
        g.lineJoin = "round";
        g.lineWidth = 26;
        g.strokeStyle = "#0a0e1e";
        g.strokeText(text, 0, i * 126);
        g.fillStyle = i ? "#ffc828" : "#fff";
        g.fillText(text, 0, i * 126);
      });
      g.restore();
    };
    // each clip frame is decoded just before it is drawn (all of them at once would not fit in memory)
    let shown = null;
    let key = "";
    const draw = async (t) => {
      let start = 0;
      let scene = scenes[0];
      for (const s of scenes) {
        scene = s;
        if (t < start + s.seconds) break;
        start += s.seconds;
      }
      const local = t - start;
      const k = local / scene.seconds;
      // the first scene starts close up and snaps out
      const punch = start === 0 ? Math.max(0, 1 - local / 0.45) ** 3 : 0;
      const zoomed = (img, zoom) => {
        const w = 1080 * zoom * (1 + 0.35 * punch);
        const h = (img.height / img.width) * w;
        // the focus point stays where it is on screen as the picture grows, and no edge comes in
        const [fx, fy] = scene.focus ?? [0.5, 0.5];
        g.drawImage(img, (1080 - w) * fx, (1920 - h) * fy, w, h);
      };
      if (!scene.clip) {
        const bg = g.createRadialGradient(540, 700, 60, 540, 700, 1300);
        bg.addColorStop(0, "#2f6fd6");
        bg.addColorStop(0.45, "#164696");
        bg.addColorStop(1, "#0a0e1e");
        g.fillStyle = bg;
        g.fillRect(0, 0, 1080, 1920);
        const w = 760 * (0.9 + 0.1 * Math.min(1, k * 4));
        const h = (logo.height / logo.width) * w;
        g.drawImage(logo, (1080 - w) / 2, 300, w, h);
        title(scene.lines, 1340, k);
        return;
      }
      const [a, b] = scene.zoom ?? [1, 1];
      if (pictures[scene.clip]) zoomed(pictures[scene.clip], a + (b - a) * k);
      else {
        const clip = clips[scene.clip];
        const at = (scene.from ?? 0) + local;
        let i = 0;
        while (i + 1 < clip.times.length && clip.times[i + 1] <= at) i++;
        if (key !== scene.clip + i) {
          key = scene.clip + i;
          shown = await createImageBitmap(clip.blobs[i]);
        }
        zoomed(shown, a + (b - a) * k);
      }
      title(scene.lines, scene.y ?? 1240, k, punch);
    };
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
    const blob = new Blob(parts, { type: "video/mp4" });
    return await new Promise((r) => {
      const reader = new FileReader();
      reader.onload = () => r(reader.result.split(",")[1]);
      reader.readAsDataURL(blob);
    });
  }, { scenes, stills, moving, bar, bitrate: Number(process.env.VIDEO_BPS) || 9_000_000 });
  writeFileSync(join(WORK, "video", `idle-car-empire-${key}.mp4`), Buffer.from(base64, "base64"));
  console.log(`video: idle-car-empire-${key}.mp4 written`);
  await ctx.close();
}

const langs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TEXT);
mkdirSync(WORK, { recursive: true });
for (const lang of langs) {
  if (lang === "video") {
    const names = langs.slice(langs.indexOf("video") + 1);
    for (const name of names.length ? names : Object.keys(VIDEOS)) await video(name);
    break;
  }
  if (lang === "feature") {
    await feature();
    continue;
  }
  if (!process.env.COMPOSE_ONLY) await capture(lang);
  if (!process.env.CAPTURE_ONLY) await compose(lang);
}
await browser.close();
server.close();
writeFileSync(join(WORK, "done.txt"), new Date().toISOString());
