"""
The viola organista that Leonardo da Vinci drew and never heard: a keyboard that presses gut strings against turning wheels.

Nothing is added up from sine waves here, because that sounds like an organ. Every string is simulated: a wave travels
between its two ends, and the wheel, coated with rosin, catches the string and lets it slip some hundred times per second
(method of McIntyre, Schumacher and Woodhouse, 1983). Attacks, roughness and swells then come out by themselves.
The loop over the samples is in `rub_strings.ts`, because it is too slow in Python.
"""

import subprocess
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy.signal import fftconvolve

from build_audio import RATE, filtered

SEED = 1490
KERNEL = Path(__file__).parent / "rub_strings.ts"
# A low pitch, as in Italy around 1500.
TUNING = 415.0
STRINGS_PER_KEY = 2
# Two strings of one key are never exactly together, in cents.
DETUNING = 3.5
# Where the wheel touches, as a share of the string from the bridge.
WHEEL_PLACE = 0.115
WHEEL_TURNS = 1.35
RELEASE = 0.5
WHEEL_BREATH = 0.028
# How much the hand on the crank swells and tires, for every string at once.
CRANK_SWAY = 0.10
# In cents.
SCOOP = 22
PRESSURE_BEND = 11
TUNING_PASSES = 3


@dataclass
class Note:
    """One key held down. Times in seconds, pitch as a MIDI number."""

    start: float
    length: float
    pitch: int
    # How hard the key is pressed, around 1: the string gets louder and brighter together.
    weight: float = 1.0
    # From the left ear, 0, to the right one, 1.
    place: float = 0.5
    attack: float = 0.35
    # Where the swell is strongest, as a share of the note.
    summit: float = 0.55


def tone(pitch: np.ndarray | float) -> np.ndarray | float:
    return TUNING * 2 ** ((np.asarray(pitch, float) - 69) / 12)


def slow_drift(count: int, rows: int, speed: float, random: np.random.Generator) -> np.ndarray:
    """Random values that wander slowly, one row per string, with a spread of 1."""
    knots = int(count / RATE * speed) + 4
    values = random.normal(size=(rows, knots))
    position = np.arange(count) * speed / RATE
    index = position.astype(int)
    share = position - index
    share = share * share * (3 - 2 * share)
    return values[:, index] * (1 - share) + values[:, index + 1] * share


class Strings:
    """Many strings, each with its own pitch, rubbed at the same time."""

    def __init__(self, tones: np.ndarray, corrections: np.ndarray, random: np.random.Generator):
        self.random = random
        self.count = len(tones)
        self.periods = RATE / tones * corrections
        # The long bass strings are wound and dull, otherwise they slip several times per period and growl.
        self.pole = np.clip(0.36 - 0.13 * np.log2(tones / 130), 0.10, 0.60)
        self.loss = np.clip(0.985 - 0.004 * np.log2(tones / 110), 0.965, 0.99)

    def rub(self, speed: np.ndarray, pressure: np.ndarray, grit: np.ndarray, cents: np.ndarray) -> np.ndarray:
        """Movement at the bridge, for one wheel speed, pressure, grit and change of pitch per sample (rows) and string (columns)."""
        samples = len(speed)
        bridge_side = np.maximum(self.periods * WHEEL_PLACE, 2.2)
        neck_side = np.maximum(self.periods - bridge_side, 3.0)
        lengths = np.stack([bridge_side, neck_side, self.pole, self.loss], axis=1)
        strings = np.concatenate([lengths, speed.T, pressure.T, grit.T, 2 ** (-cents.T / 1200)], axis=1).astype(np.float32)
        message = np.array([self.count, samples], np.float32).tobytes() + strings.tobytes()
        answer = subprocess.run(["bun", str(KERNEL)], input=message, capture_output=True, check=True).stdout
        return np.frombuffer(answer, np.float32).reshape(self.count, samples).T


_corrections: dict[float, float] = {}


def measured_tone(sound: np.ndarray, expected: float) -> float:
    """Pitch of a steady sound, found near the expected one from its first harmonics."""
    size = 2**17
    window = sound * np.hanning(len(sound))
    spectrum = np.abs(np.fft.rfft(window, size * 2))
    best, strength = expected, -1.0
    for candidate in expected * 2 ** (np.arange(-120, 121) / 1200):
        bins = np.round(candidate * np.arange(1, 7) * size * 2 / RATE).astype(int)
        total = np.sum(np.sqrt(spectrum[bins]))
        if total > strength:
            best, strength = candidate, total
    return best


def tune(tones: np.ndarray) -> np.ndarray:
    """The filters and the rosin flatten every string differently: plays each one, listens, and corrects its length."""
    unknown = np.array(sorted({float(value) for value in tones} - set(_corrections)))
    if len(unknown):
        corrections = np.ones(len(unknown))
        samples = int(1.6 * RATE)
        for _ in range(TUNING_PASSES):
            strings = Strings(unknown, corrections, np.random.default_rng(SEED))
            steady = np.minimum(np.arange(samples) / (0.2 * RATE), 1)[:, None] * np.ones(len(unknown))
            sound = strings.rub(steady * 0.08, np.full_like(steady, 2.8), np.zeros_like(steady), np.zeros_like(steady))
            heard = np.array([measured_tone(sound[int(0.6 * RATE) :, index], value) for index, value in enumerate(unknown)])
            corrections *= heard / unknown
        _corrections.update(zip(unknown.tolist(), corrections))
    return np.array([_corrections[float(value)] for value in tones])


def swell(note: Note, samples: int) -> np.ndarray:
    """Weight of the finger on the key: it sinks in, leans on the note, and lets go. No machine holds still like that."""
    time = np.arange(samples) / RATE
    rise = np.clip(time / note.attack, 0, 1)
    rise = rise * rise * (3 - 2 * rise)
    summit = note.length * note.summit
    lean = np.where(time < summit, time / summit, np.clip(1 - (time - summit) / max(note.length - summit, 0.1), 0, 1))
    lean = 0.62 + 0.38 * np.sin(np.clip(lean, 0, 1) * np.pi / 2) ** 1.5
    fall = np.clip((note.length + RELEASE - time) / RELEASE, 0, 1) ** 1.6
    return rise * lean * np.where(time > note.length, fall, 1)


def wooden_body(random: np.random.Generator) -> np.ndarray:
    """What a box of thin wood does to a short knock: a few soft notes of its own below 600 Hz, then a crowd of weak ones."""
    time = np.arange(int(0.2 * RATE)) / RATE
    strong = [(118, 0.10, 0.022), (196, 0.16, 0.018), (262, 0.15, 0.015), (345, 0.13, 0.012), (452, 0.13, 0.010), (560, 0.10, 0.009)]
    result = np.zeros(len(time))
    for frequency, level, ring in strong:
        result += level * np.sin(2 * np.pi * frequency * time) * np.exp(-time / ring)
    for frequency in np.sort(650 * (6000 / 650) ** random.uniform(size=60)):
        # The bridge of a bowed instrument helps around 1500 Hz, then lets less and less through.
        hill = np.exp(-(np.log2(frequency / 1500) ** 2) / 3.2)
        result += 0.15 * hill * random.uniform(0.3, 1.4) * np.sin(2 * np.pi * frequency * time + random.uniform(0, 6.28)) * np.exp(-time / (5.0 / frequency + 0.0012))
    result[0] += 1.0
    return filtered(result, 6500, "lowpass", 1)


def play(notes: list[Note], length: float) -> np.ndarray:
    """All notes of a piece, dry, for two ears."""
    random = np.random.default_rng(SEED)
    sound = np.zeros((int(length * RATE) + RATE, 2))
    body = [wooden_body(np.random.default_rng(SEED + 7 + side)) for side in range(2)]
    # Notes of similar length are computed together.
    waiting = sorted(notes, key=lambda note: note.length)
    crank = slow_drift(len(sound), 1, 0.7, random)[0] * CRANK_SWAY
    size = 40
    for group in [waiting[index : index + size] for index in range(0, len(waiting), size)]:
        samples = int((max(note.length for note in group) + RELEASE + 0.25) * RATE)
        count = len(group) * STRINGS_PER_KEY
        owners = np.repeat(np.arange(len(group)), STRINGS_PER_KEY)
        exact = tone(np.array([group[owner].pitch for owner in owners]))
        cents = random.normal(0, DETUNING, count)
        strings = Strings(exact * 2 ** (cents / 1200), tune(exact), random)
        weight = np.stack([swell(note, samples) * note.weight for note in group], axis=1)[:, owners]
        # The wheel is never quite round: its rosin comes back at every turn, and the hand on the crank is not a motor.
        time = np.arange(samples)[:, None] / RATE
        phase = random.uniform(0, 6.28, count)
        turn = 0.14 * np.sin(2 * np.pi * WHEEL_TURNS * time + phase) + 0.08 * np.sin(4 * np.pi * WHEEL_TURNS * time + phase * 1.7)
        wander = slow_drift(samples, count, 2.2, random).T * 0.15 + slow_drift(samples, count, 9.0, random).T * 0.05
        moments = np.array([int(note.start * RATE) for note in group])[owners][None, :] + np.arange(samples)[:, None]
        pulled = np.clip(weight * (1 + turn + wander + crank[np.minimum(moments, len(crank) - 1)]), 0, None)
        speed = (0.035 + 0.06 * pulled) * np.clip(weight * 12, 0, 1)
        pressure = 3.3 - 1.0 * np.clip(pulled, 0, 1.3)
        # Grains of rosin, rougher when the string starts to move.
        grain = filtered(random.normal(size=(samples, count)), (300, 5200), "bandpass", 1)
        grit = grain * (0.15 + 0.34 * np.exp(-time / 0.1))
        # What the wheel itself says: a thin breath, never alone.
        breath = filtered(random.normal(size=(samples, count)), (900, 4800), "bandpass", 1) * pulled * (WHEEL_BREATH * (1 + 3.0 * np.exp(-time / 0.09)))
        # The pitch follows the finger: it slides in from below, rises a little with the swell, and wanders. Never a vibrato.
        scoop = -SCOOP * np.exp(-time / 0.06) * random.uniform(0.4, 1.4, count)
        bend = scoop + PRESSURE_BEND * (pulled - 0.8) + slow_drift(samples, count, 1.6, random).T * 2.6
        raw = strings.rub(speed, pressure, grit, bend) + breath
        fade = np.clip((np.array([note.length for note in group])[owners][None, :] + RELEASE + 0.2 - time) / 0.2, 0, 1)
        raw = raw * fade
        for owner, note in enumerate(group):
            voice = sum(raw[:, owner * STRINGS_PER_KEY + twin, None] * ears(note.place + (twin - 0.5) * 0.12) for twin in range(STRINGS_PER_KEY))
            voice = np.stack([fftconvolve(voice[:, side], body[side])[:samples] for side in range(2)], axis=1)
            # The box helps some notes more than others: each key was adjusted by its maker.
            power = np.cumsum((voice**2).sum(axis=1))
            window = min(RATE // 2, samples - 1)
            loudest = np.sqrt(np.max(power[window:] - power[:-window]) / window)
            begin = int(note.start * RATE)
            end = min(begin + samples, len(sound))
            sound[begin:end] += voice[: end - begin] * note.weight * register(note.pitch) / loudest
    return filtered(sound, 48, "highpass", 2)


def ears(place: float) -> np.ndarray:
    return np.array([np.cos(place * np.pi / 2), np.sin(place * np.pi / 2)])


def register(pitch: int) -> float:
    """High strings are thin, and the ear hears them well: they play softer."""
    return 2 ** (-max(pitch - 57, 0) / 22)
