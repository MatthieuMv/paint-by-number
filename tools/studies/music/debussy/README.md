# Gymnopédie No. 1, orchestrated by Claude Debussy

The [Baudoux score](https://e-voice.org.uk/policephilharmonic/downloads/view/archive/satie-gymnopedies-1-and-3-orchestrated-by-debussey/Full_Score.pdf#page=4) prints Satie’s first Gymnopédie second. The transcription follows pages 4–7 and the [individual parts](../../../../CREDITS.md#listening-room-study). The parts clarify the octave lines and divided violins. Each event in `orchestration.py` has a bar and beat starting at one, a concert pitch, a duration in quarter notes, an expression level and an articulation. Bars 40–78 include the changed wind entries and the minor ending.

The stereo performance uses the piano recording’s downbeats so listeners can switch versions mid-phrase. The final bar leaves 1.36 seconds for the sound to decay. Dynamics, seating, releases, timing within each bar and room reflections are interpretive choices. Muted horn samples stand in for hand stopping. The renderer approximates harp harmonics with filtered plucks at their sounding pitches. The editable MIDI uses the full bar clock and carries the notes and velocities on 15 tracks. General MIDI players will supply their own instruments and acoustics.

## Rebuild

The listening room uses the checked-in MP3 and MIDI. To regenerate them, use Bun and a Python environment with NumPy, SciPy, imageio-ffmpeg and mido 1.3.3. From the repository root, run

```sh
python tools/studies/music/debussy/render.py
python tools/studies/music/debussy/export_midi.py
python tools/studies/music/debussy/test_score.py
python tools/pipeline/check_audio.py 0:tools/studies/music/debussy/debussy.mp3
bun tools/studies/music/build.ts
bun tests/visual/listening.ts
```

The renderer downloads the required CC0 samples on first use, verifies their Git blob hashes and caches them under the ignored `tools/pipeline/source/debussy` directory. Pass `--samples` to reuse a different cache. Neither these WAV files nor the listening room enter the game build.
