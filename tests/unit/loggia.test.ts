import { describe, expect, test } from "bun:test";
import { Texture } from "three";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { monaLisaCard as card } from "../../src/levels/mona-lisa/card";
import type { LoggiaArt } from "../../src/levels/mona-lisa/details";
import { ELEMENT_ORDER } from "../../src/levels/mona-lisa/elements";
import { loggiaLayout, UNIT } from "../../src/levels/mona-lisa/loggiaLayout";
import { buildLoggia } from "../../src/levels/mona-lisa/scene";
import { CameraRig } from "../../src/scene/cameraRig";
import { shareOut, Unfolding } from "../../src/scene/unfolding";

const paintingHeight = PAINTING_WIDTH / card.aspect;
function homeOf(width: number, height: number) {
  const rig = new CameraRig(paintingHeight, card.maxSheetWidth);
  const { top, bottom } = interfaceInsets(height);
  rig.resize(width, height, top, bottom);
  return rig.home;
}

describe("The Loggia of Two Horizons", () => {
  test("keeps the approved hillside and late reveals when Cosy groups brush strokes", () => {
    const cosy = shareOut(ELEMENT_ORDER, 18);
    expect(cosy[5]).toEqual(["hillside", "lowerRoad"]);
    expect(cosy.slice(-5)).toEqual([["crags"], ["eastBank"], ["rightColumn"], ["piers", "flowers"], ["bridge"]]);
    expect(new Set(ELEMENT_ORDER).size).toBe(23);
    expect(shareOut(ELEMENT_ORDER, 23).every((group) => group.length === 1)).toBe(true);
  });

  test("the bridge clears the sitter on a phone without changing scale", () => {
    const wide = loggiaLayout(homeOf(1280, 720), paintingHeight);
    const phone = loggiaLayout(homeOf(390, 844), paintingHeight);
    expect(wide.river).toBeCloseTo(982);
    expect(wide.crossing).toBeCloseTo(424.94);
    expect(phone.crossing + 24).toBeLessThan(phone.top);
    expect(phone.crossing - 34).toBeGreaterThan(0);
    expect(phone.bottom - phone.top).toBeCloseTo(wide.bottom - wide.top);
    expect(phone.scrollY - 54).toBeGreaterThan(phone.bottom + 136);
    expect(phone.herbY - 46).toBeGreaterThan(phone.bottom + 136);
  });

  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [412, 915],
    [768, 1024],
    [940, 940],
    [844, 390],
    [1280, 720],
    [2150, 900],
  ] as const) {
    test(`rewards land outside the portrait at ${width} × ${height}`, () => {
      const home = homeOf(width, height);
      const layout = loggiaLayout(home, paintingHeight);
      for (const name of ELEMENT_ORDER) {
        const { x, y } = layout.targets[name];
        expect(Math.abs(x)).toBeLessThan(home.width / 2);
        expect(Math.abs(y - home.centerY)).toBeLessThan(home.height / 2);
        expect(Math.abs(x) < PAINTING_WIDTH / 2 && Math.abs(y) < paintingHeight / 2, name).toBe(false);
      }
    });
  }

  test("restores both cuts with the lift on the sheet and the reflection reserved for the last colour", () => {
    const texture = new Texture();
    const scene = buildLoggia(new Proxy({} as LoggiaArt, { get: () => texture }), paintingHeight);
    const module = scene.modules[0]!;
    const unfolding = new Unfolding(scene.elements, scene.finale);
    const visible = (name: string) => module.objects.filter((o) => o.name === name && o.visible);
    for (const home of [homeOf(390, 844), homeOf(1280, 720)]) {
      module.layout(home);
      for (const count of [18, 23]) {
        for (const n of [0, 2, 7, count - 2, count - 1, count, 0]) {
          unfolding.restore(n, count);
          module.update({ time: 0, awake: n / count, reducedMotion: true, zoom: 1, pixelRatio: 1, pixelsPerUnit: 36 });
          expect(visible("lift")).toHaveLength(2);
          for (const part of visible("lift")) {
            expect(part.position.z).toBeLessThan(0);
            expect(part.scale.x / (1 - part.position.z / home.distance)).toBeCloseTo(804 * 0.4 * UNIT);
          }
          expect(visible("bridge")).toHaveLength(Number(n >= count - (count === 18 ? 1 : 2)));
          expect(visible("rosemary")).toHaveLength(Number(n >= count - 1));
          expect(visible("reflection")).toHaveLength(Number(n === count));
        }
      }
    }
  });
});
