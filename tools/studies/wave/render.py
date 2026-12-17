"""Pack Before the Tea Cools into short, reusable samples and a timed score."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

import imageio_ffmpeg
import numpy as np

from composition import PHRASES

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/pipeline"))
sys.path.insert(0, str(ROOT / "tools/studies/music/debussy"))
from build_wave_audio import koto, SCALE
from samples import MANIFEST, RATE, prepare, filter_audio

MUSIC = ROOT / "src/levels/great-wave/music"
AUDIO = ROOT / "public/audio/music/wave"
PITCH = {name: 12 * (1 + int(name[1])) + "C D EF G A B".index(name[0]) for name in [*SCALE, "E2", "F2"]}
# A bowed fifth opens out to a sixth or a third as the bass moves.
VOICING = {"A": ("A2", "A2", "E4"), "C": ("C3", "C3", "A3"),
           "F": ("F3", "F2", "C4"), "E": ("E3", "E2", "B3")}
CUES = {0: "On the boards", 2: "Two sails", 4: "The current turns", 7: "Fuji in the distance",
        9: "A lifted curtain", 12: "The plovers", 14: "A small bow"}


def compose():
    """Stretch the last beat of each breath, keeping every player on one clock."""
    notes, cues = [], []
    start = 0
    random = np.random.default_rng(1831)
    for index, (tempo, roots, melody, answer) in enumerate(PHRASES):
        if index in CUES:
            cues.append(dict(time=round(start, 5), name=CUES[index]))
        pulse = 60 / tempo
        anchors = np.array([0, 4, 8, 12, 14, 16])
        times = start + pulse * np.array([0, 4.05, 7.96, 11.92, 14, 16.38])

        def note(voice, pitch, beat, length, strength, joined=False):
            begin = np.interp(beat, anchors, times)
            end = np.interp(beat + length, anchors, times) if voice != "koto" else begin + length
            notes.append((max(0, begin + random.normal(0, .012)), voice, pitch, end - begin,
                          strength * random.uniform(.95, 1.05), joined))

        for bar, root in enumerate(roots):
            pluck, bass, third = VOICING[root]
            beat = bar * 4
            close = index == len(PHRASES) - 1 and bar == 3
            note("koto", pluck, beat, 4.2 * pulse, .91 if bar == 0 else .76)
            note("cello", bass, beat, 2.45 if close else 3.91, .85 if bar in (0, 2) else .74, bar > 0)
            # Delay the upper string until after the pluck. Leave a breath between pairs.
            if bar != 3 or index % 3:
                note("viola", third, beat + (.85 if bar % 2 == 0 else .12),
                     1.85 if close else (3.08 if bar % 2 == 0 else 3.35), .52 if bar % 2 else .61, bar % 2 == 1)
        for token in melody.split():
            position, pitch = token.split(":")
            strength = {"-": .48, "+": 1.04}.get(pitch[-1], .80)
            note("koto", pitch.rstrip("+-"), float(position), 3.3 * pulse, strength)
        last = -1
        for token in answer.split():
            position, pitch, length = token.split(":")
            beat = float(position)
            note("flute", pitch, beat, float(length), .83 if beat > last + .1 else .76, beat <= last + .1)
            last = beat + float(length)
        start = times[-1]
    return sorted(notes), cues, round(start, 5)


def export(folder):
    MUSIC.mkdir(parents=True, exist_ok=True)
    AUDIO.mkdir(parents=True, exist_ok=True)
    notes, cues, duration = compose()
    clips, events, sizes = {}, [], {}
    random = np.random.default_rng(1832)
    for time, voice, name, length, strength, joined in notes:
        pitch = PITCH[name.rstrip("~")]
        if voice == "koto":
            key = (voice, name)
            if key not in clips:
                wave = koto(name.rstrip("~"), .76, name.endswith("~"))
                wave = .18 * wave / np.sqrt(np.mean(wave[:RATE//2] ** 2))
                clips[key] = np.column_stack((wave, wave))
            speed = 1.
            skip = 0
            pan = np.clip((pitch - 60) / 70, -.24, .24)
            length = min(length, len(clips[key])/RATE - .01, duration - time)
            shape = [(0, 1), (.68, .94), (.85, .58), (1, 0)]
            gain = .272 * strength * 2 ** (-max(0, pitch - 69) / 26)
            group = "koto"
        else:
            root = min(map(int, MANIFEST[voice]), key=lambda value: abs(value - pitch))
            key = (voice, root)
            if key not in clips:
                wave = prepare(folder, voice, root)[0]
                wave = filter_audio(wave, 3400 if voice == "flute" else 2600, "lowpass")
                # Even out large recording-level changes while keeping the bow and breath.
                chunks = np.array_split(wave, len(wave)//(RATE//10))
                power = np.array([np.sqrt(np.mean(chunk**2)) for chunk in chunks])
                envelope = np.interp(np.arange(len(wave)), np.linspace(0, len(wave), len(power)), power)
                clips[key] = .13 * wave / np.clip(envelope[:, None], .44, 3.5) ** .88
            speed = 2 ** ((pitch - root + random.normal(0, .014)) / 12)
            skip = random.uniform(.30, .65) if joined else 0
            flute = voice == "flute"
            pan = {"cello": .23, "viola": -.27, "flute": -.07}[voice]
            early = min(time, .085 if flute else .14)
            time -= early
            length = min(length + early + (.16 if flute else .41), duration - time)
            attack = min(.32, ((.16 if joined else .25) if flute else .65) / length)
            release = min(.33, (.26 if flute else .70) / length)
            shape = [(0, 0), (attack*.4, .26), (attack, .88), (.49, 1),
                     (1-release, .81), (1-release*.38, .32), (1, 0)]
            gain = strength * (.3822 if flute else .3515) * 2 ** (-max(0, pitch - 72) / 19)
            group = "flute" if flute else "strings"
        sizes[key] = max(sizes.get(key, 0), skip + length * speed)
        events.append(dict(time=round(float(time), 5), group=group, speed=round(speed, 7), pan=round(float(pan), 2),
                           gains=[[round(fraction*length*1000), round(gain*value, 5)] for fraction, value in shape],
                           sample=key, skip=skip))
    starts, samples, cursor = {}, [], 0
    for key, size in sizes.items():
        count = int((size + .08) * RATE)
        wave = clips[key][:count].copy()
        assert len(wave) >= count - RATE*.1, key
        wave[-882:] *= np.linspace(1, 0, 882)[:,None]
        samples.append(np.pad(wave, ((0, count - len(wave)), (0, 0))))
        starts[key] = cursor / RATE
        cursor += count
    bank = np.concatenate(samples)
    scale = float(np.max(np.abs(bank))) / .86
    for event in events:
        key = event.pop("sample")
        event["offset"] = round(starts[key] + event.pop("skip"), 6)
        end = event["offset"] + event["gains"][-1][0] / 1000 * event["speed"]
        assert end < starts[key] + sizes[key] + .08, f"Note runs into next sample: {key}"
    events.sort(key=lambda event: event["time"])
    rows = ",\n".join(json.dumps(event, separators=(",", ":")) for event in events)
    header = dict(duration=duration, gain=round(scale, 7), cues=cues)
    (MUSIC / "score.json").write_text(json.dumps(header)[:-1] + ',"events":[\n' + rows + '\n]}\n')
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-f", "f32le", "-ar", str(RATE),
                    "-ac", "2", "-i", "-", "-ar", "32000", "-b:a", "112k", "-y", str(AUDIO / "veranda.mp3")],
                   input=(bank/scale).astype("f").tobytes(), check=True)
    print(len(events), "notes,", len(samples), "samples,", round(cursor/RATE, 2), "bank seconds,", duration, "score seconds")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=Path, default=ROOT / "tools/pipeline/source/debussy")
    export(parser.parse_args().samples)
