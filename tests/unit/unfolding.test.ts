import { describe, expect, test } from "bun:test";
import { WAVE_ORDER } from "../../src/levels/great-wave/scene";
import { NIGHT_ORDER } from "../../src/levels/starry-night/scene";
import { Entrance } from "../../src/scene/entrance";
import { shareOut, Unfolding } from "../../src/scene/unfolding";

const PAINTINGS = `${import.meta.dir}/../../public/paintings`;

describe("sharing the scene out between the colors", () => {
  test("brings everything, in order, whatever the number of colors", () => {
    const elements = Array.from({ length: 20 }, (_, index) => index);
    for (const colorCount of [1, 7, 12, 19, 20]) {
      const shares = shareOut(elements, colorCount);
      expect(shares).toHaveLength(colorCount);
      expect(shares.flat()).toEqual(elements);
      const sizes = shares.map((share) => share.length);
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    }
  });

  for (const [painting, order] of Object.entries({ "great-wave": WAVE_ORDER, "starry-night": NIGHT_ORDER })) {
    test(`${painting} has something new for every color of both cuts`, async () => {
      expect(new Set(order).size).toBe(order.length);
      for (const cut of ["cosy", "detailed"]) {
        const { colors } = await Bun.file(`${PAINTINGS}/${painting}/${cut}/palette.json`).json();
        expect(shareOut(order, colors.length).every((share) => share.length > 0)).toBe(true);
      }
    });
  }
});

describe("unfolding scene", () => {
  const create = () => {
    const elements = Array.from({ length: 5 }, () => ({ entrance: new Entrance(1), destination: () => null as never }));
    const finale = { entrance: new Entrance(1), destination: () => null as never };
    return { elements, finale, unfolding: new Unfolding(elements, [finale]) };
  };
  const visible = (elements: { entrance: Entrance }[]) => elements.filter(({ entrance }) => entrance.isVisible).length;

  test("shows what was earned, and ends the same for every cut", () => {
    for (const colorCount of [2, 5]) {
      const { elements, finale, unfolding } = create();
      unfolding.restore(0, colorCount);
      expect(visible(elements)).toBe(0);
      unfolding.restore(1, colorCount);
      expect(visible(elements)).toBe(unfolding.broughtBy(1).length);
      expect(finale.entrance.isVisible).toBe(false);
      unfolding.restore(colorCount, colorCount);
      expect(visible([...elements, finale])).toBe(6);
    }
  });
});
