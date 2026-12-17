# Before the Tea Cools

[Listen](https://test.moinvaziri.fr/tests/visual/pictures/wave-music/index.html) · [Paint](https://test.moinvaziri.fr/tests/visual/pictures/wave-score/index.html?painting=great-wave) · [Credits](../../../CREDITS.md#the-great-wave)

The child leans over the print. A server pauses with the tea. The koto asks a short question, E–F–E–C, and answers in its lower register. The pulse picks up as the current turns, broadens around Fuji and settles for the bow. The last pluck leaves room for the first bass note of the repeat.

[composition.py](composition.py) gives each four-bar phrase a tempo, four bass notes, the upper koto line and a flute response. [render.py](render.py) adds the low koto, cello and viola, places small breaths in the meter and writes 496 timed notes over 3 minutes 57 seconds. This is a contemporary chamber score. The koto is synthesized and the flute is a sampled concert flute.

## Review

Build the study with `bun tools/studies/wave/build.ts` and open `/tests/visual/pictures/wave-music/index.html` on the game server. The URL accepts `cue` from 1 to 7 and `progress` from 0 to 100. Try cue 3 at [0%](https://test.moinvaziri.fr/tests/visual/pictures/wave-music/index.html?cue=3&progress=0), [50%](https://test.moinvaziri.fr/tests/visual/pictures/wave-music/index.html?cue=3&progress=50) and [100%](https://test.moinvaziri.fr/tests/visual/pictures/wave-music/index.html?cue=3&progress=100). Auto-paint advances during playback. A manual fader holds its setting until reset. The scene strip illustrates selected entrances. The game has the full scene and the color chimes.

The room and game share [the same notes and mix](../../../src/levels/great-wave/music/veranda.ts). At unity, the three isolated layers measured −25.1, −25.4 and −25.4 LUFS integrated in Chromium at 32 kHz. At 0%, 25%, 50%, 75% and 100%, the music measured −29.4, −28.5, −25.9, −23.1 and −20.9 LUFS. The full mix peaked at −7.9 dBFS. These figures precede the game volume, completion fade, chimes and surf.

## Rebuild

Run `tools/pipeline/.venv/bin/python tools/studies/wave/render.py` from the repository root with the pipeline dependencies installed. The [sample loader](../music/debussy/samples.py) checks the selected WAV files against the pinned VSCO manifest. By default it caches them in `tools/pipeline/source/debussy`. Pass `--samples <directory>` to reuse another cache. The generated pair is `src/levels/great-wave/music/score.json` and `public/audio/music/wave/veranda.mp3`. The latter contains 27 reusable samples in score order of first use. It is not a recording of the piece.

For the isolated game preview, build with `bun run build --mode wave-music-study --base /tests/visual/pictures/wave-score/`. Serve the build under that path alongside the game server. Run the [music checks](../../../MUSIC.md#verification) after changes.
