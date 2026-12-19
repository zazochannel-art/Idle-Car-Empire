// The song of STORY=bus in scripts/story-video.mjs: an original nursery song about colors. A little
// white bus meets four big balls; a baby dinosaur hops out of each and the bus takes its color.
// A line is eight beats; a chunk is [words, syllables, "color" for the word to paint].
import { singChunk } from "./story-sing.mjs";

const BPM = 140;
const BEAT_S = 60 / BPM;
const COLORS = ["red", "yellow", "green", "blue"];
const SEVEN = [0, 1, 2, 3, 4, 5, 6];
const ON_THE = [0, 1, 1.5, 2, 3, 4, 5, 6];
const EN_A = (color, syllables = 1) => [["Roll", 1], ["roll", 1], ["roll", 1], ["the ball", 2], ["is", 1], [color, syllables, "color"]];
const WORDS = {
  en: {
    title: ["COLOR BUS!"], hook: "Beep beep! Here comes the color bus!", bye: "Bye bye!", end: ["BYE BYE!"],
    names: ["RED", "YELLOW", "GREEN", "BLUE"],
    verses: [
      [[SEVEN, EN_A("red")], [ON_THE, [["Hop", 1], ["on the", 2], ["bus", 1], ["and nod", 2], ["your head", 2]]]],
      [[[...SEVEN, 7], EN_A("yellow", 2)], [[...ON_THE, 7], [["Hop", 1], ["on the", 2], ["bus", 1], ["you", 1], ["happy", 2], ["fellow", 2]]]],
      [[SEVEN, EN_A("green")], [ON_THE, [["Hop", 1], ["on the", 2], ["bus", 1], ["the best", 2], ["you've seen", 2]]]],
      [[SEVEN, EN_A("blue")], [ON_THE, [["Hop", 1], ["on the", 2], ["bus", 1], ["there's room", 2], ["for you", 2]]]],
    ],
    outro: [[SEVEN, [["Red", 1], ["and", 1], ["yellow", 2], ["green", 1], ["and", 1], ["blue", 1]]], [SEVEN, [["Rainbow", 2], ["bus", 1], ["we love", 2], ["you too", 2]]]],
  },
  ru: {
    title: ["ЦВЕТНОЙ", "АВТОБУС!"], hook: "Би-бип! Едет цветной автобус!", bye: "Пока-пока!", end: ["ПОКА-ПОКА!"],
    names: ["КРАСНЫЙ", "ЖЁЛТЫЙ", "ЗЕЛЁНЫЙ", "СИНИЙ"],
    verses: [
      [[SEVEN, [["Красный", 2, "color"], ["мячик", 2], ["прыг", 1], ["прыг", 1], ["прыг", 1]]], [SEVEN, [["Сел", 1], ["в автобус", 3], ["в тот же", 2], ["миг", 1]]]],
      [[SEVEN, [["Жёлтый", 2, "color"], ["мячик", 2], ["скок", 1], ["скок", 1], ["скок", 1]]], [SEVEN, [["Сел", 1], ["в автобус", 3], ["на часок", 3]]]],
      [[SEVEN, [["А", 1], ["зелёный", 3, "color"], ["топ", 1], ["топ", 1], ["топ", 1]]], [SEVEN, [["Влез", 1], ["в автобус", 3], ["прыг", 1], ["и хлоп", 2]]]],
      [[SEVEN, [["Синий", 2, "color"], ["мячик", 2], ["бом", 1], ["бом", 1], ["бом", 1]]], [SEVEN, [["Вместе", 2], ["песенку", 3], ["поём", 2]]]],
    ],
    outro: [[SEVEN, [["Красный", 2], ["жёлтый", 2], ["синий", 2], ["цвет", 1]]], [SEVEN, [["Всем", 1], ["зелёный", 3], ["шлёт", 1], ["привет", 2]]]],
  },
};
const DEGREES = { 1: 0, 2: 2, 3: 4, 5: 7, 6: 9 };
const TUNE = [{ 0: 3, 1: 5, 1.5: 5, 2: 5, 3: 6, 4: 5, 5: 3, 6: 2, 7: 2 }, { 0: 3, 1: 5, 1.5: 5, 2: 5, 3: 6, 4: 5, 5: 2, 6: 1, 7: 1 }];
/** Part lengths in beats: the opening, four verses, the rainbow, good-bye. */
const PARTS = [8, 16, 16, 16, 16, 16, 7];
/** The key of each part, in half steps above A: it climbs a step in the middle. */
const KEYS = [1, 1, 1, 3, 3, 3, 3];
const starts = PARTS.map((_, i) => PARTS.slice(0, i).reduce((a, b) => a + b, 0));

const sung = (lines, part) =>
  lines.map(([beats, chunks], row) => {
    let n = 0;
    return chunks.map(([text, syllables, paint]) => {
      const notes = Array.from({ length: syllables }, (_, i) => {
        const from = beats[n + i];
        const to = beats[n + i + 1] ?? 7.75;
        return { at: (starts[part] + row * 8 + from) * BEAT_S, long: (to - from) * BEAT_S * 0.94, half: KEYS[part] + DEGREES[TUNE[row][from]] };
      });
      n += syllables;
      return { text, paint: !!paint, notes };
    });
  });

/** The two halves of a line, each said in one breath; the second starts with the chunk on this beat. */
const halves = (row, lang, line) => {
  const on = (c) => Math.round(c.notes[0].at / BEAT_S - line);
  const at = lang === "en" ? (row[0].text === "Red" ? 4 : 3) : row[0].text === "Вместе" ? 2 : 4;
  const parts = [row.filter((c) => on(c) < at), row.filter((c) => on(c) >= at)];
  return parts.map((chunks, i) => {
    const same = chunks.length === 3 && chunks.every((c) => c.text.toLowerCase() === chunks[0].text.toLowerCase());
    return { chunks, text: chunks.map((c) => c.text).join(same ? ", " : " ") + (i ? "!" : ","), at: (line + (i ? at : 0)) * BEAT_S, room: (i ? 7.6 - at : at - 0.1) * BEAT_S };
  });
};

/** The scenes for story-video.mjs. */
export function busScenes(lang, melodic = false) {
  const w = WORDS[lang];
  /** A spoken half line is quicker than its notes: light up the words with the voice. */
  const shown = (lines, part) => {
    const rows = sung(lines, part);
    if (!melodic) rows.forEach((row, i) => halves(row, lang, starts[part] + i * 8).forEach((h) => h.chunks.forEach((c) => (c.show = h.at + (c.notes[0].at - h.at) * 0.72))));
    return rows;
  };
  const song = { beat: BEAT_S, starts: starts.map((b) => b * BEAT_S), parts: PARTS, keys: KEYS, colors: COLORS, names: w.names };
  return PARTS.map((beats, part) => ({
    world: { part, song, title: part === 0 ? w.title : part === 6 ? w.end : null, rows: part === 0 || part === 6 ? null : shown(part === 5 ? w.outro : w.verses[part - 1], part) },
    look: "own",
    clean: true,
    silent: true,
    say: "",
    en: "",
    min: beats * BEAT_S,
  }));
}

/** The whole singing part as one track; `speak(text, pace)` gives { wave, rate }. */
export async function singBus(lang, speak, melodic = false, { words = true, lines = true } = {}) {
  const w = WORDS[lang];
  const total = (starts.at(-1) + PARTS.at(-1)) * BEAT_S;
  let out = null;
  let rate = 0;
  const put = (wave, at, gain = 1) => {
    const from = Math.round(at * rate);
    for (let i = 0; i < wave.length; i++) if (from + i >= 0 && from + i < out.length) out[from + i] += wave[i] * gain;
  };
  const known = new Map();
  const say = async (text, pace) => {
    const key = text + pace;
    if (!known.has(key)) known.set(key, await speak(text, pace));
    const s = known.get(key);
    rate = s.rate;
    out ??= new Float32Array(Math.ceil(total * rate));
    return s.wave;
  };
  /** Without the silence around it. */
  const tight = (x) => {
    let a = 0;
    let b = x.length - 1;
    while (a < b && Math.abs(x[a]) < 0.012) a++;
    while (b > a && Math.abs(x[b]) < 0.012) b--;
    return x.slice(Math.max(0, a - 300), b + 900);
  };
  // spoken words, a little higher than the model's own voice
  const spoken = async (text, at, room) => {
    const x = await say(text, 0.85);
    let a = 0;
    let b = x.length - 1;
    while (a < b && Math.abs(x[a]) < 0.01) a++;
    while (b > a && Math.abs(x[b]) < 0.01) b--;
    const up = Math.max(1.2, (b - a) / rate / room);
    const wave = new Float32Array(Math.floor((b - a) / up));
    let top = 0;
    for (let i = 0; i < wave.length; i++) top = Math.max(top, Math.abs((wave[i] = x[a + Math.floor(i * up)])));
    put(wave, at, 0.55 / top);
    return wave.length / rate;
  };
  const log = [];
  await say(w.hook, 0.85);
  if (words) log.push("hook " + (await spoken(w.hook, 0.12, 3.2)).toFixed(2) + " s");
  if (!lines) log.push("the song is sung elsewhere");
  else if (!melodic) {
    // the model's own voice, untouched: only its pace is chosen, so that each half line fits its beats
    const slow = [];
    for (let part = 1; part <= 5; part++)
      for (const [row, line] of sung(part === 5 ? w.outro : w.verses[part - 1], part).entries())
        for (const h of halves(line, lang, starts[part] + row * 8)) {
          let pace = 0.76;
          let x = tight(await say(h.text, pace));
          for (let n = 0; n < 4 && x.length / rate > h.room; n++) {
            pace = Math.round(pace * Math.max(1.06, (x.length / rate / h.room) * 1.03) * 100) / 100;
            x = tight(await say(h.text, pace));
          }
          let top = 0;
          for (const v of x) top = Math.max(top, Math.abs(v));
          put(x, h.at, 0.62 / top);
          slow.push(`${h.text} ${(x.length / rate).toFixed(2)}/${h.room.toFixed(2)} x${pace}`);
        }
    log.push(...slow);
  } else for (let part = 1; part <= 5; part++)
    for (const chunk of sung(part === 5 ? w.outro : w.verses[part - 1], part).flat()) {
      const x = await say(chunk.text + "!", 1);
      const { start, wave } = singChunk(x, rate, chunk.notes.map((n) => ({ ...n, hz: 220 * 2 ** (n.half / 12) })));
      put(wave, start);
      // a second child, a touch late
      put(singChunk(x, rate, chunk.notes.map((n) => ({ ...n, hz: 220 * 2 ** ((n.half + 0.09) / 12) })), 1.24).wave, start + 0.018, 0.4);
    }
  if (words) log.push("bye " + (await spoken(w.bye, starts[6] * BEAT_S + 0.1, 1.6)).toFixed(2) + " s");
  return { wave: out, rate, log };
}
