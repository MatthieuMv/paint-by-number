import { expect, test } from "bun:test";
import { HOUR, orchestration, perform, stageAt, stages, variationAt } from "../../tools/studies/music/arrangement";
import { bars, CYCLE } from "../../tools/studies/music/score";

test("the two passes of the score line up with the recorded downbeats", () => {
  expect(bars).toHaveLength(78);
  expect(bars[39]!.start).toBe(88.12);
  expect(bars.every(bar => bar.seconds > 0)).toBe(true);
  expect(bars.at(-1)!.start + bars.at(-1)!.seconds).toBe(CYCLE);
  expect(perform(0, 0, false).every(note => note.voice === "piano")).toBe(true);
});

test("instruments enter in the scene's order and thin out before moonlight", () => {
  expect(stages.map(stage => stage.at)).toEqual([0,10,27,37,64,80,94,100]);
  expect(orchestration(stageAt(65), "evolving").filter(Boolean)).toHaveLength(5);
  expect(orchestration(stageAt(99), "evolving").filter(Boolean)).toHaveLength(5);
  expect(orchestration(stageAt(100), "evolving").every(Boolean)).toBe(true);
  expect(orchestration(stageAt(100), "original").filter(Boolean)).toHaveLength(1);
});

test("an hour of evolving music varies even at fixed progress and schedules valid notes", () => {
  const opening = new Set<number>();
  for (let cycle = 0; cycle * CYCLE < HOUR; cycle++) {
    opening.add(variationAt(cycle * CYCLE));
    for (const stage of [0, 4, 6, 7]) {
      const notes = perform(cycle, stage, true);
      expect(notes.length).toBeGreaterThan(0);
      expect(notes.every((note, index) => note.duration > 0 && note.level > 0 &&
        note.time >= (notes[index - 1]?.time ?? cycle * CYCLE) && note.time < (cycle + 1) * CYCLE)).toBe(true);
    }
  }
  expect(opening.size).toBe(6);
});
