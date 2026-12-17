"""Pack A Light Astern into the game's Web Audio score and stereo sample bank."""
import argparse
from pathlib import Path
import sys

import numpy as np

from composition import SECTIONS, VOICINGS

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/studies/music"))
from debussy.samples import MANIFEST, RATE, filter_audio, prepare
from score_bank import write_bank

GAINS = {"harp": .256, "cello": .35, "horn": .38, "flute": .30}
# Eighth, string in the left hand voicing, touch. Keep the low hand
# clear of the paired A's and pull the bass forward during the tow.
FIGURES = {
    "drift": [(0, 0, .74), (2, 1, .53), (3, 2, .47), (5, 3, .46)],
    "pull": [(0, 0, .77), (.22, 1, .42), (2, 3, .53), (4, 2, .45), (6, 1, .38)],
    "tow": [(0, 0, .76), (1, 1, .42), (2, 2, .49), (3, 3, .42), (4, 1, .49), (5, 2, .45), (7, 1, .36)],
    "glint": [(0, 0, .71), (.14, 1, .44), (.26, 2, .42), (3, 3, .50), (5, 2, .46), (6, 1, .37)],
    "still": [(0, 0, .76), (1, 1, .46), (4, 2, .53), (4.22, 3, .41)],
    "close": [(0, 0, .7), (.16, 1, .46), (.31, 2, .41), (.46, 3, .41)],
}


def midi(note):
    return 12 * (int(note[-1]) + 1) + "C D EF G A B".index(note[0]) + note.count("#")


def entries(line, count):
    tokens = line.split()
    assert len(tokens) == count, line
    attacks = [(8 * index / count, note) for index, note in enumerate(tokens) if note != "."]
    for (place, note), (end, _) in zip(attacks, attacks[1:] + [(8, "-")]):
        if note != "-":
            yield place, end, note


def compose():
    random = np.random.default_rng(1839)
    cues, notes = [], []
    now = 0.
    for section, (name, lengths, dynamic, motion, music) in enumerate(SECTIONS):
        cues.append(dict(time=round(now, 5), name=name))
        for index, (length, row) in enumerate(zip(lengths, music.strip().splitlines(), strict=True)):
            final = section == len(SECTIONS) - 1 and index == len(lengths) - 1
            shape = dynamic * [1, .96, 1.03, .93, 1.09, 1.01, .98, .86][index]
            top, bow, calls = row.split("|")
            chord, line = top.split(maxsplit=1)

            def clock(place):
                return now + length * (place + .085 * np.sin(np.pi * place / 4)) / 8

            def note(voice, pitch, start, end, touch):
                start = max(start, 0)
                notes.append((start, voice, pitch, end - start, touch * shape * random.uniform(.97, 1.03)))

            tune = list(entries(line, 8))
            for place, end, pitch in tune:
                touch = 1.07 if place in (0, 4) else .76 if end - place == 1 else .94
                # Let the second stroke ring into the next half of the bar.
                start = clock(place) + .032 + random.normal(0, .009)
                note("harp", midi(pitch), start, clock(end) + (.66 if final or place == 1 else .32), touch)
            voicing = list(map(midi, VOICINGS[chord].split()))
            pattern = "close" if final else "still" if index == 7 else motion
            for place, finger, touch in FIGURES[pattern]:
                pitch = voicing[finger]
                if any(abs(onset - place) < 1.1 and abs(midi(tone) - pitch) <= 2 for onset, _, tone in tune):
                    continue
                start = clock(place) + random.normal(0, .008)
                ringing = [3.6, 2.45, 2.2, 1.94][finger]
                note("harp", pitch, start, min(clock(8) + .43, start + ringing), touch)

            for place, end, pitch in entries(bow, 4):
                note("cello", midi(pitch), clock(place) - .11, clock(end) + .19, .97 if not place else .89)
            for place, end, call in entries(calls, 4):
                voice = {"h": "horn", "f": "flute"}[call[0]]
                # Leave a little air where a new call starts across the water.
                note(voice, midi(call[1:]), clock(place) + (-.06 if place else .08),
                     clock(end) + (.09 if end < 8 else -.12), .96 if end - place >= 4 else .82)
            now += length
    return sorted(notes), cues, round(now + 1, 5)


def export(folder):
    notes, cues, duration = compose()
    events, clips, sizes = [], {}, {}
    random = np.random.default_rng(1838)
    for time, voice, pitch, length, weight in notes:
        root = min(map(int, MANIFEST[voice]), key=lambda value: abs(value - pitch))
        key = (voice, root)
        sound, correction = prepare(folder, voice, root)
        speed = 2 ** ((pitch - root - correction / 100) / 12)
        if key not in clips:
            cutoff = {"harp": 2600, "cello": 2100, "horn": 1550, "flute": 2300}[voice]
            wave = filter_audio(sound, cutoff, "lowpass")
            if voice == "harp":
                clips[key] = wave * (.155 / np.sqrt(np.mean(wave[:RATE//2] ** 2)))
            else:
                blocks = np.array_split(wave, len(wave) // (RATE // 10))
                power = [np.sqrt(np.mean(block**2)) for block in blocks]
                envelope = np.interp(np.arange(len(wave)), np.linspace(0, len(wave), len(blocks)), power)
                clips[key] = .13 * wave / np.clip(envelope[:, None], .4, 3.5) ** .9
        if voice == "harp":
            group, skip = "harp", 0
            pan = (pitch - 62) * .009
            weight *= 2 ** (-max(pitch - 71, 0) / 19)
            curve = [(0, 0), (.009/length, 1), (.59, .93), (.82, .58), (1, 0)]
        else:
            group = "cello" if voice == "cello" else "winds"
            speed *= 2 ** (random.normal(0, .011) / 12)
            skip = random.uniform(.22, .55) if voice == "cello" else random.uniform(.05, .16)
            pan = {"cello": .25, "flute": .08, "horn": -.31}[voice]
            attack = min(.34, (.53 if voice == "cello" else .32) / length)
            release = min(.32, .48 / length)
            curve = [(0, 0), (attack*.4, .26), (attack, .91), (.48, 1), (1-release, .81),
                     (1-release*.35, .29), (1, 0)]
        sizes[key] = max(sizes.get(key, 0), skip + length * speed)
        events.append(dict(time=round(float(time), 5), group=group, speed=round(speed, 7), pan=round(pan, 3),
                           gains=[[round(position * length * 1000), round(GAINS[voice] * weight * gain, 5)]
                                  for position, gain in curve], sample=key, skip=skip))
    write_bank(ROOT / "src/levels/fighting-temeraire/music/score.json",
               ROOT / "public/audio/music/turner/astern.mp3", RATE, duration, cues, events, clips, sizes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=ROOT / "tools/pipeline/source/debussy")
    export(parser.parse_args().samples)
