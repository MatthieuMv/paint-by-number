import { SWIPE } from "../config/interfaceConfig";

/** Where the pages are while a finger holds them, counted in pages. They resist when there is nothing further. */
export function positionUnderFinger(startPosition: number, travel: number, screenWidth: number, pageCount: number): number {
  const position = startPosition - travel / screenWidth;
  const inside = Math.min(Math.max(position, 0), pageCount - 1);
  return inside + (position - inside) * SWIPE.edgeResistance;
}

/** The page to rest on once the finger is lifted: never more than one further, even after a wide swipe. */
export function pageAfterSwipe(index: number, position: number, velocity: number, pageCount: number): number {
  const travel = position - index;
  const isFling = Math.abs(velocity) > SWIPE.flingSpeed;
  // A finger that moves left goes forward. One that comes back at the end has changed its mind.
  const step = isFling ? (Math.sign(-velocity) === Math.sign(travel) ? -Math.sign(velocity) : 0) : Math.abs(travel) > SWIPE.turnShare ? Math.sign(travel) : 0;
  return Math.min(Math.max(index + step, 0), pageCount - 1);
}
