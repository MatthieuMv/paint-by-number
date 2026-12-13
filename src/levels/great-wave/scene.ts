import type { Texture } from "three";
import { Balcony, type BalconyPlaces } from "../../scene/modules/balcony";
import { Bay, type BayInks, type BayPlaces } from "../../scene/modules/bay";
import { HangingSheet } from "../../scene/modules/hangingSheet";
import { PaperSky, type SkyInks } from "../../scene/modules/paperSky";
import { Plovers } from "../../scene/modules/plovers";
import { Scenery, type SceneryPiece } from "../../scene/modules/scenery";
import type { SceneBuilder, SceneElement, SceneTools } from "../../scene/sceneModule";

const SKY: SkyInks = { bareHigh: "#faeed2", bareLow: "#f6d6b0", high: "#2c6796", middle: "#84b4c2", glow: "#f0bc8c" };
const WATER: BayInks = { bare: "#dedcc6", water: ["#96c0be", "#6098ac", "#346c96", "#1e4876"], darkLine: "#1a3c68", paleLine: "#c4ded8" };
const WOOD = { wood: "#eed08e", line: "#463e48" };

/** In painting units, as seen from the framed view: the sheet is about 10.7 wide and 7.5 high, and its middle is at 0. */
const HORIZON = { portrait: 5.3, landscape: 0 };
const BAY: BayPlaces = { horizon: HORIZON, reach: { portrait: 19, landscape: 6.6 }, waves: { crest: { portrait: -5.2, landscape: -2 }, height: { portrait: 2.2, landscape: 2.2 } } };
const BALCONY: BalconyPlaces = {
  floor: { portrait: -7.1, landscape: -4.1 },
  railWidth: { portrait: 5.9, landscape: 5.9 },
  vanishing: { portrait: 14.8, landscape: 8 },
  boardWidth: { portrait: 0.7, landscape: 0.85 },
  beam: { portrait: 10.5, landscape: 5.4 },
  curtainHeight: { portrait: 1.25, landscape: 1.2 },
};

type PieceName = "fuji" | "shore" | "farShore" | "cranes" | "ship" | "boat" | "sign" | "bell" | "boy" | "mother" | "lady" | "master" | "apprentice" | "amazedMan" | "waitress" | "pilgrims" | "restingLadies";

const visitor = { walks: true, hasShadow: true } as const;
/** On a phone there is room above and below the sheet, on a wide screen on both sides. Everything at sea runs to the right, like on the print. */
const PIECES: Record<PieceName, SceneryPiece> = {
  fuji: { texture: "fuji.webp", depth: 76, portrait: { x: -0.3, y: 5.2, height: 3.5 }, landscape: { x: 5.3, y: -0.1, height: 3.4 }, comesFrom: "below", seconds: 3.2 },
  farShore: { texture: "shore.webp", depth: 62, portrait: { x: -3.8, y: 4.85, height: 1.9 }, landscape: { x: -8, y: -0.5, height: 2.1 }, comesFrom: "left", seconds: 4, arrivesWith: "shore", isMirrored: true },
  shore: { texture: "shore.webp", depth: 60, portrait: { x: 2.8, y: 4.6, height: 2.7 }, landscape: { x: 5.2, y: -0.6, height: 2.7 }, comesFrom: "right", seconds: 4 },
  cranes: { texture: "cranes.webp", depth: 45, portrait: { x: -1.9, y: 5.95, height: 1.75 }, landscape: { x: -6.7, y: 0.9, height: 1.5 }, comesFrom: "left", seconds: 6, drift: { reach: 0.35, period: 31 } },
  ship: { texture: "cargo-ship.webp", depth: 30, portrait: { x: -3.1, y: 3.95, height: 2.3 }, landscape: { x: -7, y: -0.95, height: 2.5 }, comesFrom: "left", seconds: 5.5, floats: { reach: 0.06, period: 7 }, roll: 0.025 },
  boat: { texture: "boat.webp", depth: 14, portrait: { x: 2.6, y: 3.9, height: 1.35 }, landscape: { x: 7.3, y: -1.15, height: 1.3 }, comesFrom: "left", seconds: 5, isMirrored: true, floats: { reach: 0.08, period: 6 }, roll: 0.03 },
  sign: { texture: "sign.webp", depth: 0.46, portrait: { x: -3.2, y: 8.1, height: 2 }, landscape: { x: -7.4, y: 2.6, height: 2 }, comesFrom: "above", seconds: 2.6, swing: 0.012 },
  bell: { texture: "bell.webp", depth: 0.44, portrait: { x: 4.6, y: 7.7, height: 2 }, landscape: { x: 6, y: 2.1, height: 2.4 }, comesFrom: "above", seconds: 2.4, swing: 0.09 },

  boy: { ...visitor, texture: "boy.webp", depth: 1.8, portrait: { x: -4.4, y: -7.15, height: 3.3 }, landscape: { x: -8.5, y: -4.2, height: 3.6 }, comesFrom: "left", seconds: 2.4 },
  lady: { ...visitor, texture: "lady.webp", depth: 1.6, portrait: { x: -1.2, y: -7.85, height: 4 }, landscape: { x: -6.2, y: -5, height: 4.4 }, comesFrom: "left", seconds: 3.8 },
  amazedMan: { ...visitor, texture: "amazed-man.webp", depth: 1.55, portrait: { x: 3.35, y: -7.8, height: 3.75 }, landscape: { x: 7.8, y: -4.9, height: 4.1 }, comesFrom: "right", seconds: 3 },
  master: { ...visitor, texture: "master.webp", depth: 1.5, portrait: { x: 0.45, y: -7.95, height: 3.7 }, landscape: { x: 6, y: -5, height: 4.1 }, comesFrom: "right", seconds: 4 },
  mother: { ...visitor, texture: "mother.webp", depth: 1.4, portrait: { x: -2.8, y: -8.3, height: 4.5 }, landscape: { x: -7.5, y: -5.4, height: 4.9 }, comesFrom: "left", seconds: 3.2 },
  apprentice: { ...visitor, texture: "apprentice.webp", depth: 1.3, portrait: { x: 1.85, y: -8.25, height: 4 }, landscape: { x: 6.95, y: -5.5, height: 4.5 }, comesFrom: "right", seconds: 3.6 },
  waitress: { ...visitor, texture: "waitress.webp", depth: 1.2, portrait: { x: 4.6, y: -8.7, height: 4.2 }, landscape: { x: 8.75, y: -5.9, height: 4.6 }, comesFrom: "right", seconds: 2.6 },
  restingLadies: { texture: "resting-ladies.webp", depth: 1, portrait: { x: -2.9, y: -9.3, height: 2 }, landscape: { x: -3.2, y: -5.9, height: 2.3 }, comesFrom: "left", seconds: 3.2, hasShadow: true },
  pilgrims: { texture: "pilgrims.webp", depth: 0.9, portrait: { x: 1.3, y: -9.4, height: 2.1 }, landscape: { x: 2.8, y: -6, height: 2.4 }, comesFrom: "right", seconds: 3.4, hasShadow: true },
};

/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 20 colors.
 * People, the view and the tea house take turns, so no two colors in a row feel the same.
 */
export const WAVE_ORDER = [
  "sky", "boy", "fuji", "mother", "curtain", "lady", "bay", "cranes", "waves", "waitress",
  "shore", "master", "ship", "apprentice", "sign", "pilgrims", "boat", "amazedMan", "bell", "restingLadies",
] as const; // prettier-ignore

/** The balcony of a tea house by the sea, where people from other prints come to look at the painting. */
export async function loadWaveScene(tools: SceneTools): Promise<SceneBuilder> {
  const load = (names: string[]): Promise<Texture[]> => Promise.all(names.map((name) => tools.loadTexture(name)));
  const names = Object.keys(PIECES) as PieceName[];
  const [pieces, [rail, roof, curtain, waves, clip, birds]] = await Promise.all([
    load(names.map((name) => PIECES[name].texture)),
    load(["rail.webp", "roof.webp", "curtain.webp", "waves.webp", "clip.webp", "plovers.webp"]),
  ]);
  return (paintingHeight) => {
    const sky = new PaperSky(tools.noise, SKY, { horizon: HORIZON, reach: { portrait: 5.6, landscape: 5.6 } });
    const bay = new Bay(waves!, tools.noise, WATER, BAY);
    const balcony = new Balcony({ rail: rail!, roof: roof!, curtain: curtain! }, tools.noise, WOOD, BALCONY);
    const textures = Object.fromEntries(names.map((name, index) => [name, pieces[index]!])) as Record<PieceName, Texture>;
    const scenery = new Scenery(PIECES, textures, tools.noise);
    const plovers = new Plovers(birds!, {
      height: { portrait: 7.3, landscape: 1.9 },
      spread: { portrait: 1.9, landscape: 1.7 },
      size: { portrait: 0.5, landscape: 0.45 },
    });
    const elements: Record<(typeof WAVE_ORDER)[number], SceneElement> = { ...scenery.elements, sky, bay, waves: bay.waves, curtain: balcony.curtain };
    return {
      modules: [sky, bay, balcony, scenery, new HangingSheet(paintingHeight, clip!, tools.noise, BALCONY.beam), plovers],
      elements: WAVE_ORDER.map((name) => elements[name]),
      finale: [scenery.joy, plovers],
    };
  };
}
