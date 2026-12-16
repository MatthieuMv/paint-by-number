"""E. Baudoux, plate 403, II Lent et douloureux, full score pp. 4–7.

Bars and beats start at one. Pitches are sounding MIDI notes, including the
octave lines, harp harmonics, double bass and horns in F. Ties are one event.
The small cue notes printed in rests in the parts are deliberately excluded.
"""

from dataclasses import dataclass
import json
from pathlib import Path
import subprocess


def timestamps():
    # Keep one source of truth for comparison across all four performances.
    command = 'import {bars,CYCLE} from "./score.ts"; console.log(JSON.stringify([...bars.map(bar=>bar.start), CYCLE]))'
    return json.loads(subprocess.check_output(["bun", "-e", command], cwd=Path(__file__).resolve().parents[1]))


@dataclass(frozen=True)
class Note:
    part: str
    bar: int
    beat: float
    pitch: int
    length: float
    expression: float
    articulation: str

    @property
    def start(self):
        return 3 * (self.bar - 1) + self.beat - 1


def transcribe():
    notes = []

    def add(part, bar, beat, pitches, length, level, style="sustain"):
        for pitch in [pitches] if isinstance(pitches, int) else pitches:
            notes.append(Note(part, bar, beat, pitch, length, level, style))

    def line(part, bar, beat, phrase, level, transpose=0):
        attack = True
        for pitch, length, weight in phrase:
            if pitch:
                add(part, bar, beat, pitch + transpose, length, level * weight, "attack" if attack else "legato")
            attack = not pitch
            beat += length
            while beat >= 4:
                bar += 1
                beat -= 3

    def triplets(bar, beat, pitches, level, weights):
        for index, (pitch, weight) in enumerate(zip(pitches, weights, strict=True)):
            add("harp1", bar, beat + index / 3, pitch, 1/3, level * weight, "pluck")

    # The two 39-bar statements differ in their scoring and final eight bars.
    for offset in (0, 39):
        second = offset == 39
        bass = [43, 38] * 8 + [42, 35, 40, 40, 38, 33] + [38] * 9
        bass += [40] * 6 if second else [40, 42, 35, 40, 40, 40]
        for local, pitch in enumerate(bass, 1):
            bar = offset + local
            accent = 1.36 if local in (9,10,11,12,19,20,21) else 1
            if local >= 22:
                accent = .9 if not second else 1.08
            add("bass", bar, 1, pitch, 1, accent, "pizzicato")
            if local <= 21:
                root = 47 if local == 18 else pitch
                if local <= 18:
                    chord = [59,62,66] if local % 2 else [57,61,66]
                    if local == 17:
                        chord = [57,61,66]
                    if local == 18:
                        chord = [59,62,66]
                else:
                    chord = [[55,59,64], [59,62,67], [53,57,62]][local - 19]
                    add("harp1", bar, 2, chord, 2, .75, "pluck")
                # At B the second harp returns pp, against the same pp bass.
                harp = accent * (.69 if second and local < 9 else 1)
                add("harp2", bar, 1, root, 3, harp * .86, "pluck")
                add("harp2", bar, 2, chord, 2, harp * .74, "pluck")
            elif local <= 31 or not second:
                add("harp2", bar, 1, [pitch, pitch + 12], 3, accent * .66, "pluck")
            elif local <= 36:
                chord = [[59,64,67], [57,62,65,69], [57,60,65,69], [57,60,64,69], [57,60,65,69]][local - 32]
                add("harp2", bar, 1, 40, 3, .81, "pluck")
                add("harp2", bar, 2, chord, 2, .74, "pluck")

        # Harp I crosses the grand staff in triplets. The ascent in 16 is extended.
        for local in range(5, 18):
            figure = [78,74,71,66,62,59] if local % 2 else [57,61,66]
            if local == 16:
                figure += [69,73,78]
            dynamics = 1.22 if 9 <= local <= 12 else .88
            triplets(offset + local, 2, figure, dynamics, [1,.93,.87,.82,.78,.72][:len(figure)])
        for local in (25, 30):
            triplets(offset + local, 2, [60,64,69,74,76,81], .8, [.69,.78,.9,1,1.14,1.24])
            triplets(offset + local + 1, 1, [86,81,78,74,69,66], .8, [1.32,1.21,1.1,.98,.85,.77])
            add("harp1", offset + local + 1, 3, 60, 1, .53, "pluck")

        # Suspended cymbal with a timpani mallet. The last two taps are only in II's minor ending.
        for local in [2,4,6,8,10,12,14,16,17,18,19,21]:
            add("cymbal", offset + local, 3, 49, 1, .72 if second and local < 14 else 1, "mallet")

        theme = [(78,1,.91),(81,1,1.05),(79,1,1.09),(78,1,1.03),(73,1,.97),
                 (71,1,.91),(73,1,1),(74,1,1.06),(69,3,.93)]
        first = theme + [(66,3,.69)]
        answer = theme + [(73,3,.99),(78,3,1.04),(64,3,.64)]
        line("violin1", offset + 5, 2, first, .85, 12)
        line("violin1", offset + 5, 2, first, 1)
        line("violin1", offset + 13, 2, answer, .91, 12)
        line("violin2", offset + 13, 2, answer, 1)
        if second:
            for flute in ("flute1", "flute2"):
                line(flute, 52, 2, answer, .75)

        # One open and one stopped horn in unison, then the second pair answers.
        for local in range(9, 13):
            add("horn1", offset + local, 1, 66, 3, 1.10, "accent")
            add("horn2", offset + local, 1, 66, 3, .77, "stopped")
        for local in range(19, 22):
            add("horn3", offset + local, 1, 64, 3, 1.13, "accent")
            add("horn4", offset + local, 1, 64, 3, .82, "stopped")

        # A and C. The oboe carries both phrases over tenuto, divided inner strings.
        reed = [(69,1,.84),(71,1,.93),(72,1,1),(76,1,1.09),(74,1,1.03),(71,1,.88),
                (74,1,1.03),(72,1,.94),(71,1,.89),(74,5,.9),(74,1,.98),
                (76,1,1.03),(77,1,1.08),(79,1,1.13),(81,1,1.19),(72,1,.96),
                (74,1,1),(76,1,1.05),(74,1,.97),(71,1,.86),(74,5,.91),(74,1,.97)]
        line("oboe", offset + 22, 1, reed, 1)
        violin_chords = [[60,64],[59,64],[55,64],[57,62],[57,62],[60,65],[60,64],
                         [55,64],[57,62],[57,62],[64,67],[61,66],[62,66],[61,69],[61,69]]
        viola_chords = [[57],[55],[50,59],[48,52],[48,54],[57],[57],[50,59],
                        [48,52],[48,54],[59],[57],[59],[57,64],[57,66]]
        for index in range(10 if second else 15):
            for part, chords in [("violin2", violin_chords), ("viola", viola_chords)]:
                pitches = chords[index]
                add(part, offset + 22 + index, 2, pitches, 2, (.68 if second else .58) * (1 if len(pitches) == 2 else 1.22), "tenuto")
        for part, pitch, step in [("horn3" if second else "horn1",69,67),
                                  ("horn4" if second else "horn2",57,55)]:
            add(part, offset + 25, 2, pitch, 11, .71)
            add(part, offset + 29, 1, step, 1, .58)
            add(part, offset + 30, 2, pitch, 5, .61)

        # Two different cadences. Horn pitches here and above are already transposed down a fifth.
        if not second:
            rising = [(79,3,.96),(78,3,.91),(71,1,.82),(69,1,.86),(71,1,.94),
                      (73,1,1),(74,1,1.07),(76,1,1.14)]
            line("oboe", 32, 1, rising, 1)
            for octave in [0,12]:
                line("violin1", 31, 3, [(74,1,.8)] + rising, .7, octave)
            line("oboe", 36, 1, [(73,1,.95),(74,1,1),(76,1,1.05),(66,2,.86),
                                  (67,1,.74),(72,3,.62),(74,3,.55)], 1)
            for flute in ("flute1","flute2"):
                line(flute, 36, 1, [(73,1,.96),(74,1,1),(76,1,1.05),(66,2,.81),
                                    (67,1,.75),(72,3,.7),(74,3,.56)], .81)
            line("horn1", 37, 2, [(62,2,.82),(69,6,.63)], 1)
            add("horn2", 39, 1, 62, 3, .58)
            add("horn3", 39, 1, 66, 3, .59)
            add("horn4", 38, 1, 57, 6, .62)
        else:
            line("oboe", 71, 1, [(79,3,1),(77,3,.98),(71,1,.88),(72,1,.96),(77,1,1.09),
                                  (76,1,1.03),(74,1,.94),(72,1,.86),(76,1,.82)], 1)
            line("oboe", 77, 1, [(72,3,.69),(74,3,.55)], 1)
            for flute in ("flute1","flute2"):
                line(flute, 75, 1, [(76,1,1),(74,1,.96),(72,1,.92),(65,2,.8),(67,1,.72)], .88)
            add("flute1", 77, 1, 69, 6, .54)
            line("flute2", 77, 1, [(64,3,.59),(65,3,.5)], 1)
            line("horn1", 70, 3, [(62,1,.85),(67,3,.95),(65,3,.89),(59,1,.86),(60,1,.94),
                                  (65,1,1.06),(64,1,1),(62,1,.95),(60,1,.9),(64,1,.89),
                                  (62,1,.84),(60,1,.81),(53,2,.75),(55,1,.7),(60,3,.64),(62,3,.52)], 1)
            for bar, dynamic in [(77,.6),(78,.43)]:
                add("cymbal", bar, 3, 49, 1, dynamic, "mallet")

        for index in [0,1]:
            add("violin2", offset + 37, 2 + index, [[62,65 if second else 66],[59,67]][index], 1, .75 - .17*index, "legato")
            add("viola", offset + 37, 2 + index, [57,62][index], 1, .82 - .16*index, "legato")
            add("cello", offset + 37, 2 + index, [47,52][index], 1, .87 - .19*index, "legato")
            for harp, pitch in [("harp1",69), ("harp2",57)]:
                add(harp, offset + 38 + index, 2, pitch, 2, .53, "harmonic")
        add("violin1", offset + 38, 1, [69,81], 6, .52)
        add("violin2", offset + 38, 1, 60, 3, .56)
        add("violin2", offset + 39, 1, 62, 3, .5)
        if second:
            add("violin2", 77, 1, 69, 6, .49)
        else:
            line("violin2", 38, 1, [(72,3,.55),(74,3,.51)], 1)
        add("viola", offset + 38, 1, [55,64], 3, .57)
        add("viola", offset + 39, 1, [50,65] if second else [57,66], 3, .51)
        add("cello", offset + 38, 1, 45, 6, .65)
        add("cello", offset + 39, 1, 38, 3, .63)
    return sorted(notes, key=lambda note: note.start)
