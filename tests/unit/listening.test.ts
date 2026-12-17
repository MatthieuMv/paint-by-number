import { expect, test } from "bun:test";
import { HOUR, orchestration, perform, stageAt, stages, variationAt } from "../../tools/studies/music/arrangement";
import { blendAt, layerBlend, layersAt, sections, withBass } from "../../tools/studies/music/layers";
import { sceneProgress } from "../../src/audio/liveScore";
import { ELEMENT_ORDER } from "../../src/levels/starry-night/elements";
import { groups, trioAt, trioBlend } from "../../src/levels/starry-night/music/arrangement";
import { events } from "../../src/levels/starry-night/music/orchestra";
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
    const progression = Array.from({ length: total + 1 }, (_, count) => stageAt(sceneProgress(count, total, ELEMENT_ORDER.length)));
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
  expect(blendAt(0)).toEqual([.69, .88, 0, 0, 0, 0]);
  expect(blendAt(5)[2]).toBeCloseTo(.21);
  expect(blendAt(65).every(weight => weight > 0)).toBe(true);
  expect(blendAt(94)[3]).toBeLessThan(blendAt(80)[3]);
  expect(blendAt(100)).toEqual([1, 0, 1, 1, 1, 1]);
  for (let progress = 0; progress <= 100; progress++) {
    const mix = blendAt(progress);
    expect(mix.every(gain => gain >= 0 && gain <= 1) && mix[0] > 0).toBe(true);
    expect(mix[1] + mix[3]).toBeGreaterThan(.5);
    expect(mix[1] + mix[4]).toBeGreaterThan(.5);
  }
});

test("Layered Debussy keeps a quieter foundation and builds both upper layers through the final quarter", () => {
  expect(layersAt(0)).toEqual([.55, 0, 0]);
  expect(layersAt(25)[2]).toBe(0);
  expect(layersAt(50)).toEqual([.55, .6, 1 / 3]);
  expect(layersAt(75)[1]).toBeLessThan(.85);
  expect(layersAt(75)[2]).toBeLessThan(.7);
  expect(layersAt(100)).toEqual([.55, 1, 1]);
  const opening = layerBlend(layersAt(0));
  const [chords, duo] = blendAt(0);
  expect(opening).toEqual([chords * .55, duo * .55, 0, 0, 0, 0]);
  let previous = opening;
  for (let progress = 1; progress <= 100; progress++) {
    const mix = layerBlend(layersAt(progress));
    expect(mix.slice(0, 2)).toEqual(opening.slice(0, 2));
    expect(mix.every((level, index) => level >= previous[index]! && level <= 1)).toBe(true);
    expect(mix[2]).toBeGreaterThan(previous[2]);
    if (progress > 25) expect(mix[4]).toBeGreaterThan(previous[4]);
    previous = mix;
  }
  expect(previous.every(level => level > 0)).toBe(true);
});

test("each layer has its own instruments and the foundation spans all 78 bars", () => {
  const mixes = [layerBlend([1, 0, 0]), layerBlend([0, 1, 0]), layerBlend([0, 0, 1])];
  const parts = mixes.map(mix => Object.keys(sections).filter((_, index) => mix[index]! > 0));
  expect(parts).toEqual([["foundation", "duo"], ["ripples", "horns"], ["violins", "winds"]]);
  for (const {start, seconds} of bars) {
    expect(events.some(event => parts[0]!.includes(event.group) && event.time >= start - .1 &&
      event.time < start + seconds - .1)).toBe(true);
  }
});

test("earlier listening room mixes keep bass and chords on one fader", () => {
  for (const mix of [blendAt(65), layerBlend(layersAt(100))]) {
    expect(withBass(mix)).toEqual([...mix, mix[0]]);
  }
});

test("Trio to orchestra opens with only the duo and plucked bass, then reaches unity on every bus", () => {
  const opening = trioBlend(trioAt(0));
  expect(opening).toEqual([0, .55, 0, 0, 0, 0, .55]);
  expect(trioBlend([0, 1, 0])).toEqual([1, 0, 1, 0, 0, 0, 0]);
  expect(trioBlend([0, 0, 1])).toEqual([0, 0, 0, 1, 1, 1, 0]);
  expect(events.filter(event => event.group === "bass")).toHaveLength(74);
  const trio = events.filter(event => event.group === "duo" || event.group === "bass");
  for (const {start, seconds} of bars) {
    // A bowed note can start just before its downbeat.
    expect(trio.some(event => event.time < start + seconds / 2 &&
      event.time + event.gains.at(-1)![0]! / 1000 > start + seconds / 4)).toBe(true);
  }
  let previous = opening;
  for (let progress = 1; progress <= 100; progress++) {
    const mix = trioBlend(trioAt(progress));
    expect(mix.every((level, index) => level >= previous[index]! && level <= 1)).toBe(true);
    previous = mix;
  }
  expect(previous).toEqual([1, 1, 1, 1, 1, 1, 1]);
});

test("the live score keeps all 964 Debussy notes and adds the string duo", () => {
  expect(events.filter(event => event.group !== "duo")).toHaveLength(964);
  expect(events.filter(event => event.group === "duo")).toHaveLength(154);
  expect(new Set(events.map(event => event.group))).toEqual(new Set<string>(groups));
  expect(events.every(({time, offset, speed, gains}, i) =>
    time >= (events[i-1]?.time ?? 0) && offset >= 0 && speed > 0 &&
    time + gains.at(-1)![0]! / 1000 <= CYCLE + .001 &&
    gains.every(([ms, gain], j) => gain! >= 0 && ms! > (gains[j-1]?.[0] ?? -1))
  )).toBe(true);
});
