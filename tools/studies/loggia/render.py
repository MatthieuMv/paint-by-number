"""Write the sampled waltz and its solo piano prelude."""
import argparse
from pathlib import Path

import numpy as np

from composition import SECTIONS, VOICINGS
from instruments import ROOT, RATE, pack, prelude, steinway
from score_bank import write_bank

GAINS = {"piano": .294, "cello": .392, "viola": .392}
# Eighth-note position, finger and weight. Play the second beat slightly
# early, let the last beat linger and break up the chords as the pace lifts.
HANDS = {
    "lean": [(0, 0, .73), (1.93, 1, .34), (2, 2, .44), (4.08, 3, .39)],
    "turn": [(0, 0, .74), (1, 1, .39), (2, 3, .49), (3.97, 2, .46), (5, 1, .34)],
    "flow": [(0, 0, .71), (1, 1, .42), (2, 2, .45), (3, 3, .49), (4, 2, .41), (5, 1, .35)],
    "still": [(0, 0, .69), (.18, 1, .42), (2.12, 2, .48), (4.25, 1, .39)],
    "close": [(0, 0, .67), (.25, 1, .4), (.49, 2, .39), (.74, 3, .37)],
}


def midi(note):
    return 12 * (int(note[-1]) + 1) + "C D EF G A B".index(note[0]) + note.count("#") - note.count("b")


def line(tokens, beats):
    assert len(tokens) == beats
    entries = [(index * 6 / beats, name) for index, name in enumerate(tokens) if name != "."]
    for (start, name), (end, _) in zip(entries, entries[1:] + [(6, "-")]):
        if name != "-":
            yield start, end, midi(name)


def compose(solo=False):
    random = np.random.default_rng(1503)
    notes, cues = [], []
    now = 0.
    # The title enters on the relative minor and borrows the final answer.
    sections = [1, 6] if solo else range(len(SECTIONS))
    for section in sections:
        name, tempo, dynamic, hand, music = SECTIONS[section]
        cues.append(dict(time=round(now, 5), name=name))
        bars = music.strip().splitlines()
        assert len(bars) == 12
        if solo:
            bars = bars[:8] if section == 1 else bars[4:]
        for index, bar in enumerate(bars):
            top, low, high = bar.split("|")
            chord, *melody = top.split()
            closing = index == len(bars) - 1
            final = section == len(SECTIONS) - 1 and closing
            beat = 60 / tempo * (1.1 if solo else 1)
            stretch = [1, .968, .984, 1.046][index % 4] + (.16 if closing else 0)
            length = beat * 3 * stretch
            energy = dynamic * [1, 1.065, .95, .97, .94, 1, 1.05, .91, 1.09, 1.03, .92, .8][index]

            def clock(place):
                return now + length * (place - .06 * np.sin(np.pi * place / 3)) / 6

            def add(voice, pitch, start, end, touch):
                start = max(start + random.normal(0, .009), 0)
                notes.append((start, voice, pitch, end - start, touch * energy * random.uniform(.965, 1.035)))

            tune = list(line(melody, 6))
            for place, end, pitch in tune:
                touch = 1.06 if place == 0 else .84 if end - place == 1 else .94
                add("piano", pitch, clock(place) + .043, clock(end) + (.27 if end < 6 else .49), touch)
            voicing = list(map(midi, VOICINGS[chord].split()))
            for place, finger, touch in HANDS["close" if closing else hand]:
                pitch = voicing[finger]
                if finger and any(start - .5 <= place < end and abs(pitch - key) < 3 for start, end, key in tune):
                    continue
                add("piano", pitch, clock(place), min(clock(6) + .38, clock(place) + (3.2 if not finger else 1.72)), touch)
            if not solo:
                for voice, part in [("cello", low), ("viola", high)]:
                    for start, end, pitch in line(part.split(), 3):
                        add(voice, pitch, clock(start) - .11, clock(end) + .2, .93 if not start else .83)
            now += length
    return sorted(notes), cues, round(now + 1.08, 5)


def export(folder):
    keys = steinway()
    notes, cues, duration = compose()
    audio = ROOT / "public/audio/music/loggia"
    write_bank(ROOT / "src/levels/mona-lisa/music/score.json", audio / "smile.mp3",
               RATE, duration, cues, *pack(notes, folder, keys, GAINS))
    solo, _, duration = compose(solo=True)
    events, clips, _ = pack(solo, folder, keys, GAINS)
    prelude(audio / "prelude.mp3", events, clips, duration)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=ROOT / "tools/pipeline/source/debussy")
    export(parser.parse_args().samples)
