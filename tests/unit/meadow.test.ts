import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { describe, expect, test } from "bun:test";
import { Texture } from "three";
import { theKissCard } from "../../src/levels/the-kiss/card";
import { loadHangingMeadow } from "../../src/levels/the-kiss/hangingMeadow";
import { MEADOW_ORDER } from "../../src/levels/the-kiss/elements";
import { meadowLayout } from "../../src/levels/the-kiss/meadowLayout";
import { CameraRig } from "../../src/scene/cameraRig";
import { Unfolding, shareOut } from "../../src/scene/unfolding";

describe("The Hanging Meadow", () => {
  test("keeps the approved late reveals when Cosy groups brush strokes", () => {
    const cosy = shareOut(MEADOW_ORDER, 21);
    expect(cosy[10]).toEqual(["petals", "chains"]);
    expect(cosy.slice(-5)).toEqual([["crown"], ["wisteria"], ["lastBranch"], ["cascade"], ["crescent"]]);
    expect(new Set(MEADOW_ORDER).size).toBe(22);
    expect(shareOut(MEADOW_ORDER, 22).every((group) => group.length === 1)).toBe(true);
  });

  test("a restored crescent appears only with a completed painting, and clears on restart", async () => {
    const build = await loadHangingMeadow({
      noise: new Texture(),
      loadTexture: async () => new Texture(),
      loadData: async () => { throw new Error("The meadow has no scene data file"); },
    });
    const { elements, finale } = build(PAINTING_WIDTH / theKissCard.aspect);
    const unfolding = new Unfolding(elements, finale);
    expect(finale.length).toBe(1);
    for (const count of [21, 22]) {
      for (const finished of [count - 1, count, 0, 2, 11]) {
        unfolding.restore(finished, count);
        expect(elements.filter(({ entrance }) => entrance.isVisible).length).toBe(Math.round(finished * 22 / count));
        expect(finale[0]!.entrance.isVisible).toBe(finished === count);
      }
    }
  });

  for (const [width, height] of [[360, 640], [390, 844], [412, 915], [768, 1024], [940, 940], [844, 390], [1280, 720]] as const) {
    test(`rewards land outside the portrait at ${width} × ${height}`, () => {
      const paintingHeight = PAINTING_WIDTH / theKissCard.aspect;
      const rig = new CameraRig(paintingHeight);
      rig.resize(width, height, 72, 118);
      const { home } = rig;
      const layout = meadowLayout(home, paintingHeight);
      for (const name of MEADOW_ORDER) {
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
