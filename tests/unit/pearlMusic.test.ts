import { expect, test } from "bun:test";
import { sceneProgress } from "../../src/audio/liveScore";
import { ELEMENT_ORDER } from "../../src/levels/girl-with-a-pearl-earring/elements";
import { cues, duration, events, groups, pearlLevels } from "../../src/levels/girl-with-a-pearl-earring/music/thread";

test("the lute carries the opening and all three parts grow through the final color", () => {
  expect(pearlLevels(0)).toEqual([.6, 0, 0]);
  expect(pearlLevels(8)[1]).toBe(0);
  expect(pearlLevels(9)[1]).toBeGreaterThan(0);
  expect(pearlLevels(29)[2]).toBe(0);
  expect(pearlLevels(30)[2]).toBeGreaterThan(0);
  for (const total of [18, 24]) {
    let previous = pearlLevels(0);
    for (let count = 1; count <= total; count++) {
      const current = pearlLevels(sceneProgress(count, total, ELEMENT_ORDER.length));
      current.forEach((value, index) => {
        expect(value).toBeGreaterThanOrEqual(previous[index]!);
        if (count < total) expect(value).toBeLessThan(1);
      });
      previous = current;
    }
    expect(previous).toEqual([1, 1, 1]);
  }
});

test("each part plays in every passage with room to breathe across the loop", () => {
  expect(cues[0]!.time).toBe(0);
  expect(events[0]!.group).toBe("lute");
  for (const group of groups) {
    const notes = events.filter(note => note.group === group);
    for (const [index, cue] of cues.entries()) {
      const end = cues[index + 1]?.time ?? duration;
      expect(notes.some(note => note.time >= cue.time && note.time < end)).toBe(true);
    }
    // A held note can last most of a bar. Count silence from its release.
    const release = (note: typeof notes[number]) => note.time + note.gains.at(-1)![0]! / 1000;
    let ringingUntil = Math.max(...notes.map(release)) - duration;
    for (const note of notes) {
      expect(note.time - ringingUntil).toBeLessThan(5);
      ringingUntil = Math.max(ringingUntil, release(note));
    }
  }
});

test("the score scheduler can reach every attack and all notes release before the repeat", () => {
  let previous = 0;
  for (const note of events) {
    expect(note.time).toBeGreaterThanOrEqual(previous);
    expect(note.speed).toBeGreaterThan(0);
    expect(note.offset).toBeGreaterThanOrEqual(0);
    const release = note.gains.at(-1)!;
    expect(note.time + release[0]! / 1000).toBeLessThan(duration);
    expect(release[1]).toBe(0);
    expect(note.gains.every(([time, gain], index) => gain! >= 0 && (!index || time! > note.gains[index - 1]![0]!))).toBe(true);
    previous = note.time;
  }
});
