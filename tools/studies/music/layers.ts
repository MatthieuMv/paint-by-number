import { TRIO } from "../../../src/config/starryMusicConfig";
import { trioAt, type LayerLevels, type SectionLevels } from "../../../src/levels/starry-night/music/arrangement";
import { stages, stageAt } from "./arrangement";

export const layers = {
  strings: "Foundation",
  harmony: "Enrichment",
  orchestra: "Orchestra",
};

export const layerParts = [
  "Viola, cello, plucked bass & chords",
  "Harp figures, cymbal & horns",
  "Woodwinds & soft violins",
];

export const trioParts = [
  "Viola, cello & plucked bass",
  "Both harps, inner strings & cymbal",
  "Violins, woodwinds & horns",
];

// Reference arrangements remain available for comparison in the listening room.
export const sections = {
  foundation: "Bass & chords", duo: "String duo", ripples: "Harp & cymbal",
  violins: "Violin lead", winds: "Woodwinds", horns: "Horns",
};
type Blend = [number, number, number, number, number, number];

// The second harp, pizzicato bass and inner chords keep the harmony intact.
// The viola takes the melody when the violins and oboe withdraw.
const blends: Blend[] = [
  [.69, .88, 0, 0, 0, 0],
  [.76, .94, .42, 0, 0, 0],
  [.86, .77, .70, .31, .23, 0],
  [.93, .64, .79, .58, .38, .20],
  [.98, .51, .93, .67, .78, .43],
  [1, .26, 1, .88, .94, .77],
  [.64, .81, .39, .13, .20, .09],
  [1, 0, 1, 1, 1, 1],
];

export const colors = ["Viola & cello", "Harp figures", "Strings in dialogue", "Divided strings",
  "Woodwind answers", "Orchestral swell", "Quiet reprise", "Full orchestra"];

// The clock schedules notes. Only painting progress determines the balance.
export function blendAt(progress: number): Blend {
  const stage = stageAt(progress);
  const current = blends[stage]!;
  const next = stages[stage + 1];
  if (!next) return [...current];
  const start = stages[stage]!.at;
  const fraction = (progress - start) / (next.at - start);
  const target = blends[stage + 1]!;
  return current.map((level, index) => level + fraction * (target[index]! - level)) as Blend;
}

// Both earlier mixes have one fader for the bass and inner chords.
export function withBass(blend: Blend): SectionLevels {
  return [...blend, blend[0]];
}

export function layersAt(progress: number): LayerLevels {
  const [, harmony, orchestra] = trioAt(progress);
  return [TRIO.opening, harmony, orchestra];
}

// Preserve the ratio of bass and chords to the duo at any Foundation setting.
export function layerBlend([strings, harmony, orchestra]: LayerLevels): Blend {
  const [chords, duo] = blends[0]!;
  const [harp, violins, winds, horns] = [.92, .52, .95, .76];
  return [chords * strings, duo * strings, harp * harmony, violins * orchestra, winds * orchestra, horns * harmony];
}
