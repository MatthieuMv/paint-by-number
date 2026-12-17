# A Light Astern

[Paint The Fighting Temeraire](https://test.moinvaziri.fr/tests/visual/pictures/turner-score/index.html?painting=fighting-temeraire) · [Listening room](https://test.moinvaziri.fr/tests/visual/pictures/turner-music/index.html) · [Credits](../../../CREDITS.md#the-fighting-temeraire)

The ship’s bell sounds twice on A, half a second apart. The harp opens with the same two strokes and lets the second one ring as the melody rises a fifth. Its left hand sets a slower pulse beneath the tune. In *Under tow* that hand starts pulling in even eighths. The bow of the cello moves against it. The horn and flute pass a single line back and forth across the stereo field.

In *Old timber*, the bass holds A while F natural turns to F sharp. The same turn comes back in reverse just before the last pair of strokes. The game can finish on either side of that change. The eight bells keep their four pairs and leave the harmony to the current phrase.

## Listening

Compare *Sun path* at [0%](https://test.moinvaziri.fr/tests/visual/pictures/turner-music/index.html?cue=4&progress=0), [50%](https://test.moinvaziri.fr/tests/visual/pictures/turner-music/index.html?cue=4&progress=50) and [100%](https://test.moinvaziri.fr/tests/visual/pictures/turner-music/index.html?cue=4&progress=100). The horn climbs through the first bar, then the flute takes over. [Last wake](https://test.moinvaziri.fr/tests/visual/pictures/turner-music/index.html?cue=7&progress=80) leads back into the opening. The seven passages follow the score clock. Only completed colors change the mix in play.

Auto-paint takes one score by default. Manual faders hold until reset. Tide adds the game’s ambience. The two comparison tracks are the previous Mendelssohn recordings. The game keeps the clarinets from *The Hebrides* on the title screen, brings in the tide after the first color and uses the Scottish Adagio if the score fails to load. The isolated painting preview includes a whole-color button and the completion bells.

## Measurements

The 56 bars last 4 minutes 2 seconds. The [renderer](render.py) packs 750 notes into events that share 24 stereo samples. The bank holds 75.98 seconds of audio and weighs 1.06 MB. The room response comes from The Starry Night.

At 32 kHz in Chromium, harp, cello and winds individually measured −25.7, −25.6 and −25.8 LUFS at full gain. The longest rest in the wind line is 2.27 seconds including the repeat. These levels precede game volume, tide and bells.

| Painting progress | Harp | Cello | Horn and flute | Integrated loudness |
| --- | ---: | ---: | ---: | ---: |
| 0% | 57% | 0% | 0% | −30.6 LUFS |
| 25% | 60% | 25% | 0% | −29.6 LUFS |
| 50% | 68% | 55% | 30% | −26.6 LUFS |
| 75% | 81% | 80% | 65% | −23.7 LUFS |
| 100% | 100% | 100% | 100% | −21.3 LUFS |

The full mix peaked at −6.85 dBFS at 32 kHz. A separate check mixed the bells and the opening of the tide at game completion levels once per second wherever the entire bell tail fit in the score. The highest peak was −5.09 dBFS. The [browser test](../../../tests/visual/turnerAudio.ts) checks for clipping, isolated jumps and a silent repeat at 32, 44.1 and 48 kHz.

## Rebuild

Run from the repository root with the pipeline Python environment active.

```sh
python tools/studies/turner/render.py
python tools/pipeline/build_turner_audio.py chimes
bun tools/studies/turner/build.ts
bun tests/visual/turnerListening.ts
bun tests/visual/turnerMusic.ts
bun tests/visual/turnerAudio.ts
```

Edit the [notes](composition.py) and regenerate the bank and score together. The [sample loader](../music/debussy/samples.py) checks downloaded WAVs against the pinned VSCO manifest. Pass `--samples <directory>` to the renderer to reuse a cache. Changes to the [layer levels](../../../src/config/turnerMusicConfig.ts) need only a new build.

The room lives at `/tests/visual/pictures/turner-music/index.html`. Build the game preview with `bun run build --mode turner-music-study --base /tests/visual/pictures/turner-score/`. Serve the build at that path alongside the main game assets.
