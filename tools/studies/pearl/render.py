"""Render A Thread of Light with the title lute, low bowed strings and a small organ."""
import argparse
from pathlib import Path
import sys

import numpy as np

from composition import SECTIONS

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/pipeline"))
sys.path.insert(0, str(ROOT / "tools/studies/music"))
from build_lute_audio import TUNING, course, midi
from debussy.samples import MANIFEST, RATE, filter_audio, prepare
from score_bank import write_bank

# Eighth notes in a bar. A colon gives a particular duration in eighths.
DIVISIONS = {1: [6], 2: [4, 2], 3: [2, 2, 2], 4: [2, 1, 1, 2]}
GAINS = {"lute": .555, "cello": .48, "organ": .40}


def line(score):
    tokens = score.split()
    lengths = DIVISIONS[len(tokens)]
    if ":" in score:
        lengths = [int(token.split(":")[1]) for token in tokens]
    assert sum(lengths) == 6
    place = 0
    for token, count in zip(tokens, lengths):
        pitch = token.split(":")[0]
        if pitch != "-":
            yield place, count, midi(pitch)
        place += count


def compose():
    random = np.random.default_rng(1665)
    cues, notes = [], []
    now = 0.
    for section, (name, tempo, dynamic, music) in enumerate(SECTIONS):
        cues.append(dict(time=round(now, 5), name=name))
        pulse = 30 / tempo
        if not section:
            notes.append((now, "lute", midi("A3"), pulse * 3, .81))
            now += pulse * 2
        for index, bar in enumerate(music.strip().splitlines()):
            top, bow, pipes = bar.split("|")
            bass, treble = top.strip().split(maxsplit=1)
            final = section == len(SECTIONS) - 1 and index == 11
            # A slight lift on the second beat. Leave room at the ends of the phrases.
            stretch = [1, .982, .99, 1.058][index % 4]
            if index >= 10:
                stretch += (.14 if final else .055) * (index - 9)
            times = now + pulse * stretch * np.array([0, 1.03, 2.06, 3.03, 3.95, 4.93, 6])
            level = dynamic * [1, 1.05, 1.11, .96][index % 4]

            def add(group, pitch, start, end, weight):
                notes.append((start, group, pitch, end - start, level * weight * random.uniform(.966, 1.034)))

            add("lute", midi(bass), now, times[-1] + .12, .73)
            for place, count, pitch in line(treble):
                start = times[place] + (.033 if place == 0 else .008) + random.normal(0, .009)
                end = times[place + count] + (.16 if count == 1 else .34)
                if final:
                    end = times[-1] + .98
                add("lute", pitch, start, end, .78 if count == 1 else (.95 if place else 1.07))
            # The thumb answers in the treble's rests with a muted fifth.
            if index % 4 != 3 and len(treble.split()) <= 2 and bass != "B2":
                add("lute", midi(bass) + 7, times[2] + .017, times[5], .48)
            for place, count, pitch in line(bow):
                start = max(0, times[place] - .12 + random.normal(0, .014))
                end = times[place + count] + (.14 if place + count < 6 else .08)
                add("cello", pitch, start, end, .88 if count > 2 else .71)
            for place, count, pitch in line(pipes):
                start = times[place] + (.32 * pulse if not place else .02)
                end = times[place + count] + (.045 if place + count < 6 else -.08)
                add("organ", pitch, start, end, .86 if count > 2 else .77)
            now = times[-1]
    return sorted(notes), cues, round(float(now + 1.24), 5)


def stopped_pipe(root):
    """Soft fundamental, hollow third partial, a short breath of air at speech."""
    random = np.random.default_rng(1600 + root)
    time = np.arange(6 * RATE) / RATE
    pitch = TUNING * 2 ** ((root - 69) / 12)
    wind = 1 - .007 * np.exp(-time / .037) + .00033 * np.sin(2 * np.pi * time * 1.4)
    phase = np.cumsum(wind) * (2 * np.pi * pitch / RATE)
    tone = np.sin(phase) + .075 * np.sin(2 * phase) + .175 * np.sin(3 * phase) + .035 * np.sin(5 * phase)
    air = filter_audio(random.normal(size=len(time)), 2650, "lowpass")
    return .18 * (tone + air * (.025 + .24 * np.exp(-time / .06)))


def bowed(folder, root):
    sound = filter_audio(prepare(folder, "cello", root)[0], 2200, "lowpass")
    blocks = np.array_split(sound, len(sound) // (RATE // 10))
    power = [np.sqrt(np.mean(block**2)) for block in blocks]
    envelope = np.interp(np.arange(len(sound)), np.linspace(0, len(sound), len(blocks)), power)
    return .13 * sound / np.clip(envelope[:, None], .44, 3.5) ** .88


def export(folder):
    notes, cues, duration = compose()
    events, clips, sizes = [], {}, {}
    random = np.random.default_rng(1666)
    for time, group, pitch, length, weight in notes:
        skip = 0
        if group == "cello":
            root = min(map(int, MANIFEST["cello"]), key=lambda item: abs(item - pitch))
            speed = TUNING / 440 * 2 ** ((pitch - root + random.normal(0, .012)) / 12)
            skip = random.uniform(.14, .58)
            pan = .27
            attack, release = min(.32, .53 / length), min(.32, .43 / length)
            curve = [(0, 0), (attack*.4, .26), (attack, .9), (.48, 1), (1-release, .81),
                     (1-release*.35, .29), (1, 0)]
        elif group == "organ":
            root = round(pitch / 3) * 3
            speed = 2 ** ((pitch - root) / 12)
            pan = -.16 + .008 * (pitch - 64)
            weight *= 2 ** (-max(pitch - 66, 0) / 14)
            attack, release = min(.25, .125 / length), min(.32, .19 / length)
            curve = [(0, 0), (attack*.29, .21), (attack, 1), (.43, .95), (1-release, .91),
                     (1-release*.45, .35), (1, 0)]
        else:
            root = pitch
            speed = 1.
            pan = -.06 + (pitch - 60) * .007
            weight *= 2 ** (-max(pitch - 69, 0) / 18)
            curve = [(0, 1), (.68, .99), (.85, .67), (1, 0)]
        key = (group, root)
        if key not in clips:
            if group == "cello":
                clips[key] = bowed(folder, root)
            else:
                mono = stopped_pipe(root) if group == "organ" else course(root, 3)
                clips[key] = np.column_stack((mono, mono))
        if group == "lute":
            length = min(length, len(clips[key]) / RATE - .08)
        sizes[key] = max(sizes.get(key, 0), skip + length * speed)
        events.append(dict(time=round(float(time), 5), group=group, speed=round(speed, 7), pan=round(pan, 3),
                           gains=[[round(position * length * 1000), round(GAINS[group] * weight * gain, 5)]
                                  for position, gain in curve], sample=key, skip=skip))
    write_bank(ROOT / "src/levels/girl-with-a-pearl-earring/music/score.json",
               ROOT / "public/audio/music/pearl/thread.mp3", RATE, duration, cues, events, clips, sizes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=ROOT / "tools/pipeline/source/debussy")
    export(parser.parse_args().samples)
