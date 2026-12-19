"""Lets ACE-Step 1.5 (see story-sing.py) play the film music of scripts/story-tale.js and story-nova.js, a cue for each part.

  python_embedded/python.exe scripts/story-score.py <ace-step folder> <out folder> [seeds] [cues]

story-tale.js reads e2e-results/story/score-<cue>.wav, story-nova.js reads e2e-results/story/film-score/<cue>.wav:
copy the chosen takes there.
"""

import sys
from pathlib import Path

root, out = Path(sys.argv[1]), Path(sys.argv[2])
seeds = [int(s) for s in (sys.argv[3] if len(sys.argv) > 3 else "1,2").split(",")]
sys.path.insert(0, str(root))

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
from acestep.handler import AceStepHandler  # noqa: E402
from acestep.inference import GenerationConfig, GenerationParams, generate_music  # noqa: E402
from acestep.llm_inference import LLMHandler  # noqa: E402

FILM = "instrumental animated film score, live orchestra, cinematic, clean studio recording, no vocals"
CUES = {
    "calm": (84, "Gentle curious night lullaby, celesta, pizzicato strings, soft clarinet, warm harp, slightly funny and shy, " + FILM),
    "storm": (126, "Stormy sea at night, urgent low strings, rolling timpani, dramatic brass swells, danger, building tension, " + FILM),
    "hush": (72, "Very quiet and tender, solo music box and soft felt piano, a tiny spark of hope, sparse, intimate, " + FILM),
    "glow": (96, "Triumphant heartwarming finale, soaring strings and french horns, sparkling glockenspiel, harp glissando, wonder and joy, big emotional melody, " + FILM),
    # "Finn and the Fallen Star"
    "home": (92, "Playful cozy night by the sea, pizzicato strings, bassoon and clarinet, glockenspiel, light waltz feeling, curious and funny, " + FILM, 80),
    "star": (70, "Tender mysterious wonder, celesta and harp, soft high strings, shy little melody, magical, " + FILM, 80),
    "sail": (100, "Gentle sea adventure, flowing harp and strings, warm french horn melody, hopeful journey at night, " + FILM, 70),
    "whale": (80, "Big friendly giant, tuba and bassoon, low warm strings, slow and humorous, deep sea wonder, " + FILM, 70),
    "rise": (132, "Soaring flight into the sky, fast strings, bright brass, harp glissando, exciting and joyful, " + FILM, 50),
    "cloud": (76, "Soft bittersweet and funny, solo clarinet, muted strings, felt piano, lonely then warm, " + FILM, 80),
    "moon": (66, "Majestic peaceful moonlight, slow lush strings, harp, celesta, distant french horn, awe, " + FILM, 80),
    "race": (140, "Urgent race against time, driving strings, timpani, rising brass, heroic and bright, " + FILM, 50),
    "road": (88, "Emotional build up from a quiet piano to a full triumphant orchestra, soaring strings and horns, hope, " + FILM, 110),
    "night": (74, "Warm peaceful ending, music box lullaby, soft strings, harp, tender goodnight, " + FILM, 70),
}
cues = sys.argv[4].split(",") if len(sys.argv) > 4 else list(CUES)
out.mkdir(parents=True, exist_ok=True)
dit = AceStepHandler()
status, ok = dit.initialize_service(project_root=str(root), config_path="acestep-v15-turbo", device="cuda", offload_to_cpu=True)
if not ok:
    sys.exit(str(status))
for cue in cues:
    bpm, caption, duration = (*CUES[cue], 36)[:3]
    for seed in seeds:
        r = generate_music(
            dit,
            LLMHandler(),
            GenerationParams(
                caption=caption,
                lyrics="[Instrumental]",
                instrumental=True,
                bpm=bpm,
                keyscale="D minor" if cue == "storm" else "F major",
                timesignature="4",
                duration=duration,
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
            print("failed", cue, seed, r.error)
            continue
        data, rate = sf.read(r.audios[0]["path"])
        sf.write(out / f"score-{cue}-{seed}.wav", data, rate)
        mono = np.abs(data).mean(axis=1)
        loud = [round(float(np.sqrt((mono[i : i + rate * 2] ** 2).mean())), 3) for i in range(0, len(mono), rate * 2)]
        print("CUE", cue, seed, round(len(data) / rate, 1), "s, loudness every 2 s:", loud)
