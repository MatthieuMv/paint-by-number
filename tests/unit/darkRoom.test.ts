import { expect, test } from "bun:test";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { paletteTopOf, spotOnTable, tableEdges } from "../../src/levels/girl-with-a-pearl-earring/roomPlaces";
import { THINGS } from "../../src/levels/girl-with-a-pearl-earring/things";
import { CameraRig, type HomeView } from "../../src/scene/cameraRig";

const PAINTING_HEIGHT = 11.865;
const SCREENS = [[390, 844], [360, 640], [412, 915], [820, 1180], [844, 390], [1280, 720]] as const; // prettier-ignore

function homeOf(width: number, height: number): HomeView {
  const rig = new CameraRig(PAINTING_HEIGHT);
  const { top, bottom } = interfaceInsets(height);
  rig.resize(width, height, top, bottom);
  return rig.home;
}

test.each(SCREENS)("at %i by %i, every foot stands on the table, and nothing small is behind the palette", (width, height) => {
  const home = homeOf(width, height);
  const canvasBottom = -PAINTING_HEIGHT / 2;
  const { back, front } = tableEdges(home, canvasBottom);
  expect(front).toBeLessThan(back);
  for (const thing of Object.values(THINGS)) {
    if (thing.hangs || thing.lyingShare !== undefined) continue;
    const foot = spotOnTable(home, thing, canvasBottom, thing.isSmall).y;
    expect(foot).toBeLessThan(back);
    expect(foot).toBeGreaterThan(front);
    if (thing.isSmall) expect(foot).toBeGreaterThan(paletteTopOf(home));
  }
});
