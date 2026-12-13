import type { LayerSettings } from "../config/sceneConfig";

export interface Level {
  identifier: string;
  title: string;
  artist: string;
  /** Place and date of the painting. */
  origin: string;
  /** Short line shown when the painting is finished. */
  closingLine: string;
  folder: string;
  layers: LayerSettings[];
  /** Index of the layer that carries the lit windows. */
  villageLayer: number;
  music: { menu: string; painting: string; completion: string };
  ambience: string;
}
