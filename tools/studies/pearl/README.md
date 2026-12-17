# A Thread of Light

[Listening room](https://test.moinvaziri.fr/tests/visual/pictures/pearl-music/index.html) · [Paint with the score](https://test.moinvaziri.fr/tests/visual/pictures/pearl-score/index.html?painting=girl-with-a-pearl-earring) · [Credits](../../../CREDITS.md#girl-with-a-pearl-earring)

A chamber piece for the [Room of Light](../../../briefs/girl-with-a-pearl-earring.md). The first eight bars quote the game's version of *Daphne*. The pickup, tune and bass fit under one pair of hands on the lute. A cello answers in longer strokes. A small organ plays one line, leaving space for the attack of the lute. The pace eases around the jug, picks up as the strand appears in the music, then returns to the first tune. The final C sharp turns the closing chord to A major. The [score](composition.py) has seven passages of twelve bars each. Their names describe the music. The player can paint at any speed.

## Compare

Try the beginning of *Blue velvet* at [0%](https://test.moinvaziri.fr/tests/visual/pictures/pearl-music/index.html?cue=5&progress=0), [50%](https://test.moinvaziri.fr/tests/visual/pictures/pearl-music/index.html?cue=5&progress=50) and [100%](https://test.moinvaziri.fr/tests/visual/pictures/pearl-music/index.html?cue=5&progress=100). The seven buttons seek to the same phrases at any progress. Auto-paint advances during playback. A manual fader holds its setting until reset. Room tone adds the water from the quay. The game has the fully animated scene and the color chimes. The previous painting and finale recordings have separate timing.

The [render](render.py) uses the existing double-course lute model, sampled cello section and synthesized stopped pipes. The reference pitch is A = 415 Hz, matching the game's lute. The organ uses a strong fundamental, a little third harmonic and a breath of filtered noise. The room response comes from The Starry Night. Thirty-three samples in one stereo bank serve 623 notes over 4 minutes 12 seconds.

Chromium rendered the three layers separately at 32 kHz. At full gain the lute measured −24.9 LUFS integrated, the cello −25.5 and the organ −26.4. At 0%, 25%, 50%, 75% and 100% the combined music measured −29.3, −28.6, −26.0, −23.3 and −21.1 LUFS. The full mix peaked at −7.55 dBFS. These measurements precede game volume, ambience, reward sounds and the completion fade. Each part plays in every passage. The longest rest is 4.72 seconds for the organ across the repeat.

## Rebuild

With the pipeline Python environment active, run these from the repository root.

```sh
python tools/studies/pearl/render.py
python tools/pipeline/build_lute_audio.py chimes
bun tools/studies/pearl/build.ts
bun tests/visual/pearlListening.ts
bun tests/visual/pearlMusic.ts
```

The renderer accepts `--samples <directory>` for an existing WAV cache. By default the [sample loader](../music/debussy/samples.py) checks the selected WAVs against the pinned VSCO manifest and caches them in `tools/pipeline/source/debussy`. Rebuild the score and `public/audio/music/pearl/thread.mp3` together whenever notes or instrument sounds change. The live mix settings are in [pearlMusicConfig.ts](../../../src/config/pearlMusicConfig.ts).

Open `/tests/visual/pictures/pearl-music/index.html` on the game server for the listening room. For isolated saves and the whole-color shortcut, build with `bun run build --mode pearl-music-study --base /tests/visual/pictures/pearl-score/`. Serve its index, assets, audio banks, room response and `audio/effects/lute-painting-finished.mp3` under that path alongside the game server.
