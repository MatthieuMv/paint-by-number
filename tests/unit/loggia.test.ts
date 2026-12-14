import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { describe, expect, test } from "bun:test";
import { LOGGIA_ORDER } from "../../src/levels/mona-lisa/elements";
import { loggiaLayout } from "../../src/levels/mona-lisa/loggiaLayout";
import { CameraRig } from "../../src/scene/cameraRig";
import { shareOut } from "../../src/scene/unfolding";

describe("The Loggia of Two Horizons", () => {
  test("keeps the approved late reveals when Cosy groups brush strokes", () => {
    const cosy = shareOut(LOGGIA_ORDER, 18);
    expect(cosy[5]).toEqual(["cypresses", "lowerRoad"]);
    expect(cosy.slice(-5)).toEqual([["crags"], ["eastBank"], ["rightColumn"], ["piers", "flowers"], ["bridge"]]);
    expect(new Set(LOGGIA_ORDER).size).toBe(23);
    expect(shareOut(LOGGIA_ORDER, 23).every((group) => group.length === 1)).toBe(true);
  });

  for (const [width, height] of [[360, 640], [390, 844], [412, 915], [768, 1024], [940, 940], [844, 390], [1280, 720]] as const) {
    test(`rewards land outside the portrait at ${width} × ${height}`, () => {
      const paintingHeight = PAINTING_WIDTH * 1387 / 920;
      const rig = new CameraRig(paintingHeight);
      rig.resize(width, height, 72, 118);
      const { home } = rig;
      const layout = loggiaLayout(home, paintingHeight);
      for (const name of LOGGIA_ORDER) {
        const { x, y } = layout.point(name);
        expect(Math.abs(x)).toBeLessThan(.5);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(1);
        const insideWidth = Math.abs(x * home.width) < PAINTING_WIDTH / 2;
        const insideHeight = Math.abs(home.centerY + (.5 - y) * home.height) < paintingHeight / 2;
        expect(insideWidth && insideHeight, name).toBe(false);
      }
    });
  }
});
