import { describe, expect, test } from "bun:test";
import { Mesh, Texture } from "three";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { HEIGHT, WIDTH, TILES, type Piece } from "../../src/levels/the-kiss/art";
import { theKissCard as card } from "../../src/levels/the-kiss/card";
import { ELEMENT_ORDER } from "../../src/levels/the-kiss/elements";
import { meadowLayout, UNIT } from "../../src/levels/the-kiss/meadowLayout";
import { buildMeadow } from "../../src/levels/the-kiss/scene";
import { CameraRig } from "../../src/scene/cameraRig";
import { Unfolding, shareOut } from "../../src/scene/unfolding";

const height = PAINTING_WIDTH / card.aspect;
function homeOf(w: number, h: number) {
  const rig = new CameraRig(height, card.maxSheetWidth);
  const insets = interfaceInsets(h);
  rig.resize(w, h, insets.top, insets.bottom);
  return rig.home;
}
function garden() {
  const { modules, elements, finale } = buildMeadow({ sky: new Texture(), atlas: new Texture() }, height);
  const module = modules[0]!;
  const unfolding = new Unfolding(elements, finale);
  const geometry = (module.objects[1] as Mesh).geometry;
  // Read the submitted quads back in reference pixels, including camera depth.
  function widths(name: Piece, distance: number) {
    const uv = geometry.getAttribute("uv"),
      positions = geometry.getAttribute("position");
    const result: number[] = [];
    const [left, top] = TILES[name];
    for (let vertex = 0; vertex < (geometry.drawRange.count / 6) * 4; vertex += 4) {
      if (Math.round(uv.getX(vertex) * WIDTH) !== left || Math.round((1 - uv.getY(vertex)) * HEIGHT) !== top) continue;
      const dx = positions.getX(vertex + 1) - positions.getX(vertex);
      const dy = positions.getY(vertex + 1) - positions.getY(vertex);
      result.push(Math.hypot(dx, dy) / UNIT / (1 - positions.getZ(vertex) / distance));
    }
    return result;
  }
  function restore(n: number, count: number) {
    unfolding.restore(n, count);
    module.update({ time: 0, awake: n / count, reducedMotion: true, zoom: 1, pixelRatio: 1, pixelsPerUnit: 36 });
  }
  return { module, elements, finale, restore, widths };
}
describe("The Hanging Meadow", () => {
  test("keeps the approved late reveals when Cosy groups brush strokes", () => {
    const cosy = shareOut(ELEMENT_ORDER, 21);
    expect(cosy[10]).toEqual(["petals", "chains"]);
    expect(cosy.slice(-5)).toEqual([["crown"], ["wisteria"], ["lastBranch"], ["cascade"], ["crescent"]]);
    expect(new Set(ELEMENT_ORDER).size).toBe(22);
    expect(shareOut(ELEMENT_ORDER, 22).every((group) => group.length === 1)).toBe(true);
  });

  test("every tile fits the atlas and only the two moon halves share a drawing", () => {
    const entries = Object.entries(TILES).filter(([name]) => name !== "moon");
    for (const [index, [name, [x, y, w, h]]] of entries.entries()) {
      expect(x + w).toBeLessThanOrEqual(WIDTH);
      expect(y + h).toBeLessThanOrEqual(HEIGHT);
      for (const [other, [a, b, c, d]] of entries.slice(0, index)) {
        expect(x + w <= a || a + c <= x || y + h <= b || b + d <= y, name + " overlaps " + other).toBe(true);
      }
    }
  });

  test("restores both palettes and clears the crescent and mirrored chain on restart", () => {
    const { module, elements, finale, restore, widths } = garden();
    const home = homeOf(390, 844);
    module.layout(home);
    for (const count of [21, 22]) {
      for (const n of [0, 2, 11, count - 2, count - 1, count, 0]) {
        restore(n, count);
        expect(elements.filter(({ entrance }) => entrance.isVisible).length).toBe(Math.round((n * 22) / count));
        expect(finale[0]!.entrance.isVisible).toBe(n === count);
        for (const name of ["moonLeft", "moonRight", "arc"] as const)
          expect(widths(name, home.distance)).toHaveLength(Number(n === count));
        expect(widths("petal", home.distance)).toHaveLength(n >= 11 ? 5 : 0);
        expect(widths("brush", home.distance)).toHaveLength(1);
      }
    }
  });
  test("the phone view brings the branches above the panel and the banks below it", () => {
    const wide = meadowLayout(homeOf(1280, 720), height);
    expect(wide.side).toBeCloseTo(407.7, 0);
    expect(wide.top).toBeCloseTo(103.94);
    expect(wide.bottom).toBeCloseTo(570.06);
    const phone = meadowLayout(homeOf(390, 844), height);
    expect(phone.top).toBeGreaterThan(wide.top);
    expect(phone.west.y).toBeGreaterThan(phone.bottom);
  });
  test("rotation and intermediate widths preserve the scale of repeated pieces", () => {
    const { module, restore, widths } = garden();
    for (let width = 320; width <= 1920; width += 20) {
      const home = homeOf(width, 720);
      module.layout(home);
      restore(22, 22);
      for (const [name, size] of [
        ["shelf", 530],
        ["bough", 620],
        ["brush", 214],
        ["clasp", 26],
        ["link", 10],
        ["flowers", 900],
      ] as const) {
        const sizes = widths(name, home.distance);
        expect(sizes.length).toBeGreaterThan(0);
        for (const actual of sizes) expect(actual).toBeCloseTo(size, 2);
      }
    }
  });
  for (const [width, screenHeight] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [412, 915],
    [768, 1024],
    [940, 940],
    [844, 390],
    [1280, 720],
    [2150, 730],
  ] as const) {
    test(`rewards land outside the portrait at ${width} × ${screenHeight}`, () => {
      const home = homeOf(width, screenHeight);
      const view = meadowLayout(home, height);
      for (const name of ELEMENT_ORDER) {
        const { x, y } = view.targets[name];
        expect(Math.abs(x)).toBeLessThan(home.width / 2);
        expect(Math.abs(y - home.centerY)).toBeLessThan(home.height / 2);
        expect(Math.abs(x) < PAINTING_WIDTH / 2 && Math.abs(y) < height / 2, name).toBe(false);
      }
    });
  }
});
