import { describe, expect, test } from "bun:test";
import { Mesh, Texture } from "three";
import { interfaceInsets } from "../../src/config/interfaceConfig";
import { PAINTING_WIDTH } from "../../src/config/paintingConfig";
import { TILES as river } from "../../src/levels/fighting-temeraire/art";
import { fightingTemeraireCard } from "../../src/levels/fighting-temeraire/card";
import { buildRiver } from "../../src/levels/fighting-temeraire/scene";
import { largeBlueHorsesCard } from "../../src/levels/large-blue-horses/card";
import { buildLand, TILES as hills } from "../../src/levels/large-blue-horses/scene";
import { TILES as roofs } from "../../src/levels/red-balloon/art";
import { redBalloonCard } from "../../src/levels/red-balloon/card";
import { buildRooftops } from "../../src/levels/red-balloon/scene";
import { theSwingCard } from "../../src/levels/the-swing/card";
import { buildGarden, TILES as garden } from "../../src/levels/the-swing/scene";
import { CameraRig } from "../../src/scene/cameraRig";
import { ATLAS_SIZE } from "../../src/scene/illustrationAtlas";
import { Unfolding } from "../../src/scene/unfolding";

for (const [card, build, tiles] of [
  [theSwingCard, buildGarden, garden],
  [largeBlueHorsesCard, buildLand, hills],
  [fightingTemeraireCard, buildRiver, river],
  [redBalloonCard, buildRooftops, roofs],
] as const) {
  describe(card.identifier, () => {
    test("keeps every image, shadow and gradient inside its own atlas rectangle", () => {
      const entries = Object.entries(tiles);
      for (const [index, [name, [x, y, width, rows]]] of entries.entries()) {
        expect(x + width).toBeLessThanOrEqual(ATLAS_SIZE);
        expect(y + rows).toBeLessThanOrEqual(ATLAS_SIZE);
        for (const [other, [a, b, columns, lines]] of entries.slice(0, index)) {
          expect(x + width <= a || a + columns <= x || y + rows <= b || b + lines <= y, name + " overlaps " + other).toBe(true);
        }
      }
    });

    test("keeps the approved reveals and support across restarts and rotation", () => {
      const height = PAINTING_WIDTH / card.aspect;
      const rig = new CameraRig(height, card.maxSheetWidth);
      const panorama = new Texture({ width: 1672, height: 941 } as HTMLImageElement);
      const { modules, elements, finale } = build({ panorama, atlas: new Texture() }, height);
      expect(elements).toHaveLength(24);
      const unfolding = new Unfolding(elements, finale);
      const module = modules[0]!;
      const geometry = (module.objects[1] as Mesh).geometry;
      const uv = geometry.getAttribute("uv");
      const paint = geometry.getAttribute("paint");
      function instances(name: string) {
        const [left, top] = tiles[name]!;
        const result: number[] = [];
        for (let vertex = 0; vertex < (geometry.drawRange.count / 6) * 4; vertex += 4) {
          if (uv.getX(vertex) * ATLAS_SIZE === left && (1 - uv.getY(vertex)) * ATLAS_SIZE === top) result.push(vertex);
        }
        return result;
      }

      for (const [width, rows] of [[390, 844], [844, 390], [768, 1024], [1280, 720]] as const) {
        const insets = interfaceInsets(rows);
        rig.resize(width, rows, insets.top, insets.bottom);
        const home = rig.home;
        module.layout(home);
        for (const element of elements) {
          const { x, y } = element.destination();
          expect(Math.abs(x)).toBeLessThan(home.width / 2);
          expect(Math.abs(y - home.centerY)).toBeLessThan(home.height / 2);
          expect(Math.abs(x) < PAINTING_WIDTH / 2 && Math.abs(y) < height / 2, element.name).toBe(false);
        }
        if (tiles === river) {
          unfolding.restore(0, 24);
          elements.find((element) => element.name === "bell")!.entrance.show(true);
          module.update({ time: 0, awake: 0, reducedMotion: true, zoom: 1, pixelRatio: 1, pixelsPerUnit: 36 });
          expect(instances("bell")).toHaveLength(0);
          expect(instances("hook")).toHaveLength(0);
        }
        for (const count of [18, 24]) {
          for (let turn = 0; turn <= count + 1; turn++) {
            const finished = turn % (count + 1);
            unfolding.restore(finished, count);
            module.update({ time: 0, awake: finished / count, reducedMotion: true, zoom: 1, pixelRatio: 1, pixelsPerUnit: 36 });
            const progress = Math.round(finished * 24 / count);
            if (tiles === hills) {
              expect(instances("stand")).toHaveLength(1);
              expect(instances("shadow")).toHaveLength(progress ? 2 : 1);
              const foal = instances("foal");
              expect(foal).toHaveLength(progress ? 1 : 0);
              if (progress) expect(paint.getY(foal[0]! + 1) > 0).toBe(progress >= 2);
            } else if (tiles === river) {
              expect(instances("trestle")).toHaveLength(1);
              expect(instances("post")).toHaveLength(Number(progress >= 3) + Number(progress >= 10));
              expect(instances("bell")).toHaveLength(Number(progress >= 12));
              expect(instances("coil")).toHaveLength(Number(progress >= 7) + Number(progress >= 15));
              expect(instances("lamp")).toHaveLength(Number(progress >= 17 && progress < 21));
              expect(instances("litLamp")).toHaveLength(Number(progress >= 21));
              expect(instances("ripples")).toHaveLength(Number(progress >= 19));
              expect(instances("wake")).toHaveLength(Number(progress === 24));
            } else if (tiles === roofs) {
              expect(instances("easel")).toHaveLength(1);
              expect(instances("unlit")).toHaveLength(Number(progress === 0));
              expect(instances("child")).toHaveLength(Number(progress >= 10));
              expect(instances("thread").length > 0).toBe(progress >= 11);
              expect(instances("cat")).toHaveLength(Number(progress >= 12));
              expect(instances("star")).toHaveLength(Number(progress === 24));
            } else {
              expect(instances("seat")).toHaveLength(1);
              expect(instances("rope")).toHaveLength(2);
              expect(instances("canopy").length > 0).toBe(progress >= 4);
              expect(instances("mist")).toHaveLength(progress === 24 ? 0 : 1);
            }
          }
        }
      }
    });
  });
}
