import { threeLayers } from "../../../audio/threeLayers";
import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { THREAD } from "../../../config/pearlMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["lute", "cello", "organ"] as const;
export type PearlLevels = [lute: number, cello: number, organ: number];

export function pearlLevels(progress: number): PearlLevels {
  return threeLayers(progress, THREAD.opening, THREAD.celloStart, THREAD.celloLift, THREAD.organStart);
}

export class Thread extends SampledEnsemble<PearlLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: THREAD.room });
  }

  mix(progress: number) {
    this.setLevels(pearlLevels(progress));
  }
}
