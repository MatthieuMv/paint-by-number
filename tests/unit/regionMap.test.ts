import { describe, expect, test } from "bun:test";
import { CUTS } from "../../src/levels/level";
import { decodePng } from "../../src/painting/decodePng";
import { RegionMap, type RegionLayout } from "../../src/painting/regionMap";

for (const cut of CUTS) {
  const folder = `${import.meta.dir}/../../public/paintings/starry-night/${cut}`;
  const layout = (await Bun.file(`${folder}/regions.json`).json()) as RegionLayout;
  const { colors } = (await Bun.file(`${folder}/palette.json`).json()) as { colors: string[] };
  const regionMap = new RegionMap(layout, await decodePng(await Bun.file(`${folder}/regions.png`).arrayBuffer()));

  describe(`${cut} region map`, () => {
    test("the decoded image matches the layout size", () => {
      expect([regionMap.image.width, regionMap.image.height]).toEqual([layout.width, layout.height]);
    });

    test("every label lies inside its own region", () => {
      layout.regions.forEach((region, index) => {
        expect(regionMap.regionAt(...region.label)).toBe(index);
      });
    });

    test("every color is used, and every region has a color", () => {
      const used = [...new Set(layout.regions.map((region) => region.color))].sort((first, second) => first - second);
      expect(used).toEqual(colors.map((_, index) => index));
    });

    test("points outside the painting have no region", () => {
      expect(regionMap.regionAt(-1, 10)).toBeNull();
      expect(regionMap.regionAt(10, layout.height)).toBeNull();
    });

    test("a near miss finds the accepted region", () => {
      const target = layout.regions.findIndex((region) => region.radius < 15);
      const [x, y] = layout.regions[target]!.label;
      const reach = layout.regions[target]!.radius * 3;
      const found = regionMap.nearestRegion(x + layout.regions[target]!.radius * 2, y, reach, (region) => region === target);
      expect(found).toBe(target);
      expect(regionMap.nearestRegion(x, y, reach, () => false)).toBeNull();
    });
  });
}
