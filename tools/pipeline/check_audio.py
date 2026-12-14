"""Measures sound files, since nobody on this machine can hear them. Prints one JSON object per line of the answer.

    python check_audio.py <seconds of overlap when it loops, or 0>:<file> ...
"""

import json
import re
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
from scipy.signal import butter, sosfiltfilt

RATE = 44_100
SILENCE_DECIBELS = -60.0
WINDOW_SECONDS = 0.1
HIGH_FREQUENCY = 5000
# A click shows as a jump far above the ones the sound makes by itself.
NEIGHBORHOOD_SECONDS = 0.02


def decode(path: str) -> np.ndarray:
    command = [imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"]
    return np.frombuffer(subprocess.run(command, check=True, capture_output=True).stdout, np.float32).reshape(-1, 2)


def loudness(path: str) -> float:
    """Loudness as the ear averages it, in LUFS."""
    command = [imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-i", path, "-af", "ebur128", "-f", "null", "-"]
    report = subprocess.run(command, check=True, capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", report)[-1])


def decibels(values: np.ndarray | float) -> np.ndarray | float:
    return 20 * np.log10(np.maximum(values, 1e-6))


def levels(signal: np.ndarray) -> np.ndarray:
    size = int(WINDOW_SECONDS * RATE)
    count = len(signal) // size
    if count == 0:
        return decibels(np.sqrt(np.mean(signal**2, keepdims=True)))[0]
    return decibels(np.sqrt(np.mean(signal[: count * size].reshape(count, -1) ** 2, axis=1)))


def longest_run(flags: np.ndarray) -> float:
    longest = current = 0
    for flag in flags:
        current = current + 1 if flag else 0
        longest = max(longest, current)
    return longest * WINDOW_SECONDS


def seam(signal: np.ndarray, overlap: float) -> np.ndarray:
    """What the game plays around the end of a loop: the end fades out while the beginning fades in."""
    count = min(int(overlap * RATE), len(signal) // 2)
    rise = np.linspace(0, 1, count)[:, None]
    return np.concatenate([signal[-2 * count : -count], signal[-count:] * (1 - rise) + signal[:count] * rise, signal[count : 2 * count]])


def largest_click(signal: np.ndarray) -> float:
    """The largest bend between neighboring samples, compared to the loudest bends close to it, away from the peak itself."""
    bends = np.abs(np.diff(signal.mean(axis=1), 2))
    size = int(NEIGHBORHOOD_SECONDS * RATE)
    count = len(bends) // size
    if count < 3:
        return 0.0
    peaks = bends[: count * size].reshape(count, size).max(axis=1)
    around = np.maximum(peaks[:-2], peaks[2:])
    audible = peaks[1:-1] > 0.01
    return float(np.max(np.where(audible, peaks[1:-1] / np.maximum(around, 1e-4), 0)))


def edge_jump(signal: np.ndarray) -> float:
    """Level of the very first and last samples, where a sound that is cut off would click."""
    return float(max(np.abs(signal[:8]).max(), np.abs(signal[-8:]).max()))


def high_share(signal: np.ndarray) -> float:
    """Level of the sharp sounds compared to the whole, in decibels."""
    highs = sosfiltfilt(butter(4, HIGH_FREQUENCY, "highpass", fs=RATE, output="sos"), signal, axis=0)
    return float(decibels(np.sqrt(np.mean(highs**2))) - decibels(np.sqrt(np.mean(signal**2))))


def measure(path: str, overlap: float) -> dict:
    signal = decode(path)
    values = {
        "file": path,
        "seconds": len(signal) / RATE,
        "peak": float(decibels(np.abs(signal).max())),
        "clipped": int(np.sum((np.abs(signal[1:]) >= 0.999) & (np.abs(signal[:-1]) >= 0.999))),
        "loudness": loudness(path),
        "highs": high_share(signal),
        "longestSilence": longest_run(levels(signal) < SILENCE_DECIBELS),
        "edge": edge_jump(signal),
    }
    if overlap > 0:
        joined = seam(signal, overlap)
        middle = np.median(levels(signal))
        around = levels(joined)
        values |= {"seamClick": largest_click(joined), "seamLevel": float(np.median(around) - middle), "seamSilence": longest_run(around < SILENCE_DECIBELS)}
    return {name: round(value, 4) if isinstance(value, float) else value for name, value in values.items()}


if __name__ == "__main__":
    for argument in sys.argv[1:]:
        seconds, file = argument.split(":", 1)
        print(json.dumps(measure(file, float(seconds))))
