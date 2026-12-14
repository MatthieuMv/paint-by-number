"""Every sound of the Mona Lisa: Leonardo's own musical riddle, on the instrument he invented, and a thin stream far away.

    python build_riddle_audio.py [title painting finale ambience chimes]

Around 1490 he wrote riddles made of small drawings and notes. In one of them the notes are named re sol la mi fa re mi, then
la sol mi fa sol, which can be read "love alone makes me remember, it alone spurs me on". These twelve notes are the tune.
Turned upside down, like his mirror writing, they go well with themselves. The basses and the running voices are ours.
"""

import sys
from dataclasses import dataclass, field

import numpy as np
from scipy.signal import fftconvolve

from build_audio import MUSIC_LOUDNESS, OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, smooth_noise, write_wave
from viola_organista import Note, play

SEED = 1490
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}

# One note per step. The bar shows the two halves of the riddle.
RIDDLE = "D4 G4 A4 E4 F4 D4 E4 | A4 G4 E4 F4 G4"
MIRROR = "A4 E4 D4 G4 F4 A4 G4 | D4 E4 G4 F4 E4"
BASS = "D3 G2 F2 C3 D3 F2 C3 | D3 E3 C3 D3 C3"
# Holds each note of the mirror from below: fifths, and thirds where a fifth would be bare for too long.
SUPPORT = "D4 A3 G3 C4 A3 D4 C4 | G3 A3 C4 A3 C4"
STEPS_IN_HALVES = (7, 5)
OCTAVE = 12
# Dorian: every white key.
SCALE = [pitch for pitch in range(36, 97) if pitch % 12 in (0, 2, 4, 5, 7, 9, 11)]
# What sounds well above or against another voice, in semitones within an octave.
CONSONANT = {0, 3, 4, 7, 8, 9}


def pitches(text: str, shift: int = 0) -> list[int]:
    return [NAMES[word[0]] + 12 * (int(word[-1]) + 1) + shift for word in text.replace("|", " ").split()]


def is_consonant(first: int, second: int) -> bool:
    return abs(first - second) % 12 in CONSONANT


def running_voice(others: list[list[int]], low: int, high: int, shape: list[int], rhythm: str, start: int | None = None) -> list[tuple[int, float, float, int]]:
    """
    A free voice around the long notes, the way singers of 1500 filled them in: steps of the scale, rarely a small leap, dissonances only
    in passing. `rhythm` has one letter per step, `shape` the height the voice would like at each step. Finds the best line of all.
    Gives the step, the moment in it, the length (both as a share of the step) and the pitch.
    """
    patterns = {"q": (0, 0.25, 0.5, 0.75), "d": (0, 0.375, 0.5, 0.75), "h": (0, 0.5), "t": (0, 0.5, 0.75), "s": (0, 0.75), "w": (0,), "o": (0.25, 0.5, 0.75)}
    moments = [(step, moment) for step, letter in enumerate(rhythm) for moment in patterns[letter]]
    choices = [pitch for pitch in SCALE if low <= pitch <= high]
    cost = np.zeros(len(choices))
    origins = []
    for index, (step, moment) in enumerate(moments):
        here = [voice[step] for voice in others]
        is_strong = moment in (0, 0.5)
        own = np.array([
            0.10 * abs(pitch - shape[step])
            + sum(0 if is_consonant(pitch, other) else (6.0 if is_strong else 0.35) for other in here)
            + sum(1.2 for other in here if pitch == other)
            for pitch in choices
        ])
        # Below the lowest note, a fourth is hollow: the bass decides.
        own += np.array([4.0 if is_strong and abs(pitch - min(here)) % 12 == 5 else 0 for pitch in choices])
        if index == 0:
            cost = own + (0 if start is None else np.array([2.0 * abs(pitch - start) for pitch in choices]))
            continue
        before = [voice[moments[index - 1][0]] for voice in others]
        table = np.empty((len(choices), len(choices)))
        for now, pitch in enumerate(choices):
            for then, old in enumerate(choices):
                leap = abs(SCALE.index(pitch) - SCALE.index(old))
                value = (1.6, 0, 0.75, 1.5, 2.2, 3.0, 5.0)[leap] if leap < 7 else 9
                # A dissonance is entered and left by one step.
                if leap != 1 and any(not is_consonant(pitch, other) for other in here):
                    value += 3
                if leap != 1 and any(not is_consonant(old, other) for other in before):
                    value += 3
                # Two voices that move together in fifths or octaves sound like one.
                for other, earlier in zip(here, before):
                    if other != earlier and pitch != old and (pitch - other) % 12 in (0, 7) and (old - earlier) % 12 == (pitch - other) % 12:
                        value += 4
                table[now, then] = value + cost[then]
        origins.append(table.argmin(axis=1))
        cost = table.min(axis=1) + own
    path = [int(cost.argmin())]
    for origin in reversed(origins):
        path.append(int(origin[path[-1]]))
    path.reverse()
    result = []
    for index, (step, moment) in enumerate(moments):
        following = moments[index + 1] if index + 1 < len(moments) else (len(rhythm), 0)
        result.append((step, moment, following[0] + following[1] - step - moment, choices[path[index]]))
    return result


@dataclass
class Piece:
    """Writes verses one after the other. One step is one note of the riddle."""

    step: float
    moment: float = 1.0
    notes: list[Note] = field(default_factory=list)
    random: np.random.Generator = field(default_factory=lambda: np.random.default_rng(SEED))

    def verse(self, long: list[tuple[list[int], float, float]], running: list[tuple[list[tuple[int, float, float, int]], float, float]] = [], breath: float = 0.75, slowing: float = 0.0, dynamics: tuple[float, ...] = (0.9, 1.0), rests: dict[int, range] = {}) -> None:
        """
        Long voices hold one note per step: (pitches, weight, place). Running voices come from `running_voice`.
        `dynamics`: at the ends and in the middle, or along the whole verse. `rests`: the steps in which a long voice is silent.
        """
        count = len(long[0][0])
        halves = STEPS_IN_HALVES if count == sum(STEPS_IN_HALVES) else (count,)
        starts, lengths, moment = [], [], self.moment
        for half, size in enumerate(halves):
            for index in range(size):
                # Each half leans towards its middle, and takes its time to end.
                share = index / max(size - 1, 1)
                stretch = 1.05 - 0.10 * np.sin(np.pi * share) + slowing * share * half
                starts.append(moment)
                lengths.append(self.step * stretch)
                moment += lengths[-1]
            moment += self.step * breath
        ends_half = np.cumsum(halves) - 1

        def weight_at(step: float) -> float:
            share = step / count
            if len(dynamics) > 2:
                return float(np.interp(share, np.linspace(0, 1, len(dynamics)), dynamics))
            return dynamics[0] + (dynamics[1] - dynamics[0]) * np.sin(np.pi * min(share * 1.1, 1))

        for number, (voice, weight, place) in enumerate(long):
            index = 0
            while index < count:
                if index in rests.get(number, ()):
                    index += 1
                    continue
                # A repeated note is one long note.
                last = index
                while last + 1 < count and voice[last + 1] == voice[index] and last not in ends_half:
                    last += 1
                length = starts[last] + lengths[last] - starts[index]
                if last in ends_half:
                    length += self.step * breath * 0.45
                self.press(starts[index], length, voice[index], weight * weight_at(index), place, is_long=True)
                index = last + 1
        for line, weight, place in running:
            for step, inner, share, pitch in line:
                length = share * lengths[step] * (1.0 if share < 0.5 else 0.97)
                if step in ends_half and inner + share >= 0.99:
                    length += self.step * breath * 0.35
                self.press(starts[step] + inner * lengths[step], length, pitch, weight * weight_at(step) * (1 if inner == 0 else 0.93), place, is_long=False)
        self.moment = moment

    def press(self, start: float, length: float, pitch: int, weight: float, place: float, is_long: bool) -> None:
        late = self.random.normal(0, 0.018)
        attack = min(0.16 + 0.10 * self.random.uniform() + (0.12 if is_long else 0), length * 0.45)
        self.notes.append(Note(max(start + late, 0), length + 0.06, pitch, weight * self.random.uniform(0.94, 1.06), place, attack, self.random.uniform(0.38, 0.68)))

    def hold(self, chord: list[tuple[int, float, float]], length: float, spread: float = 0.12) -> None:
        for index, (pitch, weight, place) in enumerate(chord):
            self.notes.append(Note(self.moment + index * spread, length - index * spread, pitch, weight, place, 0.55, 0.45))
        self.moment += length

    def render(self, tail: float) -> np.ndarray:
        return play(self.notes, self.moment + tail)


def chapel(dry: np.ndarray, length: float = 2.7, amount: float = 0.5) -> np.ndarray:
    """A stone room, not large: first the walls one by one, then a tail that gets darker as it dies."""
    time = np.arange(int(length * RATE)) / RATE
    result = []
    for side in range(2):
        random = np.random.default_rng(SEED + 50 + side)
        tail = np.zeros(len(time))
        for low, high, level, share in ((120, 400, 0.8, 1.0), (400, 1200, 1.0, 0.95), (1200, 3000, 0.75, 0.7), (3000, 7000, 0.4, 0.42)):
            tail += level * filtered(random.normal(size=len(time)), (low, high), "bandpass", 1) * np.exp(-6.9 * time / (length * share))
        tail *= 1 - np.exp(-time / 0.03)
        for delay, level in zip((0.0113, 0.0187, 0.0259, 0.0341, 0.0473, 0.0617), (0.8, 0.65, 0.6, 0.45, 0.4, 0.3)):
            tail[int(delay * (1 + 0.07 * side) * RATE)] += level * 5
        tail /= np.sqrt(np.sum(tail**2))
        mono = 0.66 * dry[:, side] + 0.34 * dry[:, 1 - side]
        wet = fftconvolve(mono, tail)[: len(dry)]
        result.append(dry[:, side] * 0.8 + filtered(wet, 130, "highpass", 1) * amount)
    return np.stack(result, axis=1)


def save(sound: np.ndarray, name: str, filters: str, bitrate: str) -> None:
    source = SOURCE / f"{name.replace('/', '-')}.wav"
    write_wave(source, sound, 0.8)
    encode(source, OUTPUT / f"{name}.mp3", filters, bitrate)


def loudness(sound: np.ndarray) -> float:
    """About what a loudness meter says: the power of the middle band, without the quiet moments."""
    heard = filtered(sound, 120, "highpass", 1)
    block = int(0.4 * RATE)
    powers = np.array([np.sum(np.mean(heard[index : index + block] ** 2, axis=0)) for index in range(0, len(heard) - block, block // 2)])
    return 10 * np.log10(np.mean(powers[powers > powers.max() * 0.01]) + 1e-12)


def finish_music(piece: Piece, name: str, tail: float = 3.0) -> None:
    sound = chapel(piece.render(tail))[: int((piece.moment + tail) * RATE)]
    sound = fade_edges(sound, 0.01, tail * 0.8)
    # One gain for the whole piece: a meter that follows the music would take its breath away.
    gain = MUSIC_LOUDNESS - loudness(sound / np.abs(sound).max() * 0.8)
    save(sound, name, f"volume={gain:.2f}dB,alimiter=limit=0.7:level=disabled:attack=8:release=200", "64k")


LEFT, MIDDLE, RIGHT = 0.28, 0.5, 0.72


def shape(*heights: int) -> list[int]:
    """The height a running voice aims at, for each of the twelve steps."""
    return np.interp(np.linspace(0, 1, 12), np.linspace(0, 1, len(heights)), heights).tolist()


def build_title() -> None:
    """The riddle alone, then in front of its mirror."""
    piece = Piece(2.5)
    riddle, mirror = pitches(RIDDLE), pitches(MIRROR)
    piece.verse([(pitches(RIDDLE, -OCTAVE), 0.9, MIDDLE)])
    piece.verse([(riddle, 0.85, LEFT), (mirror, 0.8, RIGHT)])
    piece.verse([(riddle, 0.85, LEFT), (mirror, 0.8, RIGHT), (pitches(BASS), 0.75, MIDDLE)], slowing=0.12)
    finish_music(piece, "music/riddle-alone")


def build_painting() -> None:
    piece = Piece(2.35)
    riddle, mirror, bass = pitches(RIDDLE), pitches(MIRROR), pitches(BASS)
    tenor = pitches(RIDDLE, -OCTAVE)
    # 1. The riddle, low and alone.
    piece.verse([(tenor, 0.85, MIDDLE)])
    # 2. Its mirror joins in.
    piece.verse([(riddle, 0.8, LEFT), (mirror, 0.78, RIGHT)])
    # 3. The riddle sinks, and water starts to run above it.
    first = running_voice([tenor, bass], 60, 77, shape(65, 72, 69, 74, 67), "wthqhtw" + "htqhw")
    piece.verse([(tenor, 0.8, LEFT), (bass, 0.7, MIDDLE)], [(first, 0.78, RIGHT)])
    # 4. The mirror alone, high and soft, held from below.
    piece.verse([(mirror, 0.72, RIGHT), (pitches(SUPPORT), 0.6, LEFT)], dynamics=(0.8, 0.9))
    # 5. Two voices run one after the other.
    second = running_voice([riddle, bass], 53, 69, shape(57, 62, 60, 64, 57), "htwqhqw" + "hqtqw")
    piece.verse([(riddle, 0.8, RIGHT), (bass, 0.72, MIDDLE)], [(second, 0.8, LEFT)])
    third = running_voice([mirror, bass], 60, 79, shape(69, 76, 72, 77, 71), "oqhtqhw" + "qhtqw")
    piece.verse([(mirror, 0.72, LEFT), (bass, 0.72, MIDDLE)], [(third, 0.8, RIGHT)])
    # 6. Nothing but open fifths, and the first three notes of the riddle, from far away.
    rest(piece)
    # 7. Everything together: riddle, mirror, bass, and one voice that runs between them.
    fourth = running_voice([riddle, mirror, bass], 50, 67, shape(57, 60, 55, 62, 57), "whtqhtw" + "hqhtw")
    piece.verse([(riddle, 0.84, RIGHT), (mirror, 0.74, LEFT), (bass, 0.76, MIDDLE)], [(fourth, 0.74, 0.4)], dynamics=(0.9, 1.05))
    fifth = running_voice([tenor, bass], 62, 81, shape(74, 79, 72, 76, 69), "tqhqtqw" + "qtqhw")
    piece.verse([(tenor, 0.8, LEFT), (bass, 0.76, MIDDLE)], [(fifth, 0.8, RIGHT)], dynamics=(0.95, 1.0))
    # 8. The riddle and its mirror, as at the beginning, meet on the same note and stop.
    piece.verse([(riddle, 0.76, LEFT), (mirror, 0.74, RIGHT)], slowing=0.2, dynamics=(0.85, 0.8))
    piece.hold([(48, 0.6, MIDDLE), (55, 0.55, LEFT), (64, 0.5, RIGHT)], 4.2)
    finish_music(piece, "music/riddle-and-mirror")


def rest(piece: Piece) -> None:
    for root, echo, place in ((50, (62, 67, 69), LEFT), (43, (69, 64, 62), RIGHT), (50, (74, 69, 67), LEFT)):
        start = piece.moment
        piece.hold([(root, 0.62, MIDDLE), (root + 7, 0.52, 1 - place)], piece.step * 3.2, 0.3)
        for index, pitch in enumerate(echo):
            piece.notes.append(Note(start + piece.step * (0.75 + index * 0.62), piece.step * (0.68 if index < 2 else 1.3), pitch, 0.6 - 0.04 * index, place, 0.24, 0.5))


def build_finale() -> None:
    """The water has arrived: four voices, then everything opens on a chord of D major."""
    piece = Piece(2.15)
    riddle, mirror, bass = pitches(RIDDLE), pitches(MIRROR), pitches(BASS)
    inner = running_voice([riddle, mirror, bass], 50, 67, shape(55, 60, 57, 62, 57), "whthqtw" + "hthqw")
    piece.verse([(riddle, 0.84, RIGHT), (mirror, 0.76, LEFT), (bass, 0.8, MIDDLE)], [(inner[7:], 0.76, 0.42)], dynamics=(0.5, 0.62, 0.8, 0.95, 0.8), rests={1: range(0, 4), 2: range(0, 2)})
    low = [pitch - OCTAVE if pitch > 48 else pitch for pitch in bass]
    above = running_voice([riddle, bass], 67, 86, shape(74, 81, 77, 84, 79), "htqhqqh" + "qhqqw")
    piece.verse([(riddle, 0.84, LEFT), (bass, 0.76, MIDDLE), (low, 0.6, MIDDLE)], [(above, 0.8, RIGHT)], dynamics=(0.6, 0.8, 1.05, 0.72, 0.5), rests={1: range(0, 3), 2: range(7, 12)})
    high = pitches(RIDDLE, OCTAVE)
    between = running_voice([mirror, bass], 55, 69, shape(60, 64, 59, 65, 60), "tqhqtqw" + "qtqtw")
    piece.verse([(high, 0.74, RIGHT), (mirror, 0.8, LEFT), (bass, 0.8, MIDDLE), (low, 0.6, MIDDLE)], [([note for note in between if note[0] >= 4], 0.76, 0.4)], slowing=0.25, dynamics=(0.42, 0.6, 0.9, 1.0, 1.2), rests={2: range(0, 4), 3: range(0, 7)})
    piece.hold([(43, 0.7, MIDDLE), (55, 0.7, LEFT), (59, 0.65, 0.4), (62, 0.65, RIGHT), (71, 0.55, RIGHT)], 4.0)
    piece.hold([(38, 0.72, MIDDLE), (50, 0.72, MIDDLE), (57, 0.68, LEFT), (62, 0.66, 0.4), (66, 0.64, RIGHT), (69, 0.6, 0.6), (74, 0.52, RIGHT)], 8.5, 0.28)
    finish_music(piece, "music/riddle-finale", 4.0)


def drop(random: np.random.Generator, pitch: float, level: float) -> np.ndarray:
    """A bubble that closes in water: its note rises while it dies."""
    time = np.arange(int(0.09 * RATE)) / RATE
    glide = pitch * (1 + 2.2 * time / 0.09 * random.uniform(0.1, 0.35))
    return level * np.sin(2 * np.pi * np.cumsum(glide) / RATE) * np.exp(-time / (random.uniform(0.010, 0.022) * min(700 / pitch, 1) ** 0.6)) * (1 - np.exp(-time / 0.0015))


def trickle(length: float, random: np.random.Generator, density: float, pitch: float = 520, spread: float = 0.45) -> np.ndarray:
    """Many small bubbles, in groups, on a thread of soft noise. Never a swell: that is the sea."""
    count = int(length * RATE)
    sound = np.zeros((count, 2))
    moment = 0.0
    while moment < length - 0.2:
        middle = pitch * 2 ** random.normal(0, spread)
        for _ in range(random.poisson(2.2) + 1):
            begin = int((moment + random.exponential(0.06)) * RATE)
            bubble = drop(random, np.clip(middle * 2 ** random.normal(0, 0.18), 260, 3400), random.uniform(0.15, 1) ** 2)
            end = min(begin + len(bubble), count)
            if end <= begin:
                continue
            place = random.uniform(0.25, 0.75)
            sound[begin:end] += bubble[: end - begin, None] * np.array([np.cos(place * np.pi / 2), np.sin(place * np.pi / 2)])
        moment += random.exponential(1 / density)
    return sound


def build_ambience() -> None:
    length = 72.0
    count = int(length * RATE)
    random = np.random.default_rng(SEED + 80)
    # Bubbles of every size: large ones are rare and low, small ones are many and bright.
    sound = trickle(length, random, 8.0) * 0.5
    sound += trickle(length, random, 22.0, pitch=1150, spread=0.6) * 0.3
    for side in range(2):
        thread = np.random.default_rng(SEED + 81 + side)
        sound[:, side] += smooth_noise(count, 320, 1400, thread) * 0.04 + smooth_noise(count, 1100, 3800, thread) * 0.022
    far = chapel(filtered(sound, 2600, "lowpass", 1), 1.2, 0.5)
    save(fade_edges(far, 0.3, 0.3), "ambience/thin-stream", "loudnorm=I=-38:TP=-9:LRA=12", "56k")


def notch(random: np.random.Generator, level: float) -> np.ndarray:
    """One tooth of a wooden wheel that falls into place: a small dull knock."""
    time = np.arange(int(0.16 * RATE)) / RATE
    sound = sum(part * np.sin(2 * np.pi * pitch * random.uniform(0.97, 1.03) * time) * np.exp(-time / ring) for pitch, part, ring in ((310, 1.0, 0.016), (545, 0.6, 0.010), (890, 0.3, 0.006)))
    sound += filtered(random.normal(size=len(time)), (250, 1600), "bandpass", 1) * np.exp(-time / 0.005) * 0.5
    return (level * sound * (1 - np.exp(-time / 0.0008)))[:, None] * np.ones(2)


def lay(sound: np.ndarray, part: np.ndarray, start: float) -> None:
    begin = int(start * RATE)
    end = min(begin + len(part), len(sound))
    sound[begin:end] += part[: end - begin]


def build_chimes() -> None:
    random = np.random.default_rng(SEED + 90)
    # A finished color: the first three notes of the riddle over one drop.
    short = [Note(0.02 + index * 0.21, length, pitch, weight, place, 0.07, 0.4) for index, (pitch, length, weight, place) in enumerate(((62, 0.30, 0.62, 0.4), (67, 0.30, 0.68, 0.5), (69, 0.95, 0.74, 0.6)))]
    sound = play(short, 3.0)[: int(3.0 * RATE)]
    lay(sound, drop(random, 587, 0.5)[:, None] * np.ones(2), 0.42)
    save(fade_edges(chapel(sound, 2.0, 0.6), 0.002, 1.0), "effects/riddle-color-finished", "volume=-1.8dB", "96k")  # Heard at every color: softer than the two others.

    # Something wakes up: one notch of the wheel, then water finds its way.
    sound = np.zeros((int(2.6 * RATE), 2))
    lay(sound, notch(random, 0.9), 0.01)
    lay(sound, trickle(1.5, random, 16.0) * np.linspace(1, 0, int(1.5 * RATE))[:, None] ** 1.5 * 0.55, 0.16)
    save(fade_edges(chapel(filtered(sound, 2200, "lowpass", 1), 1.4, 0.6), 0.001, 0.8), "effects/riddle-awakening", "anull", "96k")

    # The painting is finished: the wheel starts to turn, and the riddle meets its mirror for the last time.
    length = 8.0
    notes = []
    riddle, mirror = pitches(RIDDLE)[:7], pitches(MIRROR)[:7]
    for index in range(7):
        start = 1.1 + index * 0.36
        for pitch, place in ((riddle[index], LEFT), (mirror[index], RIGHT)):
            notes.append(Note(start, 0.42, pitch, 0.6 + 0.04 * index, place, 0.09, 0.5))
    for index, pitch in enumerate((38, 50, 57, 62, 66, 69)):
        notes.append(Note(3.66 + index * 0.05, 2.3, pitch, 0.78, (MIDDLE, MIDDLE, LEFT, LEFT, RIGHT, RIGHT)[index], 0.3, 0.35))
    sound = play(notes, length)[: int(length * RATE)]
    moment, gap = 0.02, 0.21
    for _ in range(12):
        lay(sound, notch(random, 1.9), moment)
        moment += gap
        gap *= 0.9
    save(fade_edges(chapel(sound, 2.8, 0.6), 0.001, 1.6), "effects/riddle-painting-finished", "anull", "128k")


PARTS = {"title": build_title, "painting": build_painting, "finale": build_finale, "ambience": build_ambience, "chimes": build_chimes}

if __name__ == "__main__":
    SOURCE.mkdir(exist_ok=True)
    for part in sys.argv[1:] or PARTS:
        PARTS[part]()
