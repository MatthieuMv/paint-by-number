"""Music and sounds of The Large Blue Horses: a string quartet from free recordings, then mountain air, a far bell and a plucked double bass from code.

    python build_marc_audio.py [title painting finale ambience chimes]
"""

import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np

from build_audio import OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, frequency, mix, periodic_noise, reverb, seconds, smooth_noise, strings, write_wave

TEMPORARY = SOURCE / "temporary-marc.wav"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# Same level as the other paintings.
MUSIC_LOUDNESS = -21
AMBIENCE_LOUDNESS = -33
# Two violins close to the ear get tiring after an hour: the light of the bow stays, the edge goes.
MUSIC_BRIGHTNESS = 3600
HIGHEST_PEAK = 0.84
# Same breath as the land, see breath.ts.
BREATH = 7.0

generator = np.random.default_rng(1911)


def read(name: str) -> np.ndarray:
    command = [FFMPEG, "-loglevel", "error", "-i", str(SOURCE / name), "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"]
    return np.frombuffer(subprocess.run(command, check=True, capture_output=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)


def loudness(path: Path) -> float:
    report = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], check=True, capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", report)[-1])


def evened(signal: np.ndarray, above: float, ratio: float, attack: float = 0.5, release: float = 4.0) -> np.ndarray:
    """Brings loud passages closer to the others, slowly, as a hand on a fader would. `above` is counted from the usual level, in decibels."""
    block = int(0.05 * RATE)
    count = int(np.ceil(len(signal) / block))
    padded = np.pad(signal, ((0, count * block - len(signal)), (0, 0)))
    level = 10 * np.log10(np.mean(padded.reshape(count, -1) ** 2, axis=1) + 1e-9)
    wanted = -np.maximum(level - np.median(level) - above, 0) * (1 - 1 / ratio)
    gain, current = np.zeros(count), 0.0
    for index, value in enumerate(wanted):
        current += (value - current) * (1 - np.exp(-0.05 / (attack if value < current else release)))
        gain[index] = current
    return signal * 10 ** (np.interp(np.arange(len(signal)), (np.arange(count) + 0.5) * block, gain) / 20)[:, None]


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
    # The earlier scene effects are kept for reference outside the release.
    destination = SOURCE / "retired" if name.startswith("effects/") else OUTPUT
    (destination / name).parent.mkdir(parents=True, exist_ok=True)
    encode(TEMPORARY, destination / f"{name}.mp3", "anull", bitrate)
    TEMPORARY.unlink()


def build_title() -> None:
    """The first minute of the Andante: the cello alone with its tune."""
    andante = read("borodin-andante.mp3")
    save(faded(evened(andante[: int(62.5 * RATE)], 4, 2), 0.5, 3), "music/borodin-andante-cello", MUSIC_LOUDNESS, "72k", MUSIC_BRIGHTNESS)


def build_painting() -> None:
    """The whole Notturno. It ends as softly as it begins."""
    notturno = read("borodin-notturno.mp3")
    save(faded(evened(notturno, 4, 2.5), 0.3, 1.5), "music/borodin-notturno", MUSIC_LOUDNESS, "64k", MUSIC_BRIGHTNESS)


def build_finale() -> None:
    """The last page of the Andante, after its silence."""
    andante = read("borodin-andante.mp3")
    save(faded(evened(andante[int((5 * 60 + 44) * RATE) :], 5, 2.5), 0.3, 3), "music/borodin-andante-end", MUSIC_LOUDNESS + 1, "64k", MUSIC_BRIGHTNESS + 700)


def far_bell(pitch: float) -> np.ndarray:
    """The bell of a chapel in another valley: the air has kept only its body."""
    time = seconds(5.0)
    partials = ((0.5, 0.6, 0.7), (1, 1, 0.9), (1.19, 0.4, 1.3), (1.5, 0.25, 1.6))
    tone = sum(level * np.sin(2 * np.pi * pitch * ratio * time + ratio) * np.exp(-time * fade) for ratio, level, fade in partials)
    return fade_edges(filtered(tone * np.clip(time / 0.05, 0, 1), 900, "lowpass"), 0.002, 1.5)


def build_ambience() -> None:
    """Mountain air that swells a little with the breath of the land, and one bell, twice. Its end meets its beginning."""
    duration = BREATH * 12
    time = seconds(duration)
    channels = []
    for channel in range(2):
        breath = 0.5 - 0.5 * np.cos(2 * np.pi * (time - channel * 0.3) / BREATH)
        low = filtered(periodic_noise(duration, 1.0), (45, 210), "bandpass")
        leaves = filtered(periodic_noise(duration, 0.7), (260, 700), "bandpass")
        slow = 1 + 0.3 * np.sin(2 * np.pi * time * 3 / duration + channel * 1.3)
        channels.append(low * (0.8 + 0.25 * breath) * slow + leaves * 0.09 * (0.4 + breath) * slow)
    air = np.stack(channels, axis=1)
    for moment, pitch, side, strength in ((19.0, 440, 0.35, 1.0), (21.6, 440, 0.35, 0.7), (61.5, 440, 0.6, 0.8)):
        sound = far_bell(pitch)[:, None] * np.array([1 - side, side]) * air.std() * strength * 0.9
        wet = reverb(sound, 3.5, 0.9, 900)
        start = int(moment * RATE)
        air[start : start + len(wet)] += wet[: len(air) - start]
    save(air, "ambience/mountain-air", AMBIENCE_LOUDNESS, "64k", 1500)


def plucked_bass(note: str, duration: float, strength: float = 1.0) -> np.ndarray:
    """A long gut string pulled by the side of a finger: dark, a little late, with the wood under it."""
    time = seconds(duration)
    pitch = frequency(note)
    tone = np.zeros(len(time))
    for index in range(1, 16):
        partial = pitch * index * np.sqrt(1 + 0.00012 * index**2)
        if partial > 2600:
            break
        level = np.sin(index * np.pi * 0.31) / index * np.exp(-index / 6)
        decay = 0.75 + 0.32 * index
        fall = 0.6 * np.exp(-time * decay * 2.4) + 0.4 * np.exp(-time * decay)
        # The string starts a hair too high, as it is pulled.
        bend = partial * (time + 0.004 * (1 - np.exp(-time * 18)) / 18 * 4)
        tone += level * fall * np.sin(2 * np.pi * bend + generator.uniform(0, 0.4))
    body = sum(filtered(tone, (low, high), "bandpass") * amount for low, high, amount in ((85, 130, 0.5), (190, 260, 0.4), (380, 520, 0.25)))
    knock = filtered(generator.normal(size=len(time)), (90, 420), "bandpass") * np.exp(-time * 55) * 0.1
    attack = 1 - np.exp(-time / 0.006)
    return fade_edges(filtered((tone + body) * attack + knock, 2200, "lowpass"), 0.002, duration * 0.35) * strength


def wooden_bar(note: str, duration: float, strength: float = 1.0) -> np.ndarray:
    """A bar of rosewood under a wool mallet: small speakers play it, and the bass under it."""
    time = seconds(duration)
    pitch = frequency(note)
    tone = sum(level * np.sin(2 * np.pi * pitch * ratio * time) * np.exp(-time * fall) for ratio, level, fall in ((1, 1, 3.2), (2, 0.16, 5), (3.93, 0.12, 14)))
    return fade_edges(tone * (1 - np.exp(-time / 0.005)), 0.002, duration * 0.3) * strength


def air(duration: float, low: float, high: float) -> np.ndarray:
    """In, then out, slower."""
    place = seconds(duration) / duration
    return smooth_noise(len(place), low, high, generator) * np.sin(np.pi * place**0.7) ** 2


def build_chimes() -> None:
    """The double bass gives the depth; wooden bars two octaves above carry the notes through the speaker of a phone."""
    bass = [(0, plucked_bass("A2", 3.0, 0.8)), (0.42, plucked_bass("E3", 2.8, 0.55)), (0.45, plucked_bass("C#4", 2.8, 0.4))]
    bars = [(0, wooden_bar("A4", 2.2, 0.9)), (0.42, wooden_bar("E5", 2.2, 0.75)), (0.45, wooden_bar("C#5", 2.2, 0.75))]
    save(reverb(mix(*bass, *bars), 1.8, 0.4, 3000), "effects/bass-color-finished", -17, "80k")
    time = seconds(1.8)
    skin = np.sin(2 * np.pi * np.cumsum(55 + 14 * np.exp(-time * 16)) / RATE) * np.exp(-time * 3.4) * np.clip(time / 0.02, 0, 1)
    # Small speakers have no 55 Hz: the octave above tells them where it is.
    skin = skin + 0.4 * np.sin(2 * np.pi * 110 * time) * np.exp(-time * 5) * np.clip(time / 0.02, 0, 1)
    save(reverb(mix((0, air(1.9, 320, 1100) * 0.4), (0.25, fade_edges(skin, 0.002, 0.6) * 0.4)), 1.4, 0.4, 1600), "effects/bass-breath", -25, "80k")
    notes = (("A2", "A4", 0.0), ("E3", "E5", 0.65), ("A3", "A5", 1.25), ("C#4", "C#6", 1.8), ("E4", "E6", 2.3))
    both = lambda signal: np.repeat(signal[:, None], 2, axis=1)  # noqa: E731
    rising = [(start, both(plucked_bass(note, 5.5 - start, 0.8 - 0.1 * index))) for index, (note, _, start) in enumerate(notes)]
    bars = [(start, both(wooden_bar(high, 2.6, 0.8 - 0.1 * index))) for index, (_, high, start) in enumerate(notes)]
    held = [(0.4, strings(frequency(note), 6.2, 2.3, 3.6, 2600) * level) for note, level in (("A2", 0.4), ("E3", 0.4), ("A3", 0.4), ("C#4", 0.36), ("E4", 0.3), ("A4", 0.22))]
    save(reverb(mix(*rising, *bars, *held), 2.6, 0.5, 3000), "effects/bass-painting-finished", -16, "96k")


BUILDERS = {"title": build_title, "painting": build_painting, "finale": build_finale, "ambience": build_ambience, "chimes": build_chimes}

if __name__ == "__main__":
    for wanted in sys.argv[1:] or BUILDERS:
        BUILDERS[wanted]()
