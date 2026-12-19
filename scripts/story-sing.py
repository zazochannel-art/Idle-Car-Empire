"""Lets ACE-Step 1.5 (github.com/ace-step/ACE-Step-1.5, MIT) sing the song of STORY=bus.

It re-sings the demo that `STORY=bus SUNG=1 DEMO=1 node scripts/story-video.mjs` writes, so the verses
stay where the pictures need them. Run it with the program's own Python:

  python_embedded/python.exe scripts/story-sing.py <ace-step folder> <demo.f32> <en|ru> <out folder> [strengths] [seeds]

Then RECORD=<the chosen wav> STORY=bus node scripts/story-video.mjs puts it under the pictures.
"""

import sys
from pathlib import Path

root, demo, lang, out = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], Path(sys.argv[4])
strengths = [float(s) for s in (sys.argv[5] if len(sys.argv) > 5 else "0.6,0.8").split(",")]
seeds = [int(s) for s in (sys.argv[6] if len(sys.argv) > 6 else "1,2").split(",")]
sys.path.insert(0, str(root))

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
from acestep.handler import AceStepHandler  # noqa: E402
from acestep.inference import GenerationConfig, GenerationParams, generate_music  # noqa: E402
from acestep.llm_inference import LLMHandler  # noqa: E402

LYRICS = {
    "en": """[Intro - instrumental]

[Verse 1]
Roll, roll, roll, the ball is red!
Hop on the bus and nod your head!

[Verse 2]
Roll, roll, roll, the ball is yellow!
Hop on the bus, you happy fellow!

[Verse 3]
Roll, roll, roll, the ball is green!
Hop on the bus, the best you've seen!

[Verse 4]
Roll, roll, roll, the ball is blue!
Hop on the bus, there's room for you!

[Chorus]
Red and yellow, green and blue!
Rainbow bus, we love you too!

[Outro - instrumental]""",
    "ru": """[Intro - instrumental]

[Verse 1]
Красный мячик, прыг, прыг, прыг!
Сел в автобус в тот же миг!

[Verse 2]
Жёлтый мячик, скок, скок, скок!
Сел в автобус на часок!

[Verse 3]
А зелёный: топ, топ, топ!
Влез в автобус, прыг и хлоп!

[Verse 4]
Синий мячик, бом, бом, бом!
Вместе песенку поём!

[Chorus]
Красный, жёлтый, синий цвет!
Всем зелёный шлёт привет!

[Outro - instrumental]""",
}
CAPTION = (
    "Cheerful nursery rhyme for toddlers, warm natural female lead vocal with clear diction and a smile in the voice, "
    "joined by happy children, ukulele, glockenspiel, soft bass, hand claps and light drums, bright, playful, clean studio recording"
)

out.mkdir(parents=True, exist_ok=True)
flat = np.fromfile(demo, dtype=np.float32)
stereo = flat.reshape(2, -1).T
source = out / f"demo-{lang}.wav"
sf.write(source, stereo, 48000)
seconds = len(stereo) / 48000

dit = AceStepHandler()
status, ok = dit.initialize_service(project_root=str(root), config_path="acestep-v15-turbo", device="cuda", offload_to_cpu=True)
print("model:", ok, str(status)[-300:])
if not ok:
    sys.exit(1)

def measure(outputs):
    """Where the model itself hears each line, and how well the words follow one another (0 to 1)."""
    keys = ("pred_latents", "encoder_hidden_states", "encoder_attention_mask", "context_latents", "lyric_token_idss")
    parts = [outputs[k][:1] for k in keys]
    score = dit.get_lyric_score(*parts, vocal_language=lang)
    times = dit.get_lyric_timestamp(*parts, total_duration_seconds=seconds, vocal_language=lang)
    words = " ".join(f"{t.text}@{t.start:.1f}" for t in times.get("token_timestamps") or [])
    return score, (times.get("lrc_text") or str(times.get("error"))) + "\nWORDS " + words


for strength in strengths:
    for seed in seeds:
        r = generate_music(
            dit,
            LLMHandler(),
            GenerationParams(
                task_type="cover",
                src_audio=str(source),
                audio_cover_strength=strength,
                caption=CAPTION,
                lyrics=LYRICS[lang],
                vocal_language=lang,
                bpm=140,
                timesignature="4",
                duration=seconds,
                inference_steps=8,
                shift=3.0,
                thinking=False,
                use_cot_metas=False,
                use_cot_caption=False,
                use_cot_language=False,
            ),
            GenerationConfig(batch_size=1, use_random_seed=False, seeds=[seed], audio_format="wav"),
            save_dir=str(out / "raw"),
        )
        if not r.success:
            print("failed", strength, seed, r.error)
            continue
        data, rate = sf.read(r.audios[0]["path"])
        name = out / f"{lang}-{strength}-{seed}.wav"
        sf.write(name, data, rate)
        print("SUNG", name.name, round(len(data) / rate, 2), "s")
        try:
            score, lrc = measure(r.extra_outputs)
            print("SCORE", {k: v for k, v in score.items() if k != "success"})
            print(lrc)
        except Exception as e:  # the song is fine without its score
            print("no score:", repr(e)[:300])
