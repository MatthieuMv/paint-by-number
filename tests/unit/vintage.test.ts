import { describe, expect, test } from "bun:test";
import { Mesh, Texture } from "three";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { HEIGHT, WIDTH, TILES, type Piece } from "../../src/levels/autumn/art";
import { autumnCard } from "../../src/levels/autumn/card";
import { ELEMENT_ORDER } from "../../src/levels/autumn/elements";
import { buildVintage } from "../../src/levels/autumn/scene";
import { UNIT, vintageLayout } from "../../src/levels/autumn/vintageLayout";
import { CameraRig } from "../../src/scene/cameraRig";
import { Unfolding, shareOut } from "../../src/scene/unfolding";

const height = PAINTING_WIDTH / autumnCard.aspect;
function homeOf(width: number, screenHeight: number) {
  const rig = new CameraRig(height, autumnCard.maxSheetWidth);
  const insets = interfaceInsets(screenHeight);
  rig.resize(width, screenHeight, insets.top, insets.bottom);
  return rig.home;
}

describe("The Last Vintage", () => {
  test("keeps the approved late reveals when Cosy groups brush strokes", () => {
    const cosy = shareOut(ELEMENT_ORDER, 18);
    expect(cosy.slice(-3)).toEqual([["lastSpill"], ["fallingLeaf", "distantSwallow"], ["swallow"]]);
    expect(new Set(ELEMENT_ORDER).size).toBe(23);
    expect(shareOut(ELEMENT_ORDER, 23).every((group) => group.length === 1)).toBe(true);
  });

  test("no cutout overlaps its neighbour", () => {
    const entries = Object.entries(TILES);
    for (const [index, [name, [x, y, width, rows]]] of entries.entries()) {
      expect(x + width).toBeLessThanOrEqual(WIDTH);
      expect(y + rows).toBeLessThanOrEqual(HEIGHT);
      for (const [other, [a, b, columns, lines]] of entries.slice(0, index)) {
        expect(x + width <= a || a + columns <= x || y + rows <= b || b + lines <= y, name + " overlaps " + other).toBe(true);
      }
    }
  });

  test("restores both baskets, the swallows and the same easel scale across rotation and restart", () => {
    const { modules, elements, finale } = buildVintage({ vista: new Texture(), atlas: new Texture() }, height);
    const unfolding = new Unfolding(elements, finale);
    const module = modules[0]!;
    const geometry = (module.objects[1] as Mesh).geometry;
    const positions = geometry.getAttribute("position");
    const uv = geometry.getAttribute("uv");
    function widths(name: Piece, distance: number) {
      const [left, top] = TILES[name];
      const result: number[] = [];
      for (let vertex = 0; vertex < (geometry.drawRange.count / 6) * 4; vertex += 4) {
        if (Math.round(uv.getX(vertex) * WIDTH) !== left || Math.round((1 - uv.getY(vertex)) * HEIGHT) !== top) continue;
        const dx = positions.getX(vertex + 1) - positions.getX(vertex);
        const dy = positions.getY(vertex + 1) - positions.getY(vertex);
        result.push(Math.hypot(dx, dy) / UNIT / (1 - positions.getZ(vertex) / distance));
      }
      return result;
    }
    for (const home of [homeOf(390, 844), homeOf(1280, 720), homeOf(844, 390)]) {
      module.layout(home);
      for (const count of [18, 23]) {
        for (const finished of [0, 2, 9, 12, 13, count - 1, count, 0]) {
          unfolding.restore(finished, count);
          module.update({ time: 0, awake: finished / count, reducedMotion: true, zoom: 1, pixelRatio: 1, pixelsPerUnit: 36 });
          const progress = Math.round(finished * 23 / count);
          expect(elements.filter(({ entrance }) => entrance.isVisible).length).toBe(progress);
          expect(widths("stand", home.distance)[0]).toBeCloseTo(466);
          expect(widths("empty", home.distance)).toHaveLength(progress >= 9 && progress < 13 ? 1 : 0);
          expect(widths("basket", home.distance)).toHaveLength(progress >= 13 ? 1 : 0);
          expect(widths("swallow", home.distance)).toHaveLength(Math.max(0, progress - 21));
          if (progress >= 16) expect(widths("ewer", home.distance)[0]).toBeCloseTo(159);
        }
      }
    }
  });

  for (const [width, screenHeight] of [[360, 640], [390, 844], [412, 915], [768, 1024], [940, 940], [844, 390], [1280, 720]] as const) {
    test(`rewards land outside the portrait at ${width} × ${screenHeight}`, () => {
      const home = homeOf(width, screenHeight);
      const view = vintageLayout(home, height);
      for (const mark of ELEMENT_ORDER) {
        const { x, y } = view.destination(mark);
        expect(Math.abs(x)).toBeLessThan(home.width / 2);
        expect(Math.abs(y - home.centerY)).toBeLessThan(home.height / 2);
        expect(Math.abs(x) < PAINTING_WIDTH / 2 && Math.abs(y) < height / 2, mark).toBe(false);
      }
    });
  }
});
