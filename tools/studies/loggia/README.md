# The Other Horizon

[Paint Mona Lisa](https://test.moinvaziri.fr/tests/visual/pictures/loggia-score/index.html?painting=mona-lisa) · [Listening room](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html) · [Credits](../../../CREDITS.md#mona-lisa)

The road behind one shoulder and the river behind the other sit at different heights. The opening gives each a musical line. The upper keys of the viola organista play the twelve notes of Leonardo’s picture riddle. When that line climbs from D to G to A, the recorder descends from A to E to D. Both meet on F. The lower keys carry a moving bass, so the opening mix keeps two voices even when the player spends several minutes on the first color.

## Listen

Compare the opening at [0%](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=1&progress=0), [50%](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=1&progress=50) and [100%](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=1&progress=100). At full progress, mute the keyboard and lute to hear the mirror alone. Return the faders to painting progress with Reset mix.

| Passage | Listen for |
| --- | --- |
| The riddle | The two lines meet and separate over the bass. |
| High road | The keyboard takes the mirror and climbs to high C. |
| [The stream](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=3&progress=75) | The lute plays in threes against pairs of bowed notes. |
| Low valley | The pace eases and B flat darkens the harmony. |
| Rosemary | Quick pairs of plucked notes answer the recorder. |
| Two banks | The keyboard reaches high D while the recorder descends to F. |
| [The bridge](https://test.moinvaziri.fr/tests/visual/pictures/loggia-music/index.html?cue=7&progress=100) | The opening returns. A brief F sharp leads back to an open D. |

The cues follow the piece. Only finished colors change the mix in play. The lute enters after 8% of the scene and the recorder after 30%. The bridge brings all layers to full level wherever the player is in the score. The earlier title and the stream after two colors remain. The painting recording covers a failed load. The listening room keeps both earlier arrangements for comparison, with a manual mixer and auto-paint. The game preview has its own saves and a whole-color button.

## Rendering and measurements

The [84 bars](composition.py) last 4 minutes 10 seconds. The [renderer](render.py) checks the first and last statements against the riddle and its mirror in the [original arrangement](../../pipeline/build_riddle_audio.py). All [instruments](instruments.py) are synthesized at A = 415 Hz. The viola organista uses the same wheel and rubbing strings as the title music. The renderer measures the steady pitch of each key and adjusts its playback rate. Lute strings come from the existing plucked string model. The recorder combines a soft pipe tone with filtered breath.

The 900 notes share 36 stereo samples, 87.08 seconds of sound in a 1.22 MB bank. Reverb uses the existing room response. The longest written gap in any layer is 1.91 seconds, including the loop.

At 32 kHz in Chromium, the keyboard, lute and recorder individually measured −25.6, −25.6 and −25.8 LUFS integrated at full gain. The full mix peaked at −7.32 dBFS. These measurements precede game volume and the stream.

| Painting progress | Viola organista | Lute | Recorder | Integrated loudness |
| --- | ---: | ---: | ---: | ---: |
| 0% | 58% | 0% | 0% | −30.3 LUFS |
| 25% | 61% | 24% | 0% | −29.3 LUFS |
| 50% | 69% | 54% | 29% | −26.5 LUFS |
| 75% | 82% | 80% | 64% | −23.5 LUFS |
| 100% | 100% | 100% | 100% | −21.1 LUFS |

## Rebuild

Run from the repository root with the pipeline Python environment active and Bun on the path.

```sh
python tools/studies/loggia/render.py
bun tools/studies/loggia/build.ts
bun tests/visual/loggiaListening.ts
bun tests/visual/loggiaMusic.ts
bun tests/visual/loggiaAudio.ts
```

Regenerate and commit the score and bank together. The [mix settings](../../../src/config/loggiaMusicConfig.ts) can change independently. The [browser audio check](../../../tests/visual/loggiaAudio.ts) covers the entire piece and the opening of the next cycle at 32, 44.1 and 48 kHz.

The room lives at `/tests/visual/pictures/loggia-music/index.html`. Build the isolated game preview with `bun run build --mode loggia-music-study --base /tests/visual/pictures/loggia-score/` and serve the build under that path alongside the main game assets.
