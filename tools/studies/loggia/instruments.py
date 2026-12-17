"""Soft piano and low bowed strings for Before She Smiles."""
from pathlib import Path
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, resample_poly

ROOT = Path(__file__).resolve().parents[3]
MUSIC = ROOT / "tools/studies/music"
sys.path.insert(0, str(MUSIC))
from debussy.samples import MANIFEST, RATE, filter_audio, prepare

PIANO = [36, 38, 42, 46, 48, 50, 54, 58, 60, 62, 66, 70, 72, 74, 78, 82]


def steinway():
    """The listening room's Steinway B, six seconds per key, played with a soft attack."""
    data = subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-i",
                                    str(MUSIC / "samples/piano.mp3"), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"])
    keys = {}
    for root, raw in zip(PIANO, np.frombuffer(data, dtype="f").reshape(len(PIANO), 6 * RATE)):
        sound = filter_audio(raw, 1850 if root > 66 else 2250, "lowpass")
        sound *= .155 / np.sqrt(np.mean(sound[:RATE//2] ** 2))
        keys[root] = np.column_stack((sound, sound))
    return keys


def bowed(folder, voice, root):
    sound = filter_audio(prepare(folder, voice, root)[0], 1750 if voice == "viola" else 2100, "lowpass")
    # Keep the grain of the bow while letting the score shape the long swells.
    power = [np.sqrt(np.mean(block**2)) for block in np.array_split(sound, len(sound) // (RATE // 10))]
    envelope = np.interp(np.arange(len(sound)), np.linspace(0, len(sound), len(power)), power)
    return .13 * sound / np.clip(envelope[:, None], .4, 3.5) ** .9


def pack(notes, folder, keys, gains):
    events, clips, sizes = [], {}, {}
    random = np.random.default_rng(1504)
    for time, voice, pitch, length, weight in notes:
        roots = keys if voice == "piano" else map(int, MANIFEST[voice])
        root = min(roots, key=lambda value: abs(value - pitch))
        key = (voice, root)
        speed = 2 ** ((pitch - root) / 12)
        if key not in clips:
            clips[key] = keys[root] if voice == "piano" else bowed(folder, voice, root)
        if voice == "piano":
            skip = 0
            pan = (pitch - 62) * .007
            weight *= 2 ** (-max(pitch - 69, 0) / 19)
            curve = [(0, 0), (.012 / length, 1), (.59, .93), (.82, .62), (1, 0)]
        else:
            speed *= 2 ** (random.normal(0, .011) / 12)
            skip = random.uniform(.26, .59)
            pan = .27 if voice == "cello" else -.29
            attack = min(.35, (.48 if voice == "cello" else .59) / length)
            release = min(.31, .48 / length)
            curve = [(0, 0), (attack*.4, .23), (attack, .88), (.52, 1), (1-release, .81),
                     (1-release*.35, .29), (1, 0)]
        sizes[key] = max(sizes.get(key, 0), skip + length * speed)
        events.append(dict(time=round(float(time), 5), group=voice, speed=round(speed, 7), pan=round(pan, 3),
                           gains=[[round(position * length * 1000), round(gains[voice] * weight * gain, 5)]
                                  for position, gain in curve], sample=key, skip=skip))
    return events, clips, sizes


def prelude(path, events, clips, duration):
    """Render a short solo for the title, before the game loads the live score."""
    track = np.zeros(int((duration + 3) * RATE))
    for event in events:
        start = int(event["time"] * RATE)
        times, levels = np.array(event["gains"]).T
        frames = np.arange(int(times[-1] * RATE / 1000))
        piano = clips[event["sample"]][:, 0]
        wave = np.interp(frames * event["speed"], np.arange(len(piano)), piano)
        track[start:start+len(frames)] += wave * np.interp(frames, times * RATE / 1000, levels)
    rate, hall = wavfile.read(ROOT / "public/audio/music/debussy/hall.wav")
    impulse = resample_poly(hall.mean(axis=1) / 32768, RATE, rate) * rate / RATE
    track += .73 * fftconvolve(track, impulse)[:len(track)]
    track *= .66 / np.abs(track).max()
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-f", "f32le", "-ar", str(RATE),
                    "-ac", "1", "-i", "-", "-ar", "32000", "-b:a", "72k", "-y", str(path)],
                   input=track.astype("f").tobytes(), check=True)
