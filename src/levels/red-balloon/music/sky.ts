import { threeLayers } from "../../../audio/threeLayers";
import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { KLEE } from "../../../config/kleeMusicConfig";
import score from "./score.json";

export const { cues, duration, events } = score;
export const groups = ["bars", "cello", "flute"] as const;
export type KleeLevels = [bars: number, cello: number, flute: number];

export function kleeLevels(progress: number): KleeLevels {
  return threeLayers(progress, KLEE.opening, KLEE.celloStart, KLEE.celloLift, KLEE.fluteStart);
}

export class Rooftops extends SampledEnsemble<KleeLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...score, groups, room: KLEE.room });
  }

  mix(progress: number) {
    this.setLevels(kleeLevels(progress));
  }
}
