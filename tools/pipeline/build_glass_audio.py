"""Sounds of The Kiss: Brahms's Clarinet Trio from a free recording, then the room, the gold leaf and the glass harmonica, all from code.

    python build_glass_audio.py [music | ambience | chimes ...]

The trio: Paul Pitman (piano), Bang-Eun Lee (cello), Michael Arnold (clarinet), CC0, from Wikimedia Commons. See CREDITS.md.
"""

import sys

import numpy as np

from build_audio import MUSIC_LOUDNESS, OUTPUT, RATE, SOURCE, encode, fade_edges, filtered, frequency, mix, reverb, seconds, write_wave

SEED = 1908

# The clarinet and the cello are dark already. This only rounds the hiss of the recording.
SOFT = "highpass=f=32,lowpass=f=9000:poles=1"

TRIM = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,afade=t=in:d=0.6,areverse"
# The recordings begin with two seconds of silence: a breath before the first note is enough.
START = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,asetpts=N/SR/TB"


def build_music() -> None:
    """Title, painting and finale: one movement each, so that nobody hears the same theme twice."""
    # The cello alone, then the clarinet answers. It fades before the first loud entry, at 0:45.
    encode(SOURCE / "brahms-clarinet-trio-1.oga", OUTPUT / "music" / "brahms-trio-allegro.mp3", f"atrim=0:44,{START},{SOFT},afade=t=in:d=0.02,afade=t=out:st=36.9:d=4.8,loudnorm=I={MUSIC_LOUDNESS}:TP=-3:LRA=11", "80k")
    # The whole slow movement. It dies away by itself: without the silence of the recording, its first bars come back under the last chord.
    encode(SOURCE / "brahms-clarinet-trio-2.oga", OUTPUT / "music" / "brahms-trio-adagio.mp3", f"{TRIM},{SOFT},loudnorm=I={MUSIC_LOUDNESS}:TP=-3:LRA=11", "64k")
    encode(SOURCE / "brahms-clarinet-trio-3.oga", OUTPUT / "music" / "brahms-trio-andantino.mp3", f"atrim=0:73,{START},{SOFT},afade=t=in:d=0.02,afade=t=out:st=64.6:d=6,loudnorm=I={MUSIC_LOUDNESS}:TP=-3:LRA=11", "64k")


def save(name: str, sound: np.ndarray, peak: float, filters: str = "anull", bitrate: str = "96k") -> None:
    source = SOURCE / f"kiss-{name.replace('/', '-')}.wav"
    write_wave(source, sound, peak)
    encode(source, OUTPUT / f"{name}.mp3", filters, bitrate)


def leaf_rustle(random: np.random.Generator, length: float) -> np.ndarray:
    """A leaf of gold is lifted or pressed: thinner than paper, almost only breath."""
    time = seconds(length)
    noise = filtered(random.normal(size=len(time)), (1400, 3600), "bandpass")
    # It crumples in a few small bursts.
    bursts = sum(np.exp(-(((time - random.uniform(0.15, 0.85) * length) / random.uniform(0.012, 0.045)) ** 2)) * random.uniform(0.3, 1) for _ in range(6))
    return fade_edges(noise * (bursts + 0.12) * np.sin(np.pi * time / length) ** 1.5, 0.02, 0.05)


def build_ambience() -> None:
    """A great quiet room where somebody once worked with gold: still air, and a rustle so faint that one is never sure."""
    length = 72.0
    count = int(length * RATE)
    channels = []
    for side in range(2):
        random = np.random.default_rng(SEED + side)
        air = filtered(random.normal(size=count), (40, 170), "bandpass", 1) + 0.16 * filtered(random.normal(size=count), (170, 520), "bandpass", 1)
        breath = 1 + 0.18 * np.sin(2 * np.pi * seconds(length) * (2 + side) / length + side)
        channels.append(air * breath)
    sound = filtered(np.stack(channels, axis=1), 800, "lowpass", 2)
    sound /= sound.std()
    random = np.random.default_rng(SEED + 7)
    moment = 8.0
    while moment < length - 8:
        rustle = leaf_rustle(random, random.uniform(0.28, 0.5))
        place, start = random.uniform(0.25, 0.75), int(moment * RATE)
        sound[start : start + len(rustle)] += rustle[:, None] / np.abs(rustle).max() * 0.34 * np.array([1 - place, place])
        moment += random.uniform(9, 25)
    save("ambience/gold-room", fade_edges(sound, 0.3, 0.3), 0.6, "loudnorm=I=-37:TP=-9:LRA=12,aformat=channel_layouts=mono", "32k")


def glass(note: str, length: float, attack: float = 0.11, level: float = 1.0) -> np.ndarray:
    """A wet finger on the rim of a glass: no knock, a slow bloom, hardly any overtone, a slight shimmer."""
    time = seconds(length)
    pitch = frequency(note)
    shimmer = 1 + 0.0007 * np.sin(2 * np.pi * 4.3 * time)
    phase = 2 * np.pi * np.cumsum(pitch * shimmer) / RATE
    tone = np.sin(phase) + 0.15 * np.sin(2 * phase) * np.exp(-time * 1.1) + 0.045 * np.sin(3.01 * phase) * np.exp(-time * 2.2)
    # The rim beats softly against itself.
    tone += 0.35 * np.sin(phase * 1.0016 + 0.8)
    envelope = (1 - np.exp(-time / attack)) ** 2 * np.exp(-time * 2.1 / length) * np.clip((length - time) / (0.55 * length), 0, 1) ** 1.6
    return filtered(tone * envelope, 3000, "lowpass", 2) * level


def build_chimes() -> None:
    # He is the low voice, she the high one. They start apart and meet.
    meeting = mix((0.0, glass("D4", 2.3, 0.10, 0.62)), (0.0, glass("D3", 2.9, 0.16, 0.5)), (0.05, glass("A4", 2.0, 0.08, 0.62)), (0.62, glass("F#4", 2.3, 0.10, 0.85)))
    save("effects/glass-color-finished", fade_edges(reverb(meeting, 2.2, 0.55, 3000), 0.004, 0.9), 0.55)

    # A soft brush presses a leaf of gold, twice, and the metal answers.
    random = np.random.default_rng(SEED + 20)
    strokes = [filtered(random.normal(size=int(duration * RATE)), (420, 1900), "bandpass") * np.sin(np.pi * np.linspace(0, 1, int(duration * RATE)) ** 0.7) ** 2 for duration in (0.42, 0.55)]
    laying = mix((0.0, strokes[0] * 0.5), (0.46, strokes[1] * 0.42), (0.2, glass("A4", 2.2, 0.2, 0.20)), (0.66, glass("D5", 2.4, 0.2, 0.17)))
    save("effects/gold-leaf", fade_edges(reverb(laying, 1.8, 0.45, 3200), 0.004, 0.8), 0.34)

    # Two lines toward each other. They end on the same note, and the room opens under them.
    up = [(0.0, "D4"), (0.62, "E4"), (1.24, "F#4")]
    down = [(0.0, "D5"), (0.62, "C#5"), (1.24, "A4")]
    lines = [(start, glass(note, 2.4, 0.09, 0.6)) for start, note in (*up, *down)]
    chord = [(2.05, glass(note, 5.2, 0.28, level)) for note, level in (("D2", 0.55), ("A2", 0.5), ("D3", 0.55), ("A3", 0.42), ("D4", 0.4), ("F#4", 0.62), ("A4", 0.3), ("F#5", 0.2))]
    save("effects/glass-painting-finished", fade_edges(reverb(mix(*lines, *chord), 3.2, 0.7, 3000), 0.004, 1.6), 0.8, bitrate="128k")


PARTS = {"music": build_music, "ambience": build_ambience, "chimes": build_chimes}

if __name__ == "__main__":
    for part in sys.argv[1:] or PARTS:
        PARTS[part]()
