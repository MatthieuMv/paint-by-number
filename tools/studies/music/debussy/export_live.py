"""Pack the Debussy performance into reusable samples and Web Audio controls."""

import argparse
from dataclasses import replace
import json
from pathlib import Path
import subprocess

import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly

from orchestration import timestamps, transcribe
from render import FFMPEG, HERE, MIX_GAIN, play_score, reflections
from samples import RATE, prepare


def viola_line(notes):
    # Take the lower violin of each octave pair, then follow the oboe.
    # At the minor cadence the flute completes the line across the oboe rest.
    violin_pitches = {(n.start, n.pitch) for n in notes if n.part == "violin1"}
    for n in notes:
        bar = (n.bar - 1) % 39 + 1
        violin = (5 <= bar <= 9 and n.part == "violin1" and (n.start, n.pitch + 12) in violin_pitches
                  or 13 <= bar <= 19 and n.part == "violin2")
        if violin or n.part == "oboe" or (n.part == "flute1" and
                                          (n.bar == 76 or n.bar == 75 and n.beat > 1)):
            yield replace(n, part="viola", pitch=n.pitch-12, expression=n.expression*1.25)


def duo(notes):
    # A quiet bowed response to the plucked bass, only in the theme.
    # Leave Debussy's divided inner strings space when the oboe enters.
    for n in notes:
        bar = (n.bar - 1) % 39 + 1
        if n.part == "bass" and bar <= 18:
            # The bass drops below the cello's low C in bars 18 and 57.
            pitch = n.pitch + 12 if n.pitch < 36 else n.pitch
            yield replace(n, part="cello", pitch=pitch, length=2.65, expression=.39, articulation="sustain")
    yield from viola_line(notes)


def section(note):
    if note.part == "bass":
        return "bass"
    bar = (note.bar - 1) % 39 + 1
    if note.part.startswith("violin") and note.articulation != "tenuto" and bar < 37:
        return "violins"
    if note.part.startswith(("oboe", "flute")):
        return "winds"
    if note.part.startswith("horn"):
        return "horns"
    if note.part in ("harp1", "cymbal"):
        return "ripples"
    return "foundation"


def curve(envelope):
    # Piecewise linear gains. Keep the 4 ms pluck and longer swells without
    # sending an audio-rate modulation signal with each note.
    size = len(envelope)
    indices = np.linspace(0, size-1, 1 + round(size / RATE * 500), dtype=int)
    values = envelope[indices]
    error = max(values) * .012

    def simplify(a, b):
        if b <= a+1:
            return []
        delta = abs(values[a:b+1] - np.linspace(values[a], values[b], b-a+1))
        m = a + int(np.argmax(delta))
        if delta[m-a] <= error:
            return []
        return simplify(a, m) + [m] + simplify(m, b)

    points = [0] + simplify(0, len(values)-1) + [len(values)-1]
    return [[round(indices[i]*1000/RATE), round(float(values[i]), 4)] for i in points]


def export(folder):
    root = HERE.parents[3]
    audio = root / "public/audio/music/debussy"
    audio.mkdir(parents=True, exist_ok=True)
    score_path = root / "src/levels/starry-night/music/live.json"
    notes = transcribe()
    events = []
    sizes = {}
    frames = round(timestamps()[-1] * RATE)
    original = np.random.default_rng(1898)
    for score, random in [(notes, original), (list(duo(notes)), np.random.default_rng(1888))]:
        for note, offset, _, take in play_score(folder, score, random):
            key = (take.key, take.root)
            envelope = take.envelope[:frames-offset]
            if offset + len(envelope) > frames-RATE:
                remaining = frames - offset - np.arange(len(envelope))
                envelope *= np.minimum(1, remaining/RATE)**1.4
            end = take.skip + len(envelope) / RATE * take.speed
            sizes[key] = max(sizes.get(key, 0), end)
            events.append(dict(time=round(offset/RATE, 5), group=section(note) if score is notes else "duo",
                               sample=key, skip=round(take.skip, 5), speed=round(float(take.speed), 7),
                               pan=round(take.pan, 2), cutoff=round(take.cutoff), gains=curve(envelope)))

    # The reference's stereo room response is shared across all stages.
    # Preserve the impulse area through resampling, including the early taps.
    response = np.stack(list(reflections(original)), axis=1)
    response = 2 * resample_poly(response, 1, 2, axis=0)
    assert np.max(abs(response)) < 1
    wavfile.write(audio / "hall.wav", RATE//2, np.rint(response * 32767).astype("int16"))

    clips = []
    starts = {}
    cursor = 0
    for key, seconds in sorted(sizes.items()):
        wave, _ = prepare(folder, *key)
        length = int(np.ceil((seconds + .08)*RATE))
        wave = wave[:length]
        center = wave.mean(axis=1, keepdims=True)
        wave = center + .52 * (wave-center)
        # Pad short natural decays and leave a guard between adjacent samples.
        wave = np.pad(wave, ((0, length-len(wave)), (0, 0)))
        wave[-882:] *= np.linspace(1,0,882)[:,None]
        starts[key] = cursor / RATE
        clips.append(wave)
        cursor += length
    bank = np.concatenate(clips)
    peak = float(np.max(abs(bank))) / .85
    for event in events:
        event["offset"] = round(starts[event.pop("sample")] + event.pop("skip"), 6)
    events.sort(key=lambda event: event["time"])
    # Keep one event per line for reviewing regenerated scores.
    rows = ",\n".join(json.dumps(e, separators=(",", ":")) for e in events)
    score_path.write_text('{"gain":%s,"events":[\n%s\n]}\n' % (MIX_GAIN * peak, rows))
    subprocess.run([FFMPEG, "-loglevel", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
                    "-i", "-", "-ar", "32000", "-b:a", "112k", "-y", str(audio / "orchestra.mp3")],
                   input=(bank/peak).astype("f").tobytes(), check=True)
    print(len(events), "events,", len(clips), "samples,", round(cursor/RATE, 2), "seconds")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=HERE.parents[2] / "pipeline/source/debussy")
    export(parser.parse_args().samples)
