"""Pack The Other Horizon into one sample bank and a live score."""
import sys

import numpy as np

from composition import SECTIONS, VOICINGS
from instruments import ROOT, RATE, lute, recorder, wheel_samples
from build_lute_audio import midi
from build_riddle_audio import RIDDLE, MIRROR, pitches
from viola_organista import measured_tone, tone

sys.path.insert(0, str(ROOT / "tools/studies/music"))
from score_bank import write_bank

GAINS = {"wheel": .368, "lute": .48, "recorder": .35}
# (Position within the bar, string, touch). The hand crosses the beat
# in Two banks and plays in threes where the water first appears.
FIGURES = {
    "answer": [(.02, 1, .84), (.25, 2, .75), (.62, 3, 1), (.83, 2, .67)],
    "climb": [(0, 1, .83), (.15, 2, .77), (.36, 3, .92), (.5, 1, .79), (.75, 2, .86)],
    "water": [(0, 1, .93), (1/6, 3, .83), (2/6, 2, .72), (.5, 1, .88), (4/6, 2, .75), (5/6, 3, .91)],
    "veil": [(.12, 1, .84), (.17, 3, .94), (.56, 2, .91), (.8, 1, .71)],
    "flower": [(0, 2, .9), (.13, 3, .91), (.25, 1, .71), (.5, 2, .84), (.75, 3, 1)],
    "cross": [(0, 3, 1), (.25, 2, .76), (.42, 1, .7), (.63, 2, .82), (.76, 3, .86)],
    "rest": [(.02, 1, .9), (.09, 2, .79), (.17, 3, .86), (.56, 1, .74)],
}


def line(tokens):
    assert len(tokens) == 2
    for beat, token in enumerate(tokens):
        if token in ("-", "."):
            continue
        notes = token.split("/")
        for index, name in enumerate(notes):
            start = beat + index / len(notes)
            end = 2 if not beat and tokens[1] == "." else beat + (index + 1) / len(notes)
            yield start / 2, end / 2, midi(name)


def compose():
    random = np.random.default_rng(1503)
    notes, cues = [], []
    now = 0.
    for section, (name, pace, level, figure, music) in enumerate(SECTIONS):
        cues.append(dict(time=round(now, 5), name=name))
        bars = [tuple(part.split() for part in row.split("|")) for row in music.strip().splitlines()]
        assert len(bars) == 12
        if section in (0, len(SECTIONS) - 1):
            # Preserve the exact twelve notes on both sides of the variations.
            for voice, theme in [(1, RIDDLE), (2, MIRROR)]:
                assert [pitch for bar in bars[:6] for _, _, pitch in line(bar[voice])] == pitches(theme)
        for index, (chords, keys, air) in enumerate(bars):
            final = section == len(SECTIONS) - 1 and index == 11
            length = pace * [1.01, .98, .97, 1.03, .98, 1.11, 1, .96, .98, .99, 1.04, 1.16][index]
            energy = level * [.95, 1, 1.04, .99, .98, .9, .98, 1.08, 1.04, 1, .97, .81][index]

            def clock(place):
                return now + length * (place + .012 * np.sin(2 * np.pi * place))

            def add(voice, pitch, start, end, touch):
                start = max(start + random.normal(0, .009), 0)
                notes.append((start, voice, pitch, end - start, touch * energy * random.uniform(.97, 1.03)))

            harmony = [VOICINGS[chord].split() for chord in chords]
            bass = [voicing[0] for voicing in harmony]
            if bass[0] == bass[1]:
                bass[1] = "."
            for start, end, pitch in line(bass):
                add("bass", pitch, clock(start) - .08, clock(end) + .19, .74)
            for start, end, pitch in line(keys):
                add("keys", pitch, clock(start) - .035, clock(end) + .16, 1 if end-start >= .5 else .91)
            for start, end, pitch in line(air):
                # The recorder answers just behind the wheel and lifts before a new phrase.
                add("recorder", pitch, clock(start) + (.095 if start == 0 else .015),
                    clock(end) + (.06 if end < 1 else -.07), .96 if end-start >= .5 else .86)
            for place, string, touch in FIGURES["rest" if index == 11 else figure]:
                voicing = harmony[int(place >= .5)]
                pitch = midi(voicing[string])
                release = clock(.5 if place < .5 else 1) + (.76 if final else .36)
                add("lute", pitch, clock(place), min(clock(place) + 1.95, release), touch)
            now += length
    return sorted(notes), cues, round(now + 1.12, 5)


def export():
    notes, cues, duration = compose()
    events, clips, sizes = [], {}, {}
    random = np.random.default_rng(1519)
    # Share adjacent semitones. Estimate the residual drift after the wheel settles.
    roots = [41, 43, 45, 48, 50, 53, 55, 57, 60, 62, 64, 65, 67, 69, 72, 74]
    wheel = wheel_samples(roots)
    tuning = {key: tone(key) / measured_tone(wave[RATE:3*RATE].mean(axis=1), tone(key))
              for key, wave in wheel.items()}
    for time, voice, pitch, length, weight in notes:
        skip = 0
        if voice == "lute":
            group, root = voice, pitch
            speed = 1.
            pan = -.32 + .006 * (pitch - 60)
            curve = [(0, 0), (.004/length, 1), (.58, .92), (.83, .67), (1, 0)]
        else:
            group = "recorder" if voice == "recorder" else "wheel"
            root = round(pitch / 3) * 3 if group == "recorder" else min(roots, key=lambda value: abs(value - pitch))
            speed = 2 ** ((pitch - root + random.normal(0, .009)) / 12)
            if group == "wheel":
                speed *= tuning[root]
                pan = -.075 if voice == "bass" else .09
                skip = random.uniform(.28, .54)
                rise, fall = .31, .29
            else:
                pan = .32
                rise, fall = .17, .2
            weight *= 2 ** (-max(pitch - 68, 0) / 18)
            attack, release = min(.32, rise / length), min(.32, fall / length)
            curve = [(0, 0), (attack*.38, .28), (attack, .93), (.48, 1), (1-release, .81),
                     (1-release*.35, .29), (1, 0)]
        key = (group, root)
        if key not in clips:
            clips[key] = wheel[root] if group == "wheel" else lute(root) if group == "lute" else recorder(root)
        sizes[key] = max(sizes.get(key, 0), skip + length * speed)
        events.append(dict(time=round(float(time), 5), group=group, speed=round(speed, 7), pan=round(pan, 3),
                           gains=[[round(position * length * 1000), round(GAINS[group] * weight * gain, 5)]
                                  for position, gain in curve], sample=key, skip=skip))
    write_bank(ROOT / "src/levels/mona-lisa/music/score.json", ROOT / "public/audio/music/loggia/horizon.mp3",
               RATE, duration, cues, events, clips, sizes)


if __name__ == "__main__":
    export()
