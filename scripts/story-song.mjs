// The nursery songs of scripts/story-video.mjs, all original: STORY=bus (colors), train (animal sounds)
// and sea (counting to four). Each has an opening, four verses of two lines, a chorus and a good-bye.
// A line is eight beats; a chunk is [words, syllables, "color" for the word to paint, "row" to begin the
// second row of the picture].
import { singChunk } from "./story-sing.mjs";

const SEVEN = [0, 1, 2, 3, 4, 5, 6];
const EIGHT = [...SEVEN, 7];
const ON_THE = [0, 1, 1.5, 2, 3, 4, 5, 6];
/** "It's a duck: quack, quack, quack!" */
const ITS_A = [0, 1, 2, 4, 5, 6];
const EN_A = (color, syllables = 1) => [["Roll", 1], ["roll", 1], ["roll", 1], ["the ball", 2], ["is", 1], [color, syllables, "color"]];
const BUS = {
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
    sing: ["Roll, roll, roll, the ball is red!", "Hop on the bus and nod your head!", "Roll, roll, roll, the ball is yellow!", "Hop on the bus, you happy fellow!", "Roll, roll, roll, the ball is green!", "Hop on the bus, the best you've seen!", "Roll, roll, roll, the ball is blue!", "Hop on the bus, there's room for you!", "Red and yellow, green and blue!", "Rainbow bus, we love you too!"],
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
    sing: ["Красный мячик, прыг, прыг, прыг!", "Сел в автобус в тот же миг!", "Жёлтый мячик, скок, скок, скок!", "Сел в автобус на часок!", "А зелёный: топ, топ, топ!", "Влез в автобус, прыг и хлоп!", "Синий мячик, бом, бом, бом!", "Вместе песенку поём!", "Красный, жёлтый, синий цвет!", "Всем зелёный шлёт привет!"],
  },
};

const three = (word) => [[word, 1], [word.toLowerCase(), 1], [word.toLowerCase(), 1]];
const CHOO = (...rest) => [["Choo", 1], ["choo", 1], ["train", 1], ...rest];
const CHUH = (...rest) => [...three("Чух"), ...rest];
const TRAIN = {
  en: {
    title: ["ANIMAL", "TRAIN!"], hook: "Choo choo! All aboard the animal train!", bye: "Bye bye!", end: ["BYE BYE!"],
    names: ["QUACK!", "MOO!", "RIBBIT!", "ROAR!"],
    verses: [
      [[SEVEN, CHOO(["who's on", 2], ["the track", 2])], [ITS_A, [["It's a", 2], ["duck", 1, "color"], ["quack", 1, "", "row"], ["quack", 1], ["quack", 1]]]],
      [[SEVEN, CHOO(["who waits", 2], ["for you", 2])], [ITS_A, [["It's a", 2], ["cow", 1, "color"], ["moo", 1, "", "row"], ["moo", 1], ["moo", 1]]]],
      [[SEVEN, CHOO(["who's by", 2], ["the log", 2])], [SEVEN, [["Ribbit", 2], ["ribbit", 2], ["it's a", 2, "", "row"], ["frog", 1, "color"]]]],
      [[SEVEN, CHOO(["just one", 2], ["seat more", 2])], [SEVEN, [["It's a", 2], ["lion", 2, "color"], ["hear", 1, "", "row"], ["him", 1], ["roar", 1]]]],
    ],
    outro: [[EIGHT, [["Duck", 1], ["and cow", 2], ["and frog", 2, "", "row"], ["and lion", 3]]], [EIGHT, [["All", 1], ["aboard", 2], ["the train", 2, "", "row"], ["is flying", 3]]]],
    sing: ["Choo, choo, train, who's on the track?", "It's a duck! Quack, quack, quack!", "Choo, choo, train, who waits for you?", "It's a cow! Moo, moo, moo!", "Choo, choo, train, who's by the log?", "Ribbit, ribbit, it's a frog!", "Choo, choo, train, just one seat more!", "It's a lion, hear him roar!", "Duck and cow and frog and lion!", "All aboard, the train is flying!"],
  },
  ru: {
    title: ["ВЕСЁЛЫЙ", "ПОЕЗД!"], hook: "Чух-чух! Едет весёлый поезд!", bye: "Пока-пока!", end: ["ПОКА-ПОКА!"],
    names: ["КРЯ!", "МУ!", "КВА!", "Р-Р-Р!"],
    verses: [
      [[SEVEN, CHUH(["кто", 1], ["у пруда", 3])], [SEVEN, [...three("Кря"), ["плывёт", 2, "", "row"], ["сюда", 2]]]],
      [[SEVEN, CHUH(["кто", 1], ["на лугу", 3])], [SEVEN, [["Вот", 1], ["корова", 3, "color"], ["му", 1, "", "row"], ["му", 1], ["му", 1]]]],
      [[SEVEN, CHUH(["шумит", 2], ["трава", 2])], [SEVEN, [["А", 1], ["лягушка", 3, "color"], ["ква", 1, "", "row"], ["ква", 1], ["ква", 1]]]],
      [[SEVEN, CHUH(["кто там", 2], ["ревёт", 2])], [SEVEN, [["Это", 2], ["лев", 1, "color"], ["нас всех", 2, "", "row"], ["зовёт", 2]]]],
    ],
    outro: [[SEVEN, [["Паровозик", 4], ["выше", 2, "", "row"], ["ввысь", 1]]], [SEVEN, [["Вместе", 2], ["к звёздам", 2], ["понеслись", 3, "", "row"]]]],
    sing: ["Чух, чух, чух, кто у пруда?", "Кря, кря, кря, плывёт сюда!", "Чух, чух, чух, кто на лугу?", "Вот корова: му, му, му!", "Чух, чух, чух, шумит трава!", "А лягушка: ква, ква, ква!", "Чух, чух, чух, кто там ревёт?", "Это лев нас всех зовёт!", "Паровозик, выше, ввысь!", "Вместе к звёздам понеслись!"],
  },
};
const SEA = {
  en: {
    title: ["LET'S COUNT", "IN THE SEA!"], hook: "Splash! Let's count in the sea!", bye: "Bye bye!", end: ["BYE BYE!"],
    names: ["ONE", "TWO", "THREE", "FOUR"],
    verses: [
      [[SEVEN, [...three("One"), ["a big", 2, "", "row"], ["blue", 1], ["whale", 1, "color"]]], [SEVEN, [...three("Swish"), ["he wags", 2, "", "row"], ["his tail", 2]]]],
      [[SEVEN, [...three("Two"), ["two", 1, "", "row"], ["crabs", 1, "color"], ["at play", 2]]], [SEVEN, [...three("Click"), ["they dance", 2, "", "row"], ["all day", 2]]]],
      [[SEVEN, [...three("Three"), ["three", 1, "", "row"], ["fish", 1, "color"], ["in line", 2]]], [SEVEN, [...three("Blub"), ["they swim", 2, "", "row"], ["so fine", 2]]]],
      [[SEVEN, [...three("Four"), ["four", 1, "", "row"], ["stars", 1, "color"], ["below", 2]]], [SEVEN, [...three("Blink"), ["they shine", 2, "", "row"], ["and glow", 2]]]],
    ],
    outro: [[SEVEN, [["One", 1], ["and two", 2], ["and three", 2, "", "row"], ["and four", 2]]], [SEVEN, [["Ocean", 2], ["friends", 1], ["let's count", 2, "", "row"], ["some more", 2]]]],
    sing: ["One, one, one, a big blue whale!", "Swish, swish, swish, he wags his tail!", "Two, two, two, two crabs at play!", "Click, click, click, they dance all day!", "Three, three, three, three fish in line!", "Blub, blub, blub, they swim so fine!", "Four, four, four, four stars below!", "Blink, blink, blink, they shine and glow!", "One and two and three and four!", "Ocean friends, let's count some more!"],
  },
  ru: {
    title: ["СЧИТАЕМ", "В МОРЕ!"], hook: "Плюх! Считаем вместе в море!", bye: "Пока-пока!", end: ["ПОКА-ПОКА!"],
    names: ["ОДИН", "ДВА", "ТРИ", "ЧЕТЫРЕ"],
    verses: [
      [[SEVEN, [...three("Раз"), ["огромный", 3, "", "row"], ["кит", 1, "color"]]], [SEVEN, [...three("Плюх"), ["хвостом", 2, "", "row"], ["шумит", 2]]]],
      [[SEVEN, [...three("Два"), ["два", 1, "", "row"], ["краба", 2, "color"], ["тут", 1]]], [SEVEN, [...three("Щёлк"), ["они", 2, "", "row"], ["поют", 2]]]],
      [[SEVEN, [...three("Три"), ["три", 1, "", "row"], ["рыбки", 2, "color"], ["в ряд", 1]]], [SEVEN, [...three("Буль"), ["они", 2, "", "row"], ["шалят", 2]]]],
      [[SEVEN, [["Звёзд", 1, "color"], ["четыре", 3], ["все", 1, "", "row"], ["горят", 2]]], [SEVEN, [...three("Дзинь"), ["блестит", 2, "", "row"], ["наряд", 2]]]],
    ],
    outro: [[EIGHT, [["Раз", 1], ["и два", 2], ["и три", 2, "", "row"], ["четыре", 3]]], [EIGHT, [["Море", 2], ["лучший", 2], ["праздник", 2, "", "row"], ["в мире", 2]]]],
    sing: ["Раз, раз, раз, огромный кит!", "Плюх, плюх, плюх, хвостом шумит!", "Два, два, два, два краба тут!", "Щёлк, щёлк, щёлк, они поют!", "Три, три, три, три рыбки в ряд!", "Буль, буль, буль, они шалят!", "Звёзд четыре, все горят!", "Дзинь, дзинь, дзинь, блестит наряд!", "Раз и два, и три, четыре!", "Море: лучший праздник в мире!"],
  },
};
const SINGER = "warm natural female lead vocal with clear diction and a smile in the voice, joined by happy children";
/** `tune` is the step of the scale on each beat, `plan` the chord of every two beats, `keys` half steps above A. */
const SONGS = {
  bus: {
    words: BUS, bpm: 140, feel: "bus", keys: [1, 1, 1, 3, 3, 3, 3], plan: ["I", "I", "V", "V", "I", "IV", "V", "I"], colors: ["red", "yellow", "green", "blue"],
    tune: [{ 0: 3, 1: 5, 1.5: 5, 2: 5, 3: 6, 4: 5, 5: 3, 6: 2, 7: 2 }, { 0: 3, 1: 5, 1.5: 5, 2: 5, 3: 6, 4: 5, 5: 2, 6: 1, 7: 1 }],
    caption: `Cheerful nursery rhyme for toddlers, ${SINGER}, ukulele, glockenspiel, soft bass, hand claps and light drums, bright, playful, clean studio recording`,
  },
  train: {
    words: TRAIN, bpm: 144, feel: "train", keys: [3, 3, 3, 3, 5, 5, 5], plan: ["I", "IV", "I", "V", "IV", "I", "V", "I"],
    tune: [{ 0: 3, 1: 5, 2: 6, 3: 6, 4: 5, 5: 3, 6: 5, 7: 5 }, { 0: 6, 1: 5, 2: 3, 3: 3, 4: 2, 5: 3, 6: 1, 7: 1 }],
    caption: `Happy country bluegrass children's song about a train, ${SINGER}, banjo, fiddle, acoustic guitar, upright bass, harmonica, chugging train beat on brushes, foot-stomping, playful, clean studio recording`,
  },
  sea: {
    words: SEA, bpm: 126, feel: "sea", keys: [0, 0, 0, 2, 2, 2, 2], plan: ["I", "IV", "I", "I", "V", "I", "V", "I"],
    tune: [{ 0: 5, 1: 5, 2: 6, 3: 5, 4: 3, 5: 2, 6: 3, 7: 3 }, { 0: 2, 1: 2, 2: 3, 3: 5, 4: 3, 5: 2, 6: 1, 7: 1 }],
    caption: `Sunny calypso children's counting song, ${SINGER}, steel drums, marimba, ukulele, shakers, bongos, bouncy bass, tropical, joyful, danceable, clean studio recording`,
  },
};
export const SONG_NAMES = Object.keys(SONGS);
const DEGREES = { 1: 0, 2: 2, 3: 4, 5: 7, 6: 9 };
/** Part lengths in beats: the opening, four verses, the chorus, good-bye. */
const PARTS = [8, 16, 16, 16, 16, 16, 7];
const starts = PARTS.map((_, i) => PARTS.slice(0, i).reduce((a, b) => a + b, 0));

const beatOf = (song) => 60 / song.bpm;
const sung = (song, lines, part) =>
  lines.map(([beats, chunks], row) => {
    let n = 0;
    const beat = beatOf(song);
    return chunks.map(([text, syllables, paint, br]) => {
      const notes = Array.from({ length: syllables }, (_, i) => {
        const from = beats[n + i];
        const to = beats[n + i + 1] ?? 7.75;
        return { at: (starts[part] + row * 8 + from) * beat, long: (to - from) * beat * 0.94, half: song.keys[part] + DEGREES[song.tune[row][from]] };
      });
      n += syllables;
      return { text, paint: !!paint, br: !!br, notes };
    });
  });

/** The two halves of a line of the bus song, each said in one breath; the second starts with the chunk on this beat. */
const halves = (row, lang, line) => {
  const beat = beatOf(SONGS.bus);
  const on = (c) => Math.round(c.notes[0].at / beat - line);
  const at = lang === "en" ? (row[0].text === "Red" ? 4 : 3) : row[0].text === "Вместе" ? 2 : 4;
  const parts = [row.filter((c) => on(c) < at), row.filter((c) => on(c) >= at)];
  return parts.map((chunks, i) => {
    const same = chunks.length === 3 && chunks.every((c) => c.text.toLowerCase() === chunks[0].text.toLowerCase());
    return { chunks, text: chunks.map((c) => c.text).join(same ? ", " : " ") + (i ? "!" : ","), at: (line + (i ? at : 0)) * beat, room: (i ? 7.6 - at : at - 0.1) * beat };
  });
};

/** The scenes for story-video.mjs. */
export function songScenes(name, lang, melodic = true) {
  const it = SONGS[name];
  const w = it.words[lang];
  const beat = beatOf(it);
  /** A spoken half line is quicker than its notes: light up the words with the voice. */
  const shown = (lines, part) => {
    const rows = sung(it, lines, part);
    if (!melodic) rows.forEach((row, i) => halves(row, lang, starts[part] + i * 8).forEach((h) => h.chunks.forEach((c) => (c.show = h.at + (c.notes[0].at - h.at) * 0.72))));
    return rows;
  };
  const song = { beat, starts: starts.map((b) => b * beat), parts: PARTS, keys: it.keys, plan: it.plan, feel: it.feel, names: w.names };
  return PARTS.map((beats, part) => ({
    world: { part, song, title: part === 0 ? w.title : part === 6 ? w.end : null, rows: part === 0 || part === 6 ? null : shown(part === 5 ? w.outro : w.verses[part - 1], part) },
    look: "own",
    clean: true,
    silent: true,
    say: "",
    en: "",
    min: beats * beat,
  }));
}

/** What the singing model is told (scripts/story-sing.py). */
export function songBrief(name, lang) {
  const { words, caption, bpm } = SONGS[name];
  const s = words[lang].sing;
  const parts = [1, 2, 3, 4].map((n) => `[Verse ${n}]\n${s[n * 2 - 2]}\n${s[n * 2 - 1]}`);
  return { lang, bpm, caption, lyrics: ["[Intro - instrumental]", ...parts, `[Chorus]\n${s[8]}\n${s[9]}`, "[Outro - instrumental]"].join("\n\n") };
}

/** The whole singing part as one track; `speak(text, pace)` gives { wave, rate }. */
export async function singSong(name, lang, speak, melodic = true, { words = true, lines = true } = {}) {
  const it = SONGS[name];
  const w = it.words[lang];
  const beat = beatOf(it);
  const total = (starts.at(-1) + PARTS.at(-1)) * beat;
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
      for (const [row, line] of sung(it, part === 5 ? w.outro : w.verses[part - 1], part).entries())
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
    for (const chunk of sung(it, part === 5 ? w.outro : w.verses[part - 1], part).flat()) {
      const x = await say(chunk.text + "!", 1);
      const { start, wave } = singChunk(x, rate, chunk.notes.map((n) => ({ ...n, hz: 220 * 2 ** (n.half / 12) })));
      put(wave, start);
      // a second child, a touch late
      put(singChunk(x, rate, chunk.notes.map((n) => ({ ...n, hz: 220 * 2 ** ((n.half + 0.09) / 12) })), 1.24).wave, start + 0.018, 0.4);
    }
  if (words) log.push("bye " + (await spoken(w.bye, starts[6] * beat + 0.1, 1.6)).toFixed(2) + " s");
  return { wave: out, rate, log };
}
