import { threeLayers } from "../../../audio/threeLayers";
import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { LOGGIA } from "../../../config/loggiaMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["piano", "cello", "viola"] as const;
export type LoggiaLevels = [piano: number, cello: number, viola: number];

export function loggiaLevels(progress: number): LoggiaLevels {
  return threeLayers(progress, LOGGIA.opening, LOGGIA.celloStart, LOGGIA.celloLift, LOGGIA.violaStart);
}

export class Portrait extends SampledEnsemble<LoggiaLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: LOGGIA.room });
  }

  mix(progress: number) {
    this.setLevels(loggiaLevels(progress));
  }
}
