"""Build every sound of the game: effects and ambience from code, music from free recordings and a score."""

import subprocess
import urllib.request
import wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

PIPELINE_FOLDER = Path(__file__).parent
SOURCE = PIPELINE_FOLDER / "source"
OUTPUT = PIPELINE_FOLDER.parent.parent / "public" / "audio"
USER_AGENT = "paint-by-number-build/1.0"
RATE = 44_100
MUSIC_LOUDNESS = -21
BRUSH_COUNT = 10
BRUSH_SEED = 1853
BRUSH_LEVEL = 0.06
BRUSH_BRIGHTEST = 2400

RECORDINGS = {
    "gymnopedie-1": "https://upload.wikimedia.org/wikipedia/commons/9/90/Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg",
    "gymnopedie-3": "https://upload.wikimedia.org/wikipedia/commons/c/ce/Gymnop%C3%A9die_no.3.ogg",
}

generator = np.random.default_rng(1888)


def seconds(duration: float) -> np.ndarray:
    return np.arange(int(duration * RATE)) / RATE


def frequency(note: str) -> float:
    names = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
    return 440 * 2 ** ((names[note[:-1]] + 12 * (int(note[-1]) + 1) - 69) / 12)


def filtered(signal: np.ndarray, cutoff: float | tuple[float, float], kind: str, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, cutoff, kind, fs=RATE, output="sos"), signal, axis=0)


def fade_edges(signal: np.ndarray, start: float = 0.002, end: float = 0.02) -> np.ndarray:
    result = signal.copy()
    start_count, end_count = int(start * RATE), int(end * RATE)
    shape = (-1,) + (1,) * (signal.ndim - 1)
    result[:start_count] *= np.linspace(0, 1, start_count).reshape(shape)
    result[-end_count:] *= np.linspace(1, 0, end_count).reshape(shape)
    return result


def reverb(signal: np.ndarray, duration: float, amount: float, brightness: float = 5200) -> np.ndarray:
    """Adds a room: the sound meets two different decaying noises, one per ear."""
    mono = signal if signal.ndim == 1 else signal.mean(axis=1)
    time = seconds(duration)
    result = []
    for channel in range(2):
        room = filtered(generator.normal(size=len(time)) * np.exp(-time * 6.2 / duration), brightness, "lowpass")
        wet = fftconvolve(mono, room / np.sqrt(np.sum(room**2)))
        dry = mono if signal.ndim == 1 else signal[:, channel]
        result.append(np.pad(dry, (0, len(wet) - len(dry))) + wet * amount)
    return np.stack(result, axis=1)


def mix(*parts: tuple[float, np.ndarray]) -> np.ndarray:
    """Overlays sounds that start at different times (in seconds)."""
    length = max(int(start * RATE) + len(sound) for start, sound in parts)
    result = np.zeros((length, *parts[0][1].shape[1:]))
    for start, sound in parts:
        offset = int(start * RATE)
        result[offset : offset + len(sound)] += sound
    return result


def write_wave(path: Path, signal: np.ndarray, peak: float) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    signal = signal / np.abs(signal).max() * peak
    with wave.open(str(path), "wb") as file:
        file.setnchannels(1 if signal.ndim == 1 else 2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((signal * 32767).astype("<i2").tobytes())


def encode(source: Path, target: Path, filters: str, bitrate: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    command = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(source), "-map_metadata", "-1", "-af", filters, "-ar", str(RATE), "-c:a", "libmp3lame", "-b:a", bitrate, str(target)]
    subprocess.run(command, check=True)
    print(target.relative_to(OUTPUT), target.stat().st_size // 1024, "KB")


def bell(pitch: float, duration: float, softness: float = 1.0) -> np.ndarray:
    """Between a kalimba and a celesta."""
    time = seconds(duration)
    tone = np.sin(2 * np.pi * pitch * time) * np.exp(-time * 4.2)
    tone += 0.34 * np.sin(2 * np.pi * pitch * 2.0 * time) * np.exp(-time * 7)
    tone += 0.2 / softness * np.sin(2 * np.pi * pitch * 3.93 * time) * np.exp(-time * 15)
    tone += 0.1 / softness * np.sin(2 * np.pi * pitch * 6.8 * time) * np.exp(-time * 30)
    return fade_edges(tone, 0.002, duration * 0.2)


def harp(pitch: float, duration: float) -> np.ndarray:
    """Plucked string (Karplus-Strong), computed at a higher rate to stay in tune on the high notes."""
    oversampling = 8
    rate = RATE * oversampling
    # The two averaging passes below delay the string by one more sample.
    period = round(rate / pitch - 1)
    # Every harmonic is weaker than the one below, as on a string plucked in the middle by a finger.
    harmonic_count = int(min(14, 9000 / pitch))
    position = np.arange(period) / period
    line = sum(np.sin(2 * np.pi * (position * number + generator.uniform())) / number**1.3 for number in range(1, harmonic_count + 1))
    damping = 0.5 ** (1 / (pitch * (0.35 + 130 / pitch)))
    blocks = []
    for _ in range(int(duration * rate / period) + 1):
        blocks.append(line)
        smooth = 0.5 * (line + np.roll(line, 1))
        line = damping * 0.5 * (smooth + np.roll(smooth, 1))
    result = resample_poly(np.concatenate(blocks), 1, oversampling)[: int(duration * RATE)]
    return fade_edges(result / np.abs(result).max(), 0.001, duration * 0.3)


def strings(pitch: float, duration: float, attack: float, release: float, brightness: float) -> np.ndarray:
    """A small section: six slightly detuned players with their own vibrato."""
    time = seconds(duration + release)
    total = np.zeros((len(time), 2))
    for player in range(6):
        detune = 1 + generator.normal(0, 0.0016)
        vibrato = 0.0028 * np.sin(2 * np.pi * generator.uniform(4.6, 5.6) * time + generator.uniform(0, 6)) * np.clip(time / 0.8, 0, 1)
        phase = np.cumsum(pitch * detune * (1 + vibrato)) / RATE + generator.uniform()
        harmonics = sum(np.sin(2 * np.pi * phase * number) / number**1.25 for number in range(1, 13) if pitch * number < 9000)
        pan = (player + 0.5) / 6
        total += harmonics[:, None] * np.array([np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)])
    envelope = np.clip(time / attack, 0, 1) ** 1.4 * np.clip((duration + release - time) / release, 0, 1) ** 1.6
    return filtered(total * envelope[:, None], brightness, "lowpass") / 6


def build_brushes() -> None:
    """Soft bristles on canvas. Heard thousands of times: no pitch, no click, no hiss, and no two alike."""
    random = np.random.default_rng(BRUSH_SEED)
    for number in range(1, BRUSH_COUNT + 1):
        duration = random.uniform(0.2, 0.34)
        time = seconds(duration)
        noise = random.normal(size=len(time))
        # The hair bends as the stroke goes on: the sound moves from a dark band to a slightly lighter one, or back.
        center = random.uniform(620, 900)
        dark = filtered(noise, (center * 0.5, center * 1.5), "bandpass", 1)
        light = filtered(noise, (center * 1.1, center * 2.6), "bandpass", 1)
        travel = time / duration if random.uniform() < 0.5 else 1 - time / duration
        stroke = dark / dark.std() * (1 - 0.5 * travel) + light / light.std() * (0.12 + 0.3 * travel)
        # Irregular grain of the canvas. A regular one would buzz.
        grain = filtered(random.normal(size=len(time) + RATE), 45, "lowpass")[RATE:]
        stroke *= 1 + 0.22 * np.clip(grain / grain.std(), -2, 2)
        # Rounds off the random spikes of the noise, which would crackle.
        stroke = np.tanh(stroke / stroke.std() * 0.7)
        # Slow in, slower out: the hand lands and lifts gently.
        peak = random.uniform(0.28, 0.42)
        position = time / duration
        envelope = np.where(position < peak, np.sin(np.pi / 2 * position / peak) ** 2, np.cos(np.pi / 2 * (position - peak) / (1 - peak)) ** 2)
        stroke = filtered(filtered(stroke * envelope, BRUSH_BRIGHTEST, "lowpass"), 180, "highpass")
        # Equal energy, not equal peaks, so no variant stands out.
        stroke *= BRUSH_LEVEL / np.sqrt(np.mean(stroke**2))
        write_wave(OUTPUT / "effects" / f"brush-{number}.wav", fade_edges(stroke, 0.004, 0.02), np.abs(stroke).max())


def build_effects() -> None:
    folder = OUTPUT / "effects"
    time = seconds(0.16)
    knock = np.sin(2 * np.pi * 196 * time) * np.exp(-time * 42) + 0.5 * np.sin(2 * np.pi * 311 * time) * np.exp(-time * 60)
    write_wave(folder / "wrong.wav", fade_edges(mix((0, knock), (0.085, knock * 0.6))), 0.4)

    time = seconds(0.09)
    pop = np.sin(2 * np.pi * np.cumsum(420 + 500 * np.exp(-time * 60)) / RATE) * np.exp(-time * 52)
    write_wave(folder / "select.wav", fade_edges(pop), 0.4)

    time = seconds(0.9)
    air = filtered(generator.normal(size=len(time)) * np.sin(np.pi * time / 0.9) ** 2, (250, 1300), "bandpass")
    write_wave(folder / "whoosh.wav", fade_edges(air, 0.05, 0.2), 0.25)


def build_celebrations() -> None:
    temporary = SOURCE / "temporary.wav"
    arpeggio = [(index * 0.085, bell(frequency(note), 1.8) * (0.7 + index * 0.07)) for index, note in enumerate(("D4", "A4", "D5", "F#5", "A5", "D6"))]
    write_wave(temporary, reverb(mix(*arpeggio), 2.2, 0.8), 0.6)
    encode(temporary, OUTPUT / "effects" / "color-finished.mp3", "anull", "96k")

    twinkles = [(index * 0.055 + generator.uniform(0, 0.02), bell(frequency(note), 1.4, 0.8) * (0.9 - index * 0.07)) for index, note in enumerate(("A5", "D6", "F#6", "A6", "C#7", "D7", "F#7"))]
    write_wave(temporary, reverb(mix(*twinkles), 2.6, 1.0, 8000), 0.4)
    encode(temporary, OUTPUT / "effects" / "star.mp3", "anull", "96k")

    chord = [(0.0, strings(frequency(note), 4.6, 2.4, 2.6, 3800) * level) for note, level in (("D2", 1.2), ("A2", 0.9), ("D3", 0.8), ("A3", 0.6), ("C#4", 0.5), ("F#4", 0.6), ("A4", 0.45), ("E5", 0.3))]
    glissando = ("D3", "F#3", "A3", "C#4", "D4", "F#4", "A4", "C#5", "D5", "F#5", "A5", "C#6", "D6", "F#6", "A6")
    sweep = [(0.5 + index * 0.1, np.repeat(harp(frequency(note), 2.4)[:, None], 2, axis=1) * 0.34) for index, note in enumerate(glissando)]
    bells = [(2.2 + index * 0.16, np.repeat(bell(frequency(note), 2.6)[:, None], 2, axis=1) * 0.3) for index, note in enumerate(("D5", "A5", "D6", "F#6"))]
    write_wave(temporary, reverb(mix(*chord, *sweep, *bells), 3.4, 0.9), 0.8)
    encode(temporary, OUTPUT / "effects" / "painting-finished.mp3", "anull", "128k")
    temporary.unlink()


def periodic_noise(duration: float, color: float) -> np.ndarray:
    """Noise built from whole waves, so its end meets its beginning."""
    count = int(duration * RATE)
    spectrum = generator.normal(size=count // 2 + 1) + 1j * generator.normal(size=count // 2 + 1)
    frequencies = np.fft.rfftfreq(count, 1 / RATE)
    spectrum *= np.where(frequencies > 25, np.maximum(frequencies, 25.0) ** -color, 0)
    noise = np.fft.irfft(spectrum, count)
    return noise / noise.std()


def build_ambience() -> None:
    duration = 48.0
    time = seconds(duration)
    channels = []
    for channel in range(2):
        low, high = periodic_noise(duration, 1.15), periodic_noise(duration, 0.75)
        turn = 2 * np.pi * time / duration
        gust = 0.5 + 0.28 * np.sin(turn * 3 + channel * 0.5) + 0.2 * np.sin(turn * 7 + 1.4 + channel * 0.3)
        leaves = filtered(high, (900, 4200), "bandpass") * np.clip(gust, 0, 1) ** 2
        channels.append(filtered(low, (90, 520), "bandpass") * (0.35 + 0.65 * gust) * 0.9 + leaves * 0.22)
    night = np.stack(channels, axis=1) * 0.12

    for pitch, chirps, pulses, level, pan in ((4150, 62, 3, 0.03, 0.2), (4480, 49, 3, 0.022, 0.82), (3890, 73, 4, 0.013, 0.55), (5020, 37, 2, 0.01, 0.35)):
        sound = np.zeros(len(time))
        for chirp in range(chirps):
            if generator.uniform() < 0.16:
                continue
            for pulse in range(pulses):
                pulse_time = seconds(0.021)
                tone = np.sin(2 * np.pi * pitch * pulse_time) * np.sin(np.pi * pulse_time / 0.021) ** 1.3
                start = int(((chirp + generator.uniform(-0.03, 0.03)) * duration / chirps + 0.1 + pulse * 0.036) * RATE) % len(sound)
                end = min(start + len(tone), len(sound))
                sound[start:end] += tone[: end - start]
        swell = 0.75 + 0.25 * np.sin(2 * np.pi * time / duration * 2 + pitch)
        night += (sound * swell * level)[:, None] * np.array([np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)])
    temporary = SOURCE / "temporary.wav"
    write_wave(temporary, night, 0.7)
    encode(temporary, OUTPUT / "ambience" / "night.mp3", "loudnorm=I=-30:TP=-6", "112k")
    temporary.unlink()


def build_strings_arrangement() -> None:
    """Opening of Gymnopédie No. 1 from the 1888 score, for strings, harp and celesta."""
    beat = 60 / 74
    bar = beat * 3
    accompaniment = [("G2", ("B3", "D4", "F#4")), ("D2", ("A3", "C#4", "F#4"))]
    melody = [
        (4, 1, "F#5", 1), (4, 2, "A5", 1), (5, 0, "G5", 1), (5, 1, "F#5", 1), (5, 2, "C#5", 1),
        (6, 0, "B4", 1), (6, 1, "C#5", 1), (6, 2, "D5", 1), (7, 0, "A4", 3), (8, 0, "F#4", 11),
    ]
    stereo = lambda signal: np.repeat(signal[:, None], 2, axis=1)
    parts = []
    bar_count = 20
    for number in range(bar_count):
        bass, chord = accompaniment[number % 2]
        start = number * bar
        fullness = 0.7 + 0.3 * min(number / 10, 1)
        parts.append((start, strings(frequency(bass), bar * 0.96, 0.35, 0.9, 900) * 0.95 * fullness))
        parts.append((start, stereo(harp(frequency(bass), 2.6)) * 0.3))
        for index, note in enumerate(chord):
            parts.append((start + beat * 0.92, strings(frequency(note), beat * 2.0, 0.5, 0.9, 1900) * 0.36 * fullness))
            parts.append((start + beat + index * 0.045, stereo(harp(frequency(note), 2.2)) * 0.22))
    for phrase, shift in enumerate((0, 8)):
        for bar_number, beat_number, note, length in melody:
            start = (bar_number + shift) * bar + beat_number * beat
            parts.append((start - 0.05, strings(frequency(note), length * beat, 0.16, 0.55, 3000) * (0.5 + 0.14 * phrase)))
            parts.append((start, stereo(bell(frequency(note) * 2, 2.0)) * 0.11))
            if phrase == 1:
                parts.append((start - 0.04, strings(frequency(note) / 2, length * beat, 0.2, 0.55, 1700) * 0.42))
    temporary = SOURCE / "temporary.wav"
    write_wave(temporary, reverb(mix(*parts), 3.0, 0.75, 4200), 0.8)
    encode(temporary, OUTPUT / "music" / "gymnopedie-1-strings.mp3", f"loudnorm=I={MUSIC_LOUDNESS + 2}:TP=-2", "128k")
    temporary.unlink()


def build_recordings() -> None:
    trim = "silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse"
    for name, url in RECORDINGS.items():
        source = SOURCE / f"{name}.ogg"
        if not source.exists():
            request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            source.write_bytes(urllib.request.urlopen(request).read())
        encode(source, OUTPUT / "music" / f"{name}.mp3", f"{trim},loudnorm=I={MUSIC_LOUDNESS}:TP=-2:LRA=11", "112k")


if __name__ == "__main__":
    SOURCE.mkdir(exist_ok=True)
    build_brushes()
    build_effects()
    build_celebrations()
    build_ambience()
    build_strings_arrangement()
    build_recordings()
