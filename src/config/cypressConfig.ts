/** All distances are measured on the approved 1280 × 720 view, before projection. */
export const CYPRESS = {
  width: 1280,
  height: 720,
  paperHeight: 466.12,
  paperCenter: 337,
  aspect: 920 / 726,
  shelfShare: 0.94,
  skyWidth: 1296,
  skyHeight: 1296 * 992 / 1586,
  hedge: 0.685 * 720,
  hillRise: 395,
  treeHeight: 0.747 * 720,
  villageHeight: 0.215 * 720,
  chairHeight: 0.26 * 720,
  flowerHeight: 0.218 * 720,
  moonHeight: 0.178 * 720,
  entranceSeconds: 0.72,
  // Distance behind the sheet, as a fraction of the camera's home distance.
  depth: { sky: 2, lights: 1.65, land: 0.8, tree: 0.32, chair: 0.08, stand: 0.0001, flowers: 0.002 },
} as const;

export const CYPRESS_IMAGES = [
  "sky", "ground", "village", "hay", "star", "moon", "cypress", "chair", "stand", "lantern", "iris", "poppies", "wheat",
] as const;
export type CypressImage = (typeof CYPRESS_IMAGES)[number];
