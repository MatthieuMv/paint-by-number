"""Pack reusable stereo samples and write the matching Web Audio score."""
import json
import subprocess

import imageio_ffmpeg
import numpy as np


def write_bank(score_path, audio_path, rate, duration, cues, events, clips, sizes):
    score_path.parent.mkdir(parents=True, exist_ok=True)
    audio_path.parent.mkdir(parents=True, exist_ok=True)
    starts, samples, cursor = {}, [], 0
    for key, size in sizes.items():
        count = int((size + .08) * rate)
        wave = clips[key][:count].copy()
        assert len(wave) >= count - rate*.1, key
        wave[-882:] *= np.linspace(1, 0, 882)[:,None]
        samples.append(np.pad(wave, ((0, count - len(wave)), (0, 0))))
        starts[key] = cursor / rate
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
    score_path.write_text(json.dumps(header)[:-1] + ',"events":[\n' + rows + '\n]}\n')
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-f", "f32le", "-ar", str(rate),
                    "-ac", "2", "-i", "-", "-ar", "32000", "-b:a", "112k", "-y", str(audio_path)],
                   input=(bank/scale).astype("f").tobytes(), check=True)
    print(len(events), "notes,", len(samples), "samples,", round(cursor/rate, 2), "bank seconds,", duration, "score seconds")
