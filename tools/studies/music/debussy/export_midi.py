"""Export concert-pitch MIDI for editing. Requires mido 1.3.3."""
from pathlib import Path
from mido import Message, MetaMessage, MidiFile

from orchestration import timestamps, transcribe

# Zero-based GM program numbers. Track 10 is reserved for percussion.
PROGRAMS = {
    "violin1": 48, "violin2": 48, "viola": 41, "cello": 42, "bass": 45,
    "flute1": 73, "flute2": 73, "oboe": 68, "horn1": 60, "cymbal": None,
    "horn2": 60, "horn3": 60, "horn4": 60, "harp1": 46, "harp2": 46,
}
PPQ = 480


def export():
    midi = MidiFile(type=1, ticks_per_beat=PPQ)
    conductor = midi.add_track("Satie - Gymnopedie No. 1 / Claude Debussy")
    conductor.append(MetaMessage("time_signature", numerator=3, denominator=4))
    conductor.append(MetaMessage("key_signature", key="D"))
    clock = timestamps()
    for i, start in enumerate(clock[:-1]):
        tempo = round((clock[i+1] - start) * 1_000_000 / 3)
        conductor.append(MetaMessage("set_tempo", tempo=tempo, time=3*PPQ if i else 0))
    conductor.append(MetaMessage("end_of_track", time=3*PPQ))

    notes = transcribe()
    for channel, (part, program) in enumerate(PROGRAMS.items()):
        track = midi.add_track(part)
        if program is not None:
            track.append(Message("program_change", channel=channel, program=program))
        events = []
        for note in notes:
            if note.part != part:
                continue
            velocity = round(note.expression * (32 if part == "cymbal" else 66))
            events.append((round(note.start*PPQ), velocity, note.pitch))
            events.append((round((note.start+note.length)*PPQ), 0, note.pitch))
        previous = 0
        # Release before a repeated pitch attacks on the same tick.
        for tick, velocity, pitch in sorted(events):
            track.append(Message("note_on" if velocity else "note_off", channel=channel,
                                 note=pitch, velocity=velocity, time=tick-previous))
            previous = tick
    midi.save(Path(__file__).with_name("debussy.mid"))


if __name__ == "__main__":
    export()
