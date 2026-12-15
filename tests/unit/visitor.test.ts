import { expect, test } from "bun:test";
import { Texture } from "three";
import { POSES } from "../../src/config/cameraConfig";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { greatWaveCard, PAPER_WIDTH } from "../../src/levels/great-wave/card";
import { compose, IMAGES, project, UNIT } from "../../src/levels/great-wave/composition";
import { loadWaveScene } from "../../src/levels/great-wave/scene";
import { CameraRig } from "../../src/scene/cameraRig";
import { titlePicture } from "../../src/scene/titleView";
import { Unfolding } from "../../src/scene/unfolding";

const heightOfPrint = PAINTING_WIDTH * 1370 / 2048;

function view(width: number, height: number) {
  const { top, bottom } = interfaceInsets(height);
  const rig = new CameraRig(heightOfPrint, greatWaveCard.maxSheetWidth);
  rig.resize(width, height, top, bottom);
  return rig.home;
}

test("the veranda keeps the scale of the reference, including its wider square view", () => {
  const reference = view(1280, 720);
  expect(reference.width / UNIT).toBeCloseTo(1280);
  expect(view(820, 820).width / UNIT).toBeCloseTo(1110);
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [820, 820], [844, 390], [1280, 720], [1920, 810]] as const) {
    const home = view(width, height);
    const loading = titlePicture(width, height, PAINTING_WIDTH / heightOfPrint, POSES.title, greatWaveCard.maxSheetWidth!(width, height));
    expect(loading.width).toBeCloseTo(width * PAINTING_WIDTH / home.width / POSES.title.distanceFactor);
    const { pieces, targets } = compose(home, heightOfPrint);
    expect(targets.size).toBe(20);
    const child = pieces.find((piece) => piece.image === "child")!;
    expect(child.y).toBe(pieces.find((piece) => piece.image === "server")!.y);
    expect(child.y).toBeLessThan(home.height / UNIT);
    for (const [image, size] of [["child", 310], ["server", 315], ["cup", 32], ["fuji", 88]] as const) {
      const piece = pieces.find((part) => part.image === image)!;
      const foot = project(home, piece.x, piece.y, piece.depth);
      const tip = project(home, piece.x, piece.y - piece.height, piece.depth);
      const perspective = home.distance / (home.distance - foot.z);
      expect((tip.y - foot.y) * perspective / PAINTING_WIDTH).toBeCloseTo(size / PAPER_WIDTH, 8);
    }
  }
});

test("The First Visitor restores the same fifteen textures across cuts and orientation changes", async () => {
  const files: string[] = [];
  const build = await loadWaveScene({
    noise: new Texture(),
    async loadTexture(path) {
      files.push(String(path));
      const texture = new Texture();
      texture.image = { width: 100, height: 100 };
      return texture;
    },
    async loadData() { throw new Error("Unexpected data request"); },
  });
  const scene = build(heightOfPrint);
  const unfolding = new Unfolding(scene.elements, scene.finale);
  const veranda = scene.modules[0]!;
  for (const total of [12, 20]) {
    for (const home of [view(390, 844), view(1280, 720)]) {
      await veranda.layout(home);
      for (const count of [0, 2, total, total - 1, 0]) {
        unfolding.restore(count, total);
        veranda.update({ time: 0, awake: count / total, reducedMotion: true, zoom: 1, pixelRatio: 1, pixelsPerUnit: 60 });
        const visible = (name: string) => veranda.objects.filter((object) => object.visible && object.name === name).length;
        expect(visible("clip")).toBe(2);
        expect(visible("child")).toBe(Number(count > 0));
        expect(visible("cup")).toBe(count >= total - 1 ? 3 : 0);
        expect(visible("plovers")).toBe(count === total ? 2 : count === 19 ? 1 : 0);
        expect(scene.elements.every((item) => item.destination().toArray().every(Number.isFinite))).toBe(true);
      }
    }
  }
  expect(files).toEqual(IMAGES.map((file) => file + ".webp"));
});
