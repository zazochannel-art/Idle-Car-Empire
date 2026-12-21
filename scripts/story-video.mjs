// A narrated cartoon story for TikTok and Shorts: "you" want a car, fail to get one, and end up making
// the game. The pictures are drawn here on a canvas, the game appears as frames that
// scripts/store-screens.mjs filmed (run its "video winter tour growth race offline" first), the voice is
// the Supertonic model (see TTS below) and the music is the game's own.
//   node scripts/story-video.mjs            writes e2e-results/story/idle-car-empire-story-ru.mp4
//   STORY_LANG=en node scripts/story-video.mjs      the English one, -en.mp4
//   STORY=sleep|rival node scripts/story-video.mjs  the other stories, idle-car-empire-story-<name>-<lang>.mp4
//   STORY=punch|duel|odd|truth|gone|bet|myth|clash|marathon ...    quizzes in loud stripes of color (scripts/story-punch.js)
//   STILLS=1 node scripts/story-video.mjs   only e2e-results/story/stills-ru.png, one picture per scene
//   STILLS=1.5,4,9 ...                      the same, at these seconds
// CHROMIUM_PATH: a Chrome or Edge on this machine.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { SONG_NAMES, songBrief, songScenes, singSong } from "./story-song.mjs";

const ROOT = join(import.meta.dirname, "..");
const WORK = join(ROOT, "e2e-results", "story");
const CLIPS = join(ROOT, "e2e-results", "store-screens", "video");
// (not LANG: the shell already sets that)
const STORY_LANG = process.env.STORY_LANG === "en" ? "en" : "ru";
/** junk (the first story), sleep (the factory that works at night), rival (the CEO who laughed), invite (come and play), funny (one more upgrade), date (her or the factory), city (the 3D island that grows), viral (no voice, real footage, "I started with nothing"). */
const STORY = process.env.STORY || "junk";
const TAG = STORY === "junk" ? "" : STORY + "-";
/** M1 to M5 and F1 to F5 are the model's voices. */
const VOICE = process.env.VOICE || (SONG_NAMES.includes(STORY) ? "F1" : "M1");
/** Supertonic 3 (huggingface.co/Supertone/supertonic-3, OpenRAIL-M: say that the voice is AI) in
 *  model/, and in runtime/ its nodejs/helper.js (github.com/supertone-inc/supertonic) next to
 *  onnxruntime-node. Not committed. */
const TTS = join(ROOT, "e2e-results", "tts");

/** The words drawn inside the pictures. */
const WORDS = {
  ru: { dealer: "АВТОСАЛОН", canteen: "СТОЛОВАЯ", menu: ["Борщ ........ 3$", "Котлета ..... 4$", "Компот ...... 1$"], total: "ИТОГО: 8$", hours: "8 ЧАСОВ", haha: "ХА-ХА-ХА!", garage: "ГАРАЖ ДЕДА", stool: "ТАБУРЕТКА", wheels: "КОЛЁСА", motor: "МОТОР", metre: "м", bang: "БАХ!", download: "СКАЧАТЬ", splash: "ПЛЮХ!", level: "УРОВЕНЬ", locale: "ru-RU", mark: "Idle Car Empire · Google Play" },
  en: { dealer: "CAR DEALER", canteen: "CANTEEN", menu: ["Soup ........ $3", "Burger ...... $4", "Juice ....... $1"], total: "TOTAL: $8", hours: "8 HOURS", haha: "HA-HA-HA!", garage: "GRANDPA'S GARAGE", stool: "STOOL", wheels: "WHEELS", motor: "MOTOR", metre: "m", bang: "BOOM!", download: "DOWNLOAD", splash: "SPLASH!", level: "LEVEL", locale: "en-US", mark: "Idle Car Empire · Google Play" },
};

/** `big` is a headline shown instead of the caption, `full` fills the screen with the clip.
 *  `say` is what the voice reads and the caption shows; `voice` replaces it where the voice would
 *  mispronounce. `clip` is filmed gameplay shown on a phone, from `from` seconds. */
const STORIES = {};
STORIES.junk = [
  // the hook: the crash, then what came out of it, both with a headline that reads with the sound off
  { art: "crash", big: ["ИЗ ЭТОГО", "ХЛАМА…"], bigEn: ["FROM THIS", "JUNK…"], say: "Из этого хлама", en: "From this pile of junk", sfx: "boom", min: 1.4 },
  { clip: "growth/now", full: true, big: ["…ВЫРОС", "АВТОЗАВОД?!"], bigEn: ["…CAME A", "CAR FACTORY?!"], say: "вырос целый автозавод?!", en: "came a whole car factory?!", sfx: "boom", min: 1.8 },
  { art: "showroom", say: "Всё началось с того, что новая машина стоит как квартира.", en: "It all started when a new car cost as much as a house." },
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
  { clip: "winter/summer", emoji: "🌆", say: "Потом появляются дороги, цеха и грузовики.", en: "Then come the roads, the plants and the trucks." },
  { clip: "tour/tour", emoji: "🏭", from: 5, say: "Конвейер, который выпускает машину за машиной.", en: "An assembly line that rolls out car after car." },
  { clip: "race/follow", emoji: "🏁", from: 8, say: "Гонки, чтобы проверить, чья быстрее.", en: "Races to see whose car is faster." },
  { clip: "offline/back", emoji: "💰", from: 4.6, say: "И завод, который зарабатывает, пока ты спишь.", en: "And a factory that earns money while you sleep." },
  { art: "bike", say: "Настоящей машины у тебя всё ещё нет.", en: "You still don't have a real car." },
  { art: "logo", say: "Зато ты создал игру Idle Car Empire!", en: "But you made a game: Idle Car Empire!", voice: "Зато ты создал игру Айдл Кар Эмпайр!", sfx: "fanfare", tail: 0.4 },
  { art: "play", say: "Бесплатно в Google Play.", en: "Free on Google Play.", voice: "Бесплатно в Гугл Плей.", tail: 1.6 },
];

// the factory that works while you sleep
STORIES.sleep = [
  { art: "night", big: ["8 ЧАСОВ", "СНА…"], bigEn: ["8 HOURS", "OF SLEEP…"], say: "Восемь часов сна", en: "Eight hours of sleep", sfx: "boom", min: 1.4 },
  { clip: "offline/back", from: 4.6, full: true, big: ["…И $617 МЛН", "НА СЧЁТУ?!"], bigEn: ["…AND $617M", "IN THE BANK?!"], say: "и шестьсот семнадцать миллионов на счёте?!", en: "and six hundred seventeen million in the bank?!", sfx: "coins", min: 1.9 },
  { art: "night", say: "Вечером ты закрываешь игру и ложишься спать.", en: "In the evening you close the game and go to bed." },
  { art: "clock", say: "Часы тикают, а тебе снятся сны.", en: "The clock ticks while you dream." },
  { clip: "tour/tour", emoji: "🏭", from: 5, say: "А завод в это время не спит.", en: "Meanwhile, your factory never sleeps." },
  { clip: "winter/night", emoji: "🌙", say: "Конвейер гудит, грузовики едут, машины продаются.", en: "The line hums, the trucks roll, the cars sell." },
  { art: "morning", label: "$617M", say: "Утром ты берёшь телефон…", en: "In the morning you pick up your phone…" },
  { clip: "offline/back", emoji: "💰", from: 4.6, say: "и видишь шестьсот семнадцать миллионов долларов.", en: "and see six hundred seventeen million dollars.", sfx: "coins" },
  { art: "zeros", say: "Ты пересчитываешь нули три раза.", en: "You count the zeros three times." },
  { art: "dream", say: "Лучшая работа на свете: спишь, а деньги идут.", en: "The best job ever: you sleep and the money keeps coming.", sfx: "ding" },
  { art: "logo", say: "Это Idle Car Empire, завод, который работает без тебя!", en: "This is Idle Car Empire, the factory that works without you!", voice: "Это Айдл Кар Эмпайр, завод, который работает без тебя!", sfx: "fanfare", tail: 0.4 },
  { art: "play", say: "Бесплатно в Google Play.", en: "Free on Google Play.", voice: "Бесплатно в Гугл Плей.", tail: 1.6 },
];

// "one more upgrade and then bed"
STORIES.funny = [
  { art: "phonebed", big: ["«ЕЩЁ ОДИН", "АПГРЕЙД…»"], bigEn: ["“ONE MORE", "UPGRADE…”"], say: "Ещё один апгрейд, и спать.", en: "One more upgrade, then I sleep.", sfx: "ding", min: 1.8 },
  { clip: "research/lab", emoji: "🔬", from: 2, say: "Апгрейд куплен. Ладно, ещё один.", en: "Upgrade bought. Okay, just one more.", sfx: "coins" },
  { art: "clock", label: "3:00", say: "Три часа ночи.", en: "It's three in the morning." },
  { clip: "tour/tour", emoji: "👀", from: 5, say: "Но конвейер сам себя не проверит!", en: "But the assembly line won't watch itself!" },
  { art: "mom", say: "Мама кричит: ты ещё не спишь?!", en: "Mom yells: are you still awake?!", sfx: "boom" },
  { art: "phonebed", say: "Мам, у меня производство!", en: "Mom, I have a factory to run!" },
  { art: "slipper", say: "И тут прилетает тапок.", en: "And then comes the slipper.", sfx: "crash", min: 2 },
  { art: "desk", say: "Утром начальник спрашивает: почему ты спишь на работе?", en: "Next morning your boss asks: why are you sleeping at work?" },
  { art: "desk", awake: true, emoji: "😎", say: "А ты ему: у меня ночная смена на моём заводе!", en: "And you say: I work night shifts at my own factory!", sfx: "fanfare" },
  { art: "logo", say: "Idle Car Empire. Осторожно, затягивает!", en: "Idle Car Empire. Warning: very addictive!", voice: "Айдл Кар Эмпайр. Осторожно, затягивает!", tail: 0.3 },
  { art: "play", say: "Бесплатно в Google Play. Тапок в комплект не входит.", en: "Free on Google Play. Slipper not included.", voice: "Бесплатно в Гугл Плей. Тапок в комплект не входит.", tail: 1.6 },
];

// from a garage to an empire, as a 3D miniature (scripts/story-world.js); the game's own pictures
// come in before the end, so nobody takes the miniature for the game
STORIES.city = [
  { world: 5, built: true, swoop: true, night: [0.75, 0.75], big: ["ОТ $0 ДО", "$1 000 000 000"], bigEn: ["FROM $0 TO", "$1,000,000,000"], say: "От нуля до миллиарда!", en: "From zero to a billion!", sfx: "boom", min: 2 },
  { world: 1, cut: true, money: [0, 250], level: [1, 3], say: "Всё начинается с маленького гаража.", en: "It all starts in a tiny garage.", sfx: "pops", min: 2.2 },
  { world: 2, money: [250, 12_000], level: [3, 12], say: "Первый конвейер. Первые деньги.", en: "First assembly line. First money.", sfx: "coins", min: 2.2 },
  { world: 3, money: [12_000, 480_000], level: [12, 27], say: "Цех! Ещё цех! И ещё один!", en: "A plant! Another! And another!", sfx: "pops", min: 2.6 },
  { world: 4, money: [480_000, 25_000_000], level: [27, 58], say: "Грузовики, порт и корабли по всему миру.", en: "Trucks, a port, ships around the world.", sfx: "coins", min: 2.8 },
  { world: 5, night: [0, 1], money: [25_000_000, 1_000_000_000], level: [58, 99], say: "Ночь. А твоя империя не спит. Миллиард!", en: "Night falls. Your empire never sleeps. A billion!", sfx: "fanfare", min: 3.4 },
  { clip: "tour/tour", full: true, from: 5, say: "А вот так ты строишь это в игре.", en: "And this is how you build it in the game." },
  { world: 6, night: [1, 1], end: true, say: "Idle Car Empire. Бесплатно в Google Play.", en: "Idle Car Empire. Free on Google Play.", voice: "Айдл Кар Эмпайр. Бесплатно в Гугл Плей.", sfx: "fanfare", tail: 1.8 },
].map((s) => ({ look: "world", ...s }));

// "I started with nothing…": a retention-first Short made only of the game's own filmed footage, no
// voice: big captions, quick cuts on the music's beat, a riser into the reveal, and an ending that
// cuts back into the opening. English only: STORY=viral STORY_LANG=en. `beats` is the length in beats
// of the game's music (84 bpm); `keep` leaves a caption standing across cuts; `clean` draws no shading
// over the footage.
const BEAT = 60 / 84;
STORIES.viral = [
  { clip: "offline/back", from: 3.9, beats: 3, loop: true, big: ["I THOUGHT THIS", "WOULD BE EASY…"], sfx: ["boom", "coins"] },
  { clip: "growth/start", from: 0.3, beats: 2, big: ["JUST ONE LITTLE", "FACTORY…"], sfx: "pop" },
  { clip: "rival/story", from: 0.7, beats: 2, big: ["JUST ONE LITTLE", "FACTORY…"], keep: true, sfx: "pop" },
  { clip: "research/lab", from: 2.2, beats: 1.5, big: ["WHY IS THIS GETTING", "SO ADDICTIVE?!"], sfx: ["boom", "pop"] },
  { clip: "tour/tour", from: 5.2, beats: 1, big: ["WHY IS THIS GETTING", "SO ADDICTIVE?!"], keep: true, sfx: "pop" },
  { clip: "growth/now", from: 0.6, beats: 1, big: ["WHY IS THIS GETTING", "SO ADDICTIVE?!"], keep: true, sfx: "pop" },
  { clip: "research/line", from: 1.2, beats: 1.5, big: ["WHY IS THIS GETTING", "SO ADDICTIVE?!"], keep: true, sfx: ["pop", "riser"] },
  { clip: "winter/summer", from: 0.4, beats: 1, big: ["WHY IS THIS GETTING", "SO ADDICTIVE?!"], keep: true, sfx: "pop" },
  { clip: "short/map", from: 0.8, beats: 1.5, big: ["WAIT… I BUILT", "ALL THIS?!"], sfx: ["boom", "fanfare"] },
  { clip: "race/follow", from: 3.6, beats: 1.5, big: ["WAIT… I BUILT", "ALL THIS?!"], keep: true, sfx: "pop" },
  { clip: "winter/night", from: 0.6, beats: 1.5, big: ["WAIT… I BUILT", "ALL THIS?!"], keep: true, sfx: "pop" },
  { clip: "short/race", from: 1.2, beats: 1.5, big: ["WAIT… I BUILT", "ALL THIS?!"], keep: true, sfx: "pop" },
  { clip: "offline/back", from: 9.6, beats: 4.5, big: ["OK… JUST ONE", "MORE UPGRADE."], mark: true, sfx: "pop" },
].map((s) => ({ full: true, clean: true, silent: true, say: "", min: s.beats * BEAT, bigEn: s.big, en: "", ...s }));

// how small we are: from the Earth to the Milky Way in one pull back, and home again (scripts/story-space.js).
// Sizes: Jupiter holds about 1,300 Earths by volume, the Sun 1.3 million; Betelgeuse is put at 640 to
// 880 times the Sun's width, and even the smallest would reach past the Earth's orbit.
const SPACE_WORDS = {
  en: {
    units: { km: "km", mn: "million km", bn: "billion km", ly: "light-years", mnly: "million light-years", locale: "en-US" },
    names: { earth: "Earth", jupiter: "Jupiter", sun: "the Sun", you: "you" },
    steps: [
      ["YOU ARE HERE", "", "You are here. Now watch how small you really are."],
      ["JUPITER", "1,300 Earths", "This is Jupiter. As big as one thousand three hundred Earths."],
      ["THE SUN", "1,300,000 Earths", "This is the Sun. One point three million Earths."],
      ["BETELGEUSE", "about 700× wider than the Sun", "And this is Betelgeuse. In place of our Sun, it would swallow the Earth.", "And this is Beetlejuice. In place of our Sun, it would swallow the Earth."],
      ["THE MILKY WAY", "100+ billion stars", "Just one of more than a hundred billion stars in our galaxy."],
      ["STILL WORRIED?", "", "So, are you still worried about Monday?"],
    ],
  },
  ru: {
    units: { km: "км", mn: "млн км", bn: "млрд км", ly: "св. лет", mnly: "млн св. лет", locale: "ru-RU" },
    names: { earth: "Земля", jupiter: "Юпитер", sun: "Солнце", you: "ты" },
    steps: [
      ["ТЫ ЗДЕСЬ", "", "Ты здесь. А теперь смотри, какой ты маленький."],
      ["ЮПИТЕР", "1 300 таких, как Земля", "Это Юпитер. Он как тысяча триста таких планет, как Земля."],
      ["СОЛНЦЕ", "1 300 000 таких, как Земля", "Это Солнце. Миллион триста тысяч таких, как Земля."],
      ["БЕТЕЛЬГЕЙЗЕ", "примерно в 700 раз шире Солнца", "А это Бетельгейзе. На месте Солнца она проглотила бы Землю."],
      ["МЛЕЧНЫЙ ПУТЬ", "больше 100 миллиардов звёзд", "И это лишь одна из сотни с лишним миллиардов звёзд нашей галактики."],
      ["ВСЁ ЕЩЁ ПЕРЕЖИВАЕШЬ?", "", "Ну что, всё ещё переживаешь из-за понедельника?"],
    ],
  },
};
STORIES.space = SPACE_WORDS[STORY_LANG].steps.map(([name, fact, say, voice], step) => ({
  world: { step, words: { name, fact, units: SPACE_WORDS[STORY_LANG].units, ...SPACE_WORDS[STORY_LANG].names } },
  look: "space",
  clean: true,
  quiet: true,
  say,
  en: say,
  voiceEn: voice,
  pace: 1.12,
  min: [2.6, 3.8, 3.6, 5, 4.4, 4.2][step],
  tail: [0, 0.5, 0.6, 0.6, 0.5, 0.5][step],
}));

// a quick general-knowledge quiz with a countdown, nothing to do with the game: a Short that people
// answer in the comments. Each card has its Russian words in `ru`; STORY=quiz STORY_LANG=en|ru.
const HUE = [["#3b2a8c", "#14103a"], ["#0f6b8c", "#0a1a3a"], ["#8c2a6b", "#2a0f3a"]];
const Q = [
  {
    emoji: "🍯", hue: HUE[0], answer: 1,
    en: { q: ["WHICH FOOD", "ALMOST NEVER", "GOES BAD?"], opts: ["MILK", "HONEY", "BREAD"], fact: ["HONEY!", "IT BARELY HOLDS WATER,", "SO IT HARDLY SPOILS"], ask: "Question one. Which food almost never goes bad?", tell: "Honey! It barely holds any water, so it hardly ever spoils." },
    ru: { q: ["КАКАЯ ЕДА", "ПОЧТИ НИКОГДА", "НЕ ПОРТИТСЯ?"], opts: ["МОЛОКО", "МЁД", "ХЛЕБ"], fact: ["МЁД!", "В НЁМ ПОЧТИ НЕТ ВОДЫ,", "ПОЭТОМУ ОН НЕ ПОРТИТСЯ"], ask: "Вопрос первый. Какая еда почти никогда не портится?", tell: "Мёд! В нём почти нет воды, поэтому он почти не портится." },
  },
  {
    emoji: "🐙", hue: HUE[1], answer: 1,
    en: { q: ["HOW MANY HEARTS", "DOES AN OCTOPUS", "HAVE?"], opts: ["ONE", "THREE", "EIGHT"], fact: ["THREE!", "AND ITS BLOOD IS BLUE"], ask: "Question two. How many hearts does an octopus have?", tell: "Three! And its blood is blue." },
    ru: { q: ["СКОЛЬКО СЕРДЕЦ", "У ОСЬМИНОГА?"], opts: ["ОДНО", "ТРИ", "ВОСЕМЬ"], fact: ["ТРИ!", "И КРОВЬ У НЕГО СИНЯЯ"], ask: "Вопрос второй. Сколько сердец у осьминога?", tell: "Три! И кровь у него синяя." },
  },
  {
    emoji: "🪐", hue: HUE[2], answer: 0,
    en: { q: ["WHICH IS LONGER?", "A DAY ON VENUS", "OR A YEAR THERE?"], opts: ["THE DAY", "THE YEAR", "THE SAME"], fact: ["THE DAY!", "243 EARTH DAYS", "VS A 225-DAY YEAR"], ask: "Last one. Which is longer, a day on Venus, or a year on Venus?", tell: "The day! Two hundred forty three Earth days, against a year of two hundred twenty five." },
    ru: { q: ["ЧТО ДЛИННЕЕ?", "СУТКИ НА ВЕНЕРЕ", "ИЛИ ГОД ТАМ?"], opts: ["СУТКИ", "ГОД", "ОДИНАКОВО"], fact: ["СУТКИ!", "243 ЗЕМНЫХ ДНЯ", "ПРОТИВ ГОДА В 225 ДНЕЙ"], ask: "Последний вопрос. Что длиннее: сутки на Венере или год на Венере?", tell: "Сутки! Двести сорок три земных дня против года в двести двадцать пять." },
  },
];
const QUIZ_WORDS = {
  en: { think: "THINK FAST…", sub: "3 QUESTIONS", big: ["CAN YOU GET", "3 OUT OF 3?"], hook: "Quick quiz. Can you get three out of three?", end: ["WHAT'S", "YOUR SCORE?"], button: "COMMENT YOUR SCORE", endSay: "What's your score? Tell me in the comments." },
  ru: { think: "ДУМАЙ БЫСТРЕЕ…", sub: "3 ВОПРОСА", big: ["СМОЖЕШЬ", "3 ИЗ 3?"], hook: "Быстрая викторина. Сможешь ответить на все три?", end: ["КАКОЙ", "У ТЕБЯ СЧЁТ?"], button: "ПИШИ СЧЁТ В КОММЕНТАРИЯХ", endSay: "Какой у тебя счёт? Напиши в комментариях." },
};
const quizScenes = (lang, rounds = Q, w = QUIZ_WORDS[lang], introEmoji = "🧠") => {
  return [
    { mode: "intro", hue: rounds[0].hue, emoji: introEmoji, sub: w.sub, big: w.big, bigEn: w.big, say: w.hook, en: w.hook, sfx: "boom", min: 2.4 },
    ...rounds.flatMap((q, i) => {
      const c = q[lang];
      const base = { round: i + 1 + " / 3", emoji: q.emoji, flag: q.flag, pet: q.pet, q: c.q, opts: c.opts, answer: q.answer, hue: q.hue, think: w.think };
      return [
        { ...base, say: c.ask, en: c.ask, tail: 3, ticks: 3, sfx: "pop" },
        { ...base, mode: "reveal", fact: c.fact, say: c.tell, en: c.tell, tail: i === 2 ? 0.4 : 0.3, sfx: "fanfare" },
      ];
    }),
    { mode: "outro", hue: rounds[2].hue, emoji: "👇", button: w.button, big: w.end, bigEn: w.end, say: w.endSay, en: w.endSay, tail: 0.6, sfx: "ding", loop: true },
  ].map((s) => ({ art: "quiz", clean: true, ...s }));
};
STORIES.quiz = quizScenes(STORY_LANG);

// the same card, with flags to guess
const FLAGS = [
  {
    flag: "jp", hue: HUE[1], answer: 2,
    en: { q: ["WHOSE FLAG", "IS THIS?"], opts: ["BANGLADESH", "PALAU", "JAPAN"], fact: ["JAPAN!", "“NIPPON” MEANS", "“ORIGIN OF THE SUN”"], ask: "Round one. Whose flag is this?", tell: "Japan! Nippon means origin of the sun." },
    ru: { q: ["ЧЕЙ ЭТО", "ФЛАГ?"], opts: ["БАНГЛАДЕШ", "ПАЛАУ", "ЯПОНИЯ"], fact: ["ЯПОНИЯ!", "«НИППОН» ЗНАЧИТ", "«ИСТОК СОЛНЦА»"], ask: "Первый флаг. Чей это флаг?", tell: "Япония! Ниппон значит исток солнца." },
  },
  {
    flag: "nl", hue: HUE[0], answer: 1,
    en: { q: ["WHOSE FLAG", "IS THIS?"], opts: ["LUXEMBOURG", "NETHERLANDS", "RUSSIA"], fact: ["NETHERLANDS!", "LUXEMBOURG'S IS ALMOST", "THE SAME, LIGHTER BLUE"], ask: "Round two. Whose flag is this?", tell: "The Netherlands! Luxembourg's flag is almost the same, just with a lighter blue." },
    ru: { q: ["ЧЕЙ ЭТО", "ФЛАГ?"], opts: ["ЛЮКСЕМБУРГ", "НИДЕРЛАНДЫ", "РОССИЯ"], fact: ["НИДЕРЛАНДЫ!", "У ЛЮКСЕМБУРГА ПОЧТИ ТАКОЙ,", "НО СИНИЙ СВЕТЛЕЕ"], ask: "Второй флаг. Чей это флаг?", tell: "Нидерланды! У Люксембурга почти такой же флаг, только синий светлее." },
  },
  {
    flag: "it", hue: HUE[2], answer: 0,
    en: { q: ["LAST FLAG.", "WHOSE IS IT?"], opts: ["ITALY", "IRELAND", "IVORY COAST"], fact: ["ITALY!", "IRELAND HAS ORANGE,", "IVORY COAST IS MIRRORED"], ask: "Last one. Whose flag is this?", tell: "Italy! Ireland has orange instead of red, and the Ivory Coast flag is the mirror image." },
    ru: { q: ["ПОСЛЕДНИЙ.", "ЧЕЙ ФЛАГ?"], opts: ["ИТАЛИЯ", "ИРЛАНДИЯ", "КОТ-Д'ИВУАР"], fact: ["ИТАЛИЯ!", "У ИРЛАНДИИ ОРАНЖЕВЫЙ,", "У КОТ-Д'ИВУАРА ЗЕРКАЛЬНЫЙ"], ask: "Последний флаг. Чей это флаг?", tell: "Италия! У Ирландии вместо красного оранжевый, а флаг Кот-д'Ивуара зеркальный." },
  },
];
const FLAG_WORDS = {
  en: { ...QUIZ_WORDS.en, sub: "3 FLAGS", big: ["GUESS THE", "FLAG!"], hook: "Guess the flag. Can you get all three?" },
  ru: { ...QUIZ_WORDS.ru, sub: "3 ФЛАГА", big: ["УГАДАЙ", "ФЛАГ!"], hook: "Угадай флаг. Сможешь все три?" },
};
STORIES.flags = quizScenes(STORY_LANG, FLAGS, FLAG_WORDS[STORY_LANG], "🌍");

// two harder rounds: the world (STORY=hard) and nature (STORY=wild)
const HOT = [["#a3341f", "#2b0a12"], ["#8a5a12", "#24110a"], ["#5b2aa8", "#160a33"]];
const JUNGLE = [["#0b6f8f", "#04182c"], ["#2f7d3a", "#08200f"], ["#a86a1c", "#2c1407"]];
const HARD = [
  {
    emoji: "🕐", hue: HOT[0], answer: 2,
    en: { q: ["WHICH COUNTRY HAS", "THE MOST", "TIME ZONES?"], opts: ["RUSSIA", "USA", "FRANCE"], fact: ["FRANCE: 12!", "ITS TERRITORIES SPAN", "THE GLOBE. RUSSIA HAS 11"], ask: "Question one. Which country has the most time zones?", tell: "France! Twelve, thanks to its territories around the world. Russia has eleven." },
    ru: { q: ["У КАКОЙ СТРАНЫ", "БОЛЬШЕ ВСЕГО", "ЧАСОВЫХ ПОЯСОВ?"], opts: ["РОССИЯ", "США", "ФРАНЦИЯ"], fact: ["ФРАНЦИЯ: 12!", "ЕЁ ТЕРРИТОРИИ ПО ВСЕМУ", "МИРУ. У РОССИИ 11"], ask: "Вопрос первый. У какой страны больше всего часовых поясов?", tell: "Франция! Двенадцать: её территории по всему миру. У России одиннадцать." },
  },
  {
    emoji: "⏳", hue: HOT[1], answer: 0,
    en: { q: ["WHICH OF THESE", "IS THE OLDEST?"], opts: ["OXFORD UNIVERSITY", "MACHU PICCHU", "THE AZTEC CAPITAL"], fact: ["OXFORD!", "TEACHING SINCE 1096,", "200+ YEARS EARLIER"], ask: "Question two. Which of these is the oldest?", tell: "Oxford! They were teaching there more than two hundred years before the Aztec capital." },
    ru: { q: ["ЧТО ИЗ ЭТОГО", "САМОЕ СТАРОЕ?"], opts: ["ОКСФОРД", "МАЧУ-ПИКЧУ", "СТОЛИЦА АЦТЕКОВ"], fact: ["ОКСФОРД!", "ТАМ УЧАТ С 1096 ГОДА,", "НА 200+ ЛЕТ РАНЬШЕ"], ask: "Вопрос второй. Что из этого самое старое?", tell: "Оксфорд! Он на двести с лишним лет старше столицы ацтеков." },
  },
  {
    emoji: "🌍", hue: HOT[2], answer: 1,
    en: { q: ["WHICH PLANET IS", "CLOSEST TO EARTH", "ON AVERAGE?"], opts: ["VENUS", "MERCURY", "MARS"], fact: ["MERCURY!", "VENUS COMES CLOSER, BUT", "SPENDS LONG FAR AWAY"], ask: "Last one. Which planet is closest to Earth, on average?", tell: "Mercury! Venus comes closer, but then it spends a long time far away." },
    ru: { q: ["КАКАЯ ПЛАНЕТА", "В СРЕДНЕМ БЛИЖЕ", "ВСЕГО К ЗЕМЛЕ?"], opts: ["ВЕНЕРА", "МЕРКУРИЙ", "МАРС"], fact: ["МЕРКУРИЙ!", "ВЕНЕРА ПОДХОДИТ БЛИЖЕ,", "НО ДОЛГО БЫВАЕТ ДАЛЕКО"], ask: "Последний вопрос. Какая планета в среднем ближе всего к Земле?", tell: "Меркурий! Венера подходит ближе, но потом долго остаётся далеко." },
  },
];
const WILD = [
  {
    emoji: "🦈", hue: JUNGLE[0], answer: 0,
    en: { q: ["HOW MANY BONES", "DOES A SHARK", "HAVE?"], opts: ["ZERO", "ABOUT 200", "ABOUT 1,000"], fact: ["ZERO!", "ITS SKELETON IS CARTILAGE,", "LIKE YOUR EARS"], ask: "Question one. How many bones does a shark have?", tell: "Zero! Its whole skeleton is cartilage, like your ears." },
    ru: { q: ["СКОЛЬКО КОСТЕЙ", "У АКУЛЫ?"], opts: ["НИ ОДНОЙ", "ОКОЛО 200", "ОКОЛО 1000"], fact: ["НИ ОДНОЙ!", "СКЕЛЕТ ИЗ ХРЯЩА,", "КАК ТВОИ УШИ"], ask: "Вопрос первый. Сколько костей у акулы?", tell: "Ни одной! Весь скелет из хряща, как твои уши." },
  },
  {
    emoji: "🧊", hue: JUNGLE[1], answer: 1,
    en: { q: ["WHICH ANIMAL", "POOPS CUBES?"], opts: ["KOALA", "WOMBAT", "PLATYPUS"], fact: ["THE WOMBAT!", "REAL LITTLE CUBES,", "UP TO 100 A DAY"], ask: "Question two. Which animal poops cubes?", tell: "The wombat! Real little cubes, up to a hundred a day." },
    ru: { q: ["КТО КАКАЕТ", "КУБИКАМИ?"], opts: ["КОАЛА", "ВОМБАТ", "УТКОНОС"], fact: ["ВОМБАТ!", "НАСТОЯЩИЕ КУБИКИ,", "ДО 100 В ДЕНЬ"], ask: "Вопрос второй. Какое животное какает кубиками?", tell: "Вомбат! Настоящие кубики, до ста штук в день." },
  },
  {
    emoji: "🏜️", hue: JUNGLE[2], answer: 2,
    en: { q: ["WHAT IS THE", "LARGEST DESERT", "ON EARTH?"], opts: ["SAHARA", "GOBI", "ANTARCTICA"], fact: ["ANTARCTICA!", "A DESERT MEANS ALMOST", "NO RAIN OR SNOW, NOT HEAT"], ask: "Last one. What is the largest desert on Earth?", tell: "Antarctica! A desert is about how little rain or snow falls, not about heat." },
    ru: { q: ["КАКАЯ ПУСТЫНЯ", "САМАЯ БОЛЬШАЯ", "НА ЗЕМЛЕ?"], opts: ["САХАРА", "ГОБИ", "АНТАРКТИДА"], fact: ["АНТАРКТИДА!", "В ПУСТЫНЕ МАЛО ОСАДКОВ,", "А ЖАРА НЕ ОБЯЗАТЕЛЬНА"], ask: "Последний вопрос. Какая пустыня самая большая на Земле?", tell: "Антарктида! В пустыне мало осадков, а жара не обязательна." },
  },
];
const HARD_WORDS = {
  en: { ...QUIZ_WORDS.en, sub: "HARD MODE", big: ["YOU WON'T", "GET ALL 3!"], hook: "Hard mode. I bet you won't get all three." },
  ru: { ...QUIZ_WORDS.ru, sub: "СЛОЖНЫЙ УРОВЕНЬ", big: ["3 ИЗ 3?", "СПОРИМ, НЕТ!"], hook: "Сложный уровень. Спорим, не ответишь на все три?" },
};
const WILD_WORDS = {
  en: { ...QUIZ_WORDS.en, sub: "HARD MODE: NATURE", big: ["ONLY EXPERTS", "GET 3 OUT OF 3"], hook: "Nature quiz, hard mode. Can you get all three?" },
  ru: { ...QUIZ_WORDS.ru, sub: "ПРИРОДА: СЛОЖНО", big: ["3 ИЗ 3?", "ТОЛЬКО ЗНАТОКИ"], hook: "Природа, сложный уровень. Ответишь на все три?" },
};
STORIES.hard = quizScenes(STORY_LANG, HARD, HARD_WORDS[STORY_LANG], "🔥");
STORIES.wild = quizScenes(STORY_LANG, WILD, WILD_WORDS[STORY_LANG], "🤯");

// the quiz as a cartoon: every animal acts out its answer (scripts/story-toon.js)
const TOON = [
  {
    pet: "flamingo", answer: 2,
    en: { q: ["WHY ARE", "FLAMINGOS PINK?"], opts: ["BORN THAT WAY", "THE HOT SUN", "THEIR FOOD"], fact: ["THEIR FOOD!", "BORN GRAY. SHRIMP AND", "ALGAE TURN THEM PINK"], ask: "Question one. Why are flamingos pink?", tell: "Their food! They are born gray, then shrimp and algae turn them pink." },
    ru: { q: ["ПОЧЕМУ", "ФЛАМИНГО РОЗОВЫЕ?"], opts: ["ТАК РОДИЛИСЬ", "ИЗ-ЗА СОЛНЦА", "ИЗ-ЗА ЕДЫ"], fact: ["ИЗ-ЗА ЕДЫ!", "РОЖДАЮТСЯ СЕРЫМИ, РОЗОВЕЮТ", "ОТ РАЧКОВ И ВОДОРОСЛЕЙ"], ask: "Вопрос первый. Почему фламинго розовые?", tell: "Из-за еды! Рождаются серыми, а розовеют от рачков и водорослей." },
  },
  {
    pet: "giraffe", answer: 0,
    en: { q: ["HOW MANY BONES IN", "A GIRAFFE'S NECK?"], opts: ["7", "14", "25"], fact: ["ONLY 7!", "THE SAME AS YOU,", "JUST MUCH BIGGER"], ask: "Question two. How many bones are in a giraffe's neck?", tell: "Only seven! The same as you, just much, much bigger." },
    ru: { q: ["СКОЛЬКО КОСТЕЙ", "В ШЕЕ ЖИРАФА?"], opts: ["7", "14", "25"], fact: ["ВСЕГО 7!", "КАК У ТЕБЯ, ТОЛЬКО", "НАМНОГО БОЛЬШЕ"], ask: "Вопрос второй. Сколько костей в шее жирафа?", tell: "Всего семь! Как и у тебя, только намного больше." },
  },
  {
    pet: "bear", answer: 1,
    en: { q: ["WHAT COLOR IS A", "POLAR BEAR'S SKIN?"], opts: ["WHITE", "BLACK", "PINK"], fact: ["BLACK!", "AND THE FUR IS NOT WHITE,", "IT IS SEE-THROUGH"], ask: "Last one. What color is a polar bear's skin?", tell: "Black! And the fur isn't even white, it's see-through." },
    ru: { q: ["КАКОГО ЦВЕТА КОЖА", "У БЕЛОГО МЕДВЕДЯ?"], opts: ["БЕЛАЯ", "ЧЁРНАЯ", "РОЗОВАЯ"], fact: ["ЧЁРНАЯ!", "А ШЕРСТЬ НЕ БЕЛАЯ,", "ОНА ПРОЗРАЧНАЯ"], ask: "Последний вопрос. Какого цвета кожа у белого медведя?", tell: "Чёрная! А шерсть на самом деле не белая, а прозрачная." },
  },
];
const TOON_WORDS = {
  en: { ...QUIZ_WORDS.en, big: ["ANIMAL QUIZ!", "3 OUT OF 3?"], hook: "Animal quiz! Can you get all three?" },
  ru: { ...QUIZ_WORDS.ru, big: ["КТО УМНЕЕ СОВЫ?", "3 ИЗ 3?"], hook: "Викторина про зверей! Сможешь ответить на все три?" },
};
STORIES.toon = quizScenes(STORY_LANG, TOON, TOON_WORDS[STORY_LANG]).map(({ big, bigEn: _, emoji: __, ...s }) => ({ ...s, art: "quizToon", title: big }));

// songs for small children (scripts/story-song.mjs; the pictures are in story-bus.js, story-train.js, story-sea.js)
const SONG = SONG_NAMES.includes(STORY);
const SUNG = STORY !== "bus" || process.env.SUNG === "1" || !!process.env.RECORD;
if (SONG) STORIES[STORY] = songScenes(STORY, STORY_LANG, SUNG);

// the quiz in three loud stripes of color, one answer in each (scripts/story-punch.js)
const PUNCH = [
  {
    set: "planets", hue: HUE[0], answer: 1,
    en: { q: ["WHICH PLANET", "IS THE HOTTEST?"], opts: ["MERCURY", "VENUS", "MARS"], fact: ["VENUS!", "ABOUT 465 °C: ITS CLOUDS", "KEEP ALL THE HEAT IN"], ask: "Question one. Which planet is the hottest?", tell: "Venus! Its thick clouds trap the heat, so it's even hotter than Mercury." },
    ru: { q: ["КАКАЯ ПЛАНЕТА", "САМАЯ ГОРЯЧАЯ?"], opts: ["МЕРКУРИЙ", "ВЕНЕРА", "МАРС"], fact: ["ВЕНЕРА!", "ОКОЛО 465 °C: ОБЛАКА", "НЕ ВЫПУСКАЮТ ТЕПЛО"], ask: "Вопрос первый. Какая планета самая горячая?", tell: "Венера! Густые облака не выпускают тепло, и там жарче, чем на Меркурии." },
  },
  {
    set: "fruit", hue: HUE[1], answer: 0,
    en: { q: ["FOR A BOTANIST,", "WHICH IS A BERRY?"], opts: ["BANANA", "STRAWBERRY", "RASPBERRY"], fact: ["THE BANANA!", "STRAWBERRIES AND RASPBERRIES", "ARE NOT TRUE BERRIES"], ask: "Question two. For a botanist, which one is a berry?", tell: "The banana! Strawberries and raspberries are not true berries." },
    ru: { q: ["ЧТО ИЗ ЭТОГО ЯГОДА", "ДЛЯ БОТАНИКА?"], opts: ["БАНАН", "КЛУБНИКА", "МАЛИНА"], fact: ["БАНАН!", "А КЛУБНИКА И МАЛИНА", "НЕ НАСТОЯЩИЕ ЯГОДЫ"], ask: "Вопрос второй. Что из этого ягода для ботаника?", tell: "Банан! А клубника и малина для ботаников не настоящие ягоды." },
  },
  {
    set: "metals", hue: HUE[2], answer: 2,
    en: { q: ["WHICH METAL MELTS", "IN YOUR HAND?"], opts: ["IRON", "GOLD", "GALLIUM"], fact: ["GALLIUM!", "IT MELTS AT", "JUST 30 °C"], ask: "Last one. Which metal melts in your hand?", tell: "Gallium! It turns liquid at just thirty degrees." },
    ru: { q: ["КАКОЙ МЕТАЛЛ", "РАСТАЕТ В РУКЕ?"], opts: ["ЖЕЛЕЗО", "ЗОЛОТО", "ГАЛЛИЙ"], fact: ["ГАЛЛИЙ!", "ОН ПЛАВИТСЯ", "УЖЕ ПРИ 30 °C"], ask: "Последний вопрос. Какой металл растает у тебя в руке?", tell: "Галлий! Он плавится уже при тридцати градусах." },
  },
];
// `rows` are the words on the stripes of the opening, `scores` those of the end
const PUNCH_WORDS = {
  en: { ...QUIZ_WORDS.en, head: ["ONLY FOR", "FAST BRAINS"], rows: [["3", "QUESTIONS"], ["3", "SECONDS"], ["3 / 3", "CAN YOU?"]], scores: [["3 / 3", "GENIUS!"], ["2 / 3", "STRONG!"], ["0–1", "TRY AGAIN"]], hook: "Three questions, three seconds each. Can you get them all?" },
  ru: { ...QUIZ_WORDS.ru, head: ["ТОЛЬКО ДЛЯ", "БЫСТРЫХ УМОВ"], rows: [["3", "ВОПРОСА"], ["3", "СЕКУНДЫ"], ["3 / 3", "СМОЖЕШЬ?"]], scores: [["3 / 3", "ГЕНИЙ!"], ["2 / 3", "СИЛЬНО!"], ["0–1", "ЕЩЁ РАЗ!"]], hook: "Три вопроса, по три секунды. Ответишь на все?" },
};
/** Cards for scripts/story-punch.js, with `wait` seconds to answer. */
const punchScenes = (kind, rounds, w, wait = 3) => quizScenes(STORY_LANG, rounds, w).map(({ say, en, tail, ticks, sfx, min, loop, mode = "ask", big, button, round, q, opts, answer, fact }, i) => ({
  say, en, tail: ticks ? wait : tail, ticks: ticks && wait, sfx, min, loop, clean: true, look: "own", cut: mode !== "reveal",
  world: { kind, wait, mode, set: rounds[Math.floor((i - 1) / 2)]?.set, title: mode === "intro" ? w.rows : big, head: w.head, scores: w.scores, button, round, q, opts, answer, fact },
}));
STORIES.punch = punchScenes("punch", PUNCH, PUNCH_WORDS[STORY_LANG]);

// three duels with a surprise (sources: weather.gov for lightning; 21 to 26 km against 8.8 km for Olympus Mons; Crowther 2015 for the trees)
const DUELS = [
  {
    set: "heat", answer: 1,
    en: { q: ["WHICH IS", "HOTTER?"], opts: ["THE SUN'S\nSURFACE", "LIGHTNING"], fact: ["LIGHTNING!", "ABOUT 5 TIMES HOTTER", "THAN THE SUN'S SURFACE"], ask: "Which is hotter: the surface of the Sun, or lightning?", tell: "Lightning! It's about five times hotter than the surface of the Sun." },
    ru: { q: ["ЧТО", "ГОРЯЧЕЕ?"], opts: ["ПОВЕРХНОСТЬ\nСОЛНЦА", "МОЛНИЯ"], fact: ["МОЛНИЯ!", "ПРИМЕРНО В 5 РАЗ ГОРЯЧЕЕ", "ПОВЕРХНОСТИ СОЛНЦА"], ask: "Что горячее: поверхность Солнца или молния?", tell: "Молния! Она примерно в пять раз горячее поверхности Солнца." },
  },
  {
    set: "peak", answer: 0,
    en: { q: ["WHERE IS THE", "TALLER VOLCANO?"], opts: ["MARS", "EARTH"], fact: ["MARS!", "OLYMPUS MONS IS ABOUT", "2.5 TIMES EVEREST"], ask: "Where is the taller volcano: on Mars, or on Earth?", tell: "On Mars! Olympus Mons is about two and a half times as tall as Mount Everest." },
    ru: { q: ["ГДЕ ВУЛКАН", "ВЫШЕ?"], opts: ["НА МАРСЕ", "НА ЗЕМЛЕ"], fact: ["НА МАРСЕ!", "ГОРА ОЛИМП ПРИМЕРНО", "В 2,5 РАЗА ВЫШЕ ЭВЕРЕСТА"], ask: "Где вулкан выше: на Марсе или на Земле?", tell: "На Марсе! Гора Олимп примерно в два с половиной раза выше Эвереста." },
  },
  {
    set: "many", answer: 1,
    en: { q: ["WHICH ARE", "THERE MORE OF?"], opts: ["STARS IN\nOUR GALAXY", "TREES\nON EARTH"], fact: ["TREES!", "ABOUT 3 TRILLION,", "MORE THAN THE STARS"], ask: "Last one. Which are there more of: stars in our galaxy, or trees on Earth?", tell: "Trees! Earth has about three trillion of them. That's more than the stars in our galaxy." },
    ru: { q: ["ЧЕГО", "БОЛЬШЕ?"], opts: ["ЗВЁЗД\nВ ГАЛАКТИКЕ", "ДЕРЕВЬЕВ\nНА ЗЕМЛЕ"], fact: ["ДЕРЕВЬЕВ!", "ОКОЛО 3 ТРИЛЛИОНОВ,", "БОЛЬШЕ, ЧЕМ ЗВЁЗД"], ask: "Последняя битва. Чего больше: звёзд в нашей галактике или деревьев на Земле?", tell: "Деревьев! На Земле их около трёх триллионов. Это больше, чем звёзд в нашей галактике." },
  },
];
const DUEL_WORDS = {
  en: { ...PUNCH_WORDS.en, head: ["BATTLE", "OF FACTS!"], rows: [["3", "BATTLES"], ["3", "SECONDS"]], hook: "Battle of facts! Three battles, three seconds each. Pick the winners!" },
  ru: { ...PUNCH_WORDS.ru, head: ["БИТВА", "ФАКТОВ!"], rows: [["3", "БИТВЫ"], ["3", "СЕКУНДЫ"]], hook: "Битва фактов! Три битвы, по три секунды. Угадай победителей!" },
};
STORIES.duel = punchScenes("duel", DUELS, DUEL_WORDS[STORY_LANG]);

// find the one that is different, five seconds for each crowd
const ODD = [
  {
    set: "easy",
    en: { q: ["LEVEL 1: EASY", "FIND THE ODD ONE!"], fact: ["RASPBERRY!", "AMONG THE", "STRAWBERRIES"], ask: "Level one. Easy!", tell: "There it is, the raspberry!" },
    ru: { q: ["УРОВЕНЬ 1: ЛЕГКО", "НАЙДИ ЛИШНЕЕ!"], fact: ["МАЛИНА!", "СПРЯТАЛАСЬ", "СРЕДИ КЛУБНИКИ"], ask: "Первый уровень. Легко!", tell: "Вот она, малина!" },
  },
  {
    set: "middle",
    en: { q: ["LEVEL 2: TRICKY", "FIND THE ODD ONE!"], fact: ["HERE!", "THIS BANANA FACES", "THE OTHER WAY"], ask: "Level two. Look closely!", tell: "Here! This banana faces the other way." },
    ru: { q: ["УРОВЕНЬ 2: СЛОЖНЕЕ", "НАЙДИ ЛИШНЕЕ!"], fact: ["ВОТ ОН!", "ЭТОТ БАНАН СМОТРИТ", "В ДРУГУЮ СТОРОНУ"], ask: "Второй уровень. Смотри внимательно!", tell: "Вот он! Этот банан смотрит в другую сторону." },
  },
  {
    set: "hard",
    en: { q: ["LEVEL 3: HARD", "FIND THE ODD ONE!"], fact: ["HERE!", "THIS STAR HAS SIX", "POINTS, NOT FIVE"], ask: "Level three. The hardest one!", tell: "Here! This star has six points, not five." },
    ru: { q: ["УРОВЕНЬ 3: СЛОЖНО", "НАЙДИ ЛИШНЕЕ!"], fact: ["ВОТ ОНА!", "У ЭТОЙ ЗВЕЗДЫ ШЕСТЬ", "ЛУЧЕЙ, А НЕ ПЯТЬ"], ask: "Третий уровень. Самый сложный!", tell: "Вот она! У этой звезды шесть лучей, а не пять." },
  },
];
const ODD_WORDS = {
  en: { ...PUNCH_WORDS.en, head: ["FIND THE", "ODD ONE!"], rows: [["3", "LEVELS"], ["5", "SECONDS"], ["3 / 3", "CAN YOU?"]], scores: [["3 / 3", "EAGLE EYE!"], ["2 / 3", "STRONG!"], ["0–1", "TRY AGAIN"]], hook: "Find the odd one! Three levels, five seconds each. The last one is the hardest!" },
  ru: { ...PUNCH_WORDS.ru, head: ["НАЙДИ", "ЛИШНЕЕ!"], rows: [["3", "УРОВНЯ"], ["5", "СЕКУНД"], ["3 / 3", "СМОЖЕШЬ?"]], scores: [["3 / 3", "ЗОРКИЙ ГЛАЗ!"], ["2 / 3", "СИЛЬНО!"], ["0–1", "ЕЩЁ РАЗ!"]], hook: "Найди лишнее! Три уровня, по пять секунд. Последний самый сложный!" },
};
STORIES.odd = punchScenes("odd", ODD, ODD_WORDS[STORY_LANG], 5);

// true or false, with one popular myth (sources: smithsonianmag.com for the octopus, livescience.com for the goldfish, mcgill.ca/oss for the banana)
const VERDICT = { en: ["TRUE", "FALSE"], ru: ["ПРАВДА", "ЛОЖЬ"] };
const TRUTHS = [
  {
    set: "hearts", answer: 0,
    en: { q: ["AN OCTOPUS HAS", "THREE HEARTS"], opts: VERDICT.en, fact: ["TRUE!", "THREE HEARTS", "AND BLUE BLOOD"], ask: "Fact one. An octopus has three hearts.", tell: "True! Three hearts, and its blood is blue." },
    ru: { q: ["У ОСЬМИНОГА", "ТРИ СЕРДЦА"], opts: VERDICT.ru, fact: ["ПРАВДА!", "ТРИ СЕРДЦА", "И ГОЛУБАЯ КРОВЬ"], ask: "Факт первый. У осьминога три сердца.", tell: "Правда! Три сердца, а кровь голубая." },
  },
  {
    set: "memory", answer: 1,
    en: { q: ["A GOLDFISH REMEMBERS", "ONLY 3 SECONDS"], opts: VERDICT.en, fact: ["FALSE!", "A GOLDFISH REMEMBERS", "FOR MONTHS"], ask: "Fact two. A goldfish remembers only the last three seconds.", tell: "False! It's a myth. A goldfish can remember things for months." },
    ru: { q: ["ПАМЯТЬ ЗОЛОТОЙ РЫБКИ", "ТОЛЬКО 3 СЕКУНДЫ"], opts: VERDICT.ru, fact: ["ЛОЖЬ!", "ЗОЛОТАЯ РЫБКА ПОМНИТ", "МЕСЯЦАМИ"], ask: "Факт второй. Золотая рыбка помнит только три секунды.", tell: "Ложь! Это миф. Золотая рыбка помнит месяцами." },
  },
  {
    set: "rays", answer: 0,
    en: { q: ["BANANAS ARE", "RADIOACTIVE"], opts: VERDICT.en, fact: ["TRUE!", "JUST A TINY BIT,", "SAFE TO EAT"], ask: "Last one. Bananas are radioactive.", tell: "True! But only a tiny bit, so they are safe to eat." },
    ru: { q: ["БАНАНЫ", "РАДИОАКТИВНЫ"], opts: VERDICT.ru, fact: ["ПРАВДА!", "НО СОВСЕМ ЧУТЬ-ЧУТЬ,", "ЕСТЬ БЕЗОПАСНО"], ask: "Последний факт. Бананы радиоактивны.", tell: "Правда! Но совсем чуть-чуть, так что есть их безопасно." },
  },
];
const TRUTH_WORDS = {
  en: { ...PUNCH_WORDS.en, head: ["TRUE", "OR FALSE?"], rows: [["3", "FACTS"], ["3", "SECONDS"], ["3 / 3", "CAN YOU?"]], hook: "True or false? Three facts, three seconds each. The last one will surprise you!" },
  ru: { ...PUNCH_WORDS.ru, head: ["ПРАВДА", "ИЛИ ЛОЖЬ?"], rows: [["3", "ФАКТА"], ["3", "СЕКУНДЫ"], ["3 / 3", "СМОЖЕШЬ?"]], hook: "Правда или ложь? Три факта, по три секунды. Последний тебя удивит!" },
};
STORIES.truth = punchScenes("truth", TRUTHS, TRUTH_WORDS[STORY_LANG]);

// a board to remember for `look` seconds more than the voice, then one toy is gone
const GONE = [
  {
    set: "four", look: 1.8,
    en: { see: ["LEVEL 1: EASY", "REMEMBER!"], seeSay: "Level one. Remember everything!", q: ["LOOK CLOSELY", "WHAT IS GONE?"], fact: ["STRAWBERRY!", "IT WAS AT", "THE TOP RIGHT"], ask: "What is gone?", tell: "The strawberry! That was easy." },
    ru: { see: ["УРОВЕНЬ 1: ЛЕГКО", "ЗАПОМИНАЙ!"], seeSay: "Первый уровень. Запоминай!", q: ["СМОТРИ ВНИМАТЕЛЬНО", "ЧТО ПРОПАЛО?"], fact: ["КЛУБНИКА!", "ОНА БЫЛА", "СПРАВА ВВЕРХУ"], ask: "Что пропало?", tell: "Клубника! Это было легко." },
  },
  {
    set: "six", look: 2.4,
    en: { see: ["LEVEL 2: TRICKY", "REMEMBER!"], seeSay: "Level two. Now there are six!", q: ["LOOK CLOSELY", "WHAT IS GONE?"], fact: ["LIGHTNING!", "IT WAS AT THE", "BOTTOM RIGHT"], ask: "What is gone?", tell: "The lightning bolt! Did you spot it?" },
    ru: { see: ["УРОВЕНЬ 2: СЛОЖНЕЕ", "ЗАПОМИНАЙ!"], seeSay: "Второй уровень. Теперь их шесть!", q: ["СМОТРИ ВНИМАТЕЛЬНО", "ЧТО ПРОПАЛО?"], fact: ["МОЛНИЯ!", "ОНА БЫЛА", "СПРАВА ВНИЗУ"], ask: "Что пропало?", tell: "Молния! Она была справа внизу." },
  },
  {
    set: "nine", look: 3.2,
    en: { see: ["LEVEL 3: HARD", "REMEMBER!"], seeSay: "Level three. Nine at once!", q: ["THEY MOVED!", "WHAT IS GONE?"], fact: ["HORSESHOE!", "IT WAS RIGHT", "IN THE MIDDLE"], ask: "They moved! What is gone?", tell: "The horseshoe! It was right in the middle." },
    ru: { see: ["УРОВЕНЬ 3: СЛОЖНО", "ЗАПОМИНАЙ!"], seeSay: "Третий уровень. Сразу девять!", q: ["ВСЕ ПОМЕНЯЛИСЬ!", "ЧТО ПРОПАЛО?"], fact: ["ПОДКОВА!", "ОНА БЫЛА", "В САМОМ ЦЕНТРЕ"], ask: "Все поменялись местами! Что пропало?", tell: "Подкова! Она была в самом центре." },
  },
];
const GONE_WORDS = {
  en: { ...PUNCH_WORDS.en, head: ["MEMORY TEST", "WHAT IS GONE?"], rows: [["3", "LEVELS"], ["1", "IS GONE"], ["3 / 3", "CAN YOU?"]], scores: [["3 / 3", "SUPER MEMORY!"], ["2 / 3", "STRONG!"], ["0–1", "TRY AGAIN"]], hook: "Test your memory! Something disappears. Can you pass all three levels?" },
  ru: { ...PUNCH_WORDS.ru, head: ["ТЕСТ НА ПАМЯТЬ", "ЧТО ПРОПАЛО?"], rows: [["3", "УРОВНЯ"], ["1", "ПРОПАДЁТ"], ["3 / 3", "СМОЖЕШЬ?"]], scores: [["3 / 3", "СУПЕРПАМЯТЬ!"], ["2 / 3", "СИЛЬНО!"], ["0–1", "ЕЩЁ РАЗ!"]], hook: "Проверь свою память! Один предмет пропадёт. Пройдёшь все три уровня?" },
};
STORIES.gone = punchScenes("gone", GONE, GONE_WORDS[STORY_LANG]).flatMap((s) => {
  if (s.world.mode !== "ask") return s;
  const { look, [STORY_LANG]: c } = GONE.find((r) => r.set === s.world.set);
  return [{ ...s, say: c.seeSay, en: c.seeSay, tail: look, ticks: 0, world: { ...s.world, mode: "look", q: c.see } }, { ...s, sfx: "whoosh", cut: false }];
});
// a bet that you get the last one wrong (sources: nasa.gov for the blue sunset on Mars, britannica.com for the strawberry)
const BETS = [
  {
    set: "near", answer: 0,
    en: { q: ["WHICH PLANET IS", "CLOSEST TO THE SUN?"], opts: ["MERCURY", "VENUS", "MARS"], fact: ["MERCURY!", "BUT VENUS IS", "STILL HOTTER"], ask: "Warm-up. Which planet is closest to the Sun?", tell: "Mercury! But Venus is still hotter." },
    ru: { q: ["КАКАЯ ПЛАНЕТА", "БЛИЖЕ ВСЕХ К СОЛНЦУ?"], opts: ["МЕРКУРИЙ", "ВЕНЕРА", "МАРС"], fact: ["МЕРКУРИЙ!", "НО ГОРЯЧЕЕ ВСЁ РАВНО", "ВЕНЕРА"], ask: "Разминка. Какая планета ближе всех к Солнцу?", tell: "Меркурий! Но горячее всё равно Венера." },
  },
  {
    set: "seeds", answer: 1,
    en: { q: ["WHICH ONE WEARS", "ITS SEEDS OUTSIDE?"], opts: ["BANANA", "STRAWBERRY", "RASPBERRY"], fact: ["THE STRAWBERRY!", "THOSE LITTLE DOTS", "ARE ITS SEEDS"], ask: "Now harder. Which one wears its seeds on the outside?", tell: "The strawberry! Those little dots are its seeds." },
    ru: { q: ["У КОГО СЕМЕНА", "СНАРУЖИ?"], opts: ["БАНАН", "КЛУБНИКА", "МАЛИНА"], fact: ["КЛУБНИКА!", "ЭТИ ТОЧКИ", "И ЕСТЬ СЕМЕНА"], ask: "Теперь сложнее. У кого семена снаружи?", tell: "Клубника! Эти маленькие точки и есть её семена." },
  },
  {
    set: "sunset", answer: 1,
    en: { q: ["WHERE IS THE", "SUNSET BLUE?"], opts: ["EARTH", "MARS", "VENUS"], fact: ["ON MARS!", "THE DUST THERE", "TURNS SUNSETS BLUE"], ask: "And the last one. Where is the sunset blue?", tell: "On Mars! The dust there turns the sunset blue." },
    ru: { q: ["ГДЕ ЗАКАТ", "ГОЛУБОЙ?"], opts: ["НА ЗЕМЛЕ", "НА МАРСЕ", "НА ВЕНЕРЕ"], fact: ["НА МАРСЕ!", "ТАМОШНЯЯ ПЫЛЬ", "ДЕЛАЕТ ЗАКАТ ГОЛУБЫМ"], ask: "И последний. Где закат голубой?", tell: "На Марсе! Тамошняя пыль делает закат голубым." },
  },
];
const BET_WORDS = {
  en: { ...PUNCH_WORDS.en, head: ["BET YOU MISS", "THE LAST ONE?"], hook: "I bet you get the last one wrong. Three questions, three seconds each. Go!" },
  ru: { ...PUNCH_WORDS.ru, head: ["СПОРИМ,", "ОШИБЁШЬСЯ?"], hook: "Спорим, на последнем ошибёшься? Три вопроса, по три секунды. Поехали!" },
};
STORIES.bet = punchScenes("bet", BETS, BET_WORDS[STORY_LANG]);

// myths you have believed all your life (sources: weather.gov for the Empire State Building, nasa.gov for the white Sun, the goldfish sees ultraviolet)
const MYTHS = [
  {
    set: "sight", answer: 0,
    en: { q: ["A GOLDFISH SEES", "MORE COLORS THAN YOU"], opts: VERDICT.en, fact: ["TRUE!", "IT EVEN SEES", "ULTRAVIOLET"], ask: "Fact one. A goldfish sees more colors than you.", tell: "True! It even sees ultraviolet light." },
    ru: { q: ["ЗОЛОТАЯ РЫБКА ВИДИТ", "БОЛЬШЕ ЦВЕТОВ, ЧЕМ ТЫ"], opts: VERDICT.ru, fact: ["ПРАВДА!", "ОНА ВИДИТ ДАЖЕ", "УЛЬТРАФИОЛЕТ"], ask: "Факт первый. Золотая рыбка видит больше цветов, чем ты.", tell: "Правда! Она видит даже ультрафиолет." },
  },
  {
    set: "strike", answer: 1,
    en: { q: ["LIGHTNING NEVER STRIKES", "THE SAME PLACE TWICE"], opts: VERDICT.en, fact: ["FALSE!", "THE EMPIRE STATE BUILDING", "GETS ABOUT 20 A YEAR"], ask: "Fact two. Lightning never strikes the same place twice.", tell: "False! The Empire State Building gets hit about twenty times a year." },
    ru: { q: ["МОЛНИЯ НЕ БЬЁТ ДВАЖДЫ", "В ОДНО МЕСТО"], opts: VERDICT.ru, fact: ["ЛОЖЬ!", "В НЕБОСКРЁБ ЭМПАЙР-СТЕЙТ", "БЬЁТ ОКОЛО 20 РАЗ В ГОД"], ask: "Факт второй. Молния не бьёт дважды в одно место.", tell: "Ложь! В небоскрёб Эмпайр-стейт-билдинг молния бьёт около двадцати раз в год." },
  },
  {
    set: "white", answer: 1,
    en: { q: ["THE SUN", "IS YELLOW"], opts: VERDICT.en, fact: ["FALSE!", "FROM SPACE", "IT IS WHITE"], ask: "Last one. The Sun is yellow.", tell: "False! From space the Sun is white. The air only makes it look yellow." },
    ru: { q: ["СОЛНЦЕ", "ЖЁЛТОГО ЦВЕТА"], opts: VERDICT.ru, fact: ["ЛОЖЬ!", "ИЗ КОСМОСА", "ОНО БЕЛОЕ"], ask: "Последний факт. Солнце жёлтого цвета.", tell: "Ложь! Из космоса Солнце белое. Жёлтым его делает воздух." },
  },
];
const MYTH_WORDS = {
  en: { ...TRUTH_WORDS.en, head: ["YOU BELIEVED", "THIS ALL YOUR LIFE"], hook: "You've believed this all your life! True or false? The last one will shock you." },
  ru: { ...TRUTH_WORDS.ru, head: ["ВСЮ ЖИЗНЬ", "ВЕРИЛ В ЭТО?"], hook: "Ты всю жизнь в это верил! Правда или ложь? Последний факт тебя шокирует." },
};
STORIES.myth = punchScenes("myth", MYTHS, MYTH_WORDS[STORY_LANG]);

// three more duels (sources: nasa.gov for the ice of Mars and the gravity of Venus; gold 19.3 g/cm³, iron 7.9 g/cm³)
const CLASHES = [
  {
    set: "ice", answer: 0,
    en: { q: ["WHERE IS THERE", "FROZEN WATER?"], opts: ["MARS", "VENUS"], fact: ["MARS!", "ITS POLES ARE", "CAPPED WITH ICE"], ask: "Where is there frozen water: on Mars, or on Venus?", tell: "On Mars! Its poles are capped with ice." },
    ru: { q: ["ГДЕ ЕСТЬ", "ЛЁД ИЗ ВОДЫ?"], opts: ["НА МАРСЕ", "НА ВЕНЕРЕ"], fact: ["НА МАРСЕ!", "ЕГО ПОЛЮСА", "ПОКРЫТЫ ЛЬДОМ"], ask: "Где есть лёд из воды: на Марсе или на Венере?", tell: "На Марсе! Его полюса покрыты льдом." },
  },
  {
    set: "cube", answer: 1,
    en: { q: ["SAME SIZE.", "WHICH IS HEAVIER?"], opts: ["IRON", "GOLD"], fact: ["GOLD!", "ABOUT 2.5 TIMES", "HEAVIER THAN IRON"], ask: "The same size. Which is heavier: iron, or gold?", tell: "Gold! It's about two and a half times heavier than iron." },
    ru: { q: ["ОДИНАКОВЫЙ РАЗМЕР.", "ЧТО ТЯЖЕЛЕЕ?"], opts: ["ЖЕЛЕЗО", "ЗОЛОТО"], fact: ["ЗОЛОТО!", "ПРИМЕРНО В 2,5 РАЗА", "ТЯЖЕЛЕЕ ЖЕЛЕЗА"], ask: "Размер одинаковый. Что тяжелее: железо или золото?", tell: "Золото! Оно примерно в два с половиной раза тяжелее железа." },
  },
  {
    set: "weight", answer: 1,
    en: { q: ["WHERE WOULD YOU", "WEIGH MORE?"], opts: ["VENUS", "EARTH"], fact: ["ON EARTH!", "ON VENUS YOU'D BE", "ABOUT 10% LIGHTER"], ask: "Last battle. Where would you weigh more: on Venus, or on Earth?", tell: "On Earth! On Venus you'd be about ten percent lighter." },
    ru: { q: ["ГДЕ ТЫ БУДЕШЬ", "ВЕСИТЬ БОЛЬШЕ?"], opts: ["НА ВЕНЕРЕ", "НА ЗЕМЛЕ"], fact: ["НА ЗЕМЛЕ!", "НА ВЕНЕРЕ ТЫ ЛЕГЧЕ", "ПРИМЕРНО НА 10%"], ask: "Последняя битва. Где ты будешь весить больше: на Венере или на Земле?", tell: "На Земле! На Венере ты будешь легче примерно на десять процентов." },
  },
];
const CLASH_WORDS = {
  en: { ...DUEL_WORDS.en, head: ["ONLY GENIUSES", "WIN ALL 3"], hook: "Only real geniuses win all three battles. Three seconds each. Ready?" },
  ru: { ...DUEL_WORDS.ru, head: ["ТОЛЬКО ГЕНИИ", "ВЫИГРАЮТ ВСЕ 3"], hook: "Только настоящие гении выиграют все три битвы. По три секунды. Готов?" },
};
STORIES.clash = punchScenes("clash", CLASHES, CLASH_WORDS[STORY_LANG]);

// a marathon: 20 questions in four levels, each harder than the one before
// (sources: nasa.gov for Mars, Venus, Mercury and the age of the Sun; britannica.com for the bristlecone pine, the banana plant and the melting points of gold and iron)
const MARATHON = [
  {
    wait: 3,
    en: { head: ["LEVEL 1", "WARM-UP"], rows: [["5", "QUESTIONS"], ["3", "SECONDS"], ["EASY?", "LET'S SEE"]], say: "Level one. A warm-up." },
    ru: { head: ["УРОВЕНЬ 1", "РАЗМИНКА"], rows: [["5", "ВОПРОСОВ"], ["3", "СЕКУНДЫ"], ["ЛЕГКО?", "ПОСМОТРИМ"]], say: "Уровень первый. Разминка." },
    cast: "warm",
    rounds: [
      {
        set: "red", answer: 1,
        en: { q: ["WHICH PLANET", "IS RED?"], opts: ["EARTH", "MARS", "VENUS"], fact: ["MARS!", "RUST IN ITS DUST", "MAKES IT RED"], ask: "Which planet is red?", tell: "Mars! Rust in its dust makes it red." },
        ru: { q: ["КАКАЯ ПЛАНЕТА", "КРАСНАЯ?"], opts: ["ЗЕМЛЯ", "МАРС", "ВЕНЕРА"], fact: ["МАРС!", "ЕГО ДЕЛАЕТ КРАСНЫМ", "РЖАВЧИНА В ПЫЛИ"], ask: "Какая планета красная?", tell: "Марс! Его делает красным ржавчина в пыли." },
      },
      {
        set: "rust", answer: 0,
        en: { q: ["WHICH ONE", "RUSTS?"], opts: ["IRON", "GOLD"], fact: ["IRON!", "GOLD NEVER RUSTS"], ask: "Which one rusts: iron, or gold?", tell: "Iron! Gold never rusts." },
        ru: { q: ["ЧТО", "РЖАВЕЕТ?"], opts: ["ЖЕЛЕЗО", "ЗОЛОТО"], fact: ["ЖЕЛЕЗО!", "ЗОЛОТО НЕ РЖАВЕЕТ", "НИКОГДА"], ask: "Что ржавеет: железо или золото?", tell: "Железо! Золото не ржавеет никогда." },
      },
      {
        set: "nearest", answer: 0,
        en: { q: ["WHICH STAR IS", "CLOSEST TO US?"], opts: ["THE SUN", "POLARIS", "SIRIUS"], fact: ["THE SUN!", "IT IS A STAR TOO"], ask: "Which star is closest to us?", tell: "The Sun! It is a star too." },
        ru: { q: ["КАКАЯ ЗВЕЗДА", "БЛИЖЕ ВСЕХ К НАМ?"], opts: ["СОЛНЦЕ", "ПОЛЯРНАЯ", "СИРИУС"], fact: ["СОЛНЦЕ!", "ЭТО ТОЖЕ ЗВЕЗДА"], ask: "Какая звезда ближе всех к нам?", tell: "Солнце! Это тоже звезда." },
      },
      {
        set: "bigger", answer: 0,
        en: { q: ["WHICH PLANET", "IS THE BIGGEST?"], opts: ["EARTH", "MARS", "MERCURY"], fact: ["EARTH!", "MARS IS ABOUT", "HALF AS WIDE"], ask: "Which planet is the biggest?", tell: "Earth! Mars is about half as wide." },
        ru: { q: ["КАКАЯ ПЛАНЕТА", "САМАЯ БОЛЬШАЯ?"], opts: ["ЗЕМЛЯ", "МАРС", "МЕРКУРИЙ"], fact: ["ЗЕМЛЯ!", "МАРС ПОЧТИ", "ВДВОЕ МЕНЬШЕ"], ask: "Какая планета самая большая?", tell: "Земля! Марс почти вдвое меньше." },
      },
      {
        set: "bush", answer: 1,
        en: { q: ["WHICH ONE", "GROWS ON A BUSH?"], opts: ["BANANA", "RASPBERRY", "STRAWBERRY"], fact: ["RASPBERRY!", "BANANAS GROW", "ON A GIANT HERB"], ask: "Which one grows on a bush?", tell: "The raspberry! Bananas grow on a giant herb." },
        ru: { q: ["ЧТО РАСТЁТ", "НА КУСТЕ?"], opts: ["БАНАН", "МАЛИНА", "КЛУБНИКА"], fact: ["МАЛИНА!", "А БАНАН РАСТЁТ", "НА ГИГАНТСКОЙ ТРАВЕ"], ask: "Что растёт на кусте?", tell: "Малина! А банан растёт на гигантской траве." },
      },
    ],
  },
  {
    wait: 3,
    en: { head: ["LEVEL 2", "TRUE OR FALSE?"], rows: [["5", "FACTS"], ["3", "SECONDS"], ["HARDER!", "FOCUS"]], say: "Level two. True or false? It gets harder." },
    ru: { head: ["УРОВЕНЬ 2", "ПРАВДА ИЛИ ЛОЖЬ?"], rows: [["5", "ФАКТОВ"], ["3", "СЕКУНДЫ"], ["СЛОЖНЕЕ!", "НЕ ЗЕВАЙ"]], say: "Уровень второй. Правда или ложь? Будет сложнее." },
    cast: "facts",
    rounds: [
      {
        set: "colors", answer: 0, verdict: true,
        en: { q: ["AN OCTOPUS CAN", "CHANGE ITS COLOR"], fact: ["TRUE!", "IN A FRACTION", "OF A SECOND"], ask: "An octopus can change its color.", tell: "True! In a fraction of a second." },
        ru: { q: ["ОСЬМИНОГ УМЕЕТ", "МЕНЯТЬ ЦВЕТ"], fact: ["ПРАВДА!", "ЗА ДОЛЮ СЕКУНДЫ"], ask: "Осьминог умеет менять цвет.", tell: "Правда! За долю секунды." },
      },
      {
        set: "edible", answer: 0, verdict: true,
        en: { q: ["YOU CAN", "EAT GOLD"], fact: ["TRUE!", "THIN GOLD LEAF", "DECORATES DESSERTS"], ask: "You can eat gold.", tell: "True! Thin gold leaf decorates desserts." },
        ru: { q: ["ЗОЛОТО", "МОЖНО СЪЕСТЬ"], fact: ["ПРАВДА!", "ТОНКИМ ЗОЛОТОМ", "УКРАШАЮТ ДЕСЕРТЫ"], ask: "Золото можно съесть.", tell: "Правда! Тонким золотом украшают десерты." },
      },
      {
        set: "west", answer: 0, verdict: true,
        en: { q: ["ON VENUS THE SUN", "RISES IN THE WEST"], fact: ["TRUE!", "VENUS SPINS", "THE OTHER WAY"], ask: "On Venus, the Sun rises in the west.", tell: "True! Venus spins the other way." },
        ru: { q: ["НА ВЕНЕРЕ СОЛНЦЕ", "ВСХОДИТ НА ЗАПАДЕ"], fact: ["ПРАВДА!", "ВЕНЕРА КРУТИТСЯ", "В ДРУГУЮ СТОРОНУ"], ask: "На Венере Солнце всходит на западе.", tell: "Правда! Венера крутится в другую сторону." },
      },
      {
        set: "old", answer: 1, verdict: true,
        en: { q: ["NO TREE LIVES", "LONGER THAN 1000 YEARS"], fact: ["FALSE!", "SOME PINES ARE", "OVER 4000 YEARS OLD"], ask: "No tree lives longer than a thousand years.", tell: "False! Some pines are over four thousand years old." },
        ru: { q: ["ДЕРЕВЬЯ НЕ ЖИВУТ", "ДОЛЬШЕ 1000 ЛЕТ"], fact: ["ЛОЖЬ!", "НЕКОТОРЫМ СОСНАМ", "БОЛЬШЕ 4000 ЛЕТ"], ask: "Деревья не живут дольше тысячи лет.", tell: "Ложь! Некоторым соснам больше четырёх тысяч лет." },
      },
      {
        set: "god", answer: 0, verdict: true,
        en: { q: ["EARTH IS NOT", "NAMED AFTER A GOD"], fact: ["TRUE!", "ALL THE OTHERS", "HAVE GODS' NAMES"], ask: "Earth is the only planet not named after a god.", tell: "True! All the others carry the names of gods." },
        ru: { q: ["ЗЕМЛЯ НЕ НАЗВАНА", "В ЧЕСТЬ БОГА"], fact: ["ПРАВДА!", "У ДРУГИХ ПЛАНЕТ", "ИМЕНА БОГОВ"], ask: "Земля — единственная планета, не названная в честь бога.", tell: "Правда! У остальных планет имена богов." },
      },
    ],
  },
  {
    wait: 4,
    en: { head: ["LEVEL 3", "FOR GENIUSES"], rows: [["5", "QUESTIONS"], ["4", "SECONDS"], ["FINAL!", "DON'T GIVE UP"]], say: "Level three. Only for geniuses. Four seconds each." },
    ru: { head: ["УРОВЕНЬ 3", "ДЛЯ ГЕНИЕВ"], rows: [["5", "ВОПРОСОВ"], ["4", "СЕКУНДЫ"], ["ФИНАЛ!", "НЕ СДАВАЙСЯ"]], say: "Уровень третий. Только для гениев. По четыре секунды." },
    cast: "genius",
    rounds: [
      {
        set: "melt", answer: 1,
        en: { q: ["WHICH ONE MELTS", "AT A LOWER HEAT?"], opts: ["IRON", "GOLD"], fact: ["GOLD!", "1064 °C AGAINST", "1538 °C FOR IRON"], ask: "Which one melts at a lower heat: iron, or gold?", tell: "Gold! It melts at one thousand sixty four degrees, iron at one thousand five hundred thirty eight." },
        ru: { q: ["ЧТО ПЛАВИТСЯ", "ПРИ МЕНЬШЕМ ЖАРЕ?"], opts: ["ЖЕЛЕЗО", "ЗОЛОТО"], fact: ["ЗОЛОТО!", "1064 °C ПРОТИВ", "1538 °C У ЖЕЛЕЗА"], ask: "Что плавится при меньшем жаре: железо или золото?", tell: "Золото! Оно плавится при тысяче шестидесяти четырёх градусах, а железо при тысяче пятистах тридцати восьми." },
      },
      {
        set: "sol", answer: 1,
        en: { q: ["WHERE IS", "A DAY LONGER?"], opts: ["EARTH", "MARS"], fact: ["ON MARS!", "A DAY THERE LASTS", "24 H 39 MIN"], ask: "Where is a day longer: on Earth, or on Mars?", tell: "On Mars! A day there lasts twenty four hours and thirty nine minutes." },
        ru: { q: ["ГДЕ СУТКИ", "ДЛИННЕЕ?"], opts: ["НА ЗЕМЛЕ", "НА МАРСЕ"], fact: ["НА МАРСЕ!", "ТАМ СУТКИ ДЛЯТСЯ", "24 Ч 39 МИН"], ask: "Где сутки длиннее: на Земле или на Марсе?", tell: "На Марсе! Там сутки длятся двадцать четыре часа тридцать девять минут." },
      },
      {
        set: "year", answer: 0,
        en: { q: ["WHERE IS", "A YEAR SHORTEST?"], opts: ["MERCURY", "EARTH", "MARS"], fact: ["MERCURY!", "ITS YEAR LASTS", "ONLY 88 DAYS"], ask: "Where is a year the shortest?", tell: "On Mercury! Its year lasts only eighty eight days." },
        ru: { q: ["ГДЕ ГОД", "САМЫЙ КОРОТКИЙ?"], opts: ["МЕРКУРИЙ", "ЗЕМЛЯ", "МАРС"], fact: ["МЕРКУРИЙ!", "ЕГО ГОД ДЛИТСЯ", "ВСЕГО 88 ДНЕЙ"], ask: "Где год самый короткий?", tell: "На Меркурии! Его год длится всего восемьдесят восемь дней." },
      },
      {
        set: "bright", answer: 0,
        en: { q: ["WHAT SHINES BRIGHTEST", "AT NIGHT AFTER THE MOON?"], opts: ["VENUS", "MARS", "POLARIS"], fact: ["VENUS!", "PEOPLE OFTEN", "MISTAKE IT FOR A STAR"], ask: "What shines brightest in the night sky after the Moon?", tell: "Venus! People often mistake it for a star." },
        ru: { q: ["ЧТО ЯРЧЕ ВСЕГО НОЧЬЮ", "ПОСЛЕ ЛУНЫ?"], opts: ["ВЕНЕРА", "МАРС", "ПОЛЯРНАЯ"], fact: ["ВЕНЕРА!", "ЕЁ ЧАСТО ПУТАЮТ", "СО ЗВЕЗДОЙ"], ask: "Что ярче всего на ночном небе после Луны?", tell: "Венера! Её часто путают со звездой." },
      },
      {
        set: "elder", answer: 0,
        en: { q: ["WHO IS", "OLDER?"], opts: ["THE SUN", "EARTH"], fact: ["THE SUN!", "THE PLANETS FORMED", "FROM WHAT WAS LEFT"], ask: "Who is older: the Sun, or Earth?", tell: "The Sun! The planets formed from what was left around it." },
        ru: { q: ["КТО", "СТАРШЕ?"], opts: ["СОЛНЦЕ", "ЗЕМЛЯ"], fact: ["СОЛНЦЕ!", "ПЛАНЕТЫ ПОЯВИЛИСЬ", "ИЗ ТОГО, ЧТО ОСТАЛОСЬ"], ask: "Кто старше: Солнце или Земля?", tell: "Солнце! Планеты появились из того, что осталось вокруг него." },
      },
    ],
  },
  {
    wait: 5,
    en: { head: ["LEVEL 4", "IMPOSSIBLE"], rows: [["5", "QUESTIONS"], ["5", "SECONDS"], ["SUPER", "FINAL!"]], say: "Level four. Impossible. Five seconds each. Ready?" },
    ru: { head: ["УРОВЕНЬ 4", "НЕВОЗМОЖНО"], rows: [["5", "ВОПРОСОВ"], ["5", "СЕКУНД"], ["СУПЕР", "ФИНАЛ!"]], say: "Уровень четвёртый. Невозможно. По пять секунд. Готов?" },
    cast: "final",
    rounds: [
      {
        set: "eight", answer: 1,
        en: { q: ["HOW MANY PLANETS", "ORBIT THE SUN?"], opts: ["7", "8", "9"], fact: ["8!", "SINCE 2006 PLUTO", "IS A DWARF PLANET"], ask: "How many planets orbit the Sun?", tell: "Eight! Since two thousand six, Pluto is a dwarf planet." },
        ru: { q: ["СКОЛЬКО ПЛАНЕТ", "ВОКРУГ СОЛНЦА?"], opts: ["7", "8", "9"], fact: ["8!", "С 2006 ГОДА ПЛУТОН —", "КАРЛИКОВАЯ ПЛАНЕТА"], ask: "Сколько планет вращается вокруг Солнца?", tell: "Восемь! С две тысячи шестого года Плутон — карликовая планета." },
      },
      {
        set: "belly", answer: 0, verdict: true,
        en: { q: ["A GOLDFISH", "HAS NO STOMACH"], fact: ["TRUE!", "FOOD GOES STRAIGHT", "TO ITS GUT"], ask: "A goldfish has no stomach.", tell: "True! Its food goes straight to the gut." },
        ru: { q: ["У ЗОЛОТОЙ РЫБКИ", "НЕТ ЖЕЛУДКА"], fact: ["ПРАВДА!", "ЕДА СРАЗУ ИДЁТ", "В КИШЕЧНИК"], ask: "У золотой рыбки нет желудка.", tell: "Правда! Еда сразу идёт в кишечник." },
      },
      {
        set: "longyear", answer: 1,
        en: { q: ["WHERE IS", "A YEAR LONGER?"], opts: ["EARTH", "MARS"], fact: ["ON MARS!", "ITS YEAR IS", "687 EARTH DAYS"], ask: "Where is a year longer: on Earth, or on Mars?", tell: "On Mars! Its year is six hundred eighty seven Earth days." },
        ru: { q: ["ГДЕ ГОД", "ДЛИННЕЕ?"], opts: ["НА ЗЕМЛЕ", "НА МАРСЕ"], fact: ["НА МАРСЕ!", "ЕГО ГОД —", "687 ЗЕМНЫХ ДНЕЙ"], ask: "Где год длиннее: на Земле или на Марсе?", tell: "На Марсе! Его год длится шестьсот восемьдесят семь земных дней." },
      },
      {
        set: "twin", answer: 0,
        en: { q: ["WHICH PLANET IS CLOSEST", "TO EARTH IN SIZE?"], opts: ["VENUS", "MARS", "MERCURY"], fact: ["VENUS!", "IT IS CALLED", "EARTH'S SISTER"], ask: "Which planet is closest to Earth in size?", tell: "Venus! It is called Earth's sister." },
        ru: { q: ["КТО ПО РАЗМЕРУ", "ПОЧТИ КАК ЗЕМЛЯ?"], opts: ["ВЕНЕРА", "МАРС", "МЕРКУРИЙ"], fact: ["ВЕНЕРА!", "ЕЁ НАЗЫВАЮТ", "СЕСТРОЙ ЗЕМЛИ"], ask: "Какая планета по размеру почти как Земля?", tell: "Венера! Её называют сестрой Земли." },
      },
      {
        set: "kilo", answer: 2,
        en: { q: ["WHAT IS HEAVIER:", "1 KG OF GOLD OR OF BANANAS?"], opts: ["GOLD", "BANANAS", "THE SAME"], fact: ["THE SAME!", "A KILO", "IS A KILO"], ask: "And the last one. What is heavier: a kilo of gold, or a kilo of bananas?", tell: "The same! A kilo is a kilo." },
        ru: { q: ["ЧТО ТЯЖЕЛЕЕ: 1 КГ ЗОЛОТА", "ИЛИ 1 КГ БАНАНОВ?"], opts: ["ЗОЛОТО", "БАНАНЫ", "ОДИНАКОВО"], fact: ["ОДИНАКОВО!", "КИЛОГРАММ", "ЕСТЬ КИЛОГРАММ"], ask: "И последний. Что тяжелее: килограмм золота или килограмм бананов?", tell: "Одинаково! Килограмм есть килограмм." },
      },
    ],
  },
];
const MARATHON_WORDS = {
  en: { ...PUNCH_WORDS.en, head: ["20 QUESTIONS.", "CAN YOU FINISH?"], rows: [["20", "QUESTIONS"], ["4", "LEVELS"], ["20 / 20", "CAN YOU?"]], scores: [["18–20", "GENIUS!"], ["10–17", "STRONG!"], ["0–9", "TRY AGAIN"]], hook: "Twenty questions, four levels, and each one is harder than the last. Bet you can't get all twenty? Count your points!" },
  ru: { ...PUNCH_WORDS.ru, head: ["20 ВОПРОСОВ.", "ДОЙДЁШЬ ДО КОНЦА?"], rows: [["20", "ВОПРОСОВ"], ["4", "УРОВНЯ"], ["20 / 20", "СМОЖЕШЬ?"]], scores: [["18–20", "ГЕНИЙ!"], ["10–17", "СИЛЬНО!"], ["0–9", "ЕЩЁ РАЗ!"]], hook: "Двадцать вопросов, четыре уровня, и каждый сложнее предыдущего. Спорим, на все двадцать не ответишь? Считай свои очки!" },
};
const marathonScenes = (lang, levels = MARATHON, w = MARATHON_WORDS[lang]) => {
  const look = { clean: true, look: "own" };
  const kind = "marathon";
  const total = levels.reduce((n, l) => n + l.rounds.length, 0);
  let n = 0;
  return [
    { ...look, say: w.hook, en: w.hook, sfx: "boom", min: 2.6, cut: true, world: { kind, wait: 3, mode: "intro", title: w.rows, head: w.head } },
    ...levels.flatMap((level) => [
      { ...look, say: level[lang].say, en: level[lang].say, sfx: "boom", min: 2.2, cut: true, world: { kind, wait: level.wait, mode: "intro", title: level[lang].rows, head: level[lang].head, cast: level.cast } },
      ...level.rounds.flatMap((r) => {
        const c = r[lang];
        n += 1;
        const base = { kind, wait: level.wait, set: r.set, round: `${n} / ${total}`, q: c.q, opts: r.verdict ? VERDICT[lang] : c.opts, answer: r.answer };
        return [
          { ...look, say: c.ask, en: c.ask, tail: level.wait, ticks: level.wait, sfx: "pop", cut: true, world: { ...base, mode: "ask" } },
          { ...look, say: c.tell, en: c.tell, tail: n === total ? 0.4 : 0.3, sfx: "fanfare", cut: false, world: { ...base, mode: "reveal", fact: c.fact } },
        ];
      }),
    ]),
    { ...look, say: w.endSay, en: w.endSay, tail: 0.6, sfx: "ding", loop: true, cut: true, world: { kind, wait: 3, mode: "outro", title: w.end, scores: w.scores, button: w.button } },
  ];
};
STORIES.marathon = marathonScenes(STORY_LANG);

/** The file with the 3D pictures of a story. */
const PICTURES = { duel: "punch", odd: "punch", truth: "punch", gone: "punch", bet: "punch", myth: "punch", clash: "punch", marathon: "punch" }[STORY] ?? STORY;

// a bedtime story, nothing to do with the game: a lighthouse that is afraid of the dark
// (scripts/story-tale.js; its music comes from scripts/story-score.py)
STORIES.tale = [
  { step: "hook", say: "Этот маяк боится темноты.", en: "This lighthouse is afraid of the dark.", min: 2.6 },
  { step: "name", say: "Его зовут Финн. Каждую ночь он светит изо всех сил.", en: "His name is Finn. Every night he shines as bright as he can." },
  { step: "ships", say: "Корабли думают, что он им помогает.", en: "The ships think he does it for them." },
  { step: "scared", say: "А ему просто очень страшно.", en: "But really, he's just scared.", tail: 0.5 },
  { step: "storm", say: "Но однажды ночью приходит буря.", en: "Then one night, a storm comes.", tail: 0.5 },
  { step: "strike", say: "Молния! И лампа гаснет.", en: "Lightning! And his lamp goes out.", tail: 0.5 },
  { step: "dark", say: "Темно. Совсем темно.", en: "It is dark. Completely dark.", tail: 0.6 },
  { step: "help", by: "boat", say: "Помогите! Я не вижу берега!", en: "Help! I can't see the shore!", tail: 0.3 },
  { step: "try", say: "Финн хочет помочь. Но света больше нет.", en: "Finn wants to help. But he has no light left.", tail: 0.4 },
  { step: "fly", say: "И тут прилетает крошечный светлячок.", en: "And then, a tiny firefly lands on his nose.", tail: 0.3 },
  { step: "secret", by: "fly", say: "Я тоже боюсь темноты. Поэтому и свечу.", en: "I'm afraid of the dark too. That's why I shine.", tail: 0.5 },
  { step: "call", by: "finn", say: "Эй! Кто ещё боится темноты?", en: "Hey! Who else is afraid of the dark?", tail: 0.7 },
  { step: "answer", say: "Отвечает один огонёк. Потом десять. Потом тысячи!", en: "One light answers. Then ten. Then thousands!", tail: 0.6 },
  { step: "blaze", say: "И Финн сияет ярче, чем когда-либо!", en: "And Finn shines brighter than ever before!", tail: 0.6 },
  { step: "home", say: "Кораблик видит свет и плывёт домой.", en: "The little boat sees the light, and comes home.", tail: 0.4 },
  { step: "still", say: "Финн всё ещё боится темноты.", en: "Finn is still afraid of the dark.", tail: 0.2 },
  { step: "brave", say: "Но смелый не тот, кому не страшно,", en: "But being brave doesn't mean you're not scared." },
  { step: "shine", say: "а тот, кто боится, и всё равно светит.", en: "It means you shine anyway.", tail: 0.6 },
  { step: "end", say: "Спокойной ночи, Финн.", en: "Good night, Finn.", tail: 2.4 },
].map(({ step, ...s }) => ({ ...s, world: { step, lang: STORY_LANG }, look: "own", clean: true, pace: 1.08 }));
/** Who speaks: the narrator is VOICE, the others are another voice, made smaller. */
const CAST = {
  boat: { voice: "F1", pitch: 1.22, pace: 1.15 }, fly: { voice: "F1", pitch: 1.42, pace: 1.02 }, finn: { voice: "M3", pitch: 1.3, pace: 1.1 },
  pixel: { voice: "M3", pitch: 1.22, pace: 1.1 }, turbo: { voice: "M2", pitch: 1.04, pace: 1.22 }, baby: { voice: "F1", pitch: 1.38, pace: 1.05 },
  button: { voice: "M3", pitch: 1.32, pace: 1.08 }, gull: { voice: "F1", pitch: 1.12, pace: 1.12 }, pup: { voice: "F1", pitch: 1.45, pace: 1.0 },
  walrus: { voice: "M2", pitch: 0.86, pace: 0.95 }, kids: { voice: "M1", pitch: 1.38, pace: 1.15 },
};

// a fairy tale: Button, the little penguin who wanted to fly (scripts/story-button.js)
STORIES.button = [
  { step: "hook", say: "Этот пингвин сто раз падал носом в снег. А потом стал самым быстрым во всей ледяной стране!", en: "This penguin fell nose-first into the snow a hundred times. And then he became the fastest in the whole icy land!", min: 4 },
  { step: "land", say: "Далеко-далеко, где всё вокруг из снега и льда, живёт весёлая стая пингвинов.", en: "Far, far away, where everything is made of snow and ice, there lives a happy flock of penguins." },
  { step: "meet", say: "А это Пуговка. Самый маленький пингвинёнок в стае. И самый любопытный.", en: "And this is Button. The smallest little penguin in the flock. And the most curious." },
  { step: "sky", say: "Каждое утро Пуговка смотрит в небо. Там высоко-высоко летают чайки.", en: "Every morning, Button looks up at the sky. Up there, high above, the seagulls fly." },
  { step: "chika", by: "gull", say: "Привет, малыш! Сверху всё видно! Даже край света!", en: "Hi there, little one! You can see everything from up here! Even the end of the world!" },
  { step: "dream", by: "button", say: "Вот бы и мне так… Я тоже хочу летать!", en: "I wish I could do that… I want to fly too!" },
  { step: "laugh", by: "kids", say: "Ха-ха! Пингвины не летают! Все это знают!", en: "Ha ha! Penguins can't fly! Everybody knows that!" },
  { step: "decide", by: "button", say: "А я полечу! Вот увидите!", en: "Well, I will fly! Just you wait and see!", tail: 0.6 },
  { step: "try1", say: "Попытка номер один. Пуговка забирается на самый высокий сугроб.", en: "Try number one. Button climbs up the highest snowdrift." },
  { step: "flap1", by: "button", say: "Раз, два, три… Машу крыльями изо всех сил!", en: "One, two, three… Flapping my wings as hard as I can!" },
  { step: "fall1", say: "Он прыгает… Бум! Прямо носом в снег.", en: "He jumps… Boom! Nose-first into the snow.", tail: 0.8 },
  { step: "ok1", by: "button", say: "Я в порядке! Это была просто разминка!", en: "I'm okay! That was just a warm-up!" },
  { step: "try2", say: "Попытка номер два. Пуговка собирает перья, которые потеряли чайки.", en: "Try number two. Button gathers the feathers that the seagulls lost." },
  { step: "glue", say: "Он прикрепляет их к своим крылышкам. Теперь крылья большие-пребольшие!", en: "He sticks them onto his little wings. Now his wings are big, big, big!" },
  { step: "run2", by: "button", say: "Разбег! Взлёт!", en: "Run-up! Take-off!", tail: 0.8 },
  { step: "slide2", say: "Но вместо неба… Пуговка едет на животе через всю стаю!", en: "But instead of the sky… Button slides on his tummy right through the whole flock!", tail: 0.4 },
  { step: "laugh2", say: "Все хохочут, а перья кружатся в воздухе, как снежинки.", en: "Everyone laughs, and the feathers whirl in the air like snowflakes." },
  { step: "try3", say: "Попытка номер три. Дует сильный ветер. Пуговка поднимает свой шарф, как парус.", en: "Try number three. A strong wind is blowing. Button holds up his scarf like a sail." },
  { step: "lift", say: "И вдруг ветер подхватывает его! Пуговка поднимается в воздух!", en: "And suddenly the wind catches him! Button rises into the air!" },
  { step: "yay", by: "button", say: "Я лечу! Я правда лечу! Я ле…", en: "I'm flying! I'm really flying! I'm fly…", tail: 0.2 },
  { step: "drop", say: "…и ветер стихает. Бух! В сугроб.", en: "…and the wind stops. Thud! Into a snowdrift.", tail: 0.8 },
  { step: "bulk", say: "Попытка номер четыре. Тут приплывает лучший друг Пуговки, маленький тюлень Бульк.", en: "Try number four. Here comes Button's best friend, a little seal named Splash." },
  { step: "bulkSay", by: "pup", say: "Пуговка, вставай мне на хвост! Я тебя подкину высоко-высоко!", en: "Button, stand on my tail! I'll toss you up high, high, high!" },
  { step: "launch", say: "Бульк хлопает хвостом, и Пуговка взлетает, как мячик!", en: "Splash slaps his tail, and Button shoots up like a ball!", tail: 0.4 },
  { step: "arc", by: "button", say: "Ура-а-а! Смотрите все! Я лечу-у-у!", en: "Wheee! Look, everyone! I'm flyyying!", tail: 0.4 },
  { step: "land4", say: "И приземляется… прямо на живот ворчливому дедушке Моржу.", en: "And he lands… right on the tummy of grumpy old Grandpa Walrus.", tail: 0.4 },
  { step: "walrus1", by: "walrus", say: "Хо-хо! Это что за снежок ко мне прилетел?", en: "Ho ho! What kind of snowball just landed on me?" },
  { step: "sad", say: "Пуговка садится рядом. Он устал, и ему очень грустно.", en: "Button sits down next to him. He is tired, and very sad.", tail: 0.6 },
  { step: "sad2", by: "button", say: "Дедушка, почему я не могу летать? Я так стараюсь…", en: "Grandpa, why can't I fly? I try so hard…", tail: 0.4 },
  { step: "wise", by: "walrus", say: "Малыш, каждый летает по-своему. Птицы летают в небе. А кто-то… совсем в другом месте.", en: "Little one, everyone flies in their own way. Birds fly in the sky. And some… fly somewhere else entirely.", tail: 0.5 },
  { step: "think", by: "button", say: "В другом месте? Но где же?", en: "Somewhere else? But where?", tail: 0.6 },
  { step: "hmm", say: "Пуговка думает об этом до самого вечера. И решает: будет ещё одна попытка!", en: "Button thinks about it until evening. And he decides: there will be one more try!" },
  { step: "mount", say: "Попытка номер пять. Ночью он забирается на самую высокую ледяную гору.", en: "Try number five. At night, he climbs to the top of the highest ice mountain." },
  { step: "aurora", say: "А в небе зажигается волшебное сияние. Зелёное, голубое, розовое.", en: "And in the sky, a magical glow lights up. Green, blue and pink.", tail: 1 },
  { step: "jump5", by: "button", say: "Сейчас или никогда!", en: "It's now or never!", tail: 0.6 },
  { step: "slide5", say: "Пуговка прыгает и катится вниз по ледяной горке. Всё быстрее и быстрее!", en: "Button jumps and slides down the icy slide. Faster and faster!", tail: 0.3 },
  { step: "splash", say: "Плюх! Прямо в море!", en: "Splash! Right into the sea!", tail: 1 },
  { step: "under", say: "Сначала Пуговка крепко зажмуривается. А потом открывает глаза…", en: "At first, Button squeezes his eyes shut. And then he opens them…", tail: 1.2 },
  { step: "wow", say: "А под водой целый волшебный мир! Светятся медузы, сверкают рыбки!", en: "And under the water is a whole magical world! Jellyfish glow, and little fish sparkle!", tail: 0.8 },
  { step: "fly", say: "Пуговка взмахивает крыльями и летит! По-настоящему летит, только под водой!", en: "Button flaps his wings, and he flies! He really flies, only under the water!" },
  { step: "joy", by: "button", say: "Я лечу! Это как небо, только мокрое!", en: "I'm flying! It's like the sky, only wet!", tail: 0.5 },
  { step: "loop", say: "Он делает петлю, обгоняет стайку рыбок и кружится среди пузырьков.", en: "He does a loop, races past a school of fish, and twirls among the bubbles.", tail: 0.5 },
  { step: "shadow", say: "Но вдруг на него падает огромная тень…", en: "But suddenly, a huge shadow falls over him…", tail: 1 },
  { step: "orca", say: "Это касатка! Большая и очень голодная!", en: "It's an orca! Big and very hungry!", tail: 0.6 },
  { step: "chase", say: "Касатка бросается за ним! Пуговка мчится изо всех сил!", en: "The orca rushes after him! Button speeds away as fast as he can!" },
  { step: "arches", say: "Он ныряет под ледяные арки. Вправо, влево, вниз!", en: "He dives under the ice arches. Right, left, down!" },
  { step: "stuck", say: "А касатка слишком большая. Она застревает во льду!", en: "But the orca is too big. She gets stuck in the ice!", tail: 0.6 },
  { step: "bye", by: "button", say: "Пока-пока, большая рыба!", en: "Bye-bye, big fish!", tail: 0.6 },
  { step: "shore", say: "Пуговка выпрыгивает на берег. Но вся стая уже спит. Никто не видел, как он летал.", en: "Button hops back out onto the shore. But the whole flock is already asleep. Nobody saw him fly." },
  { step: "storm", say: "На следующий день начинается сильная метель.", en: "The next day, a big snowstorm begins.", tail: 0.6 },
  { step: "crack", say: "Лёд трещит. Крак! Льдина под тюленем Бульком раскалывается!", en: "The ice creaks. Crack! The ice floe under little Splash breaks apart!", tail: 0.4 },
  { step: "fall", say: "Бульк падает в воду, и течение утаскивает его под лёд!", en: "Splash falls into the water, and the current pulls him under the ice!", tail: 0.5 },
  { step: "help", by: "pup", say: "Помогите! Здесь темно! Я не вижу, куда плыть!", en: "Help! It's dark down here! I can't see where to swim!" },
  { step: "gull", by: "gull", say: "Я не умею нырять так глубоко! Кто-нибудь, помогите!", en: "I can't dive that deep! Somebody, help!" },
  { step: "dive", by: "button", say: "Держись, Бульк! Я лечу!", en: "Hold on, Splash! I'm flying to you!", tail: 1.4 },
  { step: "rescue", say: "Пуговка летит под водой быстрее любой рыбы!", en: "Button flies under the water faster than any fish!", tail: 0.4 },
  { step: "find", say: "Он находит Булька в темноте и показывает ему дорогу к свету.", en: "He finds Splash in the dark and shows him the way to the light." },
  { step: "out", say: "Ещё чуть-чуть… Вот она, полынья! Бульк спасён!", en: "Just a little more… There's the hole in the ice! Splash is saved!", tail: 0.6, sfx: "pop" },
  { step: "cheer", say: "Вся стая видела это! Пингвины хлопают крыльями и кричат: ура!", en: "The whole flock saw it! The penguins flap their wings and shout: hooray!", sfx: "fanfare", tail: 0.8 },
  { step: "sorry", by: "kids", say: "Пуговка, прости, что мы смеялись! Ты летаешь лучше всех!", en: "Button, we're sorry we laughed! You fly better than anyone!" },
  { step: "chika2", by: "gull", say: "Ты летаешь под водой! Даже я так не умею!", en: "You fly under the water! Even I can't do that!" },
  { step: "walrus2", by: "walrus", say: "Хо-хо! Я же говорил. Каждый летает по-своему.", en: "Ho ho! I told you so. Everyone flies in their own way." },
  { step: "thanks", by: "pup", say: "Спасибо, Пуговка! Ты мой самый настоящий герой!", en: "Thank you, Button! You're my real hero!", tail: 0.6 },
  { step: "night", say: "А ночью в небе снова танцует сияние. Пуговка смотрит на него и улыбается.", en: "And at night, the magical glow dances in the sky again. Button looks up at it and smiles.", tail: 1 },
  { step: "moral", say: "Не нужно быть таким, как все, чтобы летать. Нужно просто найти своё небо.", en: "You don't have to be like everyone else to fly. You just have to find your own sky.", tail: 1 },
  { step: "end", say: "И Пуговка своё небо нашёл. Оно синее, глубокое… и немножко мокрое!", en: "And Button found his sky. It's blue, and deep… and just a little bit wet!", tail: 2.6 },
].map(({ step, ...s }) => ({ ...s, world: { step, lang: STORY_LANG, by: s.by }, look: "own", clean: true, pace: 1.06 }));

// a story about cars, nothing to do with the game: Pixel, the slowest little car in town (scripts/story-pixel.js)
STORIES.pixel = [
  { step: "hook", say: "Эта машинка приехала последней. Но о ней говорит весь город!", en: "This little car came in last. But the whole town is talking about him!", min: 3 },
  { step: "name", say: "Это Пиксель. Он маленький, старенький и очень медленный.", en: "This is Pixel. He's small, he's old, and he's very slow." },
  { step: "race", say: "Сегодня большая гонка. Победитель получит золотой кубок!", en: "Today is the big race. The winner gets a golden cup!" },
  { step: "turbo", by: "turbo", say: "Эй, улитка! Ты даже до финиша не доедешь!", en: "Hey, snail! You won't even make it to the finish!", tail: 0.3 },
  { step: "small", by: "pixel", say: "Я постараюсь…", en: "I'll do my best…", tail: 0.5 },
  { step: "go", say: "Три! Два! Один! Старт!", en: "Three! Two! One! Go!", sfx: "boom", tail: 0.6 },
  { step: "fast", say: "Все уносятся вперёд. А Пиксель пыхтит позади.", en: "Everyone races ahead. And Pixel puffs along behind.", tail: 0.4 },
  { step: "cry", say: "Вдруг он слышит, как кто-то плачет.", en: "Suddenly, he hears someone crying.", tail: 0.4 },
  { step: "help", by: "baby", say: "Помогите! Я застрял!", en: "Help! I'm stuck!", tail: 0.5 },
  { step: "choice", say: "До финиша ещё далеко. Если остановиться, точно проиграешь.", en: "The finish is still far away. If he stops, he will surely lose.", tail: 0.4 },
  { step: "stop", say: "Пиксель смотрит на дорогу… и поворачивает к малышу.", en: "Pixel looks at the road… and turns toward the little one.", tail: 0.4 },
  { step: "hold", by: "pixel", say: "Держись, малыш! Сейчас вытащу!", en: "Hold on, little one! I'll pull you out!", tail: 0.3 },
  { step: "pull", say: "Он тянет изо всех сил. Колёса буксуют. Ещё чуть-чуть…", en: "He pulls with all his might. The wheels spin. Just a little more…", tail: 0.4 },
  { step: "out", say: "Плюх! Тракторёнок свободен!", en: "Splash! The little tractor is free!", sfx: "pop", tail: 0.5 },
  { step: "thanks", by: "baby", say: "Спасибо! Ты самый лучший!", en: "Thank you! You're the best!", tail: 0.4 },
  { step: "last", say: "Пиксель приезжает на финиш последним.", en: "Pixel crosses the finish line last.", tail: 0.6 },
  { step: "laugh", by: "turbo", say: "Ха-ха! Улитка всё-таки доползла!", en: "Ha ha! The snail made it after all!", tail: 0.4 },
  { step: "twist", say: "Но тут к финишу подъезжает целая колонна тракторов!", en: "But then a whole line of tractors rolls up to the finish!", tail: 1.2 },
  { step: "family", say: "Это семья малыша. Они приехали сказать спасибо!", en: "It's the little one's family. They came to say thank you!", tail: 0.4 },
  { step: "cheer", say: "Би-би! Все сигналят Пикселю!", en: "Beep beep! Everyone honks for Pixel!", sfx: "fanfare", tail: 0.8 },
  { step: "shame", say: "А Турбо смотрит на свой кубок… и ему почему-то совсем не весело.", en: "And Turbo looks at his cup… and somehow, he doesn't feel happy at all.", tail: 0.5 },
  { step: "ask", by: "turbo", say: "Слушай… А можно в следующий раз я поеду с тобой?", en: "Hey… Next time, can I ride with you?", tail: 0.4 },
  { step: "yes", by: "pixel", say: "Конечно! Вместе веселее!", en: "Of course! It's more fun together!", tail: 0.5 },
  { step: "moral", say: "Иногда, чтобы стать настоящим победителем, нужно остановиться и помочь.", en: "Sometimes, to be a real winner, you have to stop and help.", tail: 0.6 },
  { step: "end", say: "Пиксель. Самая медленная машинка в городе. И самая любимая.", en: "Pixel. The slowest little car in town. And the most loved.", tail: 2.4 },
].map(({ step, ...s }) => ({ ...s, world: { step, lang: STORY_LANG, by: s.by }, look: "own", clean: true, pace: 1.1 }));

// a date, and a factory that will not wait
STORIES.date = [
  { art: "date", big: ["ОНА ИЛИ", "ЗАВОД?"], bigEn: ["HER OR THE", "FACTORY?"], say: "Первое свидание. Всё идёт отлично.", en: "First date. It's going great.", sfx: "ding", min: 1.8 },
  { art: "askface", say: "Она спрашивает: о чём ты думаешь?", en: "She asks: what are you thinking about?" },
  { art: "date", lie: true, emoji: "😇", say: "Только о тебе, любимая!", en: "Only about you, babe!" },
  { clip: "tour/tour", emoji: "🏭", from: 5, say: "А сам думаешь: третья линия простаивает!", en: "But in your head: line three is idle!", sfx: "boom" },
  { art: "askface", angry: true, emoji: "😡", say: "Опять телефон?! Или я, или твой завод!", en: "Phone again?! It's me or your factory!", sfx: "boom" },
  { art: "think", say: "Ты думаешь. Очень долго думаешь.", en: "You think. You think really hard." },
  { art: "splash", say: "И получаешь стакан воды в лицо.", en: "And you get a glass of water in the face.", sfx: "crash", min: 2 },
  { art: "week", say: "Через неделю она звонит: как открыть вторую линию?", en: "A week later she calls: how do I open a second line?", sfx: "coins" },
  { art: "date", phones: true, emoji: "😍", say: "Теперь у вас идеальные свидания.", en: "Now your dates are perfect." },
  { art: "logo", say: "Idle Car Empire. Осторожно, заразно!", en: "Idle Car Empire. Warning: it's contagious!", voice: "Айдл Кар Эмпайр. Осторожно, заразно!", sfx: "fanfare", tail: 0.3 },
  { art: "play", say: "Бесплатно в Google Play. Отметь того, кто вечно в телефоне!", en: "Free on Google Play. Tag someone who's always on their phone!", voice: "Бесплатно в Гугл Плей. Отметь того, кто вечно в телефоне!", tail: 1.6 },
];

// a call to install the game and play it
STORIES.invite = [
  { art: "invite", big: ["ТЫ ЕЩЁ", "НЕ ИГРАЕШЬ?!"], bigEn: ["YOU'RE NOT", "PLAYING YET?!"], say: "Ты ещё не играешь?", en: "You're not playing yet?", sfx: "boom", min: 1.4 },
  { clip: "growth/now", from: 2, full: true, big: ["ПОСТРОЙ", "СВОЙ ЗАВОД!"], bigEn: ["BUILD YOUR", "OWN FACTORY!"], say: "Построй свой автозавод!", en: "Build your own car factory!", sfx: "boom", min: 1.6 },
  { clip: "tour/tour", emoji: "🏭", from: 5, say: "Idle Car Empire, бесплатная игра про автозавод.", en: "Idle Car Empire is a free car factory game.", voice: "Айдл Кар Эмпайр, бесплатная игра про автозавод." },
  { clip: "winter/summer", emoji: "🚚", say: "Строй цеха, дороги и грузовики.", en: "Build plants, roads and trucks." },
  { clip: "race/follow", emoji: "🏁", from: 8, say: "Устраивай гонки на своих машинах.", en: "Race the cars you build." },
  { clip: "rival/story", emoji: "😏", from: 0.3, say: "Обгони богатого конкурента Отто.", en: "Beat the rich rival, Otto." },
  { clip: "offline/back", emoji: "💰", from: 4.6, say: "Завод зарабатывает, даже когда ты спишь.", en: "Your factory earns even while you sleep.", sfx: "coins" },
  { art: "logo", say: "Установи игру прямо сейчас!", en: "Install the game right now!", sfx: "fanfare", tail: 0.3 },
  { art: "play", say: "Бесплатно в Google Play. Напиши в комментариях свой уровень!", en: "Free on Google Play. Tell us your level in the comments!", voice: "Бесплатно в Гугл Плей. Напиши в комментариях свой уровень!", tail: 1.8 },
];

// the CEO who laughed at a tiny factory
STORIES.rival = [
  { art: "ceoVsYou", big: ["ОН СМЕЯЛСЯ", "НАД ЗАВОДОМ…"], bigEn: ["HE LAUGHED", "AT MY FACTORY…"], say: "Он смеялся над заводом", en: "He laughed at my factory", sfx: "boom", min: 1.4 },
  { clip: "rival/line", from: 0.3, full: true, big: ["…А ПОТОМ", "ЭТО!"], bigEn: ["…THEN", "THIS!"], say: "а потом увидел вот это!", en: "then he saw this!", sfx: "boom", min: 1.8 },
  { art: "ceo", say: "Директор Отто Кайзер богат, и у него огромный завод.", en: "CEO Otto Kaiser is rich, and he owns a huge factory." },
  { clip: "rival/story", from: 0.3, emoji: "💬", say: "Он пишет тебе: двадцать пять машин? Мило.", en: "He writes to you: 25 cars? Cute." },
  { art: "tiny", say: "Твой завод крошечный, и Отто хохочет.", en: "Your factory is tiny, and Otto is roaring with laughter." },
  { art: "idea", say: "Но ты не обижаешься. Ты строишь!", en: "But you don't get upset. You build!", sfx: "ding" },
  { clip: "research/lab", emoji: "🔬", from: 2, say: "Изучаешь новые технологии,", en: "You research new technology," },
  { clip: "rival/story", emoji: "😒", from: 4, say: "и Отто уже пишет: ладно, ты компания.", en: "and soon Otto writes: fine, you are a company." },
  { clip: "rival/story", emoji: "😨", from: 7, say: "Потом ему докладывают: тысяча долларов в секунду.", en: "Then he hears: a thousand dollars a second." },
  { art: "ceoWorried", say: "И он отправляет шпиона сфотографировать твой завод!", en: "And he sends a spy to photograph your factory!" },
  { art: "laugh", say: "Теперь смеёшься ты!", en: "Now you are the one laughing!", sfx: "fanfare" },
  { art: "logo", say: "Сможешь обогнать Отто? Idle Car Empire!", en: "Can you beat Otto? Idle Car Empire!", voice: "Сможешь обогнать Отто? Айдл Кар Эмпайр!", sfx: "fanfare", tail: 0.4 },
  { art: "play", say: "Бесплатно в Google Play.", en: "Free on Google Play.", voice: "Бесплатно в Гугл Плей.", tail: 1.6 },
];

const SCENES = STORIES[STORY].map((s) => (STORY_LANG === "en" ? { ...s, say: s.en, voice: s.voiceEn, big: s.bigEn } : s));
if (STORY === "viral" && STORY_LANG !== "en") throw new Error("STORY=" + STORY + " is English only");

/** Each line as a WAV file, read by the Supertonic voice model. */
async function speak() {
  const voiced = SONG || SCENES.some((s) => !s.silent);
  const st = voiced && (await import(pathToFileURL(join(TTS, "runtime", "helper.js")).href));
  const tts = voiced && (await st.loadTextToSpeech(join(TTS, "model", "onnx")));
  const style = voiced && st.loadVoiceStyle([join(TTS, "model", "voice_styles", VOICE + ".json")]);
  if (SONG && !process.env.STILLS && !process.env.COVER) {
    mkdirSync(join(WORK, "spoken"), { recursive: true });
    const { wave, rate, log } = await singSong(STORY, STORY_LANG, async (text, pace) => {
      // each word is spoken once and kept
      const kept = join(WORK, "spoken", createHash("sha1").update([STORY_LANG, VOICE, pace, text].join("|")).digest("hex") + ".f32");
      if (existsSync(kept)) return { wave: new Float32Array(new Uint8Array(readFileSync(kept)).buffer), rate: tts.sampleRate };
      const { wav, duration } = await tts.call(text, STORY_LANG, style, 16, pace);
      const wave = Float32Array.from(wav.slice(0, Math.floor(tts.sampleRate * duration[0])));
      writeFileSync(kept, Buffer.from(wave.buffer));
      return { wave, rate: tts.sampleRate };
    }, SUNG, { words: !process.env.DEMO, lines: !process.env.RECORD });
    if (process.env.RECORD) writeFileSync(join(WORK, "record.wav"), readFileSync(process.env.RECORD));
    st.writeWavFile(join(WORK, "song.wav"), [...wave], rate);
    console.log("song: " + log.join("\n  "));
    if (process.env.SONG_ONLY) process.exit();
  }
  for (const [i, scene] of SCENES.entries()) {
    if (scene.silent) {
      // a scene without a voice: 0.1 s of silence (16 kHz, 16 bit, mono WAV)
      const wav = Buffer.alloc(44 + 3200);
      wav.write("RIFF", 0);
      wav.writeUInt32LE(36 + 3200, 4);
      wav.write("WAVEfmt ", 8);
      wav.writeUInt32LE(16, 16);
      wav.writeUInt16LE(1, 20);
      wav.writeUInt16LE(1, 22);
      wav.writeUInt32LE(16000, 24);
      wav.writeUInt32LE(32000, 28);
      wav.writeUInt16LE(2, 32);
      wav.writeUInt16LE(16, 34);
      wav.write("data", 36);
      wav.writeUInt32LE(3200, 40);
      writeFileSync(join(WORK, i + ".wav"), wav);
      continue;
    }
    const who = CAST[scene.by];
    const as = who ? st.loadVoiceStyle([join(TTS, "model", "voice_styles", who.voice + ".json")]) : style;
    const { wav, duration } = await tts.call(scene.voice ?? scene.say, STORY_LANG, as, 16, who ? who.pace / who.pitch : (scene.pace ?? 1.25));
    // played faster, a voice sounds smaller
    st.writeWavFile(join(WORK, i + ".wav"), wav.slice(0, Math.floor(tts.sampleRate * duration[0])), Math.round(tts.sampleRate * (who?.pitch ?? 1)));
  }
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
await speak();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--autoplay-policy=no-user-gesture-required", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const usesWorld = SCENES.some((s) => s.world);
const world = usesWorld && (await build({ entryPoints: [join(ROOT, "scripts", ["space", "tale", "punch", "pixel", "button"].includes(PICTURES) || SONG ? `story-${PICTURES}.js` : "story-world.js")], bundle: true, write: false, format: "iife", globalName: "World" }));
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
if (world) await page.addScriptTag({ content: world.outputFiles[0].text });
if (STORY === "toon") await page.addScriptTag({ path: join(ROOT, "scripts", "story-toon.js") });
await page.addScriptTag({ path: join(ROOT, "scripts", "story-art.js") });
const result = await page.evaluate(
  async ({ scenes, ...options }) => window.makeStory(scenes, options),
  { scenes: SCENES, words: WORDS[STORY_LANG], stills: process.env.STILLS?.includes(",") ? process.env.STILLS.split(",").map(Number) : !!process.env.STILLS, cover: process.env.COVER ? Number(process.env.COVER) : null, bitrate: Number(process.env.VIDEO_BPS) || 1_350_000, demo: !!process.env.DEMO, recorded: SONG && !process.env.DEMO && !!process.env.RECORD },
);
if (process.env.DEMO) {
  // only the song, for the singing model: two channels of 32 bit floats, one after the other
  writeFileSync(join(WORK, `demo-${STORY}-${STORY_LANG}.f32`), Buffer.from(result.data, "base64"));
  writeFileSync(join(WORK, `demo-${STORY}-${STORY_LANG}.json`), JSON.stringify(songBrief(STORY, STORY_LANG), null, 1));
  await browser.close();
  process.exit();
}
const name = process.env.COVER ? `cover-${TAG}${STORY_LANG}.png` : process.env.STILLS ? `stills-${TAG}${STORY_LANG}.png` : `idle-car-empire-story-${TAG}${STORY_LANG}.mp4`;
writeFileSync(join(WORK, name), Buffer.from(result.data, "base64"));
console.log(`story: ${name} written, ${result.seconds.toFixed(1)} s`);
await browser.close();
