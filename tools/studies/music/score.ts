import { CYCLE, downbeats } from "../../../src/config/starryMusicConfig";
export { CYCLE };

// Gymnopédie No. 1, transcribed from Evin Robertson's public-domain Mutopia edition.
// Each row has a bass, a second-beat chord, and the melody in quarter notes.
// Zero holds the preceding note, or leaves a rest.
type Measure = [number, number[], ...number[]];
const tonic = [57, 61, 66];
const fourth = [59, 62, 66];
const opening: Measure[] = [
  [43, fourth], [38, tonic], [43, fourth], [38, tonic],
  [43, fourth, 0, 78, 81], [38, tonic, 79, 78, 73], [43, fourth, 71, 73, 74], [38, tonic, 69],
];
const common: Measure[] = [
  ...opening, [43, fourth, 66], [38, tonic], [43, fourth], [38, tonic],
  ...opening.slice(4), [42, tonic, 73], [35, fourth, 78],
  [40, [55, 59], 64], [40, [59, 62, 67]], [38, [53, 57, 62]],
  [45, [57, 60, 64], 69, 71, 72], [38, [55, 59, 64], 76, 74, 71],
  [38, [50, 55, 59, 64], 74, 72, 71], [38, [48, 52, 57, 62], 74],
  [38, [48, 54, 57, 62], 0, 0, 74], [38, [57, 60, 65], 76, 77, 79],
  [38, [57, 60, 64], 81, 72, 74], [38, [50, 55, 59, 64], 76, 74, 71],
  [38, [48, 52, 57, 62], 74], [38, [48, 54, 57, 62], 0, 0, 74],
];
const ending = (minor: boolean): Measure[] => [
  [40, [59, 64, 67], 79],
  ...(minor ? [
    [40, [57, 62, 65, 69], 77], [40, [57, 60, 65], 71, 72, 77],
    [40, [60, 64, 69], 76, 74, 72], [40, [57, 60, 65, 69], 76, 74, 72],
  ] as Measure[] : [
    [42, tonic, 78], [35, fourth, 71, 69, 71],
    [40, [61, 64, 69], 73, 74, 76], [40, [57, 61, 66, 69], 73, 74, 76],
  ] as Measure[]),
  [40, [47, 57, 62], minor ? 65 : 66],
  [45, [55, 60, 64, 69], 72], [38, [45, 50, 62, minor ? 65 : 66, 69], 74],
];
const score = [...common, ...ending(false), ...common, ...ending(true)];

export const bars = score.map(([bass, chord, ...melody], index) => {
  const start = downbeats[index]!;
  const number = index % 39;
  return { start, number, bass, chord, melody, seconds: (downbeats[index + 1] ?? CYCLE) - start };
});
