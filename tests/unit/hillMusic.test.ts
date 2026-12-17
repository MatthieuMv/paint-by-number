import { expect, test } from "bun:test";
import { sceneProgress } from "../../src/audio/liveScore";
import { ELEMENT_ORDER } from "../../src/levels/large-blue-horses/elements";
import { cues, duration, events, groups, hillLevels } from "../../src/levels/large-blue-horses/music/breath";

test("the foal appears to solo piano and all three voices keep growing through the last color", () => {
  for (const total of [18, 24]) {
    const mix = (count: number) => hillLevels(sceneProgress(count, total, ELEMENT_ORDER.length));
    expect(mix(0)).toEqual([.58, 0, 0]);
    expect(mix(1).slice(1)).toEqual([0, 0]);
    expect(mix(2)[1]).toBeGreaterThan(0);
    for (let count = 1; count <= total; count++) {
      const previous = mix(count - 1);
      mix(count).forEach((value, index) => {
        expect(value).toBeGreaterThanOrEqual(previous[index]!);
        if (count < total) expect(value).toBeLessThan(1);
      });
    }
    expect(mix(total)).toEqual([1, 1, 1]);
  }
  expect(hillLevels(31)[2]).toBe(0);
  expect(hillLevels(32)[2]).toBeGreaterThan(0);
});

test("the opening is five seven-second breaths, with a part for every voice across the seven passages", () => {
  expect(cues).toHaveLength(7);
  expect(cues[1]!.time).toBe(35);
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
      expect(note.time - ringingUntil).toBeLessThan(5);
      ringingUntil = Math.max(ringingUntil, release(note));
    }
  }
});

test("the bank covers the scheduled notes and the sustained voices start and end silently", () => {
  let previous = 0;
  for (const note of events) {
    expect(note.time).toBeGreaterThanOrEqual(previous);
    expect(note.offset).toBeGreaterThanOrEqual(0);
    expect(note.speed).toBeGreaterThan(0);
    if (note.group !== "piano") expect(note.gains[0]![1]).toBe(0);
    expect(note.gains.at(-1)![1]).toBe(0);
    expect(note.gains.every(([time, gain], index) => gain! >= 0 && (!index || time! > note.gains[index - 1]![0]!))).toBe(true);
    previous = note.time;
  }
});
