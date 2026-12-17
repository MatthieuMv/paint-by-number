# Before She Smiles

[Paint Mona Lisa](https://test.moinvaziri.fr/tests/visual/pictures/loggia-score/index.html?painting=mona-lisa) · [Listening room](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html) · [Credits](../../../CREDITS.md#mona-lisa)

The piano plays a low E flat and lets a beat go by. The right hand climbs B flat, C, D. When it reaches E flat the bass steps down to D. That moment of hesitation is the beginning of a slow waltz. The tune comes back in C minor before returning to the opening key.

## Listen

Compare the first phrase at [0%](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=1&progress=0), [50%](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=1&progress=50) and [100%](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=1&progress=100). The left hand keeps the pulse while the right sings. At full progress, mute the piano to hear the cello and viola answer one another.

| Passage | Listen for |
| --- | --- |
| A glance | The first three rising notes and the descent into A flat minor. |
| Folded hands | A quieter phrase in C minor over a descending bass. |
| [Silk](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=3&progress=75) | The chords open into a continuous line of eighth notes. |
| Half-light | The piano drops into its lower register and the pace eases. |
| The sitter | The opening gesture returns on G, A and B. |
| Sunlit path | The piano climbs above both bowed lines. |
| [Almost](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=7&progress=100) | The opening returns with a different answer and a longer final breath. |

The cues follow the piece. Only completed colors change the mix in play. The cello enters after 8% of the scene and the viola after 30%. All three parts continue through the final crossing. The room includes the earlier painting and finale recordings, a manual mixer and auto-paint. The [previous draft](https://test.moinvaziri.fr/tests/visual/pictures/loggia-horizon/index.html) has its own archived preview.

## Rendering and measurements

The [84 bars](composition.py) last 4 minutes 5 seconds. The [renderer](render.py) packs 907 notes into a 1.03 MB bank of 23 stereo samples. A separate 16-bar piano prelude for the title uses 454 KB. It opens with the first eight bars of *Folded hands* and closes with the last eight of *Almost*. The game retains the stream and the original painting recording as a fallback.

The [instruments](instruments.py) use the existing Steinway B and the soft sustained cello and viola sections from VSCO. The renderer filters the high register and shapes the attack and release of each bow stroke. Both the prelude and live score use the room response from The Starry Night.

At 32 kHz in Chromium, the piano, cello and viola individually measured −25.2, −25.6 and −25.4 LUFS at full gain. The longest written gap in any layer is 1.74 seconds or less, including the repeat. The full mix peaked at −8.01 dBFS. These measurements precede game volume and ambience.

| Painting progress | Piano | Cello | Viola | Integrated loudness |
| --- | ---: | ---: | ---: | ---: |
| 0% | 58% | 0% | 0% | −30.0 LUFS |
| 25% | 61% | 24% | 0% | −29.2 LUFS |
| 50% | 69% | 54% | 29% | −26.2 LUFS |
| 75% | 82% | 80% | 64% | −23.2 LUFS |
| 100% | 100% | 100% | 100% | −20.8 LUFS |

## Rebuild

Run from the repository root with the pipeline Python environment active.

```sh
python tools/studies/loggia/render.py
bun tools/studies/loggia/build.ts
bun tests/visual/loggiaListening.ts
bun tests/visual/loggiaMusic.ts
bun tests/visual/loggiaAudio.ts
```

The [sample loader](../music/debussy/samples.py) checks raw WAVs against the pinned VSCO manifest. Pass `--samples <directory>` to reuse a cache. Regenerate the prelude, score and bank together. The [mix settings](../../../src/config/loggiaMusicConfig.ts) can change independently. The [audio check](../../../tests/visual/loggiaAudio.ts) renders the entire piece and the opening of the next cycle at 32, 44.1 and 48 kHz.

The room lives at `/tests/visual/pictures/loggia-music/index.html`. Build the isolated game preview with `bun run build --mode loggia-music-study --base /tests/visual/pictures/loggia-score/` and serve the build under that path alongside the main game assets.
