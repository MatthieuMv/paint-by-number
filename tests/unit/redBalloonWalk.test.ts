import { describe, expect, test } from "bun:test";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { ELEMENT_ORDER } from "../../src/levels/red-balloon/elements";
import { fitOf, fitPlace, unfold } from "../../src/levels/red-balloon/sheetPlaces";
import { Walk } from "../../src/levels/red-balloon/walk";
import type { WalkData } from "../../src/levels/red-balloon/walkData";
import { CameraRig } from "../../src/scene/cameraRig";

const PAINTING_HEIGHT = (10 * 960) / 920;
/** In thousandths of a painting unit: less than the width of a finger on any screen. */
const LONGEST_STEP = 170;
const FRAME = 1 / 60;

const load = (name: string): Promise<WalkData> => Bun.file(`public/paintings/red-balloon/scene/line-${name}.json`).json();

describe("the line of Red Balloon", () => {
  test.each(["phone", "short", "wide"])("is never lifted: %s", async (name) => {
    const { x, y, moment, ends, pivots, middles, balloon } = await load(name);
    const steps = x.slice(1).map((value, index) => Math.hypot(value - x[index]!, y[index + 1]! - y[index]!));
    expect(Math.max(...steps)).toBeLessThan(LONGEST_STEP);
    expect(moment.every((value, index) => index === 0 || value >= moment[index - 1]!)).toBe(true);
    // The balloon begins where the hat ends.
    expect(Math.hypot(balloon.x[0]! - x.at(-1)!, balloon.y[0]! - y.at(-1)!)).toBeLessThan(LONGEST_STEP);
    for (const list of [ends, pivots, middles]) expect(list.length).toBe(ELEMENT_ORDER.length);
  });

  test.each([[390, 844], [360, 640], [412, 915], [820, 1180], [844, 390], [1280, 720], [1180, 820]])("every figure can be seen at %i by %i", async (width, height) => {
    const rig = new CameraRig(PAINTING_HEIGHT);
    const { top, bottom } = interfaceInsets(height);
    rig.resize(width, height, top, bottom);
    const fit = fitOf(rig.home);
    for (const middle of (await load(fit.layout.name)).middles) {
      const [across, up] = fitPlace(fit, middle);
      expect(Math.abs(across)).toBeLessThan(rig.home.width / 2);
      expect(Math.abs(up - rig.home.centerY)).toBeLessThan(rig.home.height / 2);
      // Nothing is hidden behind the canvas.
      expect(Math.abs(across) > 5 || Math.abs(up) > PAINTING_HEIGHT / 2).toBe(true);
    }
  });
});

describe("the finished town", () => {
  test.each([[390, 844], [360, 640], [820, 1180], [768, 1024], [1280, 720]])("takes more room at %i by %i, and stays on its sheet", async (width, height) => {
    const rig = new CameraRig(PAINTING_HEIGHT);
    const { top, bottom } = interfaceInsets(height);
    rig.resize(width, height, top, bottom);
    const resting = fitOf(rig.home);
    const finished = unfold(resting, 1);
    const [left, floor, sheetWidth, sheetHeight] = resting.layout.sheet;
    finished.sides.forEach((side, index) => expect(side).toBeGreaterThanOrEqual(resting.sides[index]!));
    for (const place of (await load(resting.layout.name)).middles) {
      const [x, y] = fitPlace(finished, place);
      expect(x > left && x < left + sheetWidth && y > floor && y < floor + sheetHeight).toBe(true);
    }
  });
});

describe("the walk", () => {
  const run = (walk: Walk, seconds: number): void => {
    for (let time = 0; time < seconds; time += FRAME) walk.update(FRAME);
  };

  test("draws the figures one after the other, then their colors", () => {
    const walk = new Walk();
    walk.setEnds(ELEMENT_ORDER.map((_, index) => (index + 1) * 2000));
    walk.update(FRAME);
    expect(walk.moment).toBe(0);
    walk.entrances[0]!.play();
    walk.entrances[1]!.play();
    run(walk, 1);
    expect(walk.entrances[0]!.presence).toBeGreaterThan(0);
    expect(walk.entrances[1]!.presence).toBe(0);
    expect(walk.washes[0]).toBe(0);
    run(walk, 8);
    expect(walk.moment).toBe(4);
    expect(walk.washes.slice(0, 3)).toEqual([1, 1, 0]);
  });

  test("keeps its walking pace when nothing waits", () => {
    const walk = new Walk();
    walk.setEnds(ELEMENT_ORDER.map((_, index) => (index + 1) * 4000));
    walk.update(FRAME);
    walk.entrances[0]!.play();
    run(walk, 2);
    expect(walk.moment).toBeCloseTo(2, 1);
  });

  // A computer, a slow phone, and a machine that draws two frames a second.
  test.each([1 / 60, 0.1, 0.5])("catches up when all colors are finished at once, with frames of %f s", async (frame) => {
    for (const name of ["phone", "short", "wide"]) {
      const walk = new Walk();
      walk.setEnds((await load(name)).ends);
      walk.update(0);
      for (const entrance of walk.entrances) entrance.play();
      let [time, last] = [0, 0];
      while (!walk.isComplete && time < 60) {
        walk.update(frame);
        time += frame;
        // In order, and never back.
        expect(walk.moment).toBeGreaterThanOrEqual(last);
        walk.entrances.forEach(({ presence }, figure) => expect(presence > 0 && figure > 0 ? walk.entrances[figure - 1]!.presence : 1).toBe(1));
        last = walk.moment;
      }
      expect(time).toBeLessThan(5 + 2 * frame);
      for (let dried = 0; dried < 3; dried += frame) walk.update(frame);
      expect(walk.washes.every((wash) => wash === 1)).toBe(true);
    }
  });

  test("ends the town when the painting is finished, even if the sparks have not landed", async () => {
    const walk = new Walk();
    walk.setEnds((await load("phone")).ends);
    walk.update(0);
    walk.entrances[0]!.play();
    for (let time = 0; time < 7; time += FRAME) walk.update(FRAME, true);
    expect(walk.isComplete).toBe(true);
  });

  test("is soon at its end when the colors come one after the other, faster than it walks", async () => {
    const walk = new Walk();
    walk.setEnds((await load("phone")).ends);
    walk.update(0);
    for (const entrance of walk.entrances) {
      entrance.play();
      run(walk, 0.3);
    }
    run(walk, 5.2);
    expect(walk.isComplete).toBe(true);
  });

  test("shows a saved town at once", () => {
    const walk = new Walk();
    walk.setEnds(ELEMENT_ORDER.map((_, index) => (index + 1) * 2000));
    walk.entrances.forEach((entrance, index) => entrance.show(index < 5));
    walk.update(0);
    expect(walk.moment).toBe(10);
    expect(walk.washes.filter((wash) => wash === 1).length).toBe(5);
  });
});
