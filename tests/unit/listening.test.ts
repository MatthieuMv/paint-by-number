import { expect, test } from "bun:test";
import { HOUR, orchestration, perform, stageAt, stages, variationAt } from "../../tools/studies/music/arrangement";
import { sceneProgress } from "../../src/levels/starry-night/music/track";
import { blendAt, events, sections } from "../../src/levels/starry-night/music/orchestra";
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

test("the playable scene reaches every musical stage in both cuts", () => {
  for (const [total, entrances] of [
    [18, [0, 2, 5, 7, 12, 15, 17, 18]],
    [30, [0, 3, 8, 11, 19, 24, 28, 30]],
  ] as const) {
    const progression = Array.from({ length: total + 1 }, (_, count) => stageAt(sceneProgress(count, total)));
    expect(stages.map((_, index) => progression.indexOf(index))).toEqual([...entrances]);
  }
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

test("Evolving Debussy trades the viola melody for the complete orchestration", () => {
  expect(blendAt(0, 0).slice(2)).toEqual([0, 0, 0, 0]);
  expect(blendAt(65, 0).every(weight => weight > 0)).toBe(true);
  expect(blendAt(94, 0)[3]).toBeLessThan(blendAt(80, 0)[3]);
  const returns = new Set<string>();
  const passes = new Set<string>();
  for (let cycle = 0; cycle * CYCLE < HOUR; cycle++) {
    returns.add(JSON.stringify(blendAt(65, cycle * CYCLE)));
    const phrases = [0,12,21,31,39,51,60,70].map(i => blendAt(65, cycle * CYCLE + bars[i]!.start + .01));
    passes.add(JSON.stringify(phrases));
    for (const bar of bars) {
      const t = cycle * CYCLE + bar.start;
      expect(blendAt(100, t)).toEqual([1, 0, 1, 1, 1, 1]);
      for (const {at} of stages) {
        const mix = blendAt(at, t);
        expect(mix.every(g => g >= 0 && g <= 1) && mix[0] > 0).toBe(true);
        expect(mix[1] + mix[3]).toBeGreaterThan(.5);
        expect(mix[1] + mix[4]).toBeGreaterThan(.5);
      }
    }
  }
  expect(returns.size).toBeGreaterThanOrEqual(5);
  expect(passes.size).toBe(Math.ceil(HOUR / CYCLE));
});

test("the live score keeps all 964 Debussy notes and adds the string duo", () => {
  expect(events.filter(event => event.group !== "duo")).toHaveLength(964);
  expect(events.filter(event => event.group === "duo")).toHaveLength(154);
  expect(new Set(events.map(event => event.group))).toEqual(new Set(Object.keys(sections)));
  expect(events.every(({time, offset, speed, gains}, i) =>
    time >= (events[i-1]?.time ?? 0) && offset >= 0 && speed > 0 &&
    time + gains.at(-1)![0]! / 1000 <= CYCLE + .001 &&
    gains.every(([ms, gain], j) => gain! >= 0 && ms! > (gains[j-1]?.[0] ?? -1))
  )).toBe(true);
});
