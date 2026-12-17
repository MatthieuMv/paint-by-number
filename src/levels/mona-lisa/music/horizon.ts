import { threeLayers } from "../../../audio/threeLayers";
import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { LOGGIA } from "../../../config/loggiaMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["wheel", "lute", "recorder"] as const;
export type LoggiaLevels = [wheel: number, lute: number, recorder: number];

export function loggiaLevels(progress: number): LoggiaLevels {
  return threeLayers(progress, LOGGIA.opening, LOGGIA.luteStart, LOGGIA.luteLift, LOGGIA.recorderStart);
}

export class Horizons extends SampledEnsemble<LoggiaLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: LOGGIA.room });
  }

  mix(progress: number) {
    this.setLevels(loggiaLevels(progress));
  }
}
