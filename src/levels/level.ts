import type { Language } from "../i18n/language";
import type { SceneBuilder, SceneTools } from "../scene/sceneModule";

/** How finely the painting is cut into regions. Players see it as a mood, never as a difficulty. */
export const CUTS = ["cosy", "detailed"] as const;
export type Cut = (typeof CUTS)[number];

export interface LevelTexts {
  title: string;
  artist: string;
  /** Place and date of the painting. */
  origin: string;
  /** Short line shown when the painting is finished, with its quotation marks. */
  closingLine: string;
  closingCredit: string;
}

export interface LevelLook {
  /** Behind everything, and on screen while the scene loads. */
  background: string;
  /** Light on the canvas while nobody paints: the middle and the corners. */
  restingLight: { center: string; edge: string };
  /** Small rewards: the main color and a paler one. */
  sparkles: { main: string; pale: string };
}

export interface Level {
  identifier: string;
  texts: Record<Language, LevelTexts>;
  /** Holds the shared textures, and one folder per cut. */
  folder: string;
  look: LevelLook;
  /** Loads the files of the scene, then builds it from the modules this painting needs. */
  loadScene(tools: SceneTools): Promise<SceneBuilder>;
  music: { menu: string; painting: string; completion: string };
  ambience: string;
  /** Rare sounds, tuned to the key of the music. */
  chimes: { colorFinished: string; awakening: string; paintingFinished: string };
}
