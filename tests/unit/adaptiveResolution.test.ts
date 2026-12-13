import { describe, expect, test } from "bun:test";
import { RESOLUTION } from "../../src/config/sceneConfig";
import { AdaptiveResolution } from "../../src/core/adaptiveResolution";

const SMOOTH = 16.7;
const SLOW = 33.4;

function play(resolution: AdaptiveResolution, samples: number, slowShare = 0): void {
  const slowFrames = Math.round(RESOLUTION.sampleSize * slowShare);
  for (let sample = 0; sample < samples; sample++) for (let frame = 0; frame < RESOLUTION.sampleSize; frame++) resolution.addFrame(frame < slowFrames ? SLOW : SMOOTH);
}

describe("adaptive resolution", () => {
  test("starts at the sharpness of the screen, within the limit", () => {
    expect(new AdaptiveResolution(2.8).pixelRatio).toBe(RESOLUTION.maximumPixelRatio);
    expect(new AdaptiveResolution(1.5).pixelRatio).toBe(1.5);
  });

  test("ignores isolated hiccups, however long", () => {
    const resolution = new AdaptiveResolution(2);
    for (let frame = 0; frame < 600; frame++) resolution.addFrame(frame % 30 === 0 ? 200 : SMOOTH);
    expect(resolution.pixelRatio).toBe(2);
  });

  test("lowers the resolution while the device struggles, down to the limit", () => {
    const resolution = new AdaptiveResolution(2);
    play(resolution, 1, 0.5);
    expect(resolution.pixelRatio).toBeCloseTo(2 * RESOLUTION.stepFactor);
    play(resolution, 10, 1);
    expect(resolution.pixelRatio).toBe(RESOLUTION.minimumPixelRatio);
  });

  test("comes back to the sharpest picture once the device is at ease", () => {
    const resolution = new AdaptiveResolution(2);
    play(resolution, 3, 1);
    play(resolution, RESOLUTION.patience * 3);
    expect(resolution.pixelRatio).toBe(2);
  });

  test("waits longer after a failed attempt", () => {
    const resolution = new AdaptiveResolution(2);
    play(resolution, 1, 1);
    const held = resolution.pixelRatio;
    play(resolution, RESOLUTION.patience);
    expect(resolution.pixelRatio).toBe(2);
    play(resolution, 1, 1);
    play(resolution, RESOLUTION.patience);
    expect(resolution.pixelRatio).toBeCloseTo(held);
    play(resolution, RESOLUTION.patience);
    expect(resolution.pixelRatio).toBe(2);
  });
});
