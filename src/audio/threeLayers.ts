/** Keep the opening audible and make space for the last voice at the end. */
export function threeLayers(progress: number, opening: number, secondStart: number, lift: number,
                            thirdStart: number): [number, number, number] {
  const part = Math.max(0, Math.min(1, progress / 100));
  const enter = (start: number) => Math.max(0, (part - start) / (1 - start));
  const second = enter(secondStart);
  return [
    opening + (1 - opening) * part ** 2,
    second + lift * second * (1 - second),
    enter(thirdStart),
  ];
}
