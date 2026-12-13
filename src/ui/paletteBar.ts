import gsap from "gsap";
import { texts, whenTranslated } from "../i18n/language";
import { createElement, readableTextColor, setVisible } from "./elements";
import { ICONS } from "./icons";

interface Swatch {
  button: HTMLButtonElement;
  paint: HTMLElement;
}

const GONE_DELAY = 900;
/** Compared to the size of a selected pot. */
const POT_SCALE = { bump: 1.13, pop: 1.29, settled: 0.95 };

/** The paint pots at the bottom of the screen. Finished colors leave, so the choice gets simpler. */
export class PaletteBar {
  readonly element = createElement("div", "palette is-hidden");
  private readonly track = createElement("div", "palette-track");
  private swatches: Swatch[] = [];
  private selected: number | null = null;

  constructor(
    private readonly onSelect: (color: number) => void,
    signal: AbortSignal,
  ) {
    this.track.setAttribute("role", "toolbar");
    whenTranslated(() => this.writeLabels(), signal);
    this.element.append(this.track);
    // A mouse wheel only moves up and down: use it to browse the colors.
    this.track.addEventListener("wheel", (event) => this.track.scrollBy({ left: event.deltaY + event.deltaX }), { passive: true });
    new ResizeObserver(() => this.settle()).observe(this.element);
    // Pots change the length of the tray when they grow, shrink or leave.
    this.track.addEventListener("transitionend", (event) => event.propertyName === "width" && this.settle());
  }

  /** Replaces every pot: each cut of the painting has its own colors. */
  setColors(colors: readonly string[]): void {
    this.selected = null;
    this.swatches.forEach(({ paint }) => gsap.killTweensOf(paint));
    this.swatches = colors.map((color, index) => this.createSwatch(color, index));
    this.track.replaceChildren(...this.swatches.map(({ button }) => button));
    this.writeLabels();
  }

  private writeLabels(): void {
    this.track.setAttribute("aria-label", texts().colors);
    this.swatches.forEach(({ button }, index) => button.setAttribute("aria-label", texts().colorNumber(index + 1)));
  }

  private createSwatch(color: string, index: number): Swatch {
    const button = createElement("button", "swatch");
    button.type = "button";
    button.style.setProperty("--paint", color);
    button.style.setProperty("--digit", readableTextColor(color));
    const paint = createElement("span", "swatch-paint");
    paint.innerHTML = ICONS.check;
    paint.append(createElement("span", "swatch-number", String(index + 1)));
    button.append(createElement("span", "swatch-ring"), paint);
    button.addEventListener("click", () => this.onSelect(index));
    return { button, paint };
  }

  setVisible(isVisible: boolean): void {
    setVisible(this.element, isVisible);
    if (isVisible) this.checkFit();
  }

  select(color: number | null): void {
    this.selected = color;
    this.swatches.forEach(({ button }, index) => {
      button.classList.toggle("is-selected", index === color);
      button.setAttribute("aria-pressed", String(index === color));
    });
    if (color !== null) this.center(color);
    // A new painting: the tray shows its first pots.
    else this.track.scrollTo({ left: 0, behavior: "smooth" });
  }

  setProgress(color: number, progress: number): void {
    this.swatches[color]!.button.style.setProperty("--progress", progress.toFixed(3));
  }

  /** Places every swatch without animation, when a game is loaded or started over. */
  reset(progressByColor: readonly number[]): void {
    progressByColor.forEach((progress, color) => {
      this.setProgress(color, progress);
      const { button, paint } = this.swatches[color]!;
      gsap.killTweensOf(paint);
      gsap.set(paint, { clearProps: "all" });
      button.classList.toggle("is-finished", progress >= 1);
      button.classList.toggle("is-gone", progress >= 1);
      button.inert = progress >= 1;
    });
    this.checkFit();
  }

  /** The right color nods when a region asks for it. */
  nudge(color: number): void {
    const { paint } = this.swatches[color]!;
    this.center(color);
    gsap.fromTo(paint, { rotation: 0, y: 0 }, { keyframes: [{ y: -9, rotation: -7 }, { y: 0, rotation: 6 }, { y: -4, rotation: -3 }, { y: 0, rotation: 0 }], duration: 0.55, ease: "power1.inOut", clearProps: "transform" });
  }

  bump(color: number): void {
    const { paint } = this.swatches[color]!;
    gsap.fromTo(paint, { scale: POT_SCALE.bump }, { scale: 1, duration: 0.45, ease: "elastic.out(1.2, 0.5)", clearProps: "transform" });
  }

  /** Pop, check mark, then the pot leaves the tray. Returns the screen position of the pot. */
  finish(color: number): { x: number; y: number } {
    const { button, paint } = this.swatches[color]!;
    const bounds = paint.getBoundingClientRect();
    this.setProgress(color, 1);
    button.classList.add("is-finished");
    button.inert = true;
    gsap.fromTo(paint, { scale: 1 }, { keyframes: [{ scale: POT_SCALE.pop, duration: 0.16 }, { scale: POT_SCALE.settled, duration: 0.5, ease: "elastic.out(1.2, 0.45)" }, { scale: 0, duration: 0.25, delay: 0.1, ease: "back.in(2)" }] });
    window.setTimeout(() => {
      if (button.classList.contains("is-finished")) button.classList.add("is-gone");
    }, GONE_DELAY);
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
  }

  private settle(): void {
    this.checkFit();
    if (this.selected !== null) this.center(this.selected);
  }

  private center(color: number): void {
    const { button } = this.swatches[color]!;
    const left = button.offsetLeft + button.offsetWidth / 2 - this.track.clientWidth / 2;
    this.track.scrollTo({ left, behavior: "smooth" });
  }

  private checkFit(): void {
    const width = this.swatches.reduce((total, { button }) => total + (button.classList.contains("is-gone") ? 0 : button.offsetWidth), 0);
    this.element.classList.toggle("fits", width + 56 < this.track.clientWidth);
  }
}
