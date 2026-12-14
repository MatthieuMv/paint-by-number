import { describe, expect, test } from "bun:test";
import { Texture } from "three";
import { CYPRESS, CYPRESS_IMAGES } from "../../src/config/cypressConfig";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { compose, PAPER_WIDTH, project, UNIT } from "../../src/levels/starry-night/composition";
import { ELEMENT_ORDER } from "../../src/levels/starry-night/elements";
import { loadStarryScene } from "../../src/levels/starry-night/scene";
import { CameraRig } from "../../src/scene/cameraRig";
import { Unfolding } from "../../src/scene/unfolding";

function homeView(width: number, height: number) {
  const rig = new CameraRig(PAINTING_WIDTH / CYPRESS.aspect);
  const insets = interfaceInsets(height);
  rig.resize(width, height, insets.top, insets.bottom);
  return rig.home;
}

const desktop = homeView(1280, 720);
const approved = compose(desktop);

describe("The Cypress and the Wind", () => {
  test("the approved shot sets the scale of the whole scene", () => {
    expect(desktop.height / UNIT).toBeCloseTo(720);
    expect(PAPER_WIDTH).toBeCloseTo(590.7, 1);
    expect(approved.pieces.find(({ image }) => image === "chair")!.height).toBeCloseTo(187.2);
    expect(approved.pieces.find(({ image }) => image === "lantern")!.height).toBeCloseTo(99.7101);
    expect(approved.pieces.find(({ image }) => image === "cypress")!.height).toBeCloseTo(537.84);
    expect(approved.pieces.filter(({ image }) => image === "stand").map(({ width }) => width)).toEqual([PAPER_WIDTH * 0.94, PAPER_WIDTH * 0.94]);
  });

  test("every object keeps its apparent size relative to the sheet across depth and viewport changes", () => {
    for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [820, 820], [844, 390], [1280, 720], [1920, 1080], [1600, 640]] as const) {
      const home = homeView(width, height);
      const plan = compose(home);
      expect(plan.pieces.length).toBe(approved.pieces.length);
      plan.pieces.forEach((piece, index) => {
        const original = approved.pieces[index]!;
        const foot = project(home, piece.x, piece.y, piece.depth);
        const tip = project(home, piece.x, piece.y - piece.height, piece.depth);
        const perspective = home.distance / (home.distance - foot.z);
        expect((tip.y - foot.y) * perspective / PAINTING_WIDTH).toBeCloseTo(original.height / PAPER_WIDTH, 8);
        expect(piece.width).toBe(original.width);
        expect(piece.image).toBe(original.image);
      });
      expect(plan.field).toBeLessThanOrEqual(CYPRESS.hedge);
      for (const reward of ELEMENT_ORDER) expect(plan.targets.get(reward)?.toArray().every(Number.isFinite)).toBe(true);
    }
    expect(compose(homeView(390, 844)).field).toBeLessThan(CYPRESS.paperCenter - CYPRESS.paperHeight / 2);
    expect(approved.field).toBe(CYPRESS.hedge);
  });

  test("one load covers both cuts, re-entry and rotation", async () => {
    const requests: string[] = [];
    const build = await loadStarryScene({
      noise: new Texture(),
      async loadTexture(path) {
        requests.push(String(path));
        const texture = new Texture();
        texture.image = { width: 100, height: 100 };
        return texture;
      },
      async loadData() { throw new Error("Unexpected data request"); },
    });
    const scene = build(PAINTING_WIDTH / CYPRESS.aspect);
    const unfolding = new Unfolding(scene.elements, scene.finale);
    for (const total of [18, 30]) {
      for (const home of [desktop, homeView(390, 844)]) {
        for (const module of scene.modules) await module.layout(home);
        for (const count of [0, 2, total - 1, total]) {
          unfolding.restore(count, total);
          for (const module of scene.modules) module.update({ time: 0, awake: count / total, zoom: 1, pixelRatio: 1, pixelsPerUnit: 60 });
          expect(scene.elements.filter(({ entrance }) => entrance.isVisible).length).toBe(Math.round(30 * count / total));
          expect(scene.finale.every(({ entrance }) => entrance.isVisible)).toBe(count === total);
          expect(scene.modules.flatMap(({ objects }) => objects).every((object) => object.scale.toArray().every(Number.isFinite))).toBe(true);
        }
      }
    }
    expect(requests).toEqual(CYPRESS_IMAGES.map((name) => name + ".webp"));
  });
});
