"""Small, pinned subset of VS Chamber Orchestra Community Edition (CC0).

All roots are concert MIDI keys. VSCO names middle C as C3 except on the harp.
Cache raw WAVs outside the app, and verify every download against its Git blob.
"""
from functools import lru_cache
import hashlib
import json
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly

LIBRARY = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
MANIFEST = json.loads(Path(__file__).with_name("samples.json").read_text())
RATE = 44100


def source(folder, sample):
    filename = folder / Path(sample["path"]).name
    if not filename.exists():
        folder.mkdir(parents=True, exist_ok=True)
        with urlopen(LIBRARY + quote(sample["path"]), timeout=60) as response:
            data = response.read()
    else:
        data = filename.read_bytes()
    if hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest() != sample["sha"]:
        raise ValueError(f"Unexpected sample content in {filename}")
    if not filename.exists():
        filename.write_bytes(data)
    return filename


def filter_audio(wave, frequency, kind):
    return sosfilt(butter(2, frequency, fs=RATE, btype=kind, output="sos"), wave, axis=0).astype("f")


@lru_cache(maxsize=80)
def prepare(folder, key, root):
    rate, sound = wavfile.read(source(folder, MANIFEST[key][str(root)]))
    wave = sound.astype("f")
    if wave.ndim == 1:
        wave = np.stack((wave, wave), axis=1)
    if rate != RATE:
        wave = resample_poly(wave, RATE, rate, axis=0)
    # Reject low rumble and trim only the silent lead-in, preserving the attack.
    wave = filter_audio(wave, 26 if key in ("harp","bass","bass2","cello") else 90, "highpass")
    window = int(.01 * RATE)
    energy = np.mean(wave[:len(wave)//window*window].reshape(-1, window*2)**2, axis=1)**.5
    strength = np.percentile(energy[:120], 85)
    onset = int(np.argmax(energy > strength * .045))
    start = max(0, onset - 1) * window
    wave = wave[start:] / strength
    # Match the temperaments of the independently recorded harps and bass.
    # Estimate the fundamental from several partials, since the low strings
    # often have a stronger third or fourth harmonic than their fundamental.
    correction = 0
    if key in ("harp","bass","bass2"):
        length = min(len(wave), 2 * RATE)
        spectrum = abs(np.fft.rfft(wave[:length].mean(axis=1) * np.hanning(length), 8 * RATE))
        pitch = 440 * 2 ** ((root - 69) / 12)
        offsets = np.arange(-30, 31)
        bins = np.round(pitch * 8 * 2 ** (offsets[:,None] / 1200) * np.arange(1,8)).astype(int)
        correction = offsets[spectrum[bins].sum(axis=1).argmax()]
    return wave, correction


def sample(folder, key, pitch, seconds, cents, skip=0):
    start = int(skip * RATE)
    count = int(RATE * seconds)
    # The long tied notes must retain their sustain through the final bar.
    for root in sorted(map(int, MANIFEST[key]), key=lambda value: abs(value-pitch)):
        wave, correction = prepare(folder, key, root)
        step = 2 ** ((pitch - root + (cents - correction) / 100) / 12)
        if key in ("bass", "bass2", "harp", "cymbal") or start + count * step < len(wave) - .6 * RATE:
            break
    else:
        raise ValueError(f"No usable sustain on {key} {pitch}")
    # Fractional resampling, with a gentle anti-alias rolloff on upward shifts.
    positions = start + np.arange(count) * step
    frames = positions.astype(int)
    fraction = (positions - frames).astype("f")[:,None]
    stop = min(len(wave), frames[-1]+2)
    if stop < frames[-1]+2:
        if key not in ("bass", "bass2", "harp", "cymbal"):
            raise ValueError(f"Short sustain on {key} {pitch} from {root}")
        wave = np.pad(wave, ((0,frames[-1]+2-stop),(0,0)))
    if step > 1.04:
        wave = filter_audio(wave[:frames[-1]+2], 18500/step, "lowpass")
    return wave[frames]*(1-fraction) + wave[frames+1]*fraction, root, step
