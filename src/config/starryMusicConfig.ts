import { ELEMENT_ORDER, type Reward } from "../levels/starry-night/elements";

export const STARRY_MUSIC = {
  bankRate: 32000,
  hallRate: 22050,
  bassCutoff: 32,
  filterQ: -3,
  mixSeconds: .24,
  lookahead: .4,
};

// Downbeats measured in Robin Alciatore's recording, including the two different cadences.
export const downbeats = [
  0,2.33,4.84,7.33,9.79,11.93,14.06,16.23,18.59,20.73,23.09,25.48,27.99,
  30.18,32.24,34.29,36.37,38.43,40.64,42.83,45.27,47.78,49.78,51.76,53.83,56.26,
  58.48,60.38,62.47,64.58,66.87,69.13,71.32,73.43,75.57,77.56,79.72,82.36,84.98,
  88.12,90.61,93.02,95.39,97.81,100.05,102.09,104.14,106.28,108.55,110.83,113.03,115.36,
  117.54,119.55,121.59,123.60,125.68,127.96,130.09,132.37,134.77,136.77,138.80,140.85,143.22,
  145.43,147.46,149.54,151.65,153.84,156.28,158.61,161.12,163.25,165.22,167.72,170.90,174.53,
];
export const CYCLE = 179;

const stage = (reward: Reward, name: string) => ({
  at: Math.ceil(100 * (1 + ELEMENT_ORDER.indexOf(reward)) / ELEMENT_ORDER.length), name,
});
export const stages = [
  { at: 0, name: "Lantern light" }, stage("eveningStar", "Evening star"), stage("village", "The village"),
  stage("sapling", "The cypress"), stage("spiral", "The spiral"), stage("steeple", "The steeple"),
  stage("gust", "A last gust"), stage("moonlight", "Moonlight"),
];
export function stageAt(progress: number) {
  return stages.findLastIndex(({ at }) => at <= progress);
}

export type Blend = [number, number, number, number, number, number];

// The second harp, pizzicato bass and inner chords keep the harmony intact.
// The viola takes the melody when the violins and oboe withdraw.
export const blends: Blend[] = [
  [.69, .88, 0, 0, 0, 0],
  [.76, .94, .42, 0, 0, 0],
  [.86, .77, .70, .31, .23, 0],
  [.93, .64, .79, .58, .38, .20],
  [.98, .51, .93, .67, .78, .43],
  [1, .26, 1, .88, .94, .77],
  [.64, .81, .39, .13, .20, .09],
  [1, 0, 1, 1, 1, 1],
];

// Listening room only. Keep the opening strings underneath the upper melody.
export const layeredDebussy = {
  foundation: .55,
  enrichmentLift: .4,
  orchestraStart: 25,
  harp: .92,
  violins: .52,
  winds: .95,
  horns: .76,
};
