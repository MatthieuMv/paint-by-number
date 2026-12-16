"""Autumn's dulcimer score and the archived cellar sounds.

    python build_dulcimer_audio.py [title painting finale ambience chimes]

No recordings are used. The music is "Innsbruck, ich muss dich lassen" by Heinrich Isaac (about 1495), court composer of
Maximilian I. The four voices are typed from the old score, without any change. Who plays them, and the dance at the end, are ours.
Everything is in E flat major, a tone lower than written.
"""

import sys
from functools import lru_cache

import numpy as np
from scipy.signal import fftconvolve

from build_audio import MUSIC_LOUDNESS, OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, seconds, smooth_noise, write_wave

SEED = 1573
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
FROM_F = -2
BEATS_PER_BAR = 4

# The four voices, in F as written. "note length", in half notes; R is a rest. Both last phrases are the same.
UPPER = "R 2, F4 2 | F4 1, G4 1, A4 2 | C5 2, Bb4 2 | A4 2, R 1, A4 1 | C5 1.5, Bb4 0.5, G4 2 | A4 2, F4 2 | E4 2, R 1, F4 1 | G4 1, F4 1, E4 1, F4 1 | G4 2, R 1, G4 1 | F4 1, G4 1, A4 2 | C5 2, Bb4 2 | A4 2, R 1, A4 1 | C5 1.5, Bb4 0.5, G4 2 | A4 2, F4 2 | E4 2, R 1, E4 1 | F4 1, G4 1, A4 2 | Bb4 1.5, A4 0.5, G4 0.5, F4 0.5, G4 1.5 | F4 0.5, F4 2, E4 1 | F4 2, R 1, E4 1 | F4 1, G4 1, A4 2 | Bb4 1.5, A4 0.5, G4 0.5, F4 0.5, G4 1.5 | F4 0.5, F4 2, E4 1 | F4 4"
ALTO = "C4 4 | D4 1, E4 1, F4 2 | C4 1, F4 2, E4 1 | F4 2, R 1, C4 1 | A3 1, A3 1, Bb3 2 | A3 1, A3 2, G3 0.5, F3 0.5 | G3 2, R 1, D4 1 | D4 1, D4 1, C4 1, D4 1 | Bb3 2, R 1, D4 1 | D4 1, E4 1, F4 2 | C4 1, F4 2, E4 1 | F4 2, R 1, C4 1 | A3 1, A3 1, Bb3 2 | A3 1, A3 2, G3 0.5, F3 0.5 | G3 2, R 1, G4 1 | F4 1, E4 1, F4 2 | F4 1.5, E4 0.5, D4 0.5, C4 0.5, D4 1 | C4 1, Bb3 1, C4 2 | C4 2, R 1, G4 1 | F4 1, E4 1, F4 2 | F4 1.5, E4 0.5, D4 0.5, C4 0.5, D4 1 | C4 1, Bb3 1, C4 2 | A3 4"
TENOR = "R 2, F3 2 | A3 1, Bb3 1, C4 2 | A3 2, Bb3 2 | C4 2, R 1, C4 1 | C4 1.5, D4 0.5, Eb4 2 | D4 1, C4 2, B3 1 | C4 2, R 1, A3 1 | Bb3 1, A3 1, G3 1, A3 1 | G3 2, R 1, G3 1 | A3 1, Bb3 1, C4 2 | A3 2, Bb3 2 | C4 2, R 1, C4 1 | C4 1.5, D4 0.5, Eb4 2 | D4 1, C4 2, B3 1 | C4 2, R 1, C4 1 | A3 1, Bb3 1, C4 2 | D4 1, Bb3 1.5, A3 0.5, G3 0.5, F3 0.5 | E3 1, F3 1, G3 2 | F3 2, R 1, C4 1 | A3 1, Bb3 1, C4 2 | D4 1, Bb3 1.5, A3 0.5, G3 0.5, F3 0.5 | E3 1, F3 1, G3 2 | F3 4"
BASS = "F3 4 | D3 1, G3 1, F3 1, A3 1 | A3 1, G3 0.5, F3 0.5, G3 2 | F3 2, R 1, F3 1 | F3 1, F3 1, Eb3 2 | F3 2, D3 2 | C3 2, R 1, D3 1 | G2 1, D3 1, E3 1, D3 1 | G2 2, R 1, G3 1 | D3 1, G3 1, F3 1, A3 1 | A3 1, G3 0.5, F3 0.5, G3 2 | F3 2, R 1, F3 1 | F3 1, F3 1, Eb3 2 | F3 2, D3 2 | C3 2, R 1, C3 1 | D3 1, G3 1, F3 2 | Bb2 2, R 1, Bb2 1 | C3 1, D3 1, C3 2 | F2 2, R 1, C3 1 | D3 1, G3 1, F3 2 | Bb2 2, R 1, Bb2 1 | C3 1, D3 1, C3 2 | F2 4"

# Start and length in half notes, then the pitch.
Note = tuple[float, float, int]


def midi(note: str) -> int:
    return NAMES[note[0]] + note.count("#") - note[1:].count("b") + 12 * (int(note[-1]) + 1)


def read_voice(text: str) -> list[Note]:
    notes, moment = [], 0.0
    for part in text.replace("|", ",").split(","):
        name, length = part.split()
        if name != "R":
            notes.append((moment, float(length), midi(name) + FROM_F))
        moment += float(length)
    return notes


VOICES = {"upper": read_voice(UPPER), "alto": read_voice(ALTO), "tenor": read_voice(TENOR), "bass": read_voice(BASS)}
LENGTH = BEATS_PER_BAR * len(UPPER.split("|"))


# Instruments. Each one is a sum of harmonics, where the high ones die first.


def ringing(pitch: int, length: float, softness: float, place: float, half_life: float, stiffness: float, seed: int, highest: float = 6000) -> np.ndarray:
    tone = 440 * 2 ** ((pitch - 69) / 12)
    random = np.random.default_rng(seed)
    time = seconds(length)
    result = np.zeros(len(time))
    for harmonic in range(1, 34):
        partial = harmonic * tone * np.sqrt(1 + stiffness * harmonic**2)
        if partial > highest:
            break
        level = abs(np.sin(np.pi * harmonic * place)) / harmonic**0.9 * np.exp(-((partial / softness) ** 1.3))
        if level < 1e-5:
            continue
        ring = half_life * 2 ** (-(pitch - 57) / 26) / (1 + (partial / 1900) ** 1.2) * random.uniform(0.85, 1.15)
        decay = 0.6 * np.exp(-time * 0.69 / (ring * 0.4)) + 0.4 * np.exp(-time * 0.69 / (ring * 1.7))
        result += level * decay * np.sin(2 * np.pi * partial * time + random.uniform(-0.2, 0.2))
    return result


def evened(sound: np.ndarray, level: float) -> np.ndarray:
    """A player evens out what the instrument makes too loud or too weak."""
    return sound / np.sqrt(np.mean(sound[: int(0.4 * RATE)] ** 2)) * level


@lru_cache(maxsize=None)
def dulcimer(pitch: int, strength: int) -> np.ndarray:
    """Two brass strings for each note, struck by a hammer covered with leather. Nothing damps them: they ring for seconds."""
    length = 5.6
    soft = 1650 + 290 * strength
    first = ringing(pitch, length, soft, 0.125, 1.9, 0.00007, pitch * 7 + strength)
    # Less than a cent and a half apart: the sound shimmers slowly, and the two strings never cancel each other.
    second = ringing(pitch, length, soft, 0.125, 1.9, 0.00007, pitch * 7 + strength + 400)
    time = seconds(length)
    shimmer = np.interp(time * 2 ** (1.4 / 1200), time, second)
    result = first + shimmer * 0.62
    # The hammer touches the string for a few thousandths of a second.
    result *= 1 - np.exp(-time / (0.0042 - 0.0004 * strength))
    knock_time = seconds(0.05)
    knock = filtered(np.random.default_rng(pitch).normal(size=len(knock_time)), (170, 1700), "bandpass") * np.exp(-knock_time / 0.007)
    result = evened(fade_edges(result, 0.0005, 0.5), 0.1 * (0.45 + 0.14 * strength))
    result[: len(knock)] += knock * 0.012 * strength
    return result


@lru_cache(maxsize=None)
def deep_wire(pitch: int, strength: int) -> np.ndarray:
    """A long wire-strung bass, plucked with the thumb."""
    result = ringing(pitch, 5.5, 520 + 110 * strength, 0.23, 2.3, 0.00003, pitch * 11 + strength, 2600)
    return evened(fade_edges(result * (1 - np.exp(-seconds(5.5) / 0.005)), 0.001, 0.8), 0.1 * (0.5 + 0.12 * strength))


@lru_cache(maxsize=None)
def harp(pitch: int, strength: int) -> np.ndarray:
    """A small harp with gut strings, plucked in the middle: round, short, almost without high sounds."""
    result = ringing(pitch, 3.0, 760 + 120 * strength, 0.42, 0.75, 0.00002, pitch * 13 + strength, 3600)
    return evened(fade_edges(result * (1 - np.exp(-seconds(3.0) / 0.0045)), 0.001, 0.5), 0.1 * (0.42 + 0.12 * strength))


@lru_cache(maxsize=None)
def drum(strength: int) -> np.ndarray:
    """A small frame drum, struck with the flat of the fingers."""
    time = seconds(0.5)
    tone = 92 + 26 * np.exp(-time / 0.03)
    skin = np.sin(2 * np.pi * np.cumsum(tone) / RATE) * np.exp(-time / 0.11) + 0.35 * np.sin(2 * np.pi * 171 * time) * np.exp(-time / 0.05)
    slap = filtered(np.random.default_rng(3).normal(size=len(time)), (200, 900), "bandpass") * np.exp(-time / 0.018)
    return fade_edges((skin + slap * 0.35) * (1 - np.exp(-time / 0.002)), 0.0005, 0.1) * 0.05 * strength


INSTRUMENTS = {"dulcimer": dulcimer, "deep_wire": deep_wire, "harp": harp}
# Between the two ears, from -1 to 1.
PLACES = {"dulcimer": -0.12, "deep_wire": 0.14, "harp": 0.3, "drum": 0.02}


class Consort:
    def __init__(self, length: float):
        self.length = length
        self.sound = np.zeros((int((length + 9) * RATE), 2))
        self.random = np.random.default_rng(SEED)

    def play(self, instrument: str, moment: float, pitch: int, strength: float, ring: float | None = None, level: float = 1.0) -> None:
        sound = INSTRUMENTS[instrument](pitch, int(np.clip(round(strength), 1, 5)))
        if ring is not None:
            count = min(int((ring + 0.3) * RATE), len(sound))
            tail = min(int(0.3 * RATE), count)
            sound = sound[:count].copy()
            sound[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
        # Low strings of a dulcimer are on the left, high ones on the right.
        self.add(sound * level, moment + self.random.normal(0, 0.005), PLACES[instrument] + (pitch - 62) / 70)

    def beat(self, moment: float, strength: int) -> None:
        self.add(drum(strength), moment + self.random.normal(0, 0.004), PLACES["drum"])

    def add(self, sound: np.ndarray, moment: float, place: float) -> None:
        start = int(max(moment, 0) * RATE)
        for side, gain in enumerate((np.sqrt(0.5 - place / 2), np.sqrt(0.5 + place / 2))):
            self.sound[start : start + len(sound), side] += sound * gain


def cellar(signal: np.ndarray, amount: float = 0.32, length: float = 2.3) -> np.ndarray:
    """Low vaults of stone, full of wood: a warm tail, without high sounds."""
    time = seconds(length)
    result = []
    for side in range(2):
        random = np.random.default_rng(SEED + 10 + side)
        tail = sum(
            filtered(random.normal(size=len(time)), band, "bandpass", 1) * np.exp(-time * 6.9 / (length * share))
            for band, share in (((80, 400), 1.0), ((400, 1300), 0.75), ((1300, 3000), 0.4))
        )
        tail *= 1 - np.exp(-time / 0.03)
        for delay, level in zip(np.array([0.0103, 0.0169, 0.0251, 0.0367]) * (1 + 0.08 * side), (0.5, 0.42, 0.36, 0.26)):
            tail[int(delay * RATE)] += level * 9
        tail /= np.sqrt(np.sum(tail**2))
        wet = fftconvolve(0.7 * signal[:, side] + 0.3 * signal[:, 1 - side], tail)
        result.append(np.pad(signal[:, side], (0, len(wet) - len(signal))) + filtered(wet, 120, "highpass", 1) * amount)
    return filtered(np.stack(result, axis=1), 5600, "lowpass", 1)


# Music.

# Seconds. Small running notes are damped with the hand, or three neighbors would always sound together.
RUNNING_RING = 1.4


def breathing(position: float) -> float:
    """Each phrase leans on its middle: a player does not count like a clock. In half notes."""
    return position + 0.06 * np.sin(2 * np.pi * position / 12)


def divided(notes: list[Note]) -> list[Note]:
    """The long notes of the tune broken into small running ones, as players did when a tune came back."""
    scale = sorted(midi(f"{name}{octave}") + FROM_F for name in ("C", "D", "E", "F", "G", "A", "Bb") for octave in range(2, 7))
    result = []
    for index, ((start, length, pitch), before, following) in enumerate(zip(notes, [None, *notes], [*notes[1:], None])):
        starts_phrase = before is None or start - before[0] - before[1] > 0.1
        ends_phrase = following is None or following[0] - start - length > 0.1
        # A player lets some long notes sing, or it would be a machine.
        if length < 1 or starts_phrase or ends_phrase or index % 4 == 2:
            result.append((start, length, pitch))
            continue
        place, aim = scale.index(pitch), scale.index(following[2]) if following[2] in scale else scale.index(pitch)
        steps = int(length * 2)
        # Around the note first, then straight to the next one.
        around = [0, 1, 0, -1] if aim <= place else [0, -1, 0, 1]
        path = [place + (around[index % 4] if index < steps - 2 or steps < 3 else int(np.sign(aim - place)) * (index - steps + 2)) for index in range(steps)]
        path[0] = place
        if steps >= 2 and path[-1] == aim:
            # Comes to the next note from the other side, and never strikes it twice.
            path[-1] = 2 * aim - path[-2] if path[-2] != aim else aim + (1 if aim <= place else -1)
        result += [(start + index * 0.5, 0.5, scale[int(np.clip(step, 0, len(scale) - 1))]) for index, step in enumerate(path)]
    return result


def verse(consort: Consort, start: float, half: float, parts: dict[str, tuple[str, float, int]], first: float = 0, last: float = LENGTH, tune: list[Note] | None = None) -> float:
    """Plays some voices from one half note to another: voice -> instrument, strength, octaves. Returns when it ends."""
    for voice, (instrument, strength, octaves) in parts.items():
        notes = tune if tune and voice == "upper" else VOICES[voice]
        for position, length, pitch in notes:
            if not first <= position < last:
                continue
            moment = start + breathing(position - first) * half
            # The line swells in the middle of the phrases, and the long notes carry it.
            swell = 0.6 * np.sin(np.pi * ((position % 12) / 12)) + (0.4 if length >= 2 else 0) - (0.7 if length < 1 else 0)
            ring = (RUNNING_RING if tune and voice == "upper" else None) if instrument == "dulcimer" else length * half + (0.5 if instrument == "harp" else 0.7)
            consort.play(instrument, moment, pitch + 12 * octaves, strength + swell, ring)
            if instrument == "dulcimer" and length >= 2 and octaves == 0 and tune is None:
                # The second hammer takes the long note again, softer.
                consort.play(instrument, moment + half, pitch, strength - 1.2, None, 0.6)
    return start + breathing(last - first) * half


def save(sound: np.ndarray, name: str, filters: str, bitrate: str) -> None:
    source = SOURCE / f"{name.replace('/', '-')}.wav"
    write_wave(source, sound, 0.8)
    # Keep the retired cellar and its chimes out of the packaged vineyard.
    destination = OUTPUT if name.startswith("music/") else SOURCE / "autumn-cellar"
    (destination / name).parent.mkdir(parents=True, exist_ok=True)
    encode(source, destination / f"{name}.mp3", filters, bitrate)


def finish_music(consort: Consort, end: float, name: str, tail: float = 3.0) -> None:
    sound = cellar(consort.sound)[: int((end + tail) * RATE)]
    save(fade_edges(sound, 0.01, tail), name, f"loudnorm=I={MUSIC_LOUDNESS}:TP=-3:LRA=11", "64k")


# Where the last phrase starts, in half notes: "wo ich im Elend bin".
LAST_PHRASE = 75


def build_title() -> None:
    """The tune alone, then its last phrase with everybody."""
    consort = Consort(140)
    end = verse(consort, 0.3, 1.12, {"upper": ("dulcimer", 2.4, 0)}, first=2, last=LAST_PHRASE)
    end = verse(consort, end + 0.6, 1.16, {"upper": ("dulcimer", 2.6, 0), "bass": ("deep_wire", 2.4, 0), "alto": ("harp", 2, 0), "tenor": ("harp", 2, 0)}, first=LAST_PHRASE)
    finish_music(consort, end + 0.5, "music/dulcimer-innsbruck-slow")


def build_painting() -> None:
    """Like the giant, the music puts itself together: one voice, then two, then four; then the tune itself is left out."""
    half, pause = 0.98, 1.0
    consort = Consort(6 * LENGTH * half)
    tune, deep, alto, tenor = ("dulcimer", 2.6, 0), ("deep_wire", 2.6, 0), ("harp", 2.2, 0), ("harp", 2.2, 0)
    end = verse(consort, 0.3, half, {"upper": tune}, first=2)
    end = verse(consort, end + pause, half, {"upper": tune, "bass": deep})
    end = verse(consort, end + pause, half, {"upper": tune, "bass": deep, "alto": alto, "tenor": tenor})
    end = verse(consort, end + pause, half * 1.03, {"alto": ("dulcimer", 1.8, 0), "tenor": ("harp", 2.4, 0), "bass": ("deep_wire", 2, 0)})
    end = verse(consort, end + pause, half, {"upper": ("dulcimer", 2.1, 0), "bass": deep}, tune=divided(VOICES["upper"]))
    finish_music(consort, end + 1, "music/dulcimer-innsbruck")


def in_three(position: float) -> float:
    """Two equal beats become a long one and a short one: the song turns into the dance that followed it."""
    pair, inside = divmod(position, 2)
    return pair * 3 + (inside * 2 if inside < 1 else 1 + inside)


def build_finale() -> None:
    """He is awake: the farewell song becomes a dance in three, with a small drum."""
    beat, count = 0.40, LENGTH // 2 * 3
    consort = Consort(2 * count * beat + 10)
    start = 0.3
    for turn in range(2):
        tune = divided(VOICES["upper"]) if turn else VOICES["upper"]
        for voice, instrument, strength, octaves in (("upper", "dulcimer", 3, 0), ("bass", "deep_wire", 3, 0), ("alto", "harp", 2.6, 0), ("tenor", "harp", 2.6, 0)):
            for position, length, pitch in tune if voice == "upper" else VOICES[voice]:
                place = in_three(position)
                long = in_three(position + length) - place
                accent = 0.6 if place % 3 == 0 else -0.2 if place % 1 == 0 else -0.8
                ring = None if instrument == "dulcimer" else long * beat + 0.4
                consort.play(instrument, start + place * beat, pitch + 12 * octaves, strength + accent, ring)
                if voice == "upper" and turn == 0 and long >= 3:
                    consort.play(instrument, start + (place + 2) * beat, pitch, strength - 1.4, None, 0.6)
        for bar in range(1 if turn == 0 else 0, count // 3):
            for place, strength in ((0, 4), (2, 2)) if bar % 2 == 0 else ((0, 3), (1, 2), (2, 2)):
                consort.beat(start + (bar * 3 + place) * beat, strength)
        start += count * beat + (0 if turn else 0.4)
    for order, pitch in enumerate((39, 46, 51, 55, 58, 63)):
        consort.play("dulcimer", start + order * 0.06, pitch, 3)
    consort.beat(start, 4)
    finish_music(consort, start + 2.5, "music/dulcimer-innsbruck-dance")


def wooden_knock(tone: float, strength: float, ring: float = 0.08) -> np.ndarray:
    time = seconds(ring * 7)
    wood = sum(level * np.sin(2 * np.pi * tone * part * time) * np.exp(-time / (ring / part**0.7)) for part, level in ((1, 1.0), (2.32, 0.34), (3.9, 0.12)))
    return fade_edges(wood * (1 - np.exp(-time / 0.003)), 0.001, 0.05) * strength


def build_ambience() -> None:
    """A deep cellar, and the casks that settle: one soft knock from time to time."""
    length = 72.0
    count = int(length * RATE)
    channels = []
    for side in range(2):
        random = np.random.default_rng(SEED + 30 + side)
        air = filtered(random.normal(size=count), (38, 170), "bandpass", 1) * 0.5 + filtered(random.normal(size=count), (170, 520), "bandpass", 1) * 0.05
        channels.append(air * (0.82 + 0.18 * smooth_noise(count, 0.015, 0.06, random)))
    sound = filtered(np.stack(channels, axis=1), 900, "lowpass", 2)
    random = np.random.default_rng(SEED + 40)
    level = np.sqrt(np.mean(sound**2))
    for moment in (9.0, 23.5, 37.0, 58.0):
        tone = random.uniform(92, 150)
        knock = np.zeros((int(3.2 * RATE), 2))
        hit = wooden_knock(tone, level * 5)
        place = random.uniform(0.3, 0.7)
        knock[: len(hit)] += hit[:, None] * np.array([1 - place, place])
        if random.random() < 0.5:
            late, second = int(0.19 * RATE), wooden_knock(tone * 1.07, level * 2.2)
            knock[late : late + len(second)] += second[:, None] * np.array([1 - place, place])
        echo = cellar(knock, 0.7, 1.8)
        start = int(moment * RATE)
        sound[start : start + len(echo)] += echo[: count - start]
    save(fade_edges(sound, 0.3, 0.3), "ambience/wine-cellar", "loudnorm=I=-37:TP=-9:LRA=12", "48k")


def build_chimes() -> None:
    def chime(strokes: list[tuple[float, int, int]], length: float, extra: list[tuple[float, np.ndarray]] = ()) -> np.ndarray:
        consort = Consort(length)
        for moment, pitch, strength in strokes:
            consort.play("dulcimer", moment, pitch, strength)
        for moment, sound in extra:
            consort.add(sound, moment, 0)
        return fade_edges(cellar(consort.sound, 0.4)[: int(length * RATE)], 0.001, 0.9)

    # A fruit lands, then three notes.
    thud = wooden_knock(84, 0.1, 0.06)
    save(chime([(0.16, 51, 2), (0.30, 55, 2), (0.44, 58, 3)], 3.2, [(0.0, thud)]), "effects/dulcimer-color-finished", "anull", "96k")

    # Three apples roll on wood and stop one after the other.
    random = np.random.default_rng(SEED + 50)
    rolling = []
    for apple, (start, long) in enumerate(((0.0, 1.5), (0.35, 1.7), (0.8, 1.9))):
        time = seconds(long)
        speed = (1 - time / long) ** 0.8
        # An apple is not quite round: it rumbles once each turn.
        turns = np.cumsum(speed) / RATE * 6.5
        rumble = filtered(random.normal(size=len(time)), (90, 420), "bandpass") * speed * (0.35 + 0.65 * np.clip(np.sin(2 * np.pi * turns), 0, 1) ** 2)
        rolling += [(start, fade_edges(rumble, 0.05, 0.1) * 0.05), (start + long - 0.04, wooden_knock(128 + 17 * apple, 0.07, 0.05))]
    save(chime([(2.75, 51, 2), (2.95, 58, 2), (3.15, 63, 2)], 6.0, rolling), "effects/dulcimer-apples", "anull", "96k")

    scale = [39, 41, 43, 44, 46, 48, 50, 51, 53, 55, 56, 58, 60, 62, 63]
    run = [(0.3 + index * 0.085, pitch + 12 * (pitch < 46), 2 + (index > 6)) for index, pitch in enumerate(scale)]
    chord = [(1.95 + index * 0.05, pitch, 4) for index, pitch in enumerate((39, 46, 51, 55, 58, 63, 67))]
    roll = [(1.0 + index * 0.075, drum(1 + index // 6) * (0.5 + index * 0.05)) for index in range(12)] + [(1.95, drum(5) * 1.2)]
    save(chime(run + chord, 6.5, roll), "effects/dulcimer-painting-finished", "anull", "112k")


PARTS = {"title": build_title, "painting": build_painting, "finale": build_finale, "ambience": build_ambience, "chimes": build_chimes}

if __name__ == "__main__":
    SOURCE.mkdir(exist_ok=True)
    for part in sys.argv[1:] or PARTS:
        PARTS[part]()
