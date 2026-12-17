"""Every sound of Girl with a Pearl Earring: a Renaissance lute in a small plastered room, and the hush of that room.

    python build_lute_audio.py [title painting finale ambience chimes]

No recordings are used. The tunes are the themes that Jacob van Eyck printed in Der Fluyten Lust-hof (Amsterdam, 1644 to 1649).
The bass and the chords under them are ours. Everything is in A: minor for the dark room, major when the shutters open.
"""

import sys
from functools import lru_cache

import numpy as np
from scipy.signal import fftconvolve

from build_audio import MUSIC_LOUDNESS, OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, mix, seconds, smooth_noise, write_wave

SEED = 1644
generator = np.random.default_rng(SEED)
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
# A little under the modern pitch, as lutes were, and it takes the edge off.
TUNING = 415.0
LOWEST, HIGHEST_INNER = 38, 64
LONGEST_STRING = 5.0

# Tunes: "note length", one bar between two bars. "Doen Daphne d'over schoone maeght", in D minor as printed.
DAPHNE_PICKUP = "D4 1"
DAPHNE = [
    "F4 2, G4 1 | A4 2, D5 1 | C#5 1.5, D5 .5, E5 1 | D5 2, A4 1 | C5 1, A4 1, F4 1 | G4 1, E4 1, C4 1 | D4 1, F4 1, E4 1 | D4 3",
    "F5 2, F5 1 | E5 2, E5 1 | D5 2, D5 1 | C#5 2, A4 1 | A4 1.5, Bb4 .5, A4 1 | G4 1.5, A4 .5, F4 1 | F4 1.5, G4 .5, E4 1 | F4 3",
    "C5 1, C5 1, D5 1 | C5 1, A4 1, F4 1 | C5 1.5, D5 .5, E5 .5, F5 .5 | G5 1, E5 1, C5 1 | A4 1.5, G4 .5, F4 1 | E4 1, D4 1, D5 1 | C#5 1.5, D5 .5, E5 1 | D5 2, A4 .5, B4 .5 | C5 1, A4 1, F4 1 | G4 1, E4 1, C4 1 | D4 .5, E4 .5, F4 .5, G4 .5, E4 1 | D4 3",
]
DAPHNE_CHORDS = [
    "Dm | Dm | A | Dm | F | C | Dm, 2 A | Dm",
    "Dm | C | Bb | A | F | C, 2 F | Bb, 2 C | F",
    "F, 2 Bb | F | F, 2 C | C | F, 2 Dm | A, 1 Dm, 2 Gm | A | Dm | F | C | Dm, 2 A | Dm",
]
# His first variation on the first part.
DAPHNE_VARIED = "F4 1, E4 .5, D4 .5, G4 .5, E4 .5 | A4 1, F4 .5, D4 .5, D5 .5, E5 .5 | C#5 1, A4 .5, F5 .5, E5 .5, C#5 .5 | D5 1, D4 1, A4 .5, B4 .5 | C5 .75, A4 .25, B4 .5, G4 .5, A4 .5, F4 .5 | G4 .75, E4 .25, F4 .5, D4 .5, E4 .5, C4 .5 | A4 .75, G4 .25, F4 .5, D5 .5, E4 .5, C#5 .5 | D5 1, D4 2"
# "Wat zal men op den avond doen" ("What shall we do in the evening"), in C.
EVENING_PICKUP = "G4 1"
EVENING = [
    "C5 1, C5 1, D5 1, D5 1 | E5 1, E5 1, D5 2 | E5 1, C5 1, D5 1, B4 1 | C5 4",
    "G5 1, G5 1, D5 1, E5 1 | F5 1, E5 1, D5 2 | G5 1, G5 1, D5 1, E5 1 | F5 1, E5 1, D5 2 | E5 1, C5 1, D5 1, B4 1 | C5 4",
]
EVENING_VARIED = "C5 .5, G4 .5, E4 .5, C5 .5, D5 .5, B4 .5, G4 .5, D5 .5 | E5 .5, C5 .5, A4 .5, E5 .5, D5 2 | E5 .5, D5 .5, C5 .5, A4 .5, D5 .5, C5 .5, B4 .5, G4 .5 | C5 4"
EVENING_CHORDS = ["C, 2 G | C, 2 G | C, 1 Am, 2 G | C", "C, 2 G, 3 C | F, 1 C, 2 G | C, 2 G, 3 C | F, 1 C, 2 G | C, 1 Am, 2 G | C"]
# "Engels Nachtegaeltje" ("English Nightingale"), in C.
NIGHTINGALE = "E5 1.5, D5 .25, E5 .25, C5 1, G5 .75, F5 .25 | E5 3, C5 .5, D5 .5 | E5 1, C5 1, E5 1, F#5 1 | G5 3, E5 .5, F5 .5 | G5 1, G5 .5, A5 .5, G5 1, E5 .5, F5 .5 | G5 .5, F5 .5, G5 .5, A5 .5, G5 1, E5 .5, F5 .5 | G5 1, E5 1, F5 1, G5 1 | A5 1, A4 1, A4 1.5, B4 .5 | C5 .5, D5 .5, E5 .5, F5 .5, G5 1, C5 1 | B4 .75, C5 .25, D5 1, G4 1, G5 1 | E5 .75, F5 .25, G5 .5, E5 .5, D5 1.5, C5 .5 | C5 3, F5 .75, G5 .25 | A5 1, F5 1, F5 1.5, G5 .5 | A5 .5, F5 .5, A5 .5, F5 .5, A5 .5, F5 .5, A5 .5, F5 .5 | A5 .5, F5 .5, A5 .5, F5 .5, E5 1, F#5 1 | G5 4 | G5 4 | G5 .5, G5 .5, G5 .5, G5 .5, G5 2 | G5 .5, G5 .5, G5 .5, G5 .5, G5 .5, G5 .5, G5 1 | E5 .75, F5 .25, G5 .5, E5 .5, D5 1.5, C5 .5 | C5 4"  # prettier-ignore
NIGHTINGALE_CHORDS = "C, 2 Am, 3 C | C | Am, 2 C, 3 D | G | C | G, 2 C | C, 2 F, 3 G | F, 2 Dm | C | G | C, 2 G | C, 3 F | F | F | F, 2 C, 3 D | G | G | G | G | C, 2 G | C"
NIGHTINGALE_VARIED = "E5 1.5, D5 .25, E5 .25, C5 1, G5 .75, F5 .25 | E5 .5, D5 .5, E5 .5, F5 .5, E5 1, C5 .5, D5 .5 | E5 .5, C5 .5, D5 .5, B4 .5, E5 .5, C5 .5, F#5 .5, D5 .5 | G5 .75, F5 .25, G5 .5, A5 .5, G5 1, E5 .5, F5 .5 | G5 .5, G4 .5, E4 .5, F4 .5, G4 .5, G5 .5, E5 .5, C5 .5 | G5 .5, G4 .5, E4 .5, C4 .5, G4 .5, G5 .5, E5 .5, C5 .5 | G5 .75, F5 .25, E5 .5, C5 .5, F5 .5, D5 .5, G5 .5, E5 .5 | A5 .5, A4 .5, D4 .5, E4 .5, F4 .5, G4 .5, A4 .5, B4 .5 | C5 .5, D5 .5, E5 .5, F5 .5, G5 .75, A5 .25, G5 .5, C5 .5 | B4 .75, C5 .25, D5 .5, D4 .5, G4 1, G5 .5, F5 .5 | E5 .75, F5 .25, G5 .5, E5 .5, D5 .5, G4 .5, A4 .5, B4 .5 | C5 4"  # prettier-ignore
NIGHTINGALE_VARIED_CHORDS = "C, 2 Am, 3 C | C | Am, 1 G, 2 C, 3 D | G, 2 C | C | C | C, 2 F, 3 G | F, 2 Dm | C | G | C, 2 G | C"


def midi(note: str) -> int:
    accidental = note.count("#") - note[1:].count("b")
    return NAMES[note[0]] + accidental + 12 * (int(note[-1]) + 1)


# One lute string.


@lru_cache(maxsize=None)
def string(pitch: int, strength: int, detune: float = 0.0) -> np.ndarray:
    """
    A gut string plucked with the flesh of a fingertip, as a sum of its harmonics. Strength from 1 to 5.
    Two things make it a string and not an organ: high harmonics die much faster than low ones, and each one fades in two steps.
    """
    tone = TUNING * 2 ** ((pitch - 69) / 12) * 2 ** (detune / 1200)
    random = np.random.default_rng(pitch * 10 + strength)
    length = float(np.clip(4.6 * 2 ** (-(pitch - 45) / 30), 2.4, LONGEST_STRING))
    time = seconds(length)
    result = np.zeros(len(time))
    # Plucked near the rose. The finger leaves the harmonics with a knot there silent.
    place = 0.17 + random.uniform(-0.015, 0.015)
    softness = 1700 + 620 * strength
    stiffness = 0.00006 * 2 ** ((pitch - 57) / 14)
    for harmonic in range(1, 40):
        partial = harmonic * tone * np.sqrt(1 + stiffness * harmonic**2)
        if partial > 8500:
            break
        level = abs(np.sin(np.pi * harmonic * place)) / harmonic * np.exp(-((partial / softness) ** 1.15) * 0.62)
        if level < 2e-5:
            continue
        # Half-life in seconds, shorter for high sounds: gut has much inner friction.
        ring = 1.2 * 2 ** (-(pitch - 45) / 24) / (1 + (partial / 2300) ** 1.3) * random.uniform(0.85, 1.15)
        fast, slow = np.exp(-time * 0.69 / (ring * 0.42)), np.exp(-time * 0.69 / (ring * 1.7))
        swing = random.uniform(0, 2 * np.pi)
        result += level * (0.68 * fast + 0.32 * slow) * np.sin(2 * np.pi * partial * time + swing * 0.15)
    # The string leaves the finger in a few thousandths of a second, not at once.
    result *= 1 - np.exp(-time / 0.0016)
    return fade_edges(result, 0.0005, 0.25)


@lru_cache(maxsize=None)
def body() -> np.ndarray:
    """The round back of thin ribs: a few resonances that follow each pluck, with a dry little knock."""
    time = seconds(0.16)
    result = np.zeros(len(time))
    for tone, level, ring in ((118, 0.50, 0.030), (196, 0.75, 0.026), (287, 0.60, 0.020), (402, 0.45, 0.016), (560, 0.34, 0.012), (780, 0.22, 0.009), (1120, 0.13, 0.007), (1650, 0.07, 0.005)):
        result += level * np.exp(-time / ring) * np.sin(2 * np.pi * tone * time)
    # Most of the sound comes straight from the soundboard.
    result[0] += 70
    return result / 70


@lru_cache(maxsize=None)
def course(pitch: int, strength: int) -> np.ndarray:
    """A pair of strings, in unison, or with its octave in the bass. The two are never plucked at quite the same moment."""
    first = string(pitch, strength, -0.35)
    second = string(pitch, strength, 0.45) if pitch >= 50 else string(pitch + 12, max(strength - 1, 1), 0.6) * 0.42
    late = int(0.0042 * RATE)
    result = first.copy()
    count = min(len(second), len(result) - late)
    result[late : late + count] += second[:count] * 0.7
    knock_time = seconds(0.03)
    knock = filtered(np.random.default_rng(pitch).normal(size=len(knock_time)), (400, 3200), "bandpass") * np.exp(-knock_time / 0.004)
    result[: len(knock)] += knock * 0.016 * strength
    result = fftconvolve(result, body())[: len(result)]
    # A player evens out what the body makes too loud or too weak.
    evenness = np.sqrt(np.mean(result[: int(0.35 * RATE)] ** 2))
    return result / evenness * 0.12 * (0.45 + 0.14 * strength)


class Lute:
    """Collects plucked notes, each with its moment, how long it may ring, and its place between the two ears."""

    def __init__(self, length: float):
        self.sound = np.zeros((int((length + 8) * RATE), 2))

    def pluck(self, moment: float, pitch: int, strength: int, ring: float) -> None:
        sound = course(pitch, int(np.clip(strength, 1, 5)))
        count = min(len(sound), int((ring + 0.16) * RATE))
        sound = sound[:count].copy()
        # A finger lands on the string for the next note. It damps, it does not cut.
        tail = min(int(0.16 * RATE), count)
        sound[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
        place = np.clip((pitch - 57) / 60, -0.22, 0.22)
        start = int(max(moment, 0) * RATE)
        for side, gain in enumerate((np.sqrt(0.5 - place), np.sqrt(0.5 + place))):
            self.sound[start : start + count, side] += sound * gain


# Music.


CHORDS = {"": (0, 4, 7), "m": (0, 3, 7)}


def read_bars(text: str) -> list[list[tuple[str, float]]]:
    return [[(name, float(length)) for name, length in (note.split() for note in bar.split(","))] for bar in text.split("|")]


def read_chords(text: str, beats: int) -> list[list[tuple[float, float, str]]]:
    """Start and length in beats of each chord of each bar."""
    result = []
    for bar in text.split("|"):
        found = [part.split() for part in bar.split(",")]
        starts = [(0.0, part[0]) if len(part) == 1 else (float(part[0]), part[1]) for part in found]
        ends = [start for start, _ in starts[1:]] + [beats]
        result.append([(start, end - start, name) for (start, name), end in zip(starts, ends)])
    return result


def chord_notes(name: str, shift: int) -> tuple[int, set[int]]:
    quality = "m" if name.endswith("m") else ""
    root = midi(name.removesuffix("m") + "4") + shift
    return root % 12, {(root + step) % 12 for step in CHORDS[quality]}


def bass_of(root: int, previous: int | None) -> int:
    """The nearest place of the root on the low courses, so the bass walks instead of jumping."""
    places = [pitch for pitch in range(LOWEST, 56) if pitch % 12 == root]
    target = previous if previous is not None else 45
    return min(places, key=lambda pitch: abs(pitch - target) + 0.25 * abs(pitch - 45))


def inner_notes(tones: set[int], bass: int, melody: int, count: int) -> list[int]:
    """Chord tones between the bass and the tune, from low to high."""
    ceiling = min(melody - 3, HIGHEST_INNER)
    found = [pitch for pitch in range(max(bass + 7, 48), ceiling + 1) if pitch % 12 in tones]
    return found[-count:] if count else []


class Arrangement:
    """Plays tunes one after the other, with a little freedom in time, as a player who is alone."""

    def __init__(self, seconds_per_beat: float, start: float = 0.6):
        self.beat = seconds_per_beat
        self.moment = start
        self.events: list[tuple[float, int, int, float]] = []
        self.random = np.random.default_rng(SEED + 1)
        self.previous_bass: int | None = None

    def pickup(self, text: str, shift: int, strength: int = 3) -> None:
        for name, length in read_bars(text)[0]:
            self.events.append((self.moment, midi(name) + shift, strength, length * self.beat + 0.3))
            self.moment += length * self.beat

    def play(self, tune: str, chords: str, beats: int, shift: int, texture: str, strength: int = 3, slowing: float = 0.0) -> None:
        bars, harmony = read_bars(tune), read_chords(chords, beats)
        for index, (bar, changes) in enumerate(zip(bars, harmony, strict=True)):
            is_last = index == len(bars) - 1
            # Phrases of four bars breathe: the line swells, and the last bar waits.
            breath = 1 + 0.035 * (index % 4 == 3) + slowing * (1.6 if is_last else 1.0) * (index >= len(bars) - 2)
            beat = self.beat * breath
            swell = [0, 1, 1, 0][index % 4]
            heard = 0.0
            top: list[tuple[float, float, int]] = []
            for name, length in bar:
                pitch = midi(name) + shift
                top.append((heard, length, pitch))
                accent = 1 if heard == 0 else 0
                self.add(self.moment + heard * beat + 0.012, pitch, strength + (swell if length >= 0.5 else 0) * (accent or self.random.random() < 0.4) + accent - (length < 0.5), length * beat + 0.28)
                heard += length
            for start, length, name in changes:
                melody = min([pitch for place, long, pitch in top if place < start + length and place + long > start] or [72])
                root, tones = chord_notes(name, shift)
                bass = bass_of(root, self.previous_bass)
                self.previous_bass = bass
                self.add(self.moment + start * beat - 0.012, bass, strength if start == 0 else strength - 1, length * beat + 0.5)
                self.accompany(texture, start, length, beat, bass, tones, melody, {round(place, 2) for place, _, _ in top}, strength)
            self.moment += beats * beat

    def accompany(self, texture: str, start: float, length: float, beat: float, bass: int, tones: set[int], melody: int, struck: set[float], strength: int) -> None:
        base = self.moment + start * beat
        if texture == "bare":
            return
        if texture == "chords":
            for order, pitch in enumerate(inner_notes(tones, bass, melody, 2)):
                self.add(base + 0.018 * (order + 0.4), pitch, strength - 2, length * beat + 0.2)
            return
        # Broken chords, between the notes of the tune rather than under them.
        notes = inner_notes(tones, bass, melody, 3)
        if not notes:
            return
        pattern = [*notes, *notes[-2:0:-1]] if len(notes) > 2 else notes
        step, place, turn = (0.5 if texture == "flowing" else 1.0), 0.5 if texture == "flowing" else 1.0, 0
        while place < length - 0.01:
            if texture == "flowing" or round(start + place, 2) not in struck or turn % 2 == 0:
                self.add(base + place * beat, pattern[turn % len(pattern)], strength - 2 + (turn == 0 and length > 2), max(beat * 1.4, 0.8))
            place += step
            turn += 1

    def add(self, moment: float, pitch: int, strength: int, ring: float) -> None:
        self.events.append((moment + self.random.normal(0, 0.006), pitch, strength, ring))

    def rest(self, beats: float) -> None:
        self.moment += beats * self.beat

    def roll(self, pitches: list[int], strength: int, ring: float, gap: float = 0.055) -> None:
        for order, pitch in enumerate(pitches):
            self.add(self.moment + order * gap, pitch, strength, ring)

    def render(self) -> np.ndarray:
        lute = Lute(self.moment)
        for event in self.events:
            lute.pluck(*event)
        return lute.sound


def room(signal: np.ndarray, amount: float = 0.30, length: float = 1.5) -> np.ndarray:
    """A plastered room with a tiled floor: early echoes from the walls, then a short warm tail."""
    time = seconds(length)
    result = []
    for side in range(2):
        random = np.random.default_rng(SEED + 10 + side)
        # High sounds die first in the air and in the curtain.
        tail = sum(
            filtered(random.normal(size=len(time)), band, "bandpass", 1) * np.exp(-time * 6.9 / (length * share))
            for band, share in (((90, 500), 1.0), ((500, 1800), 0.8), ((1800, 4200), 0.45))
        )
        tail *= 1 - np.exp(-time / 0.018)
        for delay, level in zip(np.array([0.0071, 0.0113, 0.0172, 0.0231, 0.0297]) * (1.0 + 0.09 * side), (0.55, 0.5, 0.36, 0.3, 0.24)):
            tail[int(delay * RATE)] += level * 9
        tail /= np.sqrt(np.sum(tail**2))
        mono = 0.72 * signal[:, side] + 0.28 * signal[:, 1 - side]
        wet = fftconvolve(mono, tail)
        result.append(np.pad(signal[:, side], (0, len(wet) - len(signal))) + filtered(wet, 110, "highpass", 1) * amount)
    sound = np.stack(result, axis=1)
    # The last touch of a warm microphone: nothing sharp above the voice of the lute.
    return filtered(sound, 7500, "lowpass", 1)


def save(sound: np.ndarray, name: str, filters: str, bitrate: str) -> None:
    source = SOURCE / f"{name.replace('/', '-')}.wav"
    write_wave(source, sound, 0.8)
    encode(source, OUTPUT / f"{name}.mp3", filters, bitrate)


def finish_music(arrangement: Arrangement, name: str, tail: float = 2.5) -> None:
    sound = room(arrangement.render())
    sound = sound[: int((arrangement.moment + tail) * RATE)]
    save(fade_edges(sound, 0.01, tail), name, f"loudnorm=I={MUSIC_LOUDNESS}:TP=-3:LRA=11", "96k")


# From the printed keys to A.
FROM_D, FROM_C = -5, -3


def build_title() -> None:
    """The tune alone in the dark, then with a few low notes."""
    music = Arrangement(1.0)
    music.pickup(DAPHNE_PICKUP, FROM_D, 2)
    music.play(DAPHNE[0], DAPHNE_CHORDS[0], 3, FROM_D, "bare", 2)
    music.play(DAPHNE[1], DAPHNE_CHORDS[1], 3, FROM_D, "slow", 2)
    music.play(DAPHNE[2], DAPHNE_CHORDS[2], 3, FROM_D, "slow", 3, slowing=0.08)
    finish_music(music, "music/lute-daphne-slow")


def build_painting() -> None:
    """Two tunes that take turns, calm enough for an hour: Daphne, the evening song in major, Daphne varied."""
    music = Arrangement(0.74)
    music.pickup(DAPHNE_PICKUP, FROM_D, 3)
    music.play(DAPHNE[0], DAPHNE_CHORDS[0], 3, FROM_D, "chords")
    music.play(DAPHNE[0], DAPHNE_CHORDS[0], 3, FROM_D, "slow")
    music.play(DAPHNE[1], DAPHNE_CHORDS[1], 3, FROM_D, "flowing", 3)
    music.play(DAPHNE[2], DAPHNE_CHORDS[2], 3, FROM_D, "slow", 3, slowing=0.06)
    music.rest(1.5)
    music.beat = 0.80
    music.pickup(EVENING_PICKUP, FROM_C, 2)
    music.play(EVENING[0], EVENING_CHORDS[0], 4, FROM_C, "chords", 2)
    music.play(EVENING_VARIED, EVENING_CHORDS[0], 4, FROM_C, "bare", 3)
    music.play(EVENING[1], EVENING_CHORDS[1], 4, FROM_C, "flowing", 2, slowing=0.07)
    music.rest(1.5)
    music.beat = 0.78
    music.play(DAPHNE_VARIED, DAPHNE_CHORDS[0], 3, FROM_D, "bare", 3)
    music.play(DAPHNE[1], DAPHNE_CHORDS[1], 3, FROM_D, "flowing", 2)
    music.play(DAPHNE_VARIED, DAPHNE_CHORDS[0], 3, FROM_D, "bare", 2, slowing=0.09)
    music.roll([45, 52, 57, 60, 64], 2, 4.0, 0.09)
    music.rest(3)
    finish_music(music, "music/lute-daphne")


def build_finale() -> None:
    """The English Nightingale: the shutters are open."""
    music = Arrangement(0.60)
    music.play(NIGHTINGALE, NIGHTINGALE_CHORDS, 4, FROM_C, "flowing", 3)
    music.play(NIGHTINGALE_VARIED, NIGHTINGALE_VARIED_CHORDS, 4, FROM_C, "chords", 3, slowing=0.1)
    music.roll([45, 52, 57, 61, 64, 69], 4, 5.0, 0.07)
    music.rest(6)
    finish_music(music, "music/lute-nightingale")


def build_ambience() -> None:
    """Behind closed shutters: the still air of the room, and water that touches the quay, far away."""
    length = 64.0
    count = int(length * RATE)
    channels = []
    for side in range(2):
        random = np.random.default_rng(SEED + 30 + side)
        air = filtered(random.normal(size=count), (45, 260), "bandpass", 1) * 0.5 + filtered(random.normal(size=count), (260, 900), "bandpass", 1) * 0.10
        channels.append(air * (0.8 + 0.2 * smooth_noise(count, 0.02, 0.08, random)))
    sound = filtered(np.stack(channels, axis=1), 1400, "lowpass", 4)
    random = np.random.default_rng(SEED + 40)
    moment = 2.0
    while moment < length - 5:
        time = seconds(random.uniform(1.6, 3.2))
        shape = np.sin(np.pi * np.clip(time / time[-1], 0, 1)) ** 2.2
        low = random.uniform(240, 420)
        lap = filtered(random.normal(size=len(time)), (low, low * 2.4), "bandpass") * shape * random.uniform(0.15, 0.45)
        start, place = int(moment * RATE), random.uniform(0.3, 0.7)
        sound[start : start + len(time)] += lap[:, None] * np.array([1 - place, place])
        moment += random.uniform(1.8, 5.5)
    save(fade_edges(sound, 0.3, 0.3), "ambience/quiet-room", "loudnorm=I=-37:TP=-9:LRA=12", "96k")


def harmonics(pitch: int, strength: int) -> np.ndarray:
    """A finger that only touches the string in its middle: the octave, round and far away."""
    time = seconds(3.2)
    tone = TUNING * 2 ** ((pitch - 69) / 12)
    result = sum(level * np.sin(2 * np.pi * tone * part * time) * np.exp(-time * 0.69 / ring) for part, level, ring in ((1, 1.0, 0.62), (2, 0.16, 0.30), (3, 0.05, 0.16)))
    return fade_edges(result * (1 - np.exp(-time / 0.003)), 0.001, 0.4) * 0.16 * strength


def build_chimes() -> None:
    def chime(plucked: list[tuple[float, int, int]], flageolets: list[tuple[float, int, int]], length: float) -> np.ndarray:
        lute = Lute(length)
        for moment, pitch, strength in plucked:
            lute.pluck(moment, pitch, strength, 4.0)
        for moment, pitch, strength in flageolets:
            sound, start = harmonics(pitch, strength), int(moment * RATE)
            lute.sound[start : start + len(sound)] += sound[:, None] * 0.7
        return fade_edges(room(lute.sound, 0.42, 1.9)[: int(length * RATE)], 0.001, 0.8)

    # Open fifths and the fourth: at home in A minor as in A major.
    save(chime([(0.0, 57, 2), (0.09, 64, 2)], [(0.2, 76, 3), (0.34, 81, 3)], 3.0), "effects/lute-color-finished", "anull", "96k")
    save(chime([(0.0, 45, 3), (0.16, 52, 3), (0.32, 57, 3), (0.48, 64, 3)], [(0.7, 69, 3), (0.95, 76, 3), (1.25, 81, 2)], 5.0), "effects/lute-shutters", "anull", "96k")
    # The last color can land anywhere in Daphne. Leave the third to the
    # current phrase, and let the last two harmonics catch the glint.
    rising = [(index * 0.145, pitch, 3) for index, pitch in enumerate((45, 52, 57, 64, 69, 76))]
    last = [(1.15 + index * 0.08, pitch, 3) for index, pitch in enumerate((52, 57, 64, 69))]
    save(chime([*rising, *last], [(1.78, 76, 2), (2.12, 81, 2)], 5.6), "effects/lute-painting-finished", "volume=-4dB", "128k")


PARTS = {"title": build_title, "painting": build_painting, "finale": build_finale, "ambience": build_ambience, "chimes": build_chimes}

if __name__ == "__main__":
    SOURCE.mkdir(exist_ok=True)
    for part in sys.argv[1:] or PARTS:
        PARTS[part]()
