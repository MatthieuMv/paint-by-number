import { expect, test } from "bun:test";
import { Texture } from "three";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { PANEL_WIDTH, redBalloonCard } from "../../src/levels/red-balloon/card";
import { rooftops } from "../../src/levels/red-balloon/composition";
import { buildRooftops } from "../../src/levels/red-balloon/scene";
import { CameraRig } from "../../src/scene/cameraRig";
import { illustrationView } from "../../src/scene/illustration";
import { shareOut } from "../../src/scene/unfolding";

const height = PAINTING_WIDTH / redBalloonCard.aspect;

test("the first length of thread sounds once, even when shared with another reveal", () => {
  const { elements } = buildRooftops({ panorama: new Texture(), atlas: new Texture() }, height);
  for (const count of [18, 24]) {
    const turns = shareOut(elements, count);
    const sounds = turns.flatMap((turn, index) => turn.filter((item) => item.chime).map((item) => [index + 1, item.name]));
    expect(sounds).toEqual([[count === 18 ? 8 : 11, "thread"]]);
    expect(turns.at(-1)!.at(-1)!.name).toBe("star");
  }
});

test("the thread clears the paper as the child moves from beneath the easel to its side", () => {
  const rig = new CameraRig(height, redBalloonCard.maxSheetWidth);
  for (const rows of [390, 720, 844, 960, 1024]) {
    const { top, bottom } = interfaceInsets(rows);
    for (let width = 320; width <= 1600; width += 8) {
      rig.resize(width, rows, top, bottom);
      const view = rooftops(illustrationView(rig.home, height, PANEL_WIDTH));
      const { thread, right, mid, h, starX, starY } = view;
      expect(thread.every(([x, y]) => x >= right || y <= view.top || y >= view.bottom)).toBe(true);
      expect(thread.every(([x, y]) => x > 0 && x < 2 * mid && y > 0 && y < h)).toBe(true);
      expect(thread.at(-1)![0]).toBeCloseTo(starX);
      expect(thread.at(-1)![1]).toBeCloseTo(starY);
    }
  }
});
