"""Pack the wooden bars and two sustained voices for A Pocketful of Sky."""
import argparse
from pathlib import Path
import sys

import numpy as np

from composition import LEFT, SECTIONS

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "tools/studies/music"), str(ROOT / "tools/pipeline")]
from build_bars_audio import RATE, strike
from debussy.samples import MANIFEST, RATE as SAMPLE_RATE, filter_audio, prepare
from score_bank import write_bank

GAINS = {"bars": .36, "cello": .425, "flute": .35}
# Eighth-note position, chord tone and mallet weight. The swifts cross
# the dotted pulse with three pairs of eighths in the left hand.
PATTERNS = {
    "rock": [(0, 0, .86), (2, 1, .52), (3, 2, .58), (5, 1, .42)],
    "skip": [(0, 0, .82), (1, 1, .44), (3, 2, .59), (4, 1, .4)],
    "turn": [(0, 0, .82), (2, 1, .55), (4, 2, .53)],
    "still": [(0, 0, .79), (3, 2, .58), (5, 1, .43)],
    "close": [(0, 0, .82), (.35, 1, .41), (.72, 2, .48)],
}


def midi(note):
    return 12 * (int(note[-1]) + 1) + "C D EF G A B".index(note[0]) + note.count("#") - note.count("b")


def line(tokens):
    assert len(tokens) in (2, 6), tokens
    entries = [(i * 6 / len(tokens), note) for i, note in enumerate(tokens) if note != "."]
    for (start, name), (end, _) in zip(entries, entries[1:] + [(6, "-")]):
        if name != "-":
            yield start, end, midi(name)


def compose():
    random = np.random.default_rng(1922)
    notes, cues = [], []
    now = 0.
    for title, tempo, dynamic, pattern, music in SECTIONS:
        cues.append(dict(time=round(now, 5), name=title))
        measures = music.strip().splitlines()
        assert len(measures) == 12
        for index, bar in enumerate(measures):
            top, low, high = bar.split("|")
            chord, *melody = top.split()
            stretch = [1, .97, .983, 1.055][index % 4] + (.15 if index == 11 else 0)
            length = 120 / tempo * stretch
            energy = dynamic * [1, .94, 1.06, .94, 1.02, .94, 1.04, .89, 1.09, 1.04, .92, .8][index]

            def clock(place):
                return now + length * (place + .055 * np.sin(np.pi * place / 3)) / 6

            def add(voice, pitch, start, end, touch):
                start = max(start + random.normal(0, .009), 0)
                weight = touch * energy * random.uniform(.955, 1.045)
                notes.append((start, voice, pitch, end - start, weight))

            tune = list(line(melody))
            for place, end, pitch in tune:
                touch = 1 if place in (0, 3) else .79 if end - place == 1 else .91
                add("bars", pitch, clock(place) + .038, clock(end) + .69, touch)
            voicing = list(map(midi, LEFT[chord].split()))
            for place, key, touch in PATTERNS["close" if index == 11 else pattern]:
                pitch = voicing[key]
                if key and any(s <= place < e and abs(pitch - p) < 3 for s, e, p in tune):
                    continue
                add("bars", pitch, clock(place), min(clock(6) + .48, clock(place) + (1.45 if key else 2.45)), touch)
            for voice, part in [("cello", low), ("flute", high)]:
                for start, end, pitch in line(part.split()):
                    touch = (.93 if not start else .83) * (.8 if end - start == 1 else 1)
                    add(voice, pitch, clock(start) - .092, clock(end) + .17, touch)
            now += length
    return sorted(notes), cues, round(now + .97, 5)


def mallet(pitch):
    # The same instrument as the Bach title, struck with a soft yarn head.
    sound = strike(pitch, .49, .85, np.random.default_rng(1800 + pitch))
    sound = filter_audio(sound, 2400, "lowpass")
    power = np.sqrt(np.mean(sound[:RATE//4] ** 2))
    sound *= .144 / power
    return np.column_stack((sound, sound))


def sustain(folder, voice, root):
    sound = filter_audio(prepare(folder, voice, root)[0], 1930 if voice == "cello" else 2450, "lowpass")
    power = [np.sqrt(np.mean(block**2)) for block in np.array_split(sound, len(sound) // (RATE // 10))]
    envelope = np.interp(np.arange(len(sound)), np.linspace(0, len(sound), len(power)), power)
    return .13 * sound / np.clip(envelope[:, None], .4, 3.5) ** .9


def pack(notes, folder):
    assert RATE == SAMPLE_RATE
    events, clips, sizes = [], {}, {}
    random = np.random.default_rng(1923)
    for time, voice, pitch, length, weight in notes:
        root = pitch if voice == "bars" else min(map(int, MANIFEST[voice]), key=lambda value: abs(value - pitch))
        key = (voice, root)
        if key not in clips:
            clips[key] = mallet(root) if voice == "bars" else sustain(folder, voice, root)
        if voice == "bars":
            speed, skip = 1., 0.
            length = min(length, len(clips[key]) / RATE - .08)
            pan = (pitch - 62) * .009
            weight *= 2 ** (-max(pitch - 69, 0) / 23)
            curve = [(0, 0), (.006 / length, 1), (.59, .93), (.83, .55), (1, 0)]
        else:
            speed = 2 ** ((pitch - root + random.normal(0, .011)) / 12)
            skip = random.uniform(.22, .58)
            pan = .25 if voice == "cello" else -.26
            attack = min(.35, (.47 if voice == "cello" else .32) / length)
            release = min(.32, .44 / length)
            curve = [(0, 0), (attack*.4, .23), (attack, .88), (.52, 1), (1-release, .81),
                     (1-release*.35, .29), (1, 0)]
        sizes[key] = max(sizes.get(key, 0), skip + length * speed)
        events.append(dict(time=round(float(time), 5), group=voice, speed=round(speed, 7), pan=round(pan, 3),
                           gains=[[round(position * length * 1000), round(GAINS[voice] * weight * gain, 5)]
                                  for position, gain in curve], sample=key, skip=skip))
    return events, clips, sizes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=ROOT / "tools/pipeline/source/debussy")
    notes, cues, duration = compose()
    write_bank(ROOT / "src/levels/red-balloon/music/score.json", ROOT / "public/audio/music/klee/sky.mp3",
               RATE, duration, cues, *pack(notes, parser.parse_args().samples))
