import { expect, test } from "bun:test";
import { isBandTooSmall, titlePicture, titlePose } from "../../src/scene/titleView";

const PHONE = [390, 844] as const;
const WIDE_PAINTING = 1.5;
const TALL_PAINTING = 0.66;

test("a canvas that is clear of the texts keeps its usual place", () => {
  const usual = titlePose(...PHONE, WIDE_PAINTING, null);
  expect(titlePose(...PHONE, WIDE_PAINTING, { top: 200, bottom: 600 })).toEqual(usual);
});

test.each([TALL_PAINTING, 0.8, 1, WIDE_PAINTING])("a canvas of aspect %d stands between the texts, whatever their place", (aspect) => {
  for (const [width, height] of [PHONE, [1280, 720], [844, 390]] as const) {
    const band = { top: height * 0.3, bottom: height * 0.62 };
    const { top, height: canvasHeight } = titlePicture(width, height, aspect, titlePose(width, height, aspect, band));
    expect(top).toBeGreaterThanOrEqual(band.top);
    expect(top + canvasHeight).toBeLessThanOrEqual(band.bottom);
  }
});

test("only a tall canvas asks for the place of the story button", () => {
  const band = { top: 250, bottom: 600 };
  expect(isBandTooSmall(...PHONE, TALL_PAINTING, band)).toBe(true);
  expect(isBandTooSmall(...PHONE, WIDE_PAINTING, band)).toBe(false);
});

test("the title camera measures the sheet at its actual width on a phone", () => {
  const aspect = 920 / 1167;
  const maxWidth = 228;
  const free = { top: 180, bottom: 487 };
  const usual = titlePose(394, 719, aspect, null);
  expect(isBandTooSmall(394, 719, aspect, free, maxWidth)).toBe(false);
  expect(titlePose(394, 719, aspect, free, maxWidth).distanceFactor).toBe(usual.distanceFactor);

  // The longer French heading leaves less room above the resume controls.
  const tight = { top: 243, bottom: 487 };
  expect(isBandTooSmall(394, 719, aspect, tight, maxWidth)).toBe(true);
  const pose = titlePose(394, 719, aspect, tight, maxWidth);
  const sheet = titlePicture(394, 719, aspect, pose, maxWidth);
  expect(sheet.top).toBeCloseTo(tight.top + 14);
  expect(sheet.top + sheet.height).toBeCloseTo(tight.bottom - 14);
  expect(pose.distanceFactor).toBeLessThan(1.5);
});
