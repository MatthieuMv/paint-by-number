import { expect, test } from "bun:test";
import { sceneProgress } from "../../src/audio/liveScore";
import { ELEMENT_ORDER } from "../../src/levels/fighting-temeraire/elements";
import { cues, duration, events, groups, turnerLevels } from "../../src/levels/fighting-temeraire/music/astern";

test("the mist clears to solo harp and all three voices keep growing through the last color", () => {
  for (const total of [18, 24]) {
    const mix = (count: number) => turnerLevels(sceneProgress(count, total, ELEMENT_ORDER.length));
    expect(mix(0)).toEqual([.57, 0, 0]);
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
  expect(turnerLevels(29)[2]).toBe(0);
  expect(turnerLevels(30)[2]).toBeGreaterThan(0);
});

test("the opening harp repeats one note at the spacing of the ship’s bell", () => {
  const opening = events.filter(note => note.group === "harp" && note.time < 1);
  const first = opening[1]!, second = opening[2]!;
  expect(second.offset).toBe(first.offset);
  expect(second.speed).toBe(first.speed);
  expect(second.time - first.time).toBeCloseTo(.5, 1);
});

test("each part plays through the seven passages and returns across the loop", () => {
  expect(cues).toHaveLength(7);
  expect(cues[1]!.time).toBe(33.53);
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
      expect(note.time - ringingUntil).toBeLessThan(2.5);
      ringingUntil = Math.max(ringingUntil, release(note));
    }
  }
});

test("the notes are ordered and their envelopes start and end silently", () => {
  let previous = 0;
  for (const note of events) {
    expect(note.time).toBeGreaterThanOrEqual(previous);
    expect(note.offset).toBeGreaterThanOrEqual(0);
    expect(note.speed).toBeGreaterThan(0);
    expect(note.gains[0]![1]).toBe(0);
    expect(note.gains.at(-1)![1]).toBe(0);
    expect(note.gains.every(([time, gain], index) => gain! >= 0 && (!index || time! > note.gains[index - 1]![0]!))).toBe(true);
    previous = note.time;
  }
});
