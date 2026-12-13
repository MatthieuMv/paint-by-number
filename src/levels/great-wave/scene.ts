import type { Texture } from "three";
import { HangingSheet } from "../../scene/modules/hangingSheet";
import { PaperSky } from "../../scene/modules/paperSky";
import { Plovers } from "../../scene/modules/plovers";
import { Scenery, type SceneryPiece } from "../../scene/modules/scenery";
import { Sea, type SeaRow } from "../../scene/modules/sea";
import type { SceneBuilder, SceneElement, SceneTools } from "../../scene/sceneModule";

const SKY = { high: "#5f8ea6", middle: "#e9dab8", low: "#f3e2bb", glow: "#e7a987" };

const ROWS: SeaRow[] = [
  { texture: "sea-far.webp", aspect: 1024 / 420, depth: 44, tileWidth: 4.6, speed: 0.05, portrait: { calm: -6.2, risen: -5.7 }, landscape: { calm: -2, risen: -1.7 }, circle: { radius: 0.1, period: 17 } },
  { texture: "sea-middle.webp", aspect: 1024 / 420, depth: 28, tileWidth: 6.4, speed: 0.08, portrait: { calm: -7.7, risen: -7.2 }, landscape: { calm: -3.2, risen: -2.8 }, circle: { radius: 0.18, period: 15 } },
  { texture: "sea-near.webp", aspect: 1024 / 420, depth: 12, tileWidth: 8.2, speed: 0.12, portrait: { calm: -9.3, risen: -8.8 }, landscape: { calm: -4.3, risen: -3.9 }, circle: { radius: 0.26, period: 13 } },
  { texture: "sea-near.webp", aspect: 1024 / 420, depth: -2, tileWidth: 10.5, speed: 0.17, portrait: { calm: -11.2, risen: -10.8 }, landscape: { calm: -5.4, risen: -5.1 }, circle: { radius: 0.34, period: 11 }, hidesWhenZoomed: true },
];

type PieceName = "fuji" | "cloudBank" | "smallClouds" | "island" | "farShip" | "greatWave" | "barge" | "cargoShip" | "ferry" | "fishingBoat" | "pines" | "fisherman" | "kites" | "cranes" | "spray";

/** On a phone there is room above and below the sheet, on a wide screen on both sides. The great wave comes from the left, like on the print, and leaves Fuji free. */
const PIECES: Record<PieceName, SceneryPiece> = {
  fuji: { texture: "fuji.webp", aspect: 1200 / 480, stands: { depth: 76 }, extension: 0.5, portrait: { x: 1.5, y: 2.9, width: 7.2 }, landscape: { x: 7.6, y: -2, width: 9.4 }, comesFrom: "below", seconds: 3.2 },
  smallClouds: { texture: "small-clouds.webp", aspect: 1400 / 642, stands: { depth: 88 }, portrait: { x: 1.4, y: 6.7, width: 8 }, landscape: { x: 7, y: 1.9, width: 6.4 }, comesFrom: "right", seconds: 4, drift: { reach: 0.3, period: 170 } },
  cloudBank: { texture: "clouds.webp", aspect: 1400 / 420, stands: { depth: 72 }, portrait: { x: 4.3, y: 3.8, width: 5 }, landscape: { x: 9, y: 0, width: 3.8 }, comesFrom: "right", seconds: 4, drift: { reach: 0.4, period: 140 } },
  island: { texture: "island.webp", aspect: 1400 / 517, stands: { behindRow: 0, order: 2 }, portrait: { x: 4.4, y: -0.12, width: 7, isMirrored: true }, landscape: { x: 8.2, y: -0.12, width: 7 }, comesFrom: "right", seconds: 3.4 },
  farShip: { texture: "cargo-ship.webp", aspect: 1200 / 819, stands: { behindRow: 0, order: 1 }, portrait: { x: 0.9, y: -0.15, width: 1.1 }, landscape: { x: -5.85, y: -0.15, width: 0.9 }, comesFrom: "left", seconds: 5, floats: 0.4, roll: 0.02 },
  greatWave: { texture: "wave-great.webp", aspect: 1700 / 1248, stands: { behindRow: 1, order: 6 }, extension: 0.35, portrait: { x: -6.1, y: 2, width: 18 }, landscape: { x: -8.4, y: -1.1, width: 12 }, comesFrom: "below", seconds: 4.2, floats: 1 },
  barge: { texture: "barge.webp", aspect: 900 / 546, stands: { behindRow: 1, order: 3 }, portrait: { x: 3, y: -0.35, width: 2.3 }, landscape: { x: 8.6, y: -0.35, width: 2.2 }, comesFrom: "right", seconds: 4.4, floats: 1, roll: 0.04 },
  cargoShip: { texture: "cargo-ship.webp", aspect: 1200 / 819, stands: { behindRow: 1, order: 2 }, portrait: { x: 0.2, y: -0.4, width: 3.3 }, landscape: { x: -7, y: -0.4, width: 3.2 }, comesFrom: "left", seconds: 5, floats: 1, roll: 0.035 },
  ferry: { texture: "ferry.webp", aspect: 800 / 306, stands: { behindRow: 1, order: 1 }, portrait: { x: -4.2, y: -0.2, width: 2 }, landscape: { x: 6.3, y: -0.2, width: 1.6 }, comesFrom: "left", seconds: 4, floats: 1, roll: 0.05 },
  pines: { texture: "pines.webp", aspect: 1000 / 1120, stands: { behindRow: 2, order: 3 }, portrait: { x: 4.8, y: -0.8, width: 4 }, landscape: { x: 9.2, y: -0.8, width: 3.5 }, comesFrom: "below", seconds: 3 },
  fishingBoat: { texture: "fishing-boat.webp", aspect: 800 / 338, stands: { behindRow: 2, order: 1 }, portrait: { x: 1.6, y: -0.25, width: 2.6 }, landscape: { x: 6.8, y: -0.25, width: 2.2 }, comesFrom: "right", seconds: 4, floats: 1, roll: 0.06 },
  fisherman: { texture: "fisherman.webp", aspect: 1100 / 534, stands: { behindRow: 2, order: 2 }, portrait: { x: -2.9, y: -0.8, width: 5.8 }, landscape: { x: -7.4, y: -0.85, width: 5 }, comesFrom: "below", seconds: 3 },
  kites: { texture: "kites.webp", aspect: 900 / 1100, stands: { depth: 18 }, portrait: { x: 3.7, y: 3.2, width: 3.2 }, landscape: { x: 7.3, y: -1.1, width: 3.2 }, comesFrom: "above", seconds: 3.4, roll: 0.04, drift: { reach: 0.2, period: 19 } },
  cranes: { texture: "cranes.webp", aspect: 1400 / 620, stands: { depth: 24 }, portrait: { x: -1.6, y: 5.2, width: 3.8 }, landscape: { x: -7.4, y: 1.6, width: 3.2 }, comesFrom: "left", seconds: 6, drift: { reach: 0.7, period: 47 } },
  spray: { texture: "spray.webp", aspect: 1, stands: { depth: 20 }, portrait: { x: 1.6, y: 3.6, width: 5.4 }, landscape: { x: -6.6, y: -1.4, width: 4.4 }, comesFrom: "left", seconds: 5, drift: { reach: 0.25, period: 23 } },
};

/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 20 colors.
 * Something wide and something small take turns, so no two colors in a row feel the same.
 */
export const WAVE_ORDER = [
  "fuji", "middleSea", "band", "cloudBank", "ferry", "island", "nearSea", "smallClouds", "pines", "fishingBoat",
  "cranes", "cargoShip", "glow", "kites", "frontSea", "fisherman", "farShip", "barge", "spray", "greatWave",
] as const; // prettier-ignore

/** A paper theatre by the sea. The sheet hangs over a flat calm, and each color brings a piece of scenery on stage. */
export async function loadWaveScene(tools: SceneTools): Promise<SceneBuilder> {
  const load = (names: string[]): Promise<Texture[]> => Promise.all(names.map((name) => tools.loadTexture(name)));
  const names = Object.keys(PIECES) as PieceName[];
  const [rows, pieces, [bamboo, clip, birds]] = await Promise.all([load(ROWS.map((row) => row.texture)), load(names.map((name) => PIECES[name].texture)), load(["bamboo.webp", "clip.webp", "plovers.webp"])]);
  return (paintingHeight) => {
    const sky = new PaperSky(tools.noise, SKY);
    const sea = new Sea(ROWS, rows, tools.noise);
    const textures = Object.fromEntries(names.map((name, index) => [name, pieces[index]!])) as Record<PieceName, Texture>;
    const scenery = new Scenery(PIECES, textures, tools.noise, sea);
    const plovers = new Plovers(birds!, {
      portrait: { start: [0.2, 4.6], reach: [7, 4.6], size: 0.95 },
      landscape: { start: [-4.6, 2.4], reach: [14, 2.2], size: 0.8 },
    });
    const elements: Record<(typeof WAVE_ORDER)[number], SceneElement> = {
      ...scenery.elements,
      band: sky.band,
      glow: sky.glow,
      middleSea: sea.elements[1]!,
      nearSea: sea.elements[2]!,
      frontSea: sea.elements[3]!,
    };
    return {
      modules: [sky, sea, scenery, new HangingSheet(paintingHeight, { bamboo: bamboo!, clip: clip! }, tools.noise), plovers],
      elements: WAVE_ORDER.map((name) => elements[name]),
      finale: [plovers],
    };
  };
}
