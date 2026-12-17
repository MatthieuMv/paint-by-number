import { expect, test } from "bun:test";
import { sceneProgress } from "../../src/audio/liveScore";
import { ELEMENT_ORDER } from "../../src/levels/mona-lisa/elements";
import { cues, duration, events, groups, loggiaLevels } from "../../src/levels/mona-lisa/music/horizon";

test("the two cuts grow from the keyboard alone to the full trio at the bridge", () => {
  for (const total of [18, 23]) {
    const progress = (count: number) => sceneProgress(count, total, ELEMENT_ORDER.length);
    expect(progress(Math.ceil(total / 2))).toBe(53);
    expect(loggiaLevels(0)).toEqual([.58, 0, 0]);
    expect(loggiaLevels(progress(1)).slice(1)).toEqual([0, 0]);
    expect(loggiaLevels(progress(2))[1]).toBeGreaterThan(0);
    for (let count = 1; count <= total; count++) {
      const previous = loggiaLevels(progress(count - 1));
      loggiaLevels(progress(count)).forEach((value, index) => {
        expect(value).toBeGreaterThanOrEqual(previous[index]!);
        if (count < total) expect(value).toBeLessThan(1);
      });
    }
    expect(loggiaLevels(progress(total))).toEqual([1, 1, 1]);
  }
  expect(loggiaLevels(30)[2]).toBe(0);
  expect(loggiaLevels(31)[2]).toBeGreaterThan(0);
});

test("the recorder answers both statements of the twelve-note riddle", () => {
  expect(cues).toHaveLength(7);
  for (const group of ["wheel", "recorder"]) {
    const notes = events.filter(note => note.group === group && note.pan > 0);
    const opening = notes.slice(0, 12);
    const returnTime = cues.at(-1)!.time;
    const reprise = notes.filter(note => note.time >= returnTime - .1).slice(0, 12);
    expect(reprise).toHaveLength(12);
    for (const [index, note] of reprise.entries()) {
      // The keyboard starts at different points in each recording of a turning wheel.
      expect(note.offset).toBeCloseTo(opening[index]!.offset, 0);
      expect(note.speed).toBeCloseTo(opening[index]!.speed, 2);
    }
  }
});

test("all three layers stay present through the seven variations and across the loop", () => {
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
      expect(note.time - ringingUntil).toBeLessThan(2);
      ringingUntil = Math.max(ringingUntil, release(note));
      expect(note.gains[0]![1]).toBe(0);
      expect(note.gains.at(-1)![1]).toBe(0);
      expect(note.gains.every(([time, gain], index) => gain! >= 0 && (!index || time! > note.gains[index - 1]![0]!))).toBe(true);
    }
  }
});
