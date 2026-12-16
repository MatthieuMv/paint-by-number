import gsap from "gsap";
import { SWIPE } from "../config/interfaceConfig";
import { texts, whenTranslated } from "../i18n/language";
import { createElement, createIconButton, setVisible } from "./elements";
import { ICONS } from "./icons";
import type { PaintingPage } from "./paintingPage";
import { pageAfterSwipe, positionUnderFinger } from "./swipe";

interface PageTurnerHandlers {
  /** Only from a title screen: elsewhere, a finger that moves means something else. */
  canTurn(): boolean;
  onTurnStart(): void;
  /** The destination is known, even while the pages are still moving. */
  onTurnTo(page: PaintingPage): void;
  /** Another page has come to rest. */
  onTurned(page: PaintingPage): void;
}

interface Swipe {
  pointerId: number;
  startX: number;
  startY: number;
  startPosition: number;
  previousX: number;
  previousTime: number;
  velocity: number;
  isTurning: boolean;
}

/** A finger that rested this long before lifting does not turn the page by its speed. */
const FLING_MAXIMUM_PAUSE = 80;

/** The paintings of a movement, side by side. A swipe, an arrow or the keyboard goes from one to the next. */
export class PageTurner {
  readonly element = createElement("main", "page-turner");
  private readonly previous: HTMLButtonElement;
  private readonly next: HTMLButtonElement;
  private pages: readonly PaintingPage[] = [];
  /** The page at rest. */
  private index = 0;
  /** Where the pages are now, between two of them while they turn. */
  private readonly place = { position: 0 };
  private swipe: Swipe | null = null;
  private hasSwiped = false;
  private areArrowsWanted = false;

  constructor(private readonly handlers: PageTurnerHandlers) {
    this.previous = createIconButton("page-arrow is-previous is-hidden", "", ICONS.previous, () => this.turn(-1));
    this.next = createIconButton("page-arrow is-next is-hidden", "", ICONS.next, () => this.turn(1));
    this.previous.inert = this.next.inert = true;
    whenTranslated(() => {
      this.previous.setAttribute("aria-label", texts().previousPainting);
      this.next.setAttribute("aria-label", texts().nextPainting);
    });
    this.element.addEventListener("pointerdown", (event) => this.press(event));
    this.element.addEventListener("pointermove", (event) => this.move(event));
    this.element.addEventListener("pointerup", (event) => this.release(event, true));
    this.element.addEventListener("pointercancel", (event) => this.release(event, false));
    // The end of a swipe is not a tap on the button under the finger.
    this.element.addEventListener("click", (event) => this.hasSwiped && event.stopPropagation(), { capture: true });
    window.addEventListener("resize", () => this.pages.forEach((page) => page.layout()));
  }

  get current(): PaintingPage | undefined {
    return this.pages[this.index];
  }

  show(pages: readonly PaintingPage[], current: PaintingPage): void {
    this.pages = pages;
    this.index = this.place.position = pages.indexOf(current);
    this.element.replaceChildren(...pages.map((page) => page.element), this.previous, this.next);
    pages.forEach((page) => page.layout());
    this.markCurrent();
    this.render();
  }

  clear(): void {
    this.pages = [];
    this.element.replaceChildren();
  }

  setArrowsVisible(areVisible: boolean): void {
    this.areArrowsWanted = areVisible;
    setVisible(this.previous, areVisible && this.index > 0);
    setVisible(this.next, areVisible && this.index < this.pages.length - 1);
  }

  turn(step: -1 | 1): void {
    if (this.swipe?.isTurning || !this.handlers.canTurn() || !this.pages[this.index + step]) return;
    this.handlers.onTurnStart();
    this.goTo(this.index + step);
  }

  /** Ends a turn at once. Nobody is told that a page has come to rest. */
  rest(): void {
    this.swipe = null;
    gsap.killTweensOf(this.place);
    this.place.position = this.index;
    this.render();
  }

  private press(event: PointerEvent): void {
    this.hasSwiped = false;
    if (this.swipe || this.pages.length < 2 || !this.handlers.canTurn()) return;
    const { clientX, clientY, pointerId, timeStamp } = event;
    this.swipe = { pointerId, startX: clientX, startY: clientY, startPosition: this.place.position, previousX: clientX, previousTime: timeStamp, velocity: 0, isTurning: false };
  }

  private move(event: PointerEvent): void {
    const { swipe } = this;
    if (!swipe || event.pointerId !== swipe.pointerId) return;
    if (!swipe.isTurning) {
      const distanceX = Math.abs(event.clientX - swipe.startX);
      const distanceY = Math.abs(event.clientY - swipe.startY);
      if (Math.max(distanceX, distanceY) < SWIPE.startPixels) return;
      if (distanceY > distanceX || !this.handlers.canTurn()) {
        this.swipe = null;
        return;
      }
      swipe.isTurning = this.hasSwiped = true;
      // Forgets only the pixels that made it a swipe: a fast finger may send a single event.
      swipe.startX += Math.sign(event.clientX - swipe.startX) * SWIPE.startPixels;
      gsap.killTweensOf(this.place);
      swipe.startPosition = this.place.position;
      this.element.setPointerCapture(event.pointerId);
      this.handlers.onTurnStart();
    }
    const elapsed = Math.max(event.timeStamp - swipe.previousTime, 1) / 1000;
    swipe.velocity += ((event.clientX - swipe.previousX) / elapsed - swipe.velocity) * SWIPE.velocitySmoothing;
    swipe.previousX = event.clientX;
    swipe.previousTime = event.timeStamp;
    this.place.position = positionUnderFinger(swipe.startPosition, event.clientX - swipe.startX, window.innerWidth, this.pages.length);
    this.render();
  }

  private release(event: PointerEvent, isLifted: boolean): void {
    const { swipe } = this;
    if (!swipe || event.pointerId !== swipe.pointerId) return;
    this.swipe = null;
    if (!swipe.isTurning) return;
    const isFling = isLifted && event.timeStamp - swipe.previousTime < FLING_MAXIMUM_PAUSE;
    this.goTo(isLifted ? pageAfterSwipe(this.index, this.place.position, isFling ? swipe.velocity : 0, this.pages.length) : this.index);
  }

  private goTo(index: number): void {
    this.index = index;
    this.handlers.onTurnTo(this.pages[index]!);
    this.markCurrent();
    this.setArrowsVisible(this.areArrowsWanted);
    gsap.to(this.place, {
      position: index,
      duration: SWIPE.turnDuration,
      ease: "power3.out",
      overwrite: true,
      onUpdate: () => this.render(),
      onComplete: () => this.handlers.onTurned(this.pages[index]!),
    });
  }

  private markCurrent(): void {
    this.pages.forEach((page, index) => {
      page.element.classList.toggle("is-current", index === this.index);
      page.element.inert = index !== this.index;
    });
  }

  private render(): void {
    this.pages.forEach((page, index) => page.setOffset(index - this.place.position, SWIPE.lowerPageTravel, SWIPE.lowerPageShade));
  }
}
