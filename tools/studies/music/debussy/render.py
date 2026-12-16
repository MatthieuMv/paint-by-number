"""Render the study from the digital orchestral score and CC0 sample library."""

import argparse
from dataclasses import dataclass
from pathlib import Path
import re
import subprocess

import imageio_ffmpeg
import numpy as np
from scipy.signal import fftconvolve

from orchestration import timestamps, transcribe
from samples import RATE, filter_audio, sample

HERE = Path(__file__).parent.resolve()
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
# Keep the original gain through balance revisions so the unchanged parts
# stay at the same playback level. This includes the first mix's -7.3 dB trim.
MIX_GAIN = .0306072
# Relative section balances and seats as heard from the stalls.
SEATS = {
    "violin1": (1.15, -.49), "violin2": (.91, -.26), "viola": (.76, .17),
    "cello": (1.05, .39), "bass": (.99, .33), "oboe": (1.16, .08),
    "flute1": (.77, -.15), "flute2": (.74, -.06),
    "horn1": (.85, -.30), "horn2": (.76, -.22), "horn3": (.85, -.16), "horn4": (.76, -.08),
    "harp1": (.73, -.34), "harp2": (.79, .26), "cymbal": (.14, .20),
}


@dataclass
class Take:
    # The listening room can replay the same performance note by note.
    key: str
    root: int
    speed: float
    skip: float
    pan: float
    cutoff: float
    envelope: np.ndarray


def sound(folder, note, duration, random):
    part = note.part
    key = part.rstrip("1234")
    level, position = SEATS[part]
    cents = random.normal(0, 1.7)
    articulation = note.articulation
    skip = cutoff = 0
    correction = 1
    if key in ("harp", "bass", "cymbal"):
        early = 0
        if key == "bass":
            if note.bar % 4 >= 2:
                key = "bass2"
            length = min(duration + .42, 1.34)
        elif key == "harp":
            length = min(3.55, duration + 1.03)
            if note.pitch < 50:
                level *= 1.21
        else:
            length = 4.1
        wave, root, speed = sample(folder, key, note.pitch, length, cents)
        time = np.arange(len(wave)) / RATE
        fade = .48 if key.startswith("bass") else length * .35
        shape = np.clip((length-time)/fade, 0, 1)**1.4 * np.clip(time/.004, 0, 1)
        if articulation == "harmonic":
            cutoff = 1800
        if key == "harp" and note.pitch > 76:
            level *= .8
    else:
        strings = key in ("violin","viola","cello")
        if articulation == "stopped":
            key = "muted"
        # Overlap bow changes. Wind slurs start from the sustained portion of
        # the sample, preserving a short natural intake at each new phrase.
        joined = articulation == "legato"
        skip = random.uniform(.26,.64) if joined else 0
        # The two unison flutes use different portions of the same recording.
        if part == "flute2":
            skip += .56
        early = .104 if strings else .063
        release = .24 if strings else .145
        if articulation == "tenuto":
            duration *= .89
            release = .29
        if note.bar >= 77:
            release = .38
        length = duration + early + release
        wave, root, speed = sample(folder, key, note.pitch, length, cents, skip)
        time = np.arange(len(wave)) / RATE
        # Even out swell differences between recorded notes before shaping
        # the bow or breath across the phrase. Preserve the player's vibrato.
        step = int(RATE * .085)
        rms = np.array([np.sqrt(np.mean(chunk**2)) for chunk in np.array_split(wave, max(1,len(wave)//step))])
        balance = np.interp(time, np.linspace(0,length,len(rms)), rms)
        correction = np.clip(balance, .45, 4.5)**.77
        wave /= correction[:,None]
        attack = early + (.05 if joined else .11)
        if key == "violin":
            # Keep the inner chords intact. Ease the bow onset and take the
            # edge off the upper octave, particularly the pitch-shifted notes.
            register = np.clip((note.pitch - 67) / 21, 0, 1)
            attack += .085 * register
            level *= 2 ** (-max(0, note.pitch - 74) / 17 - register)
            cutoff = 5200 / (1 + 1.5 * register)
        shape = np.sin(np.minimum(time/attack, 1)*np.pi/2)**1.6
        shape *= np.sin(np.clip((length-time)/(release*1.35), 0, 1)*np.pi/2)**1.6
        if articulation in ("accent", "stopped"):
            shape *= .56 + .75 * np.exp(-time/.67)
        else:
            shape *= .83 + .22*np.sin(np.pi * time/length)
        if note.bar in (9,18,48,57) and part.startswith(("violin","flute")):
            shape *= np.linspace(1,.52,len(wave))
        if note.bar >= 77:
            shape *= np.linspace(1,.5,len(wave))
        if key == "oboe":
            cutoff = 5000
        if key == "flute":
            cents_offset = -1 if part == "flute1" else 1
            position += cents_offset * .04
    level *= note.expression * random.uniform(.965,1.035)
    if cutoff:
        wave = filter_audio(wave, cutoff, "lowpass")
    take = Take(key, root, speed, skip, position, cutoff, shape * level / correction)
    pan = np.sqrt([1 - position, 1 + position])
    center = wave.mean(axis=1, keepdims=True)
    stereo = center + .52 * (wave-center)
    return (stereo * (shape * level)[:,None] * pan).astype("f"), early, take


def reflections(random):
    # Direct sound, early wall reflections, then a diffuse stereo tail.
    length = int(2.8 * RATE)
    time = np.arange(length) / RATE
    for channel in range(2):
        impulse = random.normal(size=length) * np.exp(-time*2.88) * np.clip((time-.029)/.051,0,1)
        impulse = filter_audio(impulse, 4900, "lowpass")
        impulse = filter_audio(impulse, 145, "highpass")
        impulse *= .46 / np.linalg.norm(impulse)
        for delay, gain in [(.021,.145),(.037,.112),(.058,-.084),(.084,.071)]:
            impulse[int((delay + random.uniform(-.003,.003))*RATE)] += gain
        yield impulse


def hall(dry, random):
    wet = np.zeros_like(dry)
    for channel, impulse in enumerate(reflections(random)):
        source = .67*dry[:,channel] + .33*dry[:,1-channel]
        wet[:,channel] = fftconvolve(source, impulse)[:len(dry)]
    return dry + wet


def play_score(folder, notes, random):
    downbeats = timestamps()
    assert len(downbeats) == 79
    # Let the final chord die away before the return to bar one.
    downbeats[-1] -= 1.36
    clock = lambda offset: float(np.interp(offset/3, np.arange(79), downbeats))
    for note in notes:
        start = clock(note.start)
        end = clock(note.start + note.length)
        wave, early, take = sound(folder, note, end-start, random)
        offset = round((start - early + random.uniform(-.009,.009)) * RATE)
        if note.part.startswith("harp") and note.beat == 2:
            offset += round((note.pitch-62) * .0016 * RATE)
        yield note, max(0, offset), wave, take


def performance(folder):
    random = np.random.default_rng(1898)
    dry = np.zeros((int(timestamps()[-1] * RATE),2), dtype="f")
    parts = {}
    for note, offset, wave, _ in play_score(folder, transcribe(), random):
        wave = wave[:len(dry)-offset]
        dry[offset:offset+len(wave)] += wave
        parts[note.part] = parts.get(note.part,0) + np.mean(wave**2) * len(wave)
    print("Relative energy by part (dB)")
    for part, power in sorted(parts.items()):
        print(part, round(10*np.log10(power/sum(parts.values())),1))
    result = hall(dry, random)
    result = filter_audio(result, 32, "highpass")
    result[:441] *= np.linspace(0,1,441)[:,None]
    result[-RATE:] *= np.linspace(1,0,RATE)[:,None]**1.4
    return result * MIX_GAIN


def encode(wave):
    # Only reduce gain if a future mix exceeds the true peak ceiling.
    command = [FFMPEG, "-hide_banner", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]
    report = subprocess.run(command + ["-af", "ebur128=peak=true", "-f", "null", "-"],
                            input=wave.tobytes(), capture_output=True, check=True).stderr.decode()
    loudness = float(re.findall(r"I:\s+(-?[\d.]+) LUFS",report)[-1])
    peak = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS",report)[-1])
    gain = min(0, -1.6 - peak)
    print(f"Before encoding: {loudness} LUFS, {peak} dBTP. Applying {gain:.1f} dB.")
    subprocess.run(command + ["-loglevel","error","-y","-af",f"volume={gain}dB","-b:a","192k",
                              str(HERE / "debussy.mp3")], input=wave.tobytes(), check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=HERE.parents[2] / "pipeline/source/debussy")
    encode(performance(parser.parse_args().samples))
