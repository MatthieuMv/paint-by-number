"""Every sound of The Great Wave: koto, shakuhachi and surf, all computed. No recordings are used.

    python build_wave_audio.py

Everything is tuned to one scale (A B C E F), so a chime can fall on any moment of the music.
"""

from functools import lru_cache

import numpy as np
from scipy.signal import lfilter

from build_audio import MUSIC_LOUDNESS, OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, frequency, mix, reverb, seconds, write_wave

SEED = 1831
generator = np.random.default_rng(SEED)
SCALE = ["A2", "B2", "C3", "E3", "F3", "A3", "B3", "C4", "E4", "F4", "A4", "B4", "C5", "E5", "F5", "A5", "B5", "C6"]

# A phrase is written as "beat note", with an optional "~" when the left hand bends the string, and "'" when it is played softly.
PRELUDE = [
    "0 A2, 0.06 E3, 1 A3, 2.5 B3, 3 C4', 4 E4, 7 F4~, 8 E4, 10 C4', 10.5 B3', 11 A3",
    "0 E3, 1 B3, 2 C4, 4 B3~, 6 A3', 7 F3, 8 E3, 10.5 A3', 11 B3'",
    "0 A2, 0.06 A3, 2 E4, 3 A4, 5 B4~, 7 A4', 8 F4, 9 E4, 11 C4'",
    "0 F3, 1 C4, 2 E4, 3.5 C4', 4 B3, 6 A3, 8 E3, 8.06 B3, 10 A2",
]
SHORE = [
    "0 A2, 0.06 E3, 1 A3, 2 B3, 3 C4, 4 E4, 7 C4', 7.5 B3', 8 A3, 10 E3', 12 F3, 13 E3",
    "0 A2, 1 E3, 2 A3, 4 C4, 5 B3', 6 C4, 7 E4, 8 F4~, 10 E4, 12 C4, 12.5 B3', 13 A3'",
    "0 F3, 1 C4, 2 E4, 3 A4, 5 F4', 6 E4, 8 E3, 9 B3, 10 C4', 11 B3, 13 A3'",
    "0 A2, 0.06 E3, 2 E4, 3 F4, 4 A4, 6 B4~, 8 A4, 9 F4', 10 E4, 12 C4, 13 B3'",
    "0 E3, 1 B3, 2 E4, 4 B4, 5 C5, 6 B4', 7 A4, 8 F4, 10 E4~, 13 E4'",
    "0 A2, 1 A3, 1.5 B3', 2 C4, 2.5 E4', 3 A4, 6 E4', 8 F3, 9 A3, 9.5 C4', 10 F4, 13 E4'",
    "0 C3, 0.06 E3, 2 C4, 3 E4, 4 C5, 6 B4, 7 A4', 8 E3, 9 E4, 10 F4~, 12 E4, 13.5 C4'",
    "0 A2, 0.06 E3, 1 B3', 2 C4', 3 B3, 5 A3, 8 F3', 9 E3, 11 A2",
]
# "Sakura Sakura", traditional, printed in Japan in the 19th century. Notes with their length in beats.
SAKURA = (
    "A4 1, A4 1, B4 2, A4 1, A4 1, B4 2, A4 1, B4 1, C5 1, B4 1, A4 1, B4 .5, A4 .5, F4 2, "
    "E4 1, C4 1, E4 1, F4 1, E4 1, E4 .5, C4 .5, B3 2, A4 1, B4 1, C5 1, B4 1, A4 1, B4 .5, A4 .5, F4 2, "
    "E4 1, C4 1, E4 1, F4 1, E4 1, E4 .5, C4 .5, B3 2, A4 1, A4 1, B4 2, A4 1, A4 1, B4 2, "
    "E4 1, F4 1, B4 .5, A4 .5, F4 1, E4 4"
)
SAKURA_BASS = [("A2", "E3", "A3", "E4")] * 2 + [("F3", "A3", "C4", "A3"), ("F3", "C4", "A3", "C4"), ("C3", "E3", "A3", "C4"), ("E3", "B3", "E4", "B3")] * 2 + [("A2", "E3", "A3", "E4")] * 2 + [("F3", "C4", "A3", "C4"), ("E3", "B3", "E4", "E3")]


@lru_cache(maxsize=None)
def plain_string(pitch: float, brightness: float) -> np.ndarray:
    """A silk string plucked near its end with an ivory pick (Karplus-Strong), before any bending."""
    period = int(RATE / pitch)
    duration = float(np.clip(5.2 * (220 / pitch) ** 0.35, 2.4, 6.5))
    count = int(duration * RATE)
    random = np.random.default_rng(int(pitch * 10))
    pluck = random.uniform(-1, 1, period)
    # The pick cuts the harmonics that have a knot where it touches the string.
    pluck = pluck - np.roll(pluck, max(int(period * 0.21), 1))
    pluck = lfilter([brightness], [1, brightness - 1], np.tile(pluck, 3))[-period:]
    signal = np.zeros(count)
    signal[:period] = pluck
    # Each turn around the string averages two neighbors: high harmonics die first.
    decay = 0.5 ** (1 / (pitch * 0.95 * (220 / pitch) ** 0.45))
    feedback = np.zeros(period + 2)
    feedback[0] = 1
    feedback[period], feedback[period + 1] = -decay * 0.62, -decay * 0.38
    string = lfilter([1], feedback, signal)
    # Hollow paulownia wood under the strings.
    body = string + 0.6 * filtered(string, (160, 420), "bandpass")
    # Heard for hours: round like a string played in the next room, never sharp.
    body = filtered(body, min(pitch * 4.5 + 500, 3400), "lowpass")
    exact = RATE / (period + 0.38)
    positions = np.arange(int(count * exact / pitch) - 2) * pitch / exact
    return np.interp(positions, np.arange(count), body / np.abs(body).max())


def koto(note: str, loudness: float = 1.0, is_bent: bool = False) -> np.ndarray:
    tone = plain_string(frequency(note), round(0.1 + 0.12 * loudness, 2))
    time = np.arange(len(tone)) / RATE
    if is_bent:
        # The left hand presses the string after the pluck, then lets go: one tone up and back.
        press = 0.122 * np.sin(np.pi * np.clip((time - 0.22) / 0.75, 0, 1)) ** 2
        tone = np.interp(np.cumsum(1 + press) - 1, np.arange(len(tone)), tone, right=0)
    pick = filtered(generator.normal(size=len(tone)), (900, 2600), "bandpass") * np.exp(-time * 200) * 0.05
    return fade_edges((tone + pick) * loudness, 0.0008, 0.4)


def spread(sound: np.ndarray, note: str) -> np.ndarray:
    """Low strings on one side, high strings on the other, as seen by the player."""
    place = 0.5 + (SCALE.index(note) / (len(SCALE) - 1) - 0.5) * 0.5
    return sound[:, None] * np.array([np.cos(place * np.pi / 2), np.sin(place * np.pi / 2)]) * 1.3


def play(phrases: list[str], beat: float, beats_per_phrase: int) -> list[tuple[float, np.ndarray]]:
    parts = []
    for index, phrase in enumerate(phrases):
        for event in phrase.split(", "):
            moment, note = event.split(" ")
            name = note.rstrip("~'")
            loudness = (0.5 if note.endswith("'") else 0.82) * generator.uniform(0.9, 1.08)
            # Nobody plays like a clock.
            start = (index * beats_per_phrase + float(moment)) * beat + generator.uniform(0, 0.03)
            parts.append((start, spread(koto(name, loudness, note.endswith("~")), name)))
    return parts


def shakuhachi(pitch: float, duration: float, loudness: float) -> np.ndarray:
    """Bamboo flute: a soft tone that slides up to its pitch, breath around it, and a vibrato that grows late."""
    time = seconds(duration + 0.35)
    late = np.clip((time - 0.45) / 0.9, 0, 1)
    slide = -0.035 * np.exp(-time * 16)
    vibrato = 0.008 * late * np.sin(2 * np.pi * 4.7 * time + generator.uniform(0, 6))
    phase = 2 * np.pi * np.cumsum(pitch * (1 + slide + vibrato)) / RATE
    tone = np.sin(phase) + 0.3 * np.sin(2 * phase) + 0.16 * np.sin(3 * phase) + 0.04 * np.sin(4 * phase)
    breath = filtered(generator.normal(size=len(time)), (pitch * 0.85, min(pitch * 3.2, 9000)), "bandpass")
    envelope = np.clip(time / 0.14, 0, 1) ** 1.3 * np.clip((duration + 0.35 - time) / 0.4, 0, 1) ** 1.2 * (1 + 0.16 * late * np.sin(2 * np.pi * 4.7 * time))
    chiff = 0.5 * np.exp(-time * 13)
    return (tone + breath * (0.11 + chiff)) * envelope * loudness


def stereo(sound: np.ndarray) -> np.ndarray:
    return np.repeat(sound[:, None], 2, axis=1)


def save(signal: np.ndarray, name: str, filters: str, bitrate: str) -> None:
    temporary = SOURCE / "temporary-wave.wav"
    write_wave(temporary, signal, 0.8)
    encode(temporary, OUTPUT / name, filters, bitrate)
    temporary.unlink()


def build_music() -> None:
    trim = "areverse,silenceremove=start_periods=1:start_threshold=-52dB,areverse"
    quiet = f"{trim},loudnorm=I={MUSIC_LOUDNESS}:TP=-2:LRA=11"
    save(reverb(mix(*play(PRELUDE, 1.16, 13)), 3.0, 0.5, 3800), "music/koto-prelude.mp3", quiet, "112k")
    # The second time, some phrases get an answer one octave higher.
    echoes = list(SHORE)
    for index in (1, 3, 4, 6):
        echoes[index] += ", 14 E5', 14.5 C5', 15 B4'"
    save(reverb(mix(*play(SHORE + echoes, 1.08, 16)), 3.0, 0.5, 3800), "music/koto-shore.mp3", quiet, "80k")

    beat = 0.94
    parts = [(index * 0.07, spread(koto(note, 0.5), note)) for index, note in enumerate(SCALE[3:15])]
    opening = 4 * beat
    for verse in range(2):
        moment = 0.0
        for event in SAKURA.split(", "):
            note, length = event.split(" ")
            start = opening + (verse * 56 + moment) * beat
            parts.append((start - 0.05, stereo(shakuhachi(frequency(note), float(length) * beat, 0.34))))
            if verse == 1:
                parts.append((start, spread(koto(note, 0.8), note)))
                octave = f"{note[:-1]}{int(note[-1]) + 1}"
                if octave in SCALE:
                    parts.append((start + 0.03, spread(koto(octave, 0.35), octave)))
            moment += float(length)
        for bar, notes in enumerate(SAKURA_BASS):
            for step, note in enumerate(notes):
                start = opening + (verse * 56 + bar * 4 + step) * beat + generator.uniform(0, 0.02)
                parts.append((start, spread(koto(note, 0.7 if step == 0 else 0.42), note)))
    save(reverb(mix(*parts), 3.2, 0.6, 4200), "music/sakura.mp3", f"loudnorm=I={MUSIC_LOUDNESS + 2}:TP=-2", "128k")


def surf_wave(rise: float, fall: float, weight: float) -> np.ndarray:
    """One wave on a beach: it gathers, breaks, then the foam runs back through the sand."""
    time = seconds(rise + fall)
    channels = []
    for side in range(2):
        noise = generator.normal(size=len(time))
        gathering = np.where(time < rise, (time / rise) ** 2.2, np.exp(-(time - rise) * 1.9 / fall * 2.2))
        late = np.clip((time - rise * 0.75 - side * 0.08) / (rise * 0.35), 0, 1) ** 1.5
        foam = late * np.exp(-np.clip(time - rise, 0, None) * 3.1 / fall) * np.clip((rise + fall - time) / 1.2, 0, 1)
        channels.append(filtered(noise, (70, 420), "bandpass") * gathering * 1.5 + filtered(noise, (380, 1900), "bandpass") * foam * 0.5)
    return np.stack(channels, axis=1) * weight


def build_surf() -> None:
    parts, moment = [], 0.5
    for rise, fall, weight, silence in ((2.6, 5.2, 0.8, 2.8), (3.0, 6.4, 1.0, 4.2), (2.2, 4.4, 0.6, 2.2), (3.2, 6.6, 0.95, 4.8), (2.4, 5.0, 0.7, 3.2), (2.9, 6.0, 0.9, 4.0)):
        parts.append((moment, surf_wave(rise, fall, weight)))
        moment += rise + fall * 0.8 + silence
    sea = mix(*parts)
    # The open sea never falls completely silent.
    distance = np.stack([filtered(generator.normal(size=len(sea)), (60, 300), "bandpass") for _ in range(2)], axis=1) * 0.16
    save(sea + distance, "ambience/surf.mp3", "loudnorm=I=-31:TP=-7:LRA=16", "112k")


def build_chimes() -> None:
    rising = [(index * 0.1, spread(koto(note, 0.55 + index * 0.06), note)) for index, note in enumerate(("E4", "A4", "B4", "C5", "E5", "A5"))]
    save(reverb(mix(*rising), 2.4, 0.5, 4600), "effects/koto-color-finished.mp3", "anull", "96k")
    save(fade_edges(surf_wave(0.9, 2.6, 1.0), 0.05, 0.5), "effects/wave.mp3", "anull", "96k")
    sweep = [(0.2 + index * 0.075, spread(koto(note, 0.6), note)) for index, note in enumerate(SCALE)]
    chord = [(1.75 + index * 0.05, spread(koto(note, 0.95), note)) for index, note in enumerate(("A2", "E3", "A3", "E4", "A4"))]
    flute = [(1.8, stereo(shakuhachi(frequency("E5"), 2.8, 0.3)))]
    save(reverb(mix(*sweep, *chord, *flute, (0.4, surf_wave(1.6, 4.4, 0.35))), 3.4, 0.6), "effects/koto-painting-finished.mp3", "anull", "128k")


if __name__ == "__main__":
    SOURCE.mkdir(exist_ok=True)
    build_music()
    build_surf()
    build_chimes()
