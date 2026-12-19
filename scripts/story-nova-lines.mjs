// "Finn and the Fallen Star", a film of more than five minutes for scripts/story-film.mjs: who says what, in
// which shot. The pictures of the shots are in story-nova.js, the music and the sounds in story-nova-score.js.

/** The voices of the Supertonic model; a voice with a higher `pitch` is a smaller character. */
export const CAST = {
  narrator: { voice: "M1", pitch: 1, pace: 0.95 },
  finn: { voice: "M3", pitch: 1.3, pace: 1.05 },
  pip: { voice: "M2", pitch: 1.5, pace: 1.08 },
  lumi: { voice: "F1", pitch: 1.46, pace: 1 },
  nova: { voice: "F1", pitch: 1.2, pace: 0.94 },
  crab: { voice: "M1", pitch: 1.34, pace: 1.15 },
  whale: { voice: "M2", pitch: 0.78, pace: 0.95 },
  cloud: { voice: "M3", pitch: 0.88, pace: 0.98 },
  moon: { voice: "F1", pitch: 0.9, pace: 0.95 },
};

const line = (id, by, en, ru, tail = 0.45, more = {}) => ({ id, by, en, ru, tail: tail + 0.32, ...more });
const silent = (id, min) => ({ id, min, tail: 0 });

export const LINES = [
  // ---- a star falls
  line("fall", "narrator", "One night, a star fell out of the sky.", "Однажды ночью с неба упала звезда.", 0.5),
  line("splash", "narrator", "And it landed right next to a little lighthouse.", "И упала она прямо рядом с маленьким маяком.", 0.7),
  silent("title", 4.6),
  line("finn", "narrator", "This is Finn. Every night he shines, so that ships can find their way home.", "Это Финн. Каждую ночь он светит, чтобы корабли нашли дорогу домой.", 0.6),
  line("friends", "narrator", "His best friends are Pip, the little boat, and Lumi, the tiny firefly.", "Его лучшие друзья: кораблик Пип и крошечный светлячок Люми.", 0.6),
  line("crab", "narrator", "And this is Crab. Crab is mostly angry.", "А это Краб. Краб почти всегда сердится.", 0.5),
  line("sleep", "crab", "Turn off that light! I'm trying to sleep!", "Выключите свет! Я пытаюсь спать!", 0.8),
  line("glow", "narrator", "But that night, something was glowing under the water.", "Но в ту ночь что-то светилось под водой.", 0.8),
  line("look", "finn", "Pip, look! What is that?", "Пип, смотри! Что это?", 0.5),
  line("pull", "narrator", "Pip sailed closer. And out of the water came...", "Пип подплыл поближе. И из воды показалась...", 0.9),
  line("astar", "pip", "A star! A real star!", "Звезда! Настоящая звезда!", 0.6),
  // ---- how do you bring a star home?
  line("small", "narrator", "She was small, and wet, and very frightened.", "Она была маленькая, мокрая и очень испуганная.", 0.6),
  line("where", "nova", "Where am I? Where is my sky?", "Где я? Где моё небо?", 0.6),
  line("hello", "finn", "Don't be afraid. I'm Finn. What's your name?", "Не бойся. Я Финн. А как тебя зовут?", 0.5),
  line("name", "nova", "Nova. I leaned over too far, and I fell.", "Нова. Я слишком сильно наклонилась и упала.", 0.7),
  line("weak", "narrator", "And then they noticed something. Nova's light was getting weaker.", "И тут они заметили: свет Новы становится всё слабее.", 0.8),
  line("sunrise", "lumi", "Stars can't live down here. She has to get home before sunrise!", "Звёзды не могут жить внизу. Ей надо домой до рассвета!", 0.5),
  line("how", "finn", "But how do you put a star back into the sky?", "Но как вернуть звезду на небо?", 0.6),
  line("nobody", "narrator", "Nobody knew.", "Никто не знал.", 1.4),
  line("throw", "crab", "Try throwing her.", "Попробуйте её подбросить.", 0.7),
  line("tried", "narrator", "So they tried.", "Они попробовали.", 2.5),
  line("ouch", "nova", "Ouch.", "Ой.", 1.2),
  line("idea", "pip", "I know who can help! Grandpa Whale! He knows everything!", "Я знаю, кто поможет! Дедушка Кит! Он знает всё!", 0.5),
  line("stuck", "narrator", "Finn wanted to go, too. But a lighthouse can't leave its island.", "Финн тоже хотел плыть. Но маяк не может покинуть свой остров.", 0.8),
  line("go", "finn", "Go without me. I'll keep the light on for you.", "Плывите без меня. Я буду вам светить.", 0.8),
  // ---- over the sea
  line("sail", "narrator", "So they sailed off into the dark. And Finn's light went with them, all the way.", "И они поплыли в темноту. И свет Финна провожал их всю дорогу.", 1.2),
  line("kind", "nova", "Is he always so kind?", "Он всегда такой добрый?", 0.5),
  line("always", "pip", "Always. He's scared of the dark, you know. But he shines anyway.", "Всегда. Знаешь, он боится темноты. Но всё равно светит.", 1),
  line("stir", "narrator", "In the middle of the sea, the water began to move.", "Посреди моря вода вдруг зашевелилась.", 0.9),
  silent("rise", 3.4),
  line("woke", "whale", "Who woke me up? Oh! A star! I haven't met a star for a hundred years.", "Кто меня разбудил? О! Звезда! Сто лет не встречал звёзд.", 0.6),
  line("ask", "lumi", "Please, how can she get home?", "Пожалуйста, скажите, как ей попасть домой?", 0.4),
  line("road", "whale", "A star can only climb a road made of light. Ask the Moon. She knows all the roads.", "Звезда может подняться только по дороге из света. Спросите Луну. Она знает все дороги.", 0.6),
  line("high", "pip", "But the Moon is so high!", "Но Луна так высоко!", 0.5),
  line("hold", "whale", "Then hold on tight!", "Тогда держитесь крепче!", 0.5),
  line("blow", "narrator", "And Grandpa Whale blew the biggest fountain in the whole sea!", "И дедушка Кит пустил самый большой фонтан во всём море!", 0.7),
  line("flying", "pip", "Wow! We're flying!", "Ух ты! Мы летим!", 1.6),
  // ---- the cloud nobody wanted
  line("land", "narrator", "They flew higher and higher, and landed on something soft.", "Они летели всё выше и выше и приземлились на что-то мягкое.", 1.2),
  line("tummy", "cloud", "Hey! Who is jumping on my tummy?", "Эй! Кто прыгает у меня на животе?", 0.5),
  line("grey", "narrator", "It was a big grey cloud. And it was right in front of the Moon.", "Это было большое серое Облако. И оно закрывало Луну.", 0.6),
  line("move", "lumi", "Please, could you move a little?", "Подвинься, пожалуйста, немножко!", 0.5),
  line("away", "cloud", "Everyone always tells me to go away. Nobody ever asks me to stay.", "Все всегда просят меня уйти. И никто никогда не просит остаться.", 1.1),
  line("hug", "narrator", "Nova looked at him for a moment. And then she gave him a hug.", "Нова посмотрела на Облако. А потом взяла и обняла его.", 1),
  line("soft", "nova", "You are the softest thing in the whole sky. I want you to stay.", "Ты самое мягкое на всём небе. Я хочу, чтобы ты осталось.", 0.8),
  line("blush", "narrator", "Nobody had ever said that to a cloud before. He blushed, and turned pink.", "Такого облакам ещё никто не говорил. Облако покраснело и стало розовым.", 0.8),
  line("okay", "cloud", "Well, all right. I can move. Just a little.", "Ну ладно. Подвинусь. Совсем чуть-чуть.", 0.6),
  // ---- the Moon
  line("moon", "narrator", "And behind him, there she was. The Moon.", "А за ним была она. Луна.", 1.6),
  line("looked", "moon", "Nova! I have been looking for you all night. Why did you lean so far?", "Нова! Я искала тебя всю ночь. Зачем ты так наклонилась?", 0.6),
  line("saw", "nova", "There was a light down there, on the sea. I thought it was another star. All alone. I only wanted to say hello.", "Там внизу, на море, горел огонёк. Я думала, это тоже звезда. Совсем одна. Я просто хотела сказать ей привет.", 0.8),
  line("thats", "lumi", "But that's not a star! That's Finn!", "Но это же не звезда! Это Финн!", 0.6),
  line("below", "narrator", "And far below them, one small light was still shining.", "А далеко внизу всё ещё горел один маленький огонёк.", 1.4),
  line("hisroad", "moon", "Then he is your road, Nova. The light you fell for is the light that can carry you home.", "Значит, он и есть твоя дорога, Нова. Свет, к которому ты летела, и поднимет тебя домой.", 0.8),
  line("pale", "narrator", "But the sky was already getting lighter. And Nova could hardly glow.", "Но небо уже светлело. А Нова почти погасла.", 0.8),
  line("hurry", "moon", "Hurry, little ones!", "Скорее, малыши!", 0.4),
  line("geton", "cloud", "Everybody, hold on to me!", "Держитесь все за меня!", 0.5),
  line("ride", "narrator", "And the cloud that nobody wanted flew faster than the wind!", "И Облако, которое все прогоняли, полетело быстрее ветра!", 1.4),
  // ---- the road of light
  line("tired", "narrator", "Finn had been shining all night long. He was very, very tired.", "Финн светил всю ночь. Он очень, очень устал.", 0.7),
  line("itsyou", "pip", "Finn! It's you! You are the road!", "Финн! Это ты! Ты и есть дорога!", 0.5),
  line("me", "finn", "Me? But I'm only a little lighthouse.", "Я? Но я всего лишь маленький маяк.", 0.6),
  line("reason", "nova", "You are the reason I looked down.", "Я смотрела вниз из-за тебя.", 1),
  line("up", "narrator", "So Finn took a deep breath, and pointed his light straight up into the sky.", "Тогда Финн глубоко вдохнул и направил свой свет прямо в небо.", 1),
  line("step", "narrator", "Nova took one step up the light. Then another. But the light was too weak.", "Нова сделала шаг по лучу. Потом ещё один. Но луч был слишком слабым.", 0.9),
  line("help", "lumi", "I will help!", "Я помогу!", 0.6),
  line("lights", "narrator", "Lumi gave her light. And after her, a thousand fireflies gave theirs.", "Люми отдала свой свет. А за ней и тысяча светлячков.", 1.2),
  line("someone", "narrator", "And then, somebody else came out.", "И тут вышел ещё кое-кто.", 1),
  line("lamp", "crab", "Fine! Take my lamp. But I want it back!", "Ладно! Берите мою лампу. Но потом верните!", 0.8),
  line("bright", "narrator", "And the light became so bright, that it reached the very top of the sky!", "И луч стал таким ярким, что достал до самого неба!", 1.2),
  line("bye", "nova", "Goodbye, Finn! I will look at you every night!", "Прощай, Финн! Я буду смотреть на тебя каждую ночь!", 0.8),
  silent("climb", 5),
  line("home", "narrator", "Nova climbed higher, and higher, and higher. And just before the sun came up, she was home.", "Нова поднималась всё выше, и выше, и выше. И перед самым рассветом она была дома.", 2.2),
  // ---- every night since
  line("since", "narrator", "Since that night, Finn is never alone in the dark.", "С той ночи Финну больше не одиноко в темноте.", 0.8),
  line("blink", "narrator", "When he blinks once, one small star blinks back.", "Он мигнёт один раз, и одна маленькая звезда мигнёт в ответ.", 1.4),
  line("friend", "narrator", "Because a friend can be very far away, and still shine for you.", "Потому что друг может быть очень далеко и всё равно светить тебе.", 1.2),
  line("stop", "crab", "Will you two stop blinking? I'm trying to sleep!", "Хватит вам мигать! Я пытаюсь спать!", 2.6),
  line("end", "narrator", "Good night, Finn. Good night, Nova.", "Спокойной ночи, Финн. Спокойной ночи, Нова.", 5),
];

export const WORDS = {
  en: { title: ["FINN AND THE", "FALLEN STAR"], end: "THE END" },
  ru: { title: ["ФИНН И", "УПАВШАЯ ЗВЕЗДА"], end: "КОНЕЦ" },
};
