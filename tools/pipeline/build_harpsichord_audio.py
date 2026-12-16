"""Music and sounds of The Swing: a real harpsichord from a free recording, then its damped strings and the leaves of the garden from code.

    python build_harpsichord_audio.py [title painting finale ambience chimes]
"""

import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np

from build_audio import OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, frequency, mix, periodic_noise, reverb, seconds, smooth_noise, write_wave

RECORDING = "couperin-art-de-toucher.mp3"
TEMPORARY = SOURCE / "temporary-swing.wav"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# A harpsichord is heard more than it measures: quieter than the other paintings.
MUSIC_LOUDNESS = -23
AMBIENCE_LOUDNESS = -34
HIGHEST_PEAK = 0.84
# The quills of the harpsichord are sharp after an hour: a gentle slope above this, a little less of what the ear hears best.
MUSIC_BRIGHTNESS = 2900
HARSH = {"center": 2500, "width": 1.1, "cut": 2.5}
# What stays sharp in the music that is heard for an hour: a shelf above this, measured against the lute and the koto of the game.
QUILLS = {"above": 1800, "cut": 14}
# The player raised the bass of his recording by 11 dB: a little of that is taken back below this.
BOOM = {"below": 130, "cut": 3}
# The first pieces were recorded more quietly than the next ones. Each one moves this share of the way to the same level.
EVENNESS = 0.7
# Silences of the recording, in seconds: the pieces start and end there.
PIECES = [(0.15, 55.2), (55.7, 120.2), (120.3, 195.6), (196.9, 265.4), (266.0, 342.2)]
LAST_PRELUDE = (599.9, 743.4)
TENDER_PRELUDE = (746.5, 840.8)
# The instrument is tuned almost a half-tone lower than a modern piano (measured on the recording): the chimes use its own pitch.
INSTRUMENT_PITCH = 416.5 / 440
# The same clock as the garden, in `garden.ts`.
SWING_SECONDS = 8

generator = np.random.default_rng(1716)


def read(name: str) -> np.ndarray:
    command = [FFMPEG, "-loglevel", "error", "-i", str(SOURCE / name), "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"]
    return np.frombuffer(subprocess.run(command, check=True, capture_output=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


def loudness(path: Path) -> float:
    report = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], check=True, capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", report)[-1])


def passage(recording: np.ndarray, start: float, end: float) -> np.ndarray:
    piece = recording[int(start * RATE) : int(end * RATE)].copy()
    return fade_edges(piece, 0.15, 1.2)


def softened(signal: np.ndarray, quills: float = 0) -> np.ndarray:
    """Takes the edge off the quills, by `quills` more decibels if asked, and puts the instrument in the next room of the house."""
    band = filtered(signal, (HARSH["center"] / 2 ** (HARSH["width"] / 2), HARSH["center"] * 2 ** (HARSH["width"] / 2)), "bandpass", 1)
    quieter = signal - band * (1 - 10 ** (-HARSH["cut"] / 20))
    quieter -= filtered(quieter, BOOM["below"], "lowpass", 1) * (1 - 10 ** (-BOOM["cut"] / 20))
    low = filtered(quieter, MUSIC_BRIGHTNESS, "lowpass", 2)
    low -= filtered(low, QUILLS["above"], "highpass", 1) * (1 - 10 ** (-quills / 20))
    return reverb(low, 1.1, 0.16, 2600)


def save(signal: np.ndarray, name: str, level: float, bitrate: str) -> None:
    """Measures the loudness, then applies one single volume: the music keeps its own breath."""
    write_wave(TEMPORARY, signal, 0.8)
    change = level - loudness(TEMPORARY)
    peak = 0.8 * 10 ** (change / 20)
    if peak > HIGHEST_PEAK:
        print(f"{name}: {20 * np.log10(peak / HIGHEST_PEAK):.1f} dB quieter than asked, to keep its peaks")
    write_wave(TEMPORARY, signal, min(peak, HIGHEST_PEAK))
    # The earlier scene effects are kept for reference outside the release.
    destination = SOURCE / "retired" if name.startswith("effects/") else OUTPUT
    (destination / name).parent.mkdir(parents=True, exist_ok=True)
    encode(TEMPORARY, destination / f"{name}.mp3", "anull", bitrate)
    TEMPORARY.unlink()


def build_title() -> None:
    recording = read(RECORDING)
    save(softened(passage(recording, *TENDER_PRELUDE)), "music/couperin-tender-prelude", MUSIC_LOUDNESS, "80k")


def build_painting() -> None:
    """The first pieces of the recording, one after the other, with the silences that the player left between them."""
    recording = read(RECORDING)
    pieces = [passage(recording, *piece) for piece in PIECES]
    levels = [10 * np.log10(np.mean(piece**2)) for piece in pieces]
    print("levels of the pieces:", np.round(levels, 1))
    pieces = [piece * 10 ** ((max(levels) - level) * EVENNESS / 20) for piece, level in zip(pieces, levels)]
    breath = np.zeros((int(1.2 * RATE), 2))
    joined = np.concatenate([part for piece in pieces for part in (piece, breath)][:-1])
    # The loop starts again during its last seconds: they are silent.
    save(np.concatenate([softened(joined, QUILLS["cut"]), np.zeros((int(2 * RATE), 2))]), "music/couperin-preludes", MUSIC_LOUDNESS, "72k")


def build_finale() -> None:
    recording = read(RECORDING)
    save(softened(passage(recording, *LAST_PRELUDE), QUILLS["cut"]), "music/couperin-last-prelude", MUSIC_LOUDNESS + 2, "80k")


def build_ambience() -> None:
    """Leaves that swing with the garden: strongest when it passes the middle, twice in each swing. The end repeats the beginning."""
    duration = SWING_SECONDS * 9
    time = seconds(duration)
    channels = []
    for channel in range(2):
        turn = 2 * np.pi * time / duration
        passing = np.abs(np.cos(2 * np.pi * time / SWING_SECONDS - channel * 0.25)) ** 1.6
        chance = 0.72 + 0.2 * np.sin(turn * 2 + 1 + channel * 0.4) + 0.14 * np.sin(turn * 5 + channel)
        leaves = filtered(periodic_noise(duration, 0.85), (500, 1800), "bandpass")
        depth = filtered(periodic_noise(duration, 1.1), (120, 460), "bandpass")
        channels.append((leaves * (0.2 + 0.8 * passing) + depth * (0.35 + 0.3 * passing) * 0.7) * chance)
    garden = np.stack(channels, axis=1)
    overlap = int(4 * RATE)
    save(np.concatenate([garden, garden[:overlap]]), "ambience/swinging-leaves", AMBIENCE_LOUDNESS, "80k")


def damped_string(note: str, strength: float = 1.0, ring: float = 0.4) -> np.ndarray:
    """A harpsichord string plucked by a quill, with the buff stop: a piece of leather touches it, and its high harmonics die at once."""
    pitch = frequency(note) * INSTRUMENT_PITCH
    time = seconds(ring * 4)
    tone = np.zeros(len(time))
    for number in range(1, int(min(24, 5200 / pitch)) + 1):
        # Plucked at one seventh of its length. Short strings are a little stiff.
        level = np.sin(number * np.pi / 7) / number**0.9
        stretched = pitch * number * np.sqrt(1 + 0.00006 * number**2)
        half_life = ring * 0.42 / (1 + 0.22 * (number - 1))
        tone += level * np.sin(2 * np.pi * stretched * time + generator.uniform(-0.3, 0.3)) * 0.5 ** (time / half_life)
    quill = filtered(generator.normal(size=len(time)), (900, 2800), "bandpass") * np.exp(-time * 210) * 0.22
    wood = np.sin(2 * np.pi * 182 * time) * np.exp(-time * 55) * 0.16
    sound = filtered((tone + quill + wood) * np.clip(time / 0.0025, 0, 1), 2600, "lowpass", 2)
    return fade_edges(sound, 0.0005, ring) * strength


def rustle(duration: float, low: float, high: float, moment: float = 0.35) -> np.ndarray:
    """Leaves turned aside by a hand: a swell made of many small touches."""
    place = seconds(duration) / duration
    air = smooth_noise(len(place), low, high, generator)
    touches = np.zeros(len(place))
    for start in np.clip(generator.normal(moment, 0.17, 26), 0.02, 0.9):
        touches += np.exp(-np.clip((place - start) * duration / 0.07, 0, 60)) * (place >= start) * np.clip((place - start) * duration / 0.012, 0, 1) * generator.uniform(0.3, 1)
    swell = np.exp(-(((place - moment) / 0.28) ** 2))
    return fade_edges(air * (0.35 * swell + 0.5 * touches * swell), 0.03, duration * 0.3)


def walked(sound: np.ndarray, start: float, end: float) -> np.ndarray:
    """Goes from one ear to the other."""
    side = np.linspace(start, end, len(sound)) * np.pi / 2
    return np.stack([sound * np.cos(side), sound * np.sin(side)], axis=1)


def both(sound: np.ndarray) -> np.ndarray:
    return np.repeat(sound[:, None], 2, axis=1)


def build_chimes() -> None:
    # The pieces are in D minor, C, D minor, G minor and F: a bare fifth on D fits them all.
    chord = [(index * 0.075, both(damped_string(note, 0.8 + 0.07 * index, 0.5))) for index, note in enumerate(("D3", "A3", "D4", "A4", "D5"))]
    color = mix(*chord, (0.1, walked(rustle(1.3, 420, 1500), 0.35, 0.65) * 0.07))
    save(reverb(color, 1.3, 0.35, 2600), "effects/harpsichord-color-finished", -18, "80k")
    save(reverb(walked(rustle(1.9, 380, 1500), 0.15, 0.85), 0.9, 0.25, 2200), "effects/leaves-part", -24, "80k")

    # In B flat, the key of the last prelude: up and down, then small round bells.
    up = ("A#2", "F3", "A#3", "D4", "F4", "A#4", "D5", "F5", "A#5")
    notes = [(index * 0.13, both(damped_string(note, 0.75 + 0.03 * index, 0.95))) for index, note in enumerate(up)]
    notes += [(1.35 + index * 0.15, both(damped_string(note, 0.7, 0.95))) for index, note in enumerate(("F5", "D5", "A#4", "F4", "D4", "A#3"))]
    notes += [(2.45, both(damped_string(note, 0.8, 1.3))) for note in ("A#2", "F3")] + [(2.45 + 0.07 * index, both(damped_string(note, 0.8, 1.3))) for index, note in enumerate(("A#3", "F4", "A#4", "D5"))]
    bells = []
    for index, note in enumerate(("F5", "A#5", "D6", "F6")):
        time = seconds(2.4)
        pitch = frequency(note) * INSTRUMENT_PITCH
        tone = np.sin(2 * np.pi * pitch * time) * np.exp(-time * 3.2) + 0.2 * np.sin(2 * np.pi * pitch * 2.76 * time) * np.exp(-time * 11)
        bells.append((2.75 + index * 0.21, walked(fade_edges(tone * np.clip(time / 0.006, 0, 1), 0.001, 0.6) * 0.15, 0.3 + index * 0.13, 0.35 + index * 0.13)))
    finale = filtered(reverb(mix(*notes, *bells, (0, walked(rustle(3.2, 380, 1500), 0.1, 0.9) * 0.06)), 1.8, 0.45, 2600), 3000, "lowpass")
    save(finale, "effects/harpsichord-painting-finished", -16, "96k")


BUILDERS = {"title": build_title, "painting": build_painting, "finale": build_finale, "ambience": build_ambience, "chimes": build_chimes}

if __name__ == "__main__":
    for wanted in sys.argv[1:] or BUILDERS:
        BUILDERS[wanted]()
