import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";

// Spark destinations in the two paintings, in the order of the study.
// The phone has a closer view of the twine, leaves and tabletop.
export const VINTAGE_MARKS = [
  ["vine", 87, 427, 28, 93],
  ["leaf", 38, 76, 47, 29],
  ["fork", 186, 135, 105, 34],
  ["stone", 179, 809, 38, 793],
  ["sky", 345, 297, 320, 85],
  ["ledge", 251, 717, 80, 823],
  ["canopy", 108, 72, 152, 25],
  ["fruit", 162, 628, 10, 695],
  ["ridge", 306, 375, 357, 127],
  ["hangingGrapes", 361, 202, 321, 29],
  ["eastStone", 1220, 806, 344, 798],
  ["fallenLeaf", 1172, 712, 275, 52],
  ["tendril", 854, 71, 242, 19],
  ["russet", 468, 59, 191, 43],
  ["mist", 1261, 396, 370, 102],
  ["highGrapes", 1103, 135, 365, 44],
  ["harvest", 274, 624, 182, 819],
  ["rows", 298, 509, 345, 153],
  ["clouds", 1287, 208, 308, 110],
  ["ewer", 1273, 610, 366, 701],
  ["spilledGrapes", 731, 774, 195, 770],
  ["lastBunch", 251, 235, 260, 104],
  ["swallow", 1295, 274, 312, 109],
] as const;

export function vintageLayout(home: HomeView, paintingHeight: number) {
  const halfPanel = PAINTING_WIDTH / (2 * home.width);
  const phone = halfPanel > .37;
  const halfStudy = phone ? .47 : .14895;
  const top = .5 + (home.centerY - paintingHeight / 2) / home.height;
  const bottom = top + paintingHeight / home.height;
  // Measure the shelf and the knot in the original easel studies. Only the
  // space outside the painting changes with the viewport and palette insets.
  const studyTop = phone ? 175 / 844 : 121 / 837;
  const studyBottom = phone ? 623 / 844 : 662 / 837;
  // A short viewport leaves less headroom. Narrow the knot between the
  // branches while keeping the ends of the canopy inside the screen.
  const crown = phone ? Math.min(.85, Math.max(0, halfPanel * home.width / (top * home.height) * 175 / (390 * halfStudy) - 1)) : 0;
  function point([, wideX, wideY, phoneX, phoneY]: typeof VINTAGE_MARKS[number]) {
    const sourceX = (phone ? phoneX / 390 : wideX / 1488) - .5;
    const down = phone ? phoneY / 844 : wideY / 837;
    const across = down < studyTop ? sourceX / (1 + crown * (1 - 2 * Math.abs(sourceX))) : sourceX;
    const edge = phone && down < studyTop ? .24 : phone && down > studyBottom ? .405 : halfStudy;
    const anchor = edge * halfPanel / halfStudy;
    const x = Math.abs(across) < edge ? across * halfPanel / halfStudy
      : Math.sign(across) * (anchor + (Math.abs(across) - edge) * (.5 - anchor) / (.5 - edge));
    const y = down < studyTop ? top * down / studyTop
      : down > studyBottom ? bottom + (1 - bottom) * (down - studyBottom) / (1 - studyBottom)
      : top + (bottom - top) * (down - studyTop) / (studyBottom - studyTop);
    return { x, y };
  }
  return { phone, halfPanel, halfStudy, crown, width: 1, borders: [top, bottom, studyTop, studyBottom], point };
}
