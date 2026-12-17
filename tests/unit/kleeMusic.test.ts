import { expect, test } from "bun:test";
import { sceneProgress } from "../../src/audio/liveScore";
import { ELEMENT_ORDER } from "../../src/levels/red-balloon/elements";
import { cues, duration, events, groups, kleeLevels } from "../../src/levels/red-balloon/music/sky";

test("the two cuts grow from the bars alone to the full trio at the star", () => {
  for (const total of [18, 24]) {
    const progress = (count: number) => sceneProgress(count, total, ELEMENT_ORDER.length);
    expect(progress(Math.ceil(total / 2))).toBe(50);
    expect(kleeLevels(0)).toEqual([.58, 0, 0]);
    expect(kleeLevels(progress(1)).slice(1)).toEqual([0, 0]);
    expect(kleeLevels(progress(2))[1]).toBeGreaterThan(0);
    for (let count = 1; count <= total; count++) {
      const previous = kleeLevels(progress(count - 1));
      kleeLevels(progress(count)).forEach((value, index) => {
        expect(value).toBeGreaterThanOrEqual(previous[index]!);
        if (count < total) expect(value).toBeLessThan(1);
      });
    }
    expect(kleeLevels(progress(total))).toEqual([1, 1, 1]);
  }
  expect(kleeLevels(30)[2]).toBe(0);
  expect(kleeLevels(31)[2]).toBeGreaterThan(0);
});

test("the opening wooden bars return in the last passage", () => {
  expect(cues).toHaveLength(7);
  const bars = events.filter(note => note.group === "bars");
  const phrase = (start: number) => bars.filter(note => note.time >= start - .04 && note.time < start + 3.25);
  const opening = phrase(0);
  const reprise = phrase(cues.at(-1)!.time);
  // Each bar has its own sample. Allow the mallets to land in either order.
  const pitches = (notes: typeof bars) => notes.map(note => note.offset).sort();
  expect(opening.length).toBeGreaterThan(4);
  expect(pitches(reprise)).toEqual(pitches(opening));
});

test("all three layers stay present through the seven passages and across the loop", () => {
  for (const group of groups) {
    const notes = events.filter(note => note.group === group);
    for (const [index, cue] of cues.entries()) {
      const end = cues[index + 1]?.time ?? duration;
      expect(notes.some(note => note.time >= cue.time && note.time < end)).toBe(true);
    }
    const release = (note: typeof notes[number]) => note.time + note.gains.at(-1)![0]! / 1000;
    let ringingUntil = Math.max(...notes.map(release)) - duration;
    expect(ringingUntil).toBeLessThan(0);
    for (const note of notes) {
      expect(note.time - ringingUntil).toBeLessThan(1);
      ringingUntil = Math.max(ringingUntil, release(note));
      expect(note.gains[0]![1]).toBe(0);
      expect(note.gains.at(-1)![1]).toBe(0);
      expect(note.gains.every(([time, gain], index) => gain! >= 0 && (!index || time! > note.gains[index - 1]![0]!))).toBe(true);
    }
  }
});
