import { Backdrop, type BackdropPiece } from "../../scene/modules/backdrop";
import { HangingSheet } from "../../scene/modules/hangingSheet";
import { PaperSky } from "../../scene/modules/paperSky";
import { Plovers } from "../../scene/modules/plovers";
import { RisingSea, type SeaSettings } from "../../scene/modules/risingSea";
import type { SceneBuilder, SceneTools } from "../../scene/sceneModule";

const SKY = { high: "#8fa9b3", middle: "#e9dab8", low: "#f3e2bb" };

/** On a phone, Mount Fuji stands above the sheet. On a wide screen, it stands on its left. It never moves. */
const BACKDROP: BackdropPiece[] = [
  {
    texture: "clouds.webp",
    aspect: 1400 / 420,
    depth: 84,
    portrait: { x: 1.4, y: 6.1, width: 9 },
    landscape: { x: 5.6, y: 1.9, width: 9 },
    drift: { reach: 0.5, period: 140 },
  },
  {
    texture: "fuji.webp",
    aspect: 1200 / 480,
    depth: 76,
    extension: 1.3,
    portrait: { x: -1.7, y: 1.6, width: 12 },
    landscape: { x: -7.3, y: -1.8, width: 9.4 },
  },
];

const SEA: SeaSettings = {
  rows: [
    { texture: "sea-far.webp", aspect: 1024 / 420, depth: 44, tileWidth: 4.6, portrait: { calm: -5.9, risen: -5.0 }, landscape: { calm: -3.4, risen: -2.7 }, circle: { radius: 0.12, period: 19 } },
    { texture: "sea-middle.webp", aspect: 1024 / 420, depth: 28, tileWidth: 6.4, portrait: { calm: -8.3, risen: -7.2 }, landscape: { calm: -5.4, risen: -4.4 }, circle: { radius: 0.22, period: -15 } },
    { texture: "sea-near.webp", aspect: 1024 / 420, depth: 12, tileWidth: 8.2, portrait: { calm: -10.9, risen: -9.5 }, landscape: { calm: -7.2, risen: -6.4 }, circle: { radius: 0.32, period: 12 } },
    {
      texture: "sea-near.webp",
      aspect: 1024 / 420,
      depth: -2,
      tileWidth: 10.5,
      portrait: { calm: -13.6, risen: -12.7 },
      landscape: { calm: -10.1, risen: -9.6 },
      circle: { radius: 0.4, period: -10 },
      hidesWhenZoomed: true,
    },
  ],
  waves: [
    { shape: "swell", portrait: { x: -3, width: 6, row: 1 }, landscape: { x: 8, width: 5, row: 0, isMirrored: true } },
    { shape: "steep", portrait: { x: 3.6, width: 4.2, row: 1, isMirrored: true }, landscape: { x: -8.2, width: 3.4, row: 1 } },
    { shape: "great", portrait: { x: -2.4, width: 6, row: 2 }, landscape: { x: 8, width: 5, row: 2, isMirrored: true } },
    { shape: "steep", portrait: { x: -4.6, width: 3.4, row: 0 }, landscape: { x: -6.6, width: 3.2, row: 2 } },
    { shape: "great", portrait: { x: 3.4, width: 6.4, row: 2, isMirrored: true }, landscape: { x: 8.8, width: 5, row: 1, isMirrored: true } },
    { shape: "steep", portrait: { x: 4.6, width: 3.4, row: 0, isMirrored: true }, landscape: { x: -9.2, width: 4, row: 2 } },
    { shape: "steep", portrait: { x: -0.8, width: 4.2, row: 1 }, landscape: { x: 6.8, width: 3.4, row: 1, isMirrored: true } },
    { shape: "swell", portrait: { x: 0.6, width: 7, row: 2, isMirrored: true }, landscape: { x: -7, width: 5.4, row: 2 } },
    { shape: "great", portrait: { x: -4, width: 5.6, row: 1 }, landscape: { x: 7, width: 4.6, row: 0, isMirrored: true } },
    { shape: "steep", portrait: { x: 1.8, width: 4, row: 1, isMirrored: true }, landscape: { x: -9, width: 3.2, row: 1 } },
    { shape: "steep", portrait: { x: -4.8, width: 4.6, row: 2 }, landscape: { x: 6.6, width: 4, row: 2, isMirrored: true } },
    { shape: "great", portrait: { x: 4.2, width: 6, row: 1, isMirrored: true }, landscape: { x: 9.4, width: 6, row: 1, isMirrored: true } },
    { shape: "steep", portrait: { x: 0.4, width: 4.6, row: 2, isMirrored: true }, landscape: { x: -6.2, width: 3.4, row: 2 } },
    { shape: "great", portrait: { x: -2, width: 5.6, row: 1 }, landscape: { x: 8.6, width: 5.4, row: 2, isMirrored: true } },
    { shape: "swell", portrait: { x: 4.4, width: 7, row: 2, isMirrored: true }, landscape: { x: -8.6, width: 5.2, row: 2 } },
    { shape: "steep", portrait: { x: -3.6, width: 4.8, row: 2 }, landscape: { x: 7.4, width: 4, row: 1, isMirrored: true } },
    { shape: "great", portrait: { x: 2.4, width: 6.2, row: 2, isMirrored: true }, landscape: { x: -9.6, width: 4.4, row: 1 } },
    { shape: "steep", portrait: { x: -4.8, width: 4.4, row: 1 }, landscape: { x: 9.8, width: 4.6, row: 2, isMirrored: true } },
    { shape: "great", portrait: { x: -1.4, width: 6.6, row: 2 }, landscape: { x: -7.6, width: 5, row: 2 } },
    // Rises behind the sheet and towers over it.
    { shape: "great", portrait: { x: 5.9, width: 17.5, row: 0, isMirrored: true }, landscape: { x: 8.6, width: 12, row: 0, isMirrored: true } },
  ],
  boat: { texture: "boat.webp", aspect: 900 / 300, portrait: { x: 1.2, width: 2.5, row: 1 }, landscape: { x: -7.7, width: 2, row: 1 } },
};

/** A paper theatre by the sea. Each color raises the water and one more wave. */
export async function loadWaveScene(tools: SceneTools): Promise<SceneBuilder> {
  const load = (names: string[]) => Promise.all(names.map((name) => tools.loadTexture(name)));
  const [backdrop, rows, [great, steep, swell], [bamboo, clip, plovers, boat]] = await Promise.all([
    load(BACKDROP.map((piece) => piece.texture)),
    load(SEA.rows.map((row) => row.texture)),
    load(["wave-great.webp", "wave-steep.webp", "wave-swell.webp"]),
    load(["bamboo.webp", "clip.webp", "plovers.webp", SEA.boat.texture]),
  ]);
  return (paintingHeight) => {
    const flock = new Plovers(plovers!, {
      portrait: { start: [0.2, 4.6], reach: [-7, 4.6], size: 0.95 },
      landscape: { start: [4.6, 2.4], reach: [-14, 2.2], size: 0.8 },
    });
    return {
      modules: [new PaperSky(tools.noise, SKY), new Backdrop(BACKDROP, backdrop, tools.noise), new HangingSheet(paintingHeight, { bamboo: bamboo!, clip: clip! }, tools.noise), flock],
      createAwakening: (colorCount) => new RisingSea(colorCount, SEA, { rows, waves: { great: great!, steep: steep!, swell: swell! }, boat: boat! }, tools.noise, flock),
    };
  };
}
