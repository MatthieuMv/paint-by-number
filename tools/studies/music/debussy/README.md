# Gymnopédie No. 1, orchestrated by Claude Debussy

The [Baudoux score](https://e-voice.org.uk/policephilharmonic/downloads/view/archive/satie-gymnopedies-1-and-3-orchestrated-by-debussey/Full_Score.pdf#page=4) prints Satie’s first Gymnopédie second. The transcription follows pages 4–7 and the [individual parts](../../../../CREDITS.md#listening-room-study). The parts clarify the octave lines and divided violins. Each event in `orchestration.py` has a bar and beat starting at one, a concert pitch, a duration in quarter notes, an expression level and an articulation. Bars 40–78 include the changed wind entries and the minor ending.

The stereo performance uses the piano recording’s downbeats so listeners can switch versions mid-phrase. The final bar leaves 1.36 seconds for the sound to decay. Dynamics, seating, releases, timing within each bar and room reflections are interpretive choices. Muted horn samples stand in for hand stopping. The renderer approximates harp harmonics with filtered plucks at their sounding pitches. The editable MIDI uses the full bar clock and carries the notes and velocities on 15 tracks. General MIDI players will supply their own instruments and acoustics.

The game and listening room default to [Trio to orchestra](#trio-to-orchestra). The other six performances remain available in the listening room. See [Music direction](../../../../MUSIC.md) for the review workflow.

## Evolving Debussy

The fifth performance uses the same 964 events and borrows 118 melody notes for viola and 36 bass notes for bowed cello. All three live orchestral arrangements share these two extra lines. The fixed version and the MIDI retain the printed orchestration. The viola plays the lower violin line an octave down, then follows the oboe. A flute fills the gap in the minor cadence.

The live player shares a stereo bank of 63 pitched samples and a room response across the entire session. The game and listening room share [the player](../../../../src/levels/starry-night/music/orchestra.ts) and [bank and room files](../../../../public/audio/music/debussy/). Each entry in [live.json](../../../../src/levels/starry-night/music/live.json) specifies its section, start and sample offset in seconds, playback rate, pan, low-pass cutoff in Hz (zero bypasses the filter) and a gain curve in milliseconds. This preserves the softer violin attacks. Web Audio interpolates the curves and restores sustained notes after seeking. Compression, resampling and real-time filters can cause small differences from the fixed mix.

The listening room groups the orchestration into six sections. Bass & chords includes the second harp and the inner strings. String duo controls the added parts. Harp & cymbal controls the first harp and percussion. Violin lead, woodwinds and horns carry the rest. The blend follows the painting continuously between eight milestones. Repeating or seeking keeps the same balance at a given painting percentage. By default, only the original orchestral parts remain at completion. In the listening room, each slider sets an absolute level for one section until reset or reload. Other sections still follow the painting. Hear default bypasses slider edits and mutes for comparison without changing the playback position.

## Layered Debussy

The sixth performance reuses the Evolving Debussy score and sample bank. [Three layers](../layers.ts) control the same six sections. Each slider shows the percentage of that layer’s intended balance. Foundation holds Bass & chords and String duo at 55% of their opening levels in Evolving Debussy. Enrichment adds harp figures, cymbal and horns, reaching 60% at the midpoint and 100% at completion. Orchestra adds woodwinds and softer violins after 25% progress, rising steadily through the final quarter. The original rests remain in the score.

For a direct comparison, open the room with `?performance=layered&bar=52&progress=94`. Press play and switch to Evolving Debussy. The two performances keep the same running orchestra and have separate mixer settings.

## Trio to orchestra

The [approved arrangement](../../../../src/levels/starry-night/music/arrangement.ts) starts with just the added viola and cello plus plucked bass. The score exporter marks the 74 plucked bass events as `bass`. The game sets their level with the string duo. Evolving Debussy and Layered Debussy keep them on the Bass & chords fader. The listening room can switch between those mixes mid-note.

The trio starts at 55% and grows quadratically with painting progress. Both harps, inner strings and cymbal follow the Enrichment curve. Horns, violins and woodwinds follow the Orchestra curve. At completion the mixer sends unity gain to every section, including the added duo. The samples retain their individual dynamics and violin filtering. Open `?performance=trio&bar=52&progress=100` to compare with Layered Debussy.

## Rebuild

The listening room uses the checked-in audio, event data and MIDI. To regenerate them, use Bun and a Python environment with NumPy, SciPy, imageio-ffmpeg and mido 1.3.3. From the repository root, run

```sh
python tools/studies/music/debussy/render.py
python tools/studies/music/debussy/export_midi.py
python tools/studies/music/debussy/export_live.py
python tools/studies/music/debussy/test_score.py
python tools/pipeline/check_audio.py 0:tools/studies/music/debussy/debussy.mp3
bun tools/studies/music/build.ts
bun tests/visual/listening.ts
bun tests/visual/starryMusic.ts
```

The renderer downloads the required CC0 samples on first use, verifies their Git blob hashes and caches them under the ignored `tools/pipeline/source/debussy` directory. Pass `--samples` to reuse a different cache. Neither these WAV files nor the listening room enter the game build.
