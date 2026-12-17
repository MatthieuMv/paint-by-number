"""Pack Where the Hills Breathe into reusable samples and timed Web Audio events."""
import argparse
from pathlib import Path
import subprocess
import sys

import imageio_ffmpeg
import numpy as np

from composition import SECTIONS, VOICINGS

ROOT = Path(__file__).resolve().parents[3]
MUSIC = ROOT / "tools/studies/music"
sys.path.insert(0, str(MUSIC))
from debussy.samples import MANIFEST, RATE, filter_audio, prepare
from score_bank import write_bank

# The existing listening-room Steinway, six seconds per pitch in ascending order.
PIANO = [36, 38, 42, 46, 48, 50, 54, 58, 60, 62, 66, 70, 72, 74, 78, 82]
GAINS = {"piano": .275, "strings": .35, "horn": .447}
# Eighth-note position, finger in the left-hand voicing, touch.
FIGURES = {
    "rock": [(0, 0, .74), (2, 1, .40), (4, 2, .5), (6, 3, .46), (9, 1, .42)],
    "rise": [(0, 0, .71), (1, 1, .39), (3, 2, .48), (5, 3, .39), (7, 2, .46), (9, 1, .38)],
    "echo": [(0, 0, .77), (3, 1, .42), (5, 2, .38), (8, 3, .53)],
    "still": [(0, 0, .77), (.16, 1, .51), (6, 2, .55), (6.2, 3, .41)],
    "skip": [(0, 0, .7), (2, 2, .48), (4, 1, .38), (6, 3, .48), (8, 1, .38), (10, 2, .41)],
    "close": [(0, 0, .71), (.3, 1, .51), (1, 2, .49), (6, 3, .43)],
}


def midi(note):
    return 12 * (int(note[-1]) + 1) + "C D EF G A B".index(note[0]) + note.count("#") - note.count("b")


def compose():
    random = np.random.default_rng(1911)
    cues, notes = [], []
    now = 0.
    for section, (name, breaths, dynamic, figure, music) in enumerate(SECTIONS):
        cues.append(dict(time=round(now, 5), name=name))
        rows = music.strip().splitlines()
        assert len(rows) == 2 * len(breaths)
        for index, row in enumerate(rows):
            top, *parts = row.split("|")
            chord, *melody = top.split()
            # Ease into the long half of each four-bar phrase and linger at the crest.
            length = breaths[index // 2] * (.48 if index % 2 == 0 else .52)
            final = section == len(SECTIONS) - 1 and index == len(rows) - 1
            shape = dynamic * [1, .93, 1.03, .98, 1.11, 1, 1.08, .95, 1.02, .87][index]

            def clock(place):
                return now + length * (place + .085 * np.sin(np.pi * place / 6)) / 12

            def note(voice, pitch, start, end, touch):
                start = max(0, start)
                notes.append((start, voice, pitch, end - start, shape * touch * random.uniform(.965, 1.035)))

            # Release the damper sooner between steps than across an open interval.
            tune = [(int(place), midi(pitch)) for place, pitch in (entry.split(":") for entry in melody)]
            for (place, pitch), (following, target) in zip(tune, tune[1:] + [(12, None)]):
                assert 0 <= place < following <= 12
                stretch = .19 if target and abs(target - pitch) <= 2 else .53
                if final and following == 12:
                    stretch = .81
                touch = 1.06 if place in (0, 6) else .77 if following == place + 1 else .91
                note("piano", pitch, clock(place) + .022 + random.normal(0, .009), clock(following) + stretch, touch)
            voicing = list(map(midi, VOICINGS[chord].split()))
            pattern = "close" if final else "still" if index == 9 else figure
            for place, finger, touch in FIGURES[pattern]:
                pitch = voicing[finger]
                if any(abs(onset - place) < 1 and abs(tone - pitch) < 3 for onset, tone in tune):
                    continue
                start = clock(place) + random.normal(0, .009)
                note("piano", pitch, start, min(clock(12) + .19, start + (3.35 if not finger else 1.92)), touch)

            for voice, line in zip(["cello", "viola", "horn"], parts, strict=True):
                pitches = line.split()
                for position, token in enumerate(pitches):
                    if token == "-":
                        continue
                    place = position * 12 / len(pitches)
                    end = clock((position + 1) * 12 / len(pitches))
                    if voice == "horn":
                        # Start behind the piano. A short gap before the next breath
                        # keeps the horn distinct from the continuously bowed line.
                        start = clock(place) + (.17 if not position else -.05)
                        end += -.18 if position == len(pitches) - 1 else .09
                        touch = .84 if position else .91
                    else:
                        start = clock(place) + (.18 if voice == "viola" and not position else -.105)
                        end += .16
                        touch = .86 if voice == "cello" else .70
                    if final:
                        end -= .42
                    note(voice, midi(token), start, end, touch)
            now += length
    return sorted(notes), cues, round(now + 1.14, 5)


def piano_samples():
    data = subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-i",
                                    str(MUSIC / "samples/piano.mp3"), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"])
    return dict(zip(PIANO, np.frombuffer(data, dtype="f").reshape(len(PIANO), 6 * RATE)))


def sustain(folder, voice, root):
    sound = filter_audio(prepare(folder, voice, root)[0], 1600 if voice == "horn" else 2300, "lowpass")
    # Keep the bow's small variations while evening out the recorded crescendos.
    blocks = np.array_split(sound, len(sound) // (RATE // 10))
    power = [np.sqrt(np.mean(block**2)) for block in blocks]
    envelope = np.interp(np.arange(len(sound)), np.linspace(0, len(sound), len(blocks)), power)
    return .13 * sound / np.clip(envelope[:, None], .4, 3.5) ** .9


def export(folder):
    notes, cues, duration = compose()
    piano = piano_samples()
    events, clips, sizes = [], {}, {}
    random = np.random.default_rng(1912)
    for time, voice, pitch, length, weight in notes:
        roots = PIANO if voice == "piano" else map(int, MANIFEST[voice])
        root = min(roots, key=lambda value: abs(value - pitch))
        key = (voice, root)
        speed = 2 ** ((pitch - root) / 12)
        if voice == "piano":
            if key not in clips:
                wave = filter_audio(piano[root], 2350, "lowpass")
                wave *= .155 / np.sqrt(np.mean(wave[:RATE//2] ** 2))
                clips[key] = np.column_stack((wave, wave))
            group, skip = "piano", 0
            pan = (pitch - 60) * .009
            weight *= 2 ** (-max(pitch - 69, 0) / 18)
            curve = [(0, .55), (.008, 1), (.64, .96), (.84, .64), (1, 0)]
        else:
            if key not in clips:
                clips[key] = sustain(folder, voice, root)
            group = "horn" if voice == "horn" else "strings"
            speed *= 2 ** (random.normal(0, .012) / 12)
            skip = random.uniform(.05, .17) if voice == "horn" else random.uniform(.24, .61)
            pan = {"cello": .28, "viola": -.29, "horn": -.08}[voice]
            attack = min(.34, (.31 if voice == "horn" else .57) / length)
            release = min(.31, .48 / length)
            curve = [(0, 0), (attack*.4, .26), (attack, .91), (.48, 1), (1-release, .81),
                     (1-release*.35, .29), (1, 0)]
        sizes[key] = max(sizes.get(key, 0), skip + length * speed)
        events.append(dict(time=round(float(time), 5), group=group, speed=round(speed, 7), pan=round(pan, 3),
                           gains=[[round(position * length * 1000), round(GAINS[group] * weight * gain, 5)]
                                  for position, gain in curve], sample=key, skip=skip))
    write_bank(ROOT / "src/levels/large-blue-horses/music/score.json",
               ROOT / "public/audio/music/hill/breath.mp3", RATE, duration, cues, events, clips, sizes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=ROOT / "tools/pipeline/source/debussy")
    export(parser.parse_args().samples)
