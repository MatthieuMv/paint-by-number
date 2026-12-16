"""Music and sounds of The Fighting Temeraire: an orchestra from free recordings, then a tide, a steam breath and one muffled bell from code.

    python build_turner_audio.py [title painting finale ambience chimes]
"""

import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np

from build_audio import OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, frequency, mix, periodic_noise, reverb, seconds, smooth_noise, strings, write_wave

TEMPORARY = SOURCE / "temporary-turner.wav"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# Same level as the other paintings.
MUSIC_LOUDNESS = -21
AMBIENCE_LOUDNESS = -32
# The hall of the recording hisses above this, and high violins get tiring after an hour.
MUSIC_BRIGHTNESS = 7000
HIGHEST_PEAK = 0.84

generator = np.random.default_rng(1838)


def read(name: str) -> np.ndarray:
    command = [FFMPEG, "-loglevel", "error", "-i", str(SOURCE / name), "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"]
    return np.frombuffer(subprocess.run(command, check=True, capture_output=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


def loudness(path: Path) -> float:
    report = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], check=True, capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", report)[-1])


def passage(recording: np.ndarray, start: float, end: float) -> np.ndarray:
    return recording[int(start * RATE) : int(end * RATE)].copy()


def joined(parts: list[np.ndarray], overlap: float) -> np.ndarray:
    """One part dissolves into the next. Both have the same power together, so the music does not sink in between."""
    count = int(overlap * RATE)
    share = np.linspace(0, np.pi / 2, count)[:, None]
    result = parts[0]
    for part in parts[1:]:
        middle = result[-count:] * np.cos(share) + part[:count] * np.sin(share)
        result = np.concatenate([result[:-count], middle, part[count:]])
    return result


def evened(signal: np.ndarray, above: float, ratio: float, attack: float = 0.4, release: float = 3.0) -> np.ndarray:
    """Brings loud passages closer to the others, slowly, as a hand on a fader would. `above` is counted from the usual level, in decibels."""
    block = int(0.05 * RATE)
    count = int(np.ceil(len(signal) / block))
    padded = np.pad(signal, ((0, count * block - len(signal)), (0, 0)))
    level = 10 * np.log10(np.mean(padded.reshape(count, -1) ** 2, axis=1) + 1e-9)
    threshold = np.median(level) + above
    wanted = -np.maximum(level - threshold, 0) * (1 - 1 / ratio)
    gain, current = np.zeros(count), 0.0
    for index, value in enumerate(wanted):
        time = attack if value < current else release
        current += (value - current) * (1 - np.exp(-0.05 / time))
        gain[index] = current
    smooth = np.interp(np.arange(len(signal)), (np.arange(count) + 0.5) * block, gain)
    return signal * 10 ** (smooth / 20)[:, None]


def faded(signal: np.ndarray, start: float, end: float) -> np.ndarray:
    result = signal.copy()
    first, last = int(start * RATE), int(end * RATE)
    result[:first] *= np.sin(np.linspace(0, np.pi / 2, first))[:, None] ** 2
    result[-last:] *= np.cos(np.linspace(0, np.pi / 2, last))[:, None] ** 2
    return result


def save(signal: np.ndarray, name: str, level: float, bitrate: str, brightness: float | None = None) -> None:
    """Measures the loudness, then applies one single volume: the music keeps its own breath."""
    if brightness:
        signal = filtered(signal, brightness, "lowpass", 3)
    write_wave(TEMPORARY, signal, 0.8)
    change = level - loudness(TEMPORARY)
    peak = 0.8 * 10 ** (change / 20)
    if peak > HIGHEST_PEAK:
        print(f"{name}: {20 * np.log10(peak / HIGHEST_PEAK):.1f} dB quieter than asked, to keep its peaks")
    write_wave(TEMPORARY, signal, min(peak, HIGHEST_PEAK))
    # The reviewed scene keeps the eight bells for the finale.
    destination = SOURCE / "retired" if name in {"effects/bell-color-finished", "effects/bell-steam"} else OUTPUT
    (destination / name).parent.mkdir(parents=True, exist_ok=True)
    encode(TEMPORARY, destination / f"{name}.mp3", "anull", bitrate)
    TEMPORARY.unlink()


def build_title() -> None:
    """The Hebrides, the two clarinets over still strings."""
    overture = read("mendelssohn-hebrides.ogg")
    save(faded(evened(passage(overture, 7 * 60 + 36, 9 * 60 + 20), 4, 2.5), 2, 2.5), "music/hebrides-clarinets", MUSIC_LOUDNESS, "80k", MUSIC_BRIGHTNESS)


def build_painting() -> None:
    """The song of the Adagio without its three marches. Each join is on a chord of A major, when the tune comes home."""
    adagio = read("mendelssohn-scottish-3.mp3")
    parts = [passage(adagio, 0, 2 * 60 + 3.6), passage(adagio, 4 * 60 + 41, 6 * 60 + 4.4), passage(adagio, 7 * 60 + 11.5, 9 * 60 + 26.6)]
    save(faded(evened(joined(parts, 3), 4, 3), 0.4, 1.2), "music/scottish-adagio", MUSIC_LOUDNESS, "72k", MUSIC_BRIGHTNESS)


def build_finale() -> None:
    """The opening of The Hebrides: the sea, and a ship that leaves."""
    overture = read("mendelssohn-hebrides.ogg")
    save(faded(evened(passage(overture, 0, 76), 6, 2.5), 0.2, 6), "music/hebrides-opening", MUSIC_LOUDNESS + 1, "80k", MUSIC_BRIGHTNESS + 1000)


def drop(pitch: float) -> np.ndarray:
    """A drop that falls from the spar into the river, between the piles."""
    time = seconds(0.35)
    slide = pitch * (0.82 + 0.5 * np.exp(-time * 34))
    return np.sin(2 * np.pi * np.cumsum(slide) / RATE) * np.exp(-time * 24) * np.clip(time / 0.006, 0, 1)


def build_ambience() -> None:
    """The tide against wood: slow swells that are never equal, and a few rare drops. Its end meets its beginning."""
    duration = 72.0
    time = seconds(duration)
    swells = []
    place = 0.0
    while place < duration - 5:
        length = generator.uniform(5, 11)
        swells.append((place + length / 2, length, generator.uniform(0.45, 1)))
        place += length * generator.uniform(0.72, 0.95)
    channels = []
    for channel in range(2):
        envelope = np.full(len(time), 0.22)
        for center, length, strength in swells:
            away = (time - center - channel * 0.28 + duration / 2) % duration - duration / 2
            # Comes in slowly, and goes away more slowly still.
            width = np.where(away < 0, length * 0.2, length * 0.32)
            envelope += strength * np.exp(-((away / width) ** 2))
        water = filtered(periodic_noise(duration, 0.9), (70, 480), "bandpass")
        lapping = filtered(periodic_noise(duration, 0.6), (240, 900), "bandpass")
        channels.append(water * envelope + lapping * envelope**2 * 0.16 * (1 + 0.5 * np.sin(2 * np.pi * time * 47 / duration + channel)))
    tide = np.stack(channels, axis=1)
    for moment, pitch, side in ((7.3, 420, 0.3), (24.9, 340, 0.7), (41.2, 510, 0.45), (63.8, 380, 0.6)):
        sound = drop(pitch)[:, None] * np.array([1 - side, side]) * tide.std() * 2.6
        wet = reverb(sound, 1.2, 0.5, 1200)
        start = int(moment * RATE)
        tide[start : start + len(wet)] += wet[: len(tide) - start]
    save(tide, "ambience/tide", AMBIENCE_LOUDNESS, "72k", 1600)


def fog_bell(note: str, duration: float, strength: float = 1.0) -> np.ndarray:
    """A bronze ship's bell heard through fog: all its partials, and almost no shine. High enough for the small speaker of a phone, which plays little under 400 Hz."""
    time = seconds(duration)
    pitch = frequency(note)
    partials = ((0.5, 0.26, 1.1), (1, 1, 1.6), (1.2, 0.46, 2.2), (1.5, 0.42, 2.8), (2, 0.56, 3.2), (2.67, 0.16, 5.5), (3.01, 0.12, 7))
    tone = sum(level * np.sin(2 * np.pi * pitch * ratio * time + generator.uniform(0, 6)) * (1 + 0.14 * np.sin(2 * np.pi * (0.7 + ratio * 0.4) * time)) * np.exp(-time * fade) for ratio, level, fade in partials)
    strike = filtered(generator.normal(size=len(time)), (300, 1400), "bandpass") * np.exp(-time * 60) * 0.5
    sound = (tone + strike) * np.clip(time / 0.004, 0, 1)
    return fade_edges(filtered(sound, 1800, "lowpass"), 0.002, duration * 0.3) * strength


def steam(duration: float, low: float, high: float) -> np.ndarray:
    """One breath: the valve opens gently, then closes."""
    place = seconds(duration) / duration
    return smooth_noise(len(place), low, high, generator) * np.sin(np.pi * place**0.6) ** 2


def build_chimes() -> None:
    color = mix((0, fog_bell("A4", 3.2)), (0.55, fog_bell("E5", 3.0, 0.8)), (0, steam(1.9, 300, 900) * 0.05))
    save(reverb(color, 2.2, 0.6, 1800), "effects/bell-color-finished", -17.5, "80k")
    save(reverb(steam(1.6, 260, 900) * 0.3, 1.4, 0.5, 1500), "effects/bell-steam", -23, "80k")
    strokes = []
    for pair in range(4):
        start = pair * 1.62
        strokes += [(start, np.repeat(fog_bell("A4", 4.2, 0.9)[:, None], 2, axis=1)), (start + 0.5, np.repeat(fog_bell("A4", 4.2, 0.74)[:, None], 2, axis=1))]
    chord = [(3.7, strings(frequency(note), 4.0, 2.4, 2.6, 2400) * level) for note, level in (("A2", 0.5), ("E3", 0.36), ("A3", 0.3), ("C#4", 0.3), ("E4", 0.22), ("A4", 0.14))]
    save(reverb(mix(*strokes, *chord), 2.8, 0.7, 2000), "effects/bell-eight", -15.5, "96k")


BUILDERS = {"title": build_title, "painting": build_painting, "finale": build_finale, "ambience": build_ambience, "chimes": build_chimes}

if __name__ == "__main__":
    for wanted in sys.argv[1:] or BUILDERS:
        BUILDERS[wanted]()
