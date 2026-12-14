import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { describe, expect, test } from "bun:test";
import { Texture } from "three";
import { autumnCard } from "../../src/levels/autumn/card";
import { loadLastVintage } from "../../src/levels/autumn/lastVintage";
import { vintageLayout, VINTAGE_MARKS } from "../../src/levels/autumn/vintageLayout";
import { CameraRig } from "../../src/scene/cameraRig";
import { Unfolding, shareOut } from "../../src/scene/unfolding";

describe("The Last Vintage", () => {
  test("keeps the approved late reveals when Cosy groups brush strokes", () => {
    const order = VINTAGE_MARKS.map(([name]) => name);
    const cosy = shareOut(order, 18);
    expect(cosy.slice(-3)).toEqual([["ewer"], ["spilledGrapes", "lastBunch"], ["swallow"]]);
    expect(new Set(order).size).toBe(23);
    expect(shareOut(order, 23).every((group) => group.length === 1)).toBe(true);
  });

  test("a restored swallow appears only with a completed painting, and clears on restart", async () => {
    const build = await loadLastVintage({
      noise: new Texture(),
      loadTexture: async () => new Texture(),
      loadData: async () => { throw new Error("The vineyard has no scene data file"); },
    });
    const { elements, finale } = build(PAINTING_WIDTH / autumnCard.aspect);
    const unfolding = new Unfolding(elements, finale);
    for (const count of [18, 23]) {
      for (const finished of [count - 1, count, 0, 2, 11]) {
        unfolding.restore(finished, count);
        expect(elements.filter(({ entrance }) => entrance.isVisible).length).toBe(Math.round(finished * 23 / count));
        expect(elements.at(-1)!.entrance.isVisible).toBe(finished === count);
      }
    }
  });

  for (const [width, height] of [[360, 640], [390, 844], [412, 915], [768, 1024], [940, 940], [844, 390], [1280, 720]] as const) {
    test(`rewards land outside the portrait at ${width} × ${height}`, () => {
      const paintingHeight = PAINTING_WIDTH / autumnCard.aspect;
      const rig = new CameraRig(paintingHeight);
      rig.resize(width, height, 72, 118);
      const { home } = rig;
      const layout = vintageLayout(home, paintingHeight);
      for (const mark of VINTAGE_MARKS) {
        const { x, y } = layout.point(mark);
        expect(Math.abs(x)).toBeLessThan(.5);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(1);
        const insideWidth = Math.abs(x * home.width) < PAINTING_WIDTH / 2;
        const insideHeight = Math.abs(home.centerY + (.5 - y) * home.height) < paintingHeight / 2;
        expect(insideWidth && insideHeight, mark[0]).toBe(false);
      }
    });
  }
});
