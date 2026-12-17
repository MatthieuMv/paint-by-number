import { SampledEnsemble, type EnsembleInputs } from "../../../audio/sampledEnsemble";
import { CYCLE } from "../../../config/starryMusicConfig";
import { groups, trioAt, trioBlend, type SectionLevels } from "./arrangement";
import live from "./live.json";

export const events = live.events;

export class Orchestra extends SampledEnsemble<SectionLevels> {
  constructor(...inputs: EnsembleInputs) {
    super(...inputs, { ...live, groups, duration: CYCLE, room: 1 });
  }

  mix(progress: number) {
    this.setLevels(trioBlend(trioAt(progress)));
  }
}
