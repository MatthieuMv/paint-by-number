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
