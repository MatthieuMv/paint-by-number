# Where the Hills Breathe

[Listening room](https://test.moinvaziri.fr/tests/visual/pictures/hill-music/index.html) · [Paint with the score](https://test.moinvaziri.fr/tests/visual/pictures/hill-score/index.html?painting=large-blue-horses) · [Credits](../../../CREDITS.md#the-large-blue-horses)

The piano opens with A, F sharp, E, D. The notes trace the long curve from the foal’s back to its lowered head. The left hand rocks in 6/8. Five four-bar phrases each take seven seconds, drawing on the breath in the mountain ambience. Later the pulse quickens around the flowers and slows on the pass. The descent becomes F natural, E, D in the middle section. The opening comes back in D major, with a different answer and a longer final breath.

The [score](composition.py) gives each pair of bars a piano voicing, an upper line and independent parts for cello, viola and horn. [The renderer](render.py) shapes the left hand, dynamics and timing, then packs 1,034 notes into events that reference 27 samples. The 1.14 MB bank holds 81.29 seconds of stereo samples for a 4 minute 9 second piece. The score uses the same room response as The Starry Night.

## Listen

Try *Over the pass* at [0%](https://test.moinvaziri.fr/tests/visual/pictures/hill-music/index.html?cue=4&progress=0), [50%](https://test.moinvaziri.fr/tests/visual/pictures/hill-music/index.html?cue=4&progress=50) and [100%](https://test.moinvaziri.fr/tests/visual/pictures/hill-music/index.html?cue=4&progress=100). The horn answers the piano from the first bar of this passage. Jump to [Yellow flowers](https://test.moinvaziri.fr/tests/visual/pictures/hill-music/index.html?cue=5&progress=85) for the faster figure. The scene and score run independently. A player can hear any passage at any stage of a painting.

Auto-paint takes one score by default. Manual faders hold until reset. Mountain air adds the game's ambience. The two Borodin recordings load on selection, preserving the relative position within each performance. The game retains the opening of Borodin’s Andante on the title screen, brings in the mountain air after two colors and falls back to the Notturno if the live score cannot load.

## Measurements

In Chromium at 32 kHz, the isolated piano, strings and horn measured −25.1, −25.6 and −25.7 LUFS integrated at full gain. The longest horn rest is 4.7 seconds across the repeat. These measurements precede game volume, the completion fade and ambience.

| Painting progress | Piano | Strings | Horn | Integrated loudness |
| --- | ---: | ---: | ---: | ---: |
| 0% | 58% | 0% | 0% | −29.8 LUFS |
| 25% | 61% | 26% | 0% | −28.8 LUFS |
| 50% | 69% | 55% | 28% | −26.1 LUFS |
| 75% | 82% | 80% | 64% | −23.3 LUFS |
| 100% | 100% | 100% | 100% | −21.1 LUFS |

The full mix peaked at −7.82 dBFS. The [browser audio check](../../../tests/visual/hillAudio.ts) renders the entire piece and the opening of the next cycle at 32, 44.1 and 48 kHz. It measures the peak and checks for isolated jumps between samples. A note that begins one frame before its gain automation used to expose the full sample at 128.895 seconds. The shared player now initializes each voice at zero gain.

## Rebuild

From the repository root with the pipeline Python environment active, run the following.

```sh
python tools/studies/hill/render.py
bun tools/studies/hill/build.ts
bun tests/visual/hillListening.ts
bun tests/visual/hillMusic.ts
bun tests/visual/hillAudio.ts
```

The piano comes from the existing [Steinway bank](../music/samples/piano.mp3). The [sample loader](../music/debussy/samples.py) checks the selected WAVs against the pinned VSCO manifest. Use `--samples <directory>` to reuse a local cache. Commit the regenerated score and bank together. [Mix settings](../../../src/config/hillMusicConfig.ts) can change independently.

Open `/tests/visual/pictures/hill-music/index.html` on the game server. For isolated saves and the whole-color shortcut, run `bun run build --mode hill-music-study --base /tests/visual/pictures/hill-score/`. Serve the build under that path alongside the game server.
