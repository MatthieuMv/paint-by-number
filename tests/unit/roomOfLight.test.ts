import { expect, test } from "bun:test";
import { InstancedMesh, Texture } from "three";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { LIGHT_ORDER } from "../../src/levels/girl-with-a-pearl-earring/elements";
import { lightLayout } from "../../src/levels/girl-with-a-pearl-earring/lightLayout";
import { loadRoomOfLight } from "../../src/levels/girl-with-a-pearl-earring/roomOfLight";
import { CameraRig } from "../../src/scene/cameraRig";
import { shareOut, Unfolding } from "../../src/scene/unfolding";

const PANEL_HEIGHT = 10 * 4460 / 3760;
const UPRIGHT = [[320, 568], [360, 640], [390, 844], [412, 915], [344, 920], [768, 1024], [820, 1180]] as const; // prettier-ignore
const SCREENS = [...UPRIGHT, [844, 390], [1280, 720]] as const;

function homeOf(width: number, height: number) {
  const rig = new CameraRig(PANEL_HEIGHT);
  const { top, bottom } = interfaceInsets(height);
  rig.resize(width, height, top, bottom);
  return rig.home;
}

test.each(SCREENS)("the jug and strand rest on the oak at %i by %i", (width, height) => {
  const home = homeOf(width, height);
  const { front, back, foot, jugHeight, jugLeft, jugWidth, strandY, strandWidth, strandX, sill } = lightLayout(home, PANEL_HEIGHT);
  expect(foot).toBeGreaterThan(front);
  expect(foot).toBeLessThan(back);
  expect(strandY - .08 * strandWidth).toBeGreaterThan(front);
  expect(strandY + .08 * strandWidth).toBeLessThan(back);
  expect(strandX - strandWidth / 2).toBeGreaterThan(jugLeft + jugWidth);
  if (width < height) {
    expect(foot + jugHeight).toBeLessThan(-PANEL_HEIGHT / 2);
    expect(sill).toBeGreaterThan(PANEL_HEIGHT / 2);
  }
});

test.each(UPRIGHT)("the close crop at %i by %i keeps the reflection and strand in view", (width, height) => {
  const home = homeOf(width, height);
  const { left, jugLeft, jugWidth, jugHeight, linenHeight, strandX, strandWidth, curtainWidth, castBottom, castHeight } =
    lightLayout(home, PANEL_HEIGHT);
  expect(jugLeft).toBeLessThan(left);
  expect(jugLeft + jugWidth * 0.36).toBeGreaterThan(left);
  expect(linenHeight).toBeLessThan(jugHeight * 0.6);
  expect(strandX + strandWidth / 2).toBeLessThan(-left - curtainWidth);
  expect(castBottom).toBeLessThan(PANEL_HEIGHT / 2);
  expect(castBottom + castHeight).toBeGreaterThan(home.centerY + home.height / 2);
});

test("the wide composition keeps its original window, jug and pearls", () => {
  const layout = lightLayout(homeOf(1280, 720), PANEL_HEIGHT);
  expect(layout.windowWidth).toBeCloseTo(5.35);
  expect(layout.jugHeight).toBeCloseTo(5.65);
  expect(layout.strandWidth).toBeCloseTo(5.35);
  expect(layout.strandY).toBeCloseTo(-6.63);
});

test("restoring either cut rebuilds the same room and removes the strand on a fresh canvas", async () => {
  const study = new Texture();
  study.image = { width: 1672, height: 941 };
  const build = await loadRoomOfLight({
    noise: new Texture(),
    loadTexture: async () => study,
    loadData: async () => { throw new Error("Unexpected data load"); },
  });
  const scene = build(PANEL_HEIGHT);
  const unfolding = new Unfolding(scene.elements, scene.finale);
  const objects = scene.modules.flatMap((module) => module.objects);
  const beads = objects.find((object) => object instanceof InstancedMesh)!;
  const restore = (finished: number, count: number) => {
    unfolding.restore(finished, count);
    for (const module of scene.modules) module.update({ time: 0, awake: finished / count, zoom: 1, pixelRatio: 1, pixelsPerUnit: 36 });
  };
  for (const module of scene.modules) await module.layout(homeOf(390, 844));
  expect(scene.elements).toHaveLength(LIGHT_ORDER.length);
  for (const count of [18, 24]) {
    expect(shareOut(LIGHT_ORDER, count).every((share) => share.length > 0)).toBe(true);
    restore(0, count);
    expect(objects.filter((object) => object.visible)).toHaveLength(2); // Plaster and the shadow of the panel.
    restore(2, count);
    expect(objects.filter((object) => object.visible).length).toBeGreaterThanOrEqual(4);
    restore(Math.floor(count / 2), count);
    expect(beads.visible).toBe(false);
    restore(count, count);
    expect(objects.every((object) => object.visible)).toBe(true);
    expect(beads.count).toBeGreaterThan(1);
    restore(0, count);
    expect(beads.visible).toBe(false);
  }
});
