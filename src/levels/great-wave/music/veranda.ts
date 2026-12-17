import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { VERANDA } from "../../../config/waveMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["koto", "strings", "flute"] as const;
export type WaveLevels = [koto: number, strings: number, flute: number];

export function waveLevels(progress: number): WaveLevels {
  const part = Math.max(0, Math.min(1, progress / 100));
  const enter = (start: number) => Math.max(0, (part - start) / (1 - start));
  const strings = enter(VERANDA.stringsStart);
  return [
    VERANDA.opening + (1 - VERANDA.opening) * part ** 2,
    strings + VERANDA.stringsLift * strings * (1 - strings),
    enter(VERANDA.fluteStart),
  ];
}

export class Veranda extends SampledEnsemble<WaveLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: VERANDA.room });
  }

  mix(progress: number) {
    this.setLevels(waveLevels(progress));
  }
}
