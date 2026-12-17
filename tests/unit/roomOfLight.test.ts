import { expect, test } from "bun:test";
import { Texture } from "three";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { girlWithAPearlEarringCard as card, PANEL_WIDTH } from "../../src/levels/girl-with-a-pearl-earring/card";
import type { RoomArt } from "../../src/levels/girl-with-a-pearl-earring/details";
import { ELEMENT_ORDER } from "../../src/levels/girl-with-a-pearl-earring/elements";
import { lightLayout, UNIT } from "../../src/levels/girl-with-a-pearl-earring/lightLayout";
import { buildRoom } from "../../src/levels/girl-with-a-pearl-earring/scene";
import { CameraRig } from "../../src/scene/cameraRig";
import { shareOut, Unfolding } from "../../src/scene/unfolding";

const height = 10 / card.aspect;
function homeOf(w: number, h: number) {
  const rig = new CameraRig(height, card.maxSheetWidth);
  const { top, bottom } = interfaceInsets(h);
  rig.resize(w, h, top, bottom);
  return rig.home;
}

test("the approved wide view and the phone use the same scale relative to the sheet", () => {
  const wide = lightLayout(homeOf(1280, 720), height);
  expect(wide.w).toBeCloseTo(1280);
  expect(wide.bottom).toBeCloseTo(570.06);
  expect(wide.sill).toBeCloseTo(wide.bottom - 117);
  const phone = lightLayout(homeOf(390, 844), height);
  expect(phone.h).toBeCloseTo(990);
  expect(phone.sill).toBeGreaterThan(phone.top);
  expect(phone.jug).toBeGreaterThan(55);
  expect(phone.foot - 213).toBeGreaterThan(phone.bottom);
  expect(phone.pearls - 107).toBeGreaterThan(phone.jug + 72);
});

test.each([
  [320, 568],
  [390, 844],
  [412, 915],
  [640, 990],
  [768, 1024],
  [820, 820],
  [844, 390],
  [1280, 720],
  [1920, 1080],
])("the shelf, feet and still life contact the oak at %i by %i", (w, h) => {
  const home = homeOf(w, h);
  const plan = lightLayout(home, height);
  expect(plan.ledge).toBeCloseTo(plan.bottom + 1);
  expect(plan.bottom - plan.top).toBeCloseTo(height / UNIT);
  expect(plan.project(plan.mid - PANEL_WIDTH / 2, plan.bottom).x).toBeCloseTo(-5);
  expect(plan.project(plan.mid, plan.top).y).toBeCloseTo(height / 2);
  for (const y of [plan.ledge + 70, plan.foot, plan.necklace + 16, plan.brushY]) {
    expect(y).toBeGreaterThan(plan.bottom);
    expect(y).toBeLessThan(plan.front);
  }
  for (const cue of ELEMENT_ORDER) {
    expect(Math.abs(plan.targets[cue].x)).toBeLessThan(home.width / 2);
    expect(Math.abs(plan.targets[cue].y - home.centerY)).toBeLessThan(home.height / 2);
  }
});

test("restore each cut with the stand behind the sheet and the drop still on the clasp", () => {
  const texture = new Texture();
  const scene = buildRoom(new Proxy({} as RoomArt, { get: () => texture }), height);
  const room = scene.modules[0]!;
  const unfolding = new Unfolding(scene.elements, scene.finale);
  expect(scene.elements.length).toBe(24);
  for (const count of [18, 24]) {
    expect(shareOut(ELEMENT_ORDER, count).every((group) => group.length)).toBe(true);
    for (const view of [homeOf(390, 844), homeOf(1280, 720)]) {
      room.layout(view);
      for (const n of [0, 2, count - 1, count, 0]) {
        unfolding.restore(n, count);
        room.update({ time: 0, awake: n / count, reducedMotion: true, zoom: 1, pixelRatio: 1, pixelsPerUnit: 36 });
        const visible = (name: string) => room.objects.filter((o) => o.name === name && o.visible);
        expect(visible("stand")).toHaveLength(1);
        expect(visible("stand")[0]!.position.z).toBeLessThan(0);
        expect(visible("window")).toHaveLength(Number(n > 0));
        expect(visible("brush")).toHaveLength(n >= count - 1 ? 2 : 0);
        expect(visible("drop")).toHaveLength(Number(n >= count - 1));
      }
    }
  }
});
