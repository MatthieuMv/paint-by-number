"""Three dry voices at the same A = 415 Hz as the title music."""
from pathlib import Path
import sys

import numpy as np

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/pipeline"))
from build_audio import RATE, filtered
from build_lute_audio import course, TUNING
from viola_organista import Note, play, tone

assert tone(69) == TUNING


def wheel_samples(roots):
    # Simulate the wheel once for all the keys so they share the same wooden body.
    stride = 6
    notes = [Note(index * stride, 4.85, root, .82, attack=.24) for index, root in enumerate(roots)]
    sound = filtered(play(notes, stride * len(notes)), 1750, "lowpass")
    bank = {}
    for index, root in enumerate(roots):
        start = stride * RATE * index
        wave = sound[start:start + int(4.85 * RATE)]
        # Keep the turns of the wheel, but let each written note have its own swell.
        power = [np.sqrt(np.mean(block**2)) for block in np.array_split(wave, 48)]
        envelope = np.interp(np.arange(len(wave)), np.linspace(0, len(wave), 48), power)
        bank[root] = .12 * wave / np.maximum(envelope[:, None], .1 * max(power)) ** .84
    return bank


def lute(root):
    sound = filtered(course(root, 3), 2800, "lowpass")
    return np.column_stack((sound, sound))


def recorder(root):
    """Breath at the edge of a wooden pipe, settling just above the lower voice."""
    random = np.random.default_rng(1503 + root)
    time = np.arange(5 * RATE) / RATE
    pitch = tone(root)
    pressure = np.interp(time, np.arange(0, 5.2, .15), random.normal(0, 1, 35))
    breath = filtered(random.normal(size=len(time)), (650, 3100), "bandpass")
    speed = 1 - .014 * np.exp(-time / .045) + .0007 * pressure + .0009 * np.sin(2 * np.pi * 4.4 * time)
    phase = np.cumsum(speed) * (2 * np.pi * pitch / RATE)
    color = np.sin(phase) + (.16 + .014 * pressure) * np.sin(2 * phase) + .12 * np.sin(3 * phase)
    edge = breath * (.052 + .42 * np.exp(-time / .064))
    sound = .18 * (color + edge) * (1 + .02 * pressure)
    return np.column_stack((sound, sound))
