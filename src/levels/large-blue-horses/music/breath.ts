import { threeLayers } from "../../../audio/threeLayers";
import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { HILL } from "../../../config/hillMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["piano", "strings", "horn"] as const;
export type HillLevels = [piano: number, strings: number, horn: number];

export function hillLevels(progress: number): HillLevels {
  return threeLayers(progress, HILL.opening, HILL.stringsStart, HILL.stringsLift, HILL.hornStart);
}

export class Hillside extends SampledEnsemble<HillLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: HILL.room });
  }

  mix(progress: number) {
    this.setLevels(hillLevels(progress));
  }
}
