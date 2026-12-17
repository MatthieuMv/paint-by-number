import type { LoopingTrack } from "../audio/loopingTrack";
import type { PaintingScore } from "../audio/musicManager";
import type { Language } from "../i18n/language";
import type { SceneBuilder, SceneTools } from "../scene/sceneModule";

/** How finely the painting is cut into regions. Players see it as a mood, never as a difficulty. */
export const CUTS = ["cosy", "detailed"] as const;
export type Cut = (typeof CUTS)[number];

export interface PaintingTexts {
  title: string;
  artist: string;
  /** Place and date of the painting. */
  origin: string;
  /** A few sentences about the artwork and its era, told on demand from the title screen. */
  story: string;
  /** Short line shown when the painting is finished, with its quotation marks. */
  closingLine: string;
  closingCredit: string;
}

export interface LevelLook {
  /** Light on the canvas while nobody paints: the middle and the corners. */
  restingLight: { center: string; edge: string };
  /** Small rewards: sparks of light or drops of foam, in a main color and a paler one. */
  sparkles: { kind: "light" | "foam"; main: string; pale: string };
}

/** What can be shown before the painting itself is loaded. Kept light: every card is part of the first download. */
export interface PaintingCard {
  /** Also the name of its saves, so it never changes. */
  identifier: string;
  texts: Record<Language, PaintingTexts>;
  /** Holds the shared textures, and one folder per cut. */
  folder: string;
  /** Width divided by height. */
  aspect: number;
  /** Optional cap in CSS pixels to leave space for the scene around the sheet. */
  maxSheetWidth?(width: number, height: number): number;
  /** Its title was validated by the user as it is: the canvas stays there even on small screens where the texts touch it. */
  keepsTitlePlace?: true;
  /** Behind everything, and on screen while the scene loads. */
  background: string;
}

export interface MovementTexts {
  name: string;
  dates: string;
}

export interface Level extends PaintingCard {
  look: LevelLook;
  /** Loads the files of the scene, then builds it from the modules this painting needs. */
  loadScene(tools: SceneTools): Promise<SceneBuilder>;
  music: { menu: string; painting: string; completion: string };
  /** A continuous score may take over painting and completion, with the recording as fallback. */
  createScore?(fallback: LoopingTrack): PaintingScore;
  ambience: string;
  /** Optional point at which the source of the sound appears. */
  ambienceAfterColors?: number;
  /** Rare sounds, tuned to the key of the music. */
  chimes: { colorFinished?: string; awakening?: string; paintingFinished?: string };
}
