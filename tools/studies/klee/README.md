# A Pocketful of Sky

[Paint Red Balloon](https://test.moinvaziri.fr/tests/visual/pictures/klee-score/index.html?painting=red-balloon) · [Listening room](https://test.moinvaziri.fr/tests/visual/pictures/klee-music/index.html) · [Credits](../../../CREDITS.md#red-balloon)

Two mallets trace a line across the rooftops. The lower one rocks back and forth. The higher one jumps from F to C, comes down in smaller steps, then tries a little higher. The two parts can carry the piece for as long as a player spends on the first color.

## Listen

Compare *The thread* at [0%](https://test.moinvaziri.fr/tests/visual/pictures/klee-music/index.html?cue=4&progress=0), [50%](https://test.moinvaziri.fr/tests/visual/pictures/klee-music/index.html?cue=4&progress=50) and [100%](https://test.moinvaziri.fr/tests/visual/pictures/klee-music/index.html?cue=4&progress=100). Listen to the second measure. The mallet rests and the flute comes back down from F to C. At full progress, mute the bars to hear how the two longer voices fit together.

| Passage | Listen for |
| --- | --- |
| One window | The opening fifth and its answer a step higher. |
| Soft paws | Two quick steps and a gap in the right hand, now in D minor. |
| Swifts | The left hand counts the six eighths in pairs as the tune keeps its two big beats. |
| The thread | The flute finishes each climb in the space left by the bars. |
| Indigo | The pace eases and the opening fifth drops down to D and A. |
| Loose sparks | Short runs over the quick steps from Soft paws. |
| First star | The original tune with a new flute answer. A final fifth leads back to the first. |

The seven passages follow the score, independent of the picture. Only completed colors change layer levels in play. The cello enters after 8% of the scene and the flute after 30%. The last star brings all three to full level without interrupting the phrase. The preview has separate saves and a whole-color button. The listening room also offers the former Bach painting track and finale.

## Rendering and measurements

The [84 measures](composition.py) last 3 minutes 50 seconds. The [renderer](render.py) packs 40 stereo samples into a 1.31 MB bank for 881 notes. The [wooden bars](../../pipeline/build_bars_audio.py) use the instrument from the Bach title with soft yarn mallets. The bowed cello and concert flute use sustained VSCO samples and the shared room response from The Starry Night.

In a 32 kHz Chromium render the bars, cello and flute individually measured −25.3, −25.7 and −26.0 LUFS at full gain. The longest written gap in any layer was under 0.92 seconds, including the repeat. The full mix peaked at −8.24 dBFS. These figures precede game volume, studio ambience and the pen stroke.

| Painting progress | Wooden bars | Cello | Flute | Integrated loudness |
| --- | ---: | ---: | ---: | ---: |
| 0% | 58% | 0% | 0% | −30.0 LUFS |
| 25% | 61% | 24% | 0% | −29.2 LUFS |
| 50% | 69% | 54% | 29% | −26.3 LUFS |
| 75% | 82% | 80% | 64% | −23.3 LUFS |
| 100% | 100% | 100% | 100% | −20.9 LUFS |

## Rebuild

Run from the repository root with the pipeline Python environment active.

```sh
python tools/studies/klee/render.py
bun tools/studies/klee/build.ts
bun tests/visual/kleeListening.ts
bun tests/visual/kleeMusic.ts
bun tests/visual/kleeAudio.ts
```

The [sample loader](../music/debussy/samples.py) checks raw WAV files against a pinned manifest. Pass `--samples <directory>` to reuse a cache. Regenerate the score and bank together. The [mix settings](../../../src/config/kleeMusicConfig.ts) can change independently. The [audio check](../../../tests/visual/kleeAudio.ts) covers the whole piece and the start of the next cycle at 32, 44.1 and 48 kHz.

The room lives at `/tests/visual/pictures/klee-music/index.html`. Build the isolated game preview with `bun run build --mode klee-music-study --base /tests/visual/pictures/klee-score/` and serve the build under that path alongside the main game assets.
