import { CYCLE } from "../../../src/config/starryMusicConfig";
export { CYCLE };

// Downbeats measured in Robin Alciatore's recording, including the two different cadences.
const downbeats = [
  0,2.33,4.84,7.33,9.79,11.93,14.06,16.23,18.59,20.73,23.09,25.48,27.99,
  30.18,32.24,34.29,36.37,38.43,40.64,42.83,45.27,47.78,49.78,51.76,53.83,56.26,
  58.48,60.38,62.47,64.58,66.87,69.13,71.32,73.43,75.57,77.56,79.72,82.36,84.98,
  88.12,90.61,93.02,95.39,97.81,100.05,102.09,104.14,106.28,108.55,110.83,113.03,115.36,
  117.54,119.55,121.59,123.60,125.68,127.96,130.09,132.37,134.77,136.77,138.80,140.85,143.22,
  145.43,147.46,149.54,151.65,153.84,156.28,158.61,161.12,163.25,165.22,167.72,170.90,174.53,
];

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
