import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { THREAD } from "../../../config/pearlMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["lute", "cello", "organ"] as const;
export type PearlLevels = [lute: number, cello: number, organ: number];

export function pearlLevels(progress: number): PearlLevels {
  const part = Math.max(0, Math.min(1, progress / 100));
  const enter = (start: number) => Math.max(0, (part - start) / (1 - start));
  const cello = enter(THREAD.celloStart);
  return [
    THREAD.opening + (1 - THREAD.opening) * part ** 2,
    cello + THREAD.celloLift * cello * (1 - cello),
    enter(THREAD.organStart),
  ];
}

export class Thread extends SampledEnsemble<PearlLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: THREAD.room });
  }

  mix(progress: number) {
    this.setLevels(pearlLevels(progress));
  }
}
