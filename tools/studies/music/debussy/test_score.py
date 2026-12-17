"""Check the transcription and the editable file delivered with the study."""

import unittest
from pathlib import Path

from mido import MidiFile

from orchestration import timestamps, transcribe
from export_live import duo


class DebussyTest(unittest.TestCase):
    def setUp(self):
        self.notes = transcribe()

    def pitches(self, bar, part):
        return [n.pitch for n in self.notes if n.bar == bar and n.part == part]

    def test_entrances(self):
        self.assertEqual({n.part for n in self.notes if n.bar == 1}, {"bass", "harp2"})
        self.assertEqual(self.pitches(5, "violin1"), [90, 78, 93, 81])
        self.assertFalse(self.pitches(5, "violin2"))  # Cue only
        self.assertEqual(self.pitches(5, "harp1"), [78, 74, 71, 66, 62, 59])
        self.assertEqual(self.pitches(9, "horn2"), [66])  # Written C sharp for horn in F
        self.assertEqual(self.pitches(22, "oboe"), [69, 71, 72])
        self.assertFalse(self.pitches(13, "flute1"))
        self.assertEqual(self.pitches(52, "flute1"), [78, 81])
        self.assertEqual(self.pitches(70, "horn1"), [62])

    def test_cadences(self):
        self.assertEqual(self.pitches(33, "violin2"), [61, 66])
        self.assertEqual(self.pitches(39, "viola"), [57, 66])
        self.assertEqual(self.pitches(78, "viola"), [50, 65])
        self.assertFalse(self.pitches(39, "cymbal"))
        self.assertEqual(self.pitches(78, "cymbal"), [49])

    def test_added_duo(self):
        parts = list(duo(self.notes))
        melody = [n for n in parts if n.part == "viola"]
        self.assertEqual(len(melody), 118)
        self.assertEqual([n.pitch for n in melody if n.bar == 5], [66, 69])
        self.assertEqual([n.pitch for n in melody if n.bar == 76], [53, 55])
        self.assertTrue(all(n.pitch >= (36 if n.part == "cello" else 48) for n in parts))
        self.assertTrue(all(a.start + a.length <= b.start for a, b in zip(melody, melody[1:])))

    def test_midi_matches_score_and_clock(self):
        midi = MidiFile(Path(__file__).with_name("debussy.mid"))
        self.assertEqual(len(midi.tracks), 16)
        self.assertAlmostEqual(midi.length, timestamps()[-1], places=4)
        actual = []
        for track in midi.tracks[1:]:
            playing = {}
            time = 0
            for event in track:
                time += event.time
                if event.type == "note_on":
                    self.assertNotIn(event.note, playing)
                    playing[event.note] = time
                elif event.type == "note_off":
                    actual.append((track.name, event.note, playing.pop(event.note), time))
            self.assertFalse(playing)
        ppq = midi.ticks_per_beat
        expected = [(n.part, n.pitch, round(n.start*ppq), round((n.start+n.length)*ppq))
                    for n in self.notes]
        self.assertCountEqual(expected, actual)


if __name__ == "__main__":
    unittest.main()
