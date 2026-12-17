import { expect, test } from "bun:test";
import { sceneProgress } from "../../src/audio/liveScore";
import { ELEMENT_ORDER } from "../../src/levels/great-wave/elements";
import { cues, duration, events, groups, waveLevels } from "../../src/levels/great-wave/music/veranda";

test("the koto carries the opening and all three parts grow through the last color", () => {
  expect(waveLevels(-1)).toEqual([.61, 0, 0]);
  expect(waveLevels(5)[1]).toBe(0);
  expect(waveLevels(30)[2]).toBe(0);
  expect(waveLevels(35).every(level => level > 0)).toBe(true);
  for (const colors of [12, 20]) {
    let previous = waveLevels(0);
    for (let count = 1; count <= colors; count++) {
      const levels = waveLevels(sceneProgress(count, colors, ELEMENT_ORDER.length));
      levels.forEach((value, i) => {
        expect(value).toBeGreaterThanOrEqual(previous[i]!);
        if (count < colors) expect(value).toBeLessThan(1);
      });
      previous = levels;
    }
    expect(previous).toEqual([1, 1, 1]);
  }
});

test("each layer has a part in every passage, including both sides of the repeat", () => {
  expect(cues[0]!.time).toBe(0);
  for (const group of groups) {
    const notes = events.filter(event => event.group === group);
    cues.forEach(({ time }, i) => {
      const end = cues[i + 1]?.time ?? duration;
      expect(notes.some(note => note.time >= time && note.time < end)).toBe(true);
    });
    let last = notes.at(-1)!.time - duration;
    for (const note of notes) {
      expect(note.time - last).toBeLessThan(8);
      last = note.time;
    }
  }
});

test("notes are ordered, have valid sample rates and release before the repeat", () => {
  let previous = 0;
  for (const note of events) {
    const length = note.gains.at(-1)![0]! / 1000;
    expect(note.time).toBeGreaterThanOrEqual(previous);
    expect(note.time + length).toBeLessThanOrEqual(duration);
    expect(note.offset).toBeGreaterThanOrEqual(0);
    expect(note.speed).toBeGreaterThan(0);
    expect(note.gains.at(-1)![1]).toBe(0);
    expect(note.gains.every(([time, gain], i) => gain! >= 0 && (!i || time! > note.gains[i - 1]![0]!))).toBe(true);
    previous = note.time;
  }
});
