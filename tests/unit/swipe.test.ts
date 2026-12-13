import { expect, test } from "bun:test";
import { pageAfterSwipe, positionUnderFinger } from "../../src/ui/swipe";

const SCREEN_WIDTH = 400;

test("the page follows the finger, and resists where there is nothing further", () => {
  expect(positionUnderFinger(1, -100, SCREEN_WIDTH, 3)).toBeCloseTo(1.25);
  expect(positionUnderFinger(0, 200, SCREEN_WIDTH, 3)).toBeGreaterThan(-0.2);
  expect(positionUnderFinger(0, 200, SCREEN_WIDTH, 3)).toBeLessThan(0);
  expect(positionUnderFinger(2, -200, SCREEN_WIDTH, 3)).toBeLessThan(2.2);
});

test("a long swipe turns the page, a short one lets it fall back", () => {
  expect(pageAfterSwipe(1, 1.4, 0, 3)).toBe(2);
  expect(pageAfterSwipe(1, 0.6, 0, 3)).toBe(0);
  expect(pageAfterSwipe(1, 1.1, 0, 3)).toBe(1);
});

test("a fast finger turns the page early, and one that comes back changes nothing", () => {
  expect(pageAfterSwipe(1, 1.1, -900, 3)).toBe(2);
  expect(pageAfterSwipe(1, 0.9, 900, 3)).toBe(0);
  expect(pageAfterSwipe(1, 1.4, 900, 3)).toBe(1);
});

test("there is no page before the first one, nor after the last one", () => {
  expect(pageAfterSwipe(0, -0.2, 900, 3)).toBe(0);
  expect(pageAfterSwipe(2, 2.2, -900, 3)).toBe(2);
});
