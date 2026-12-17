import { threeLayers } from "../../../audio/threeLayers";
import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { TURNER } from "../../../config/turnerMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["harp", "cello", "winds"] as const;
export type TurnerLevels = [harp: number, cello: number, winds: number];

export function turnerLevels(progress: number): TurnerLevels {
  return threeLayers(progress, TURNER.opening, TURNER.celloStart, TURNER.celloLift, TURNER.windsStart);
}

export class Estuary extends SampledEnsemble<TurnerLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: TURNER.room });
  }

  mix(progress: number) {
    this.setLevels(turnerLevels(progress));
  }
}
