import { describe, expect, test } from "bun:test";
import { MOVEMENTS } from "../../src/levels/catalog";
import { CUTS } from "../../src/levels/level";
import { Entrance } from "../../src/scene/entrance";
import { shareOut, Unfolding } from "../../src/scene/unfolding";

const PAINTINGS = `${import.meta.dir}/../../public/paintings`;
const LEVELS = `${import.meta.dir}/../../src/levels`;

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

  // Every level lists its elements in `elements.ts`, which imports nothing, so no test needs a graphics card.
  for (const { card } of MOVEMENTS.flatMap(({ paintings }) => paintings)) {
    test(`${card.identifier} has something new for every color of both cuts`, async () => {
      const { ELEMENT_ORDER } = (await import(`${LEVELS}/${card.identifier}/elements`)) as { ELEMENT_ORDER: readonly string[] };
      expect(new Set(ELEMENT_ORDER).size).toBe(ELEMENT_ORDER.length);
      for (const cut of CUTS) {
        const { colors } = await Bun.file(`${PAINTINGS}/${card.identifier}/${cut}/palette.json`).json();
        expect(shareOut(ELEMENT_ORDER, colors.length).every((share) => share.length > 0)).toBe(true);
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
