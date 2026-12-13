import type { LayerSettings } from "../config/sceneConfig";
import type { Language } from "../i18n/language";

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

export interface Level {
  identifier: string;
  texts: Record<Language, LevelTexts>;
  /** Holds the shared textures, and one folder per cut. */
  folder: string;
  layers: LayerSettings[];
  /** Index of the layer that carries the lit windows. */
  villageLayer: number;
  music: { menu: string; painting: string; completion: string };
  ambience: string;
}
