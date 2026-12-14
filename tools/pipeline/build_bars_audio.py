"""Every sound of Red Balloon: two lines of Bach on wooden bars, in a small room, and the pen that draws.

    python build_bars_audio.py [title painting finale ambience chimes pen]

No recordings are used. The notes of the two-part Inventions (about 1720 to 1723) were typed by Allen Garvin from the edition of
the Bach-Gesellschaft, and given to the public domain on https://www.mutopiaproject.org (BWV 773, 776, 779, 782 and 785).
The instrument, the phrasing and the room are computed here.
"""

import struct
import sys
import urllib.request
from dataclasses import dataclass
from functools import lru_cache

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import fftconvolve

from build_audio import MUSIC_LOUDNESS, OUTPUT, RATE, SOURCE, USER_AGENT, encode, fade_edges, filtered, seconds, smooth_noise, write_wave
from check_audio import loudness

SEED = 1922
PAGES = "https://www.mutopiaproject.org/ftp/BachJS/BWV{work}/bach-invention-{number:02d}/bach-invention-{number:02d}.mid"
WORKS = {2: 773, 5: 776, 8: 779, 11: 782, 14: 785}
# Two lines of equal rights are busier than one tune with its chords, so this music is a little quieter than the others.
LOUDNESS = MUSIC_LOUDNESS - 2
CHIME_LOUDNESS = -15
BITRATE = "56k"
# The speaker of a phone plays nothing under about 500 Hz: the low bars must be heard by their overtones.
DEEP_TONE, DEEP_CUT = (110.0, 230.0), -7.0
SPEAKER_BAND, SPEAKER_LIFT = (560, 2600), 2.1
TUNING = 440.0


@dataclass
class Note:
    # In quarter notes.
    start: float
    length: float
    pitch: int
    voice: int


def read_midi(number: int) -> list[Note]:
    """The notes of both hands. Only what these files contain is understood."""
    path = SOURCE / f"bach-invention-{number:02d}.mid"
    if not path.exists():
        request = urllib.request.Request(PAGES.format(work=WORKS[number], number=number), headers={"User-Agent": USER_AGENT})
        path.write_bytes(urllib.request.urlopen(request).read())
    data = path.read_bytes()
    division = struct.unpack(">H", data[12:14])[0]
    position, hands = 14, []
    while position < len(data):
        length = struct.unpack(">I", data[position + 4 : position + 8])[0]
        hands.append(read_track(data[position + 8 : position + 8 + length], division))
        position += 8 + length
    voices = [hand for hand in hands if hand]
    notes = [Note(start, duration, pitch, voice) for voice, hand in enumerate(voices) for start, duration, pitch in hand]
    return sorted(notes, key=lambda note: (note.start, note.voice))


def read_track(track: bytes, division: int) -> list[tuple[float, float, int]]:
    position = moment = status = 0
    sounding: dict[int, int] = {}
    notes = []

    def number() -> int:
        nonlocal position
        value = 0
        while True:
            byte = track[position]
            position += 1
            value = value << 7 | byte & 0x7F
            if byte < 0x80:
                return value

    while position < len(track):
        moment += number()
        if track[position] >= 0x80:
            status = track[position]
            position += 1
        if status == 0xFF:
            position += 1
            length = number()
            position += length
        elif status in (0xF0, 0xF7):
            length = number()
            position += length
        elif status >> 4 in (0xC, 0xD):
            position += 1
        else:
            first, second = track[position], track[position + 1]
            position += 2
            if status >> 4 == 9 and second > 0:
                sounding[first] = moment
            elif status >> 4 in (8, 9) and first in sounding:
                start = sounding.pop(first)
                notes.append((start / division, (moment - start) / division, first))
    return notes


# ---------------------------------------------------------------- the instrument


def tone_of(pitch: int) -> float:
    return TUNING * 2 ** ((pitch - 69) / 12)


@lru_cache(maxsize=None)
def bar_nature(pitch: int) -> dict:
    """Every bar was tuned by hand: its overtones are never exactly at 4 and 10, and no two ring for the same time."""
    random = np.random.default_rng(SEED * 1000 + pitch)
    # Half-life of the fundamental: long under the stave, short above it.
    ring = 0.34 * 2 ** ((60 - pitch) / 13) * random.uniform(0.88, 1.12)
    return {
        "cents": random.normal(0, 1.6),
        "ring": ring,
        "ratios": (3.98 + random.normal(0, 0.025), 9.75 + random.normal(0, 0.14), 2.72 + random.normal(0, 0.06)),
        "rings": (ring * random.uniform(0.17, 0.23), 0.016 * random.uniform(0.8, 1.2), 0.035),
        "warble": random.uniform(0.35, 0.8),
        "level": 10 ** (random.normal(0, 0.7) / 20),
    }


def strike(pitch: int, force: float, softness: float, random: np.random.Generator) -> np.ndarray:
    """One bar over its tube. `force` from 0 to 1: a stronger stroke is also a brighter one."""
    nature = bar_nature(pitch)
    tone = tone_of(pitch) * 2 ** (nature["cents"] / 1200)
    time = seconds(min(nature["ring"] * 9 + 0.1, 5.0))
    bright = force**1.5 * (1.25 - softness)
    # The mallet never falls twice on the same place, and that changes the overtones more than the tone.
    place = random.normal(0, 1)
    ring = nature["ring"] * random.uniform(0.9, 1.08)
    fast, slow = np.exp(-time * 0.693 / ring), np.exp(-time * 0.693 / (ring * 2.1))
    # The tube answers a few milliseconds after the bar, then both exchange their sound: a tone that is alive.
    tube = 1 - np.exp(-time / (0.9 / tone + 0.002))
    # 0 for the highest bars, 1 from C3 down.
    depth = float(np.clip((76 - pitch) / 28, 0, 1))
    deep = 10 ** (DEEP_CUT * np.clip((DEEP_TONE[1] - tone) / (DEEP_TONE[1] - DEEP_TONE[0]), 0, 1) / 20)
    sound = deep * np.sin(2 * np.pi * tone * time) * (0.72 * fast + 0.28 * slow * tube)
    sound += deep * 0.16 * tube * slow * np.sin(2 * np.pi * (tone + nature["warble"]) * time + random.uniform(0.2, 1.8))
    levels = ((0.38 * bright * (1 + 0.28 * place) + 0.03) * (1 + 3.2 * depth) + 0.22 * depth, 0.26 * bright**1.3 * (1 - 0.35 * place), 0.035 * abs(place) * bright)
    for ratio, ring, level in zip(nature["ratios"], (nature["rings"][0] * (1 + 0.7 * depth), *nature["rings"][1:]), levels):
        if tone * ratio < 11000:
            sound += max(level, 0) * np.sin(2 * np.pi * tone * ratio * time + random.uniform(0, 0.6)) * np.exp(-time * 0.693 / ring)
    # Felt and yarn: the touch itself, darker for soft mallets, and the wood under it.
    touch_time = time[: int(0.06 * RATE)]
    touch = filtered(random.normal(size=len(touch_time)), (160, 700 + 2400 * bright), "bandpass", 1) * np.exp(-touch_time / (0.007 + 0.004 * softness))
    sound[: len(touch)] += touch * (0.16 + 0.22 * force) * random.uniform(0.7, 1.2)
    contact = 0.0012 + 0.0028 * softness * (1.2 - force) + 0.0006 * max(60 - pitch, 0) / 12
    rise = np.sin(np.pi / 2 * np.clip(time / contact, 0, 1)) ** 2
    # High bars are thinner to the ear: they are not louder than the low ones.
    return fade_edges(sound * rise, 0.0003, 0.05) * force * nature["level"] * 2 ** ((62 - pitch) / 60)


# ---------------------------------------------------------------- the player


@dataclass
class Reading:
    """How a piece is played."""

    number: int
    # Quarter notes per minute.
    tempo: float
    beats_per_bar: float
    # Bars between two breaths.
    phrase: int
    first_bar: int = 0
    last_bar: int | None = None
    # Bars during which the second voice waits, for the title.
    alone: int = 0
    slowing: float = 0.20


def tempo_map(reading: Reading, length: float, random: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    """Beats, and the moment of each one in seconds. The pulse goes forward in the middle of a phrase, and settles at its end."""
    step = 1 / 16
    beats = np.arange(0, length + 4, step)
    phrase = reading.phrase * reading.beats_per_bar
    share = (beats % phrase) / phrase
    pulse = 1 + 0.028 * np.sin(np.pi * share) - 0.065 * np.clip((share - 0.86) / 0.14, 0, 1) ** 1.6 - 0.02 * np.clip((0.06 - share) / 0.06, 0, 1)
    # Nobody keeps a metronome: a slow drift, larger than what one notices.
    drift = gaussian_filter1d(random.normal(size=len(beats)), 2.2 / step) + 0.5 * gaussian_filter1d(random.normal(size=len(beats)), 0.6 / step)
    pulse *= 1 + 0.019 * drift / drift.std()
    pulse *= 1 - reading.slowing * np.clip((beats - (length - 1.5 * reading.beats_per_bar)) / (1.5 * reading.beats_per_bar), 0, 1) ** 1.5
    moments = np.concatenate([[0], np.cumsum(step * 60 / (reading.tempo * pulse[:-1]))])
    return beats, moments


def perform(reading: Reading, seed: int) -> tuple[list[tuple[float, int, float, int]], float]:
    """The strokes: moment, pitch, force, voice. And the length in seconds."""
    random = np.random.default_rng(seed)
    notes = read_midi(reading.number)
    first = reading.first_bar * reading.beats_per_bar
    last = reading.last_bar * reading.beats_per_bar if reading.last_bar else max(note.start + note.length for note in notes)
    notes = [note for note in notes if first <= note.start < last]
    beats, moments = tempo_map(reading, last - first, random)
    strokes = []
    for voice in (0, 1):
        own = [note for note in notes if note.voice == voice and (voice == 0 or note.start >= first + reading.alone * reading.beats_per_bar)]
        if not own:
            continue
        pitches = np.array([note.pitch for note in own], float)
        starts = np.array([note.start for note in own])
        # The shape of the line: what is above its neighborhood is played a little stronger, and what goes up grows.
        around = np.array([pitches[np.abs(starts - start) <= 2.5].mean() for start in starts])
        rising = np.concatenate([[0], np.clip(np.diff(pitches), -7, 7)])
        pause = np.concatenate([[4], starts[1:] - starts[:-1] - np.array([note.length for note in own])[:-1]])
        phrase = reading.phrase * reading.beats_per_bar
        arch = np.sin(np.pi * ((starts - first) % phrase) / phrase)
        in_bar = starts % reading.beats_per_bar
        accent = np.where(in_bar < 0.01, 0.075, np.where(np.abs(in_bar % 1) < 0.01, 0.04, np.where(np.abs(in_bar % 0.5) < 0.01, 0.0, -0.045)))
        wander = gaussian_filter1d(random.normal(size=len(own)), 3)
        wander /= max(wander.std(), 1e-6)
        force = 0.50 + 0.016 * (pitches - around) + 0.011 * rising + 0.15 * arch + 1.5 * accent + 0.06 * wander + random.normal(0, 0.045, len(own))
        # A voice that comes back after a silence announces itself: the ear must know who leads.
        force += 0.13 * (pause > 0.4)
        # Each hand has its own small delays, which follow each other, as in a body. Weak notes come a hair late.
        sway = gaussian_filter1d(random.normal(size=len(own)), 2)
        delay = 0.006 * sway / max(sway.std(), 1e-6) + random.normal(0, 0.0042, len(own)) + 0.004 * voice - 0.02 * (force - 0.55)
        # Fast notes lean on the first of each pair, very little.
        uneven = np.where(np.isclose(starts % 0.5, 0.25), 0.012, 0.0)
        for index, note in enumerate(own):
            moment = np.interp(note.start - first + uneven[index], beats, moments) + delay[index]
            strokes.append((max(moment, 0) + 0.02, note.pitch, float(np.clip(force[index], 0.22, 0.98)) * (0.86 if voice else 1.0), voice))
    return sorted(strokes), float(np.interp(last - first, beats, moments))


class Bars:
    """The whole instrument: its bars, and all the tubes that answer even when nobody plays them."""

    def __init__(self, length: float, seed: int) -> None:
        self.hands = np.zeros((2, int((length + 6) * RATE)))
        self.random = np.random.default_rng(seed)
        self.ringing: dict[int, tuple[int, int, int]] = {}

    def play(self, moment: float, pitch: int, force: float, voice: int) -> None:
        sound = strike(pitch, force, 0.82 if voice else 0.6, self.random)
        start = int(moment * RATE)
        # A mallet that falls on a bar still ringing stops a part of what it was saying.
        if pitch in self.ringing:
            hand, _, end = self.ringing[pitch]
            stop = min(end, self.hands.shape[1])
            if stop > start:
                previous = self.tails[pitch]
                rest = previous[start - self.ringing[pitch][1] :]
                fall = 0.7 * (1 - np.exp(-seconds(len(rest) / RATE + 0.001)[: len(rest)] / 0.004))
                self.hands[hand, start : start + len(rest)] -= rest * fall
        end = min(start + len(sound), self.hands.shape[1])
        self.hands[voice, start:end] += sound[: end - start]
        self.ringing[pitch] = (voice, start, end)
        self.tails = getattr(self, "tails", {})
        self.tails[pitch] = sound[: end - start]

    def render(self, width: float = 0.2) -> np.ndarray:
        """Two lines on the sheet: the upper voice a little to the left, the lower one a little to the right."""
        dry = np.stack([self.hands[0] * (0.5 + width) + self.hands[1] * (0.5 - width), self.hands[0] * (0.5 - width) + self.hands[1] * (0.5 + width)], axis=1)
        answer = resonance()
        both = self.hands.sum(axis=0)
        for side in range(2):
            dry[:, side] += fftconvolve(both, answer[side])[: len(both)]
        return dry


@lru_cache(maxsize=1)
def resonance() -> np.ndarray:
    """What the other bars answer: each one only to its own tone and to its overtones, very softly."""
    time = seconds(1.8)
    random = np.random.default_rng(SEED + 4)
    answer = np.zeros((2, len(time)))
    for pitch in range(41, 85):
        tone, ring = tone_of(pitch) * 2 ** (bar_nature(pitch)["cents"] / 1200), bar_nature(pitch)["ring"] * 1.7
        for side in range(2):
            answer[side] += np.sin(2 * np.pi * tone * time + random.uniform(0, 6.28)) * np.exp(-time * 0.693 / ring) * (1 - np.exp(-time / 0.03))
    return answer * 0.00009


def room(signal: np.ndarray, amount: float = 0.36, length: float = 1.25) -> np.ndarray:
    """A studio with a wooden floor and canvases along the walls: warm, close, not a church."""
    time = seconds(length)
    result = []
    for side in range(2):
        random = np.random.default_rng(SEED + 10 + side)
        tail = sum(
            filtered(random.normal(size=len(time)), band, "bandpass", 1) * np.exp(-time * 6.9 / (length * share)) * level
            for band, share, level in (((110, 450), 1.0, 0.9), ((450, 1500), 0.85, 1.0), ((1500, 4000), 0.5, 0.6))
        )
        tail *= 1 - np.exp(-time / 0.012)
        for delay, level in zip(np.array([0.0053, 0.0091, 0.0137, 0.0204, 0.0268, 0.0351]) * (1 + 0.11 * side), (0.6, 0.45, 0.42, 0.3, 0.26, 0.18)):
            tail[int(delay * RATE)] += level * 7
        tail /= np.sqrt(np.sum(tail**2))
        wet = fftconvolve(0.7 * signal[:, side] + 0.3 * signal[:, 1 - side], tail)
        result.append(np.pad(signal[:, side], (0, len(wet) - len(signal))) + filtered(wet, 120, "highpass", 1) * amount)
    return filtered(np.stack(result, axis=1), 7000, "lowpass", 1)


def lifted(sound: np.ndarray) -> np.ndarray:
    """What a phone can play comes forward, and nothing above it: high tones are what tires the ear."""
    return filtered(sound, 90, "highpass", 1) + SPEAKER_LIFT * filtered(sound, SPEAKER_BAND, "bandpass", 1)


def save(sound: np.ndarray, name: str, wanted: float, bitrate: str) -> None:
    """`wanted`: loudness in LUFS. One gain for the whole file, so that the phrases keep their own loud and soft."""
    source = SOURCE / f"{name.replace('/', '-')}.wav"
    write_wave(source, sound, 0.8)
    encode(source, OUTPUT / f"{name}.mp3", f"volume={wanted - loudness(str(source)):.2f}dB,alimiter=limit=0.8:level=disabled", bitrate)


def play_all(readings: list[Reading], rest: float, seed: int) -> tuple[np.ndarray, list[list[tuple[float, int, float, int]]], float]:
    """The pieces one after the other, dry."""
    performances, moment = [], 0.0
    for index, reading in enumerate(readings):
        strokes, length = perform(reading, seed + index)
        performances.append([(start + moment, pitch, force, voice) for start, pitch, force, voice in strokes])
        moment += length + rest
    bars = Bars(moment, seed)
    for strokes in performances:
        for stroke in strokes:
            bars.play(*stroke)
    return bars.render(), performances, moment


def finish_music(sound: np.ndarray, length: float, name: str, wanted: float = LOUDNESS) -> None:
    sound = lifted(room(sound)[: int((length + 2) * RATE)])
    save(fade_edges(sound, 0.005, 1.5), name, wanted, BITRATE)


def build_title() -> None:
    """Invention 8, like somebody who reads it for the first time: the upper line alone, then the other one behind it."""
    sound, _, length = play_all([Reading(8, 58, 3, 4, last_bar=12, alone=4, slowing=0.24)], 2.5, 8)
    finish_music(sound, length, "music/bars-invention-8-walk")


# Each one is a new walk, slow enough to be forgotten while painting.
WALKS = [Reading(14, 43, 4, 2), Reading(11, 52, 4, 2), Reading(5, 60, 4, 4), Reading(2, 46, 4, 2)]


def build_painting() -> None:
    sound, _, length = play_all(WALKS, 3.0, 40)
    finish_music(sound, length, "music/bars-inventions")


def pipe(pitch: int, length: float, random: np.random.Generator) -> np.ndarray:
    """A small stopped organ pipe of wood: only odd harmonics, a breath at the start."""
    time = seconds(length + 0.12)
    tone = tone_of(pitch) * 2 ** (random.normal(0, 2) / 1200)
    breath = 1 + 0.02 * np.sin(2 * np.pi * 4.7 * time + random.uniform(0, 6))
    sound = sum(level * np.sin(2 * np.pi * tone * part * time + random.uniform(0, 1)) * (1 - np.exp(-time / (0.022 / part**0.5))) for part, level in ((1, 1.0), (3, 0.12), (5, 0.03)) if tone * part < 8000)
    sound = sound * breath + filtered(random.normal(size=len(time)), (tone * 1.5, min(tone * 4, 9000)), "bandpass", 1) * (0.09 * np.exp(-time / 0.02) + 0.006)
    return sound * np.clip(time / 0.012, 0, 1) * np.clip((length + 0.1 - time) / 0.07, 0, 1) ** 1.5


def build_finale() -> None:
    """The same piece at its real pace, with small wooden pipes an octave above: the balloon is free."""
    reading = Reading(8, 82, 3, 4, slowing=0.26)
    sound, performances, length = play_all([reading], 3.0, 80)
    random = np.random.default_rng(SEED + 8)
    for voice in (0, 1):
        strokes = [stroke for stroke in performances[0] if stroke[3] == voice]
        for stroke, following in zip(strokes, [*strokes[1:], (strokes[-1][0] + 1.6, 0, 0, 0)]):
            moment, pitch, force, _ = stroke
            held = min((following[0] - moment) * 0.86, 1.7)
            tone = pipe(pitch + 12, held, random) * (0.055 + 0.06 * force) * (0.7 if voice else 1)
            start = int(moment * RATE)
            end = min(start + len(tone), len(sound))
            sound[start:end] += tone[: end - start, None] * np.array([0.42, 0.58] if voice else [0.58, 0.42])
    finish_music(sound, length, "music/bars-invention-8", LOUDNESS + 1)


def build_ambience() -> None:
    """A room where somebody draws: hardly more than its own silence, and the paper that settles from time to time."""
    length = 40.0
    count = int(length * RATE)
    channels = []
    for side in range(2):
        random = np.random.default_rng(SEED + 30 + side)
        air = filtered(random.normal(size=count), (60, 320), "bandpass", 1) + 0.12 * filtered(random.normal(size=count), (320, 1300), "bandpass", 1)
        channels.append(air * (0.9 + 0.1 * smooth_noise(count, 0.03, 0.1, random)))
    sound = filtered(np.stack(channels, axis=1), 1400, "lowpass", 4)
    sound /= np.sqrt(np.mean(sound**2))
    random = np.random.default_rng(SEED + 33)
    for moment in (6.5, 15.8, 22.1, 31.4):
        time = seconds(0.5)
        grains = filtered(random.normal(size=len(time)) * (random.random(len(time)) < 0.02), (500, 2200), "bandpass", 1)
        settle = grains * np.sin(np.pi * time / time[-1]) ** 3
        start, place = int(moment * RATE), random.uniform(0.3, 0.7)
        sound[start : start + len(settle)] += (settle / np.abs(settle).max())[:, None] * 2.2 * np.array([1 - place, place])
    save(fade_edges(sound, 0.3, 0.3), "ambience/studio-paper", -44, "64k")


def scratch(length: float, random: np.random.Generator) -> np.ndarray:
    """A soft point that pulls on the threads of the gauze."""
    time = seconds(length)
    threads = filtered(random.normal(size=len(time)), (600, 2200), "bandpass", 1)
    # The point jumps from thread to thread, never evenly.
    jumps = np.clip(gaussian_filter1d(random.normal(size=len(time)), RATE * 0.004) * np.sqrt(RATE * 0.004) * 1.6 + 0.8, 0.12, 2)
    slow = np.clip(gaussian_filter1d(random.normal(size=len(time)), RATE * 0.05) * np.sqrt(RATE * 0.05) * 0.7 + 1, 0.4, 1.7)
    body = filtered(random.normal(size=len(time)), (180, 480), "bandpass", 1) * 0.35
    return filtered((threads * jumps + body) * slow, 2600, "lowpass", 3)


def build_pen() -> None:
    random = np.random.default_rng(SEED + 50)
    sound = fade_edges(scratch(1.6, random), 0.12, 0.16)
    save(np.stack([sound, sound], axis=1), "effects/red-balloon-pen", -30, "64k")


def build_chimes() -> None:
    def chime(strokes: list[tuple[float, int, float, int]], length: float, amount: float = 0.45) -> np.ndarray:
        bars = Bars(length, SEED + len(strokes))
        for stroke in strokes:
            bars.play(*stroke)
        return fade_edges(lifted(room(bars.render(0.12), amount, 1.5)[: int(length * RATE)]), 0.001, 0.6)

    random = np.random.default_rng(SEED + 60)
    # The four notes that open the second bar of the walk, then home.
    save(chime([(0.02, 65, 0.5, 0), (0.17, 69, 0.55, 0), (0.335, 72, 0.6, 0), (0.50, 77, 0.66, 0), (0.515, 53, 0.45, 1)], 2.6), "effects/bars-color-finished", CHIME_LOUDNESS, "96k")
    pen = np.pad(scratch(1.1, random) * np.sin(np.pi * np.clip(seconds(1.1) / 1.1, 0, 1)) ** 0.7, (0, int(2.6 * RATE)))
    # One low bar, and its two echoes that a phone can play.
    low = chime([(1.12, 53, 0.72, 1), (1.14, 41, 0.4, 1), (1.15, 65, 0.6, 0), (1.17, 72, 0.5, 0)], 3.6)
    start = np.zeros_like(low)
    start[: min(len(pen), len(low))] = pen[: len(low), None] / np.abs(pen).max() * np.abs(low).max() * 0.22
    save(fade_edges(low + start, 0.01, 0.6), "effects/bars-awakening", CHIME_LOUDNESS, "96k")
    steps = [(0.02, 65), (0.23, 69), (0.43, 65), (0.64, 72), (0.85, 65), (1.07, 77)]
    opening = [(moment + float(random.normal(0, 0.006)), pitch, 0.6 + 0.05 * index, 0) for index, (moment, pitch) in enumerate(steps)]
    ending = [(1.62, 41, 0.75, 1), (1.645, 53, 0.8, 1), (1.67, 60, 0.6, 0), (1.70, 65, 0.7, 0), (1.74, 69, 0.66, 0), (1.95, 77, 0.6, 0), (2.2, 81, 0.5, 0)]
    save(chime([*opening, *ending], 6.0), "effects/bars-painting-finished", CHIME_LOUDNESS + 1, "128k")


PARTS = {"title": build_title, "painting": build_painting, "finale": build_finale, "ambience": build_ambience, "chimes": build_chimes, "pen": build_pen}

if __name__ == "__main__":
    SOURCE.mkdir(exist_ok=True)
    for part in sys.argv[1:] or PARTS:
        PARTS[part]()
