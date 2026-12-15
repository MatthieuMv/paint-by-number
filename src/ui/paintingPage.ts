import gsap from "gsap";
import { VISIT } from "../config/interfaceConfig";
import { whenTranslated } from "../i18n/language";
import type { CatalogEntry } from "../levels/catalog";
import { titlePicture, type Placed } from "../scene/titleView";
import { createElement } from "./elements";
import type { TitleScreen } from "./titleScreen";

/**
 * One painting, as wide as the screen: its scene, its title, and a cover that shows the finished painting.
 * The cover is there at once, so a page can be swiped in or fly out of the wall before its scene is loaded.
 */
export class PaintingPage {
  readonly element = createElement("section", "painting-page");
  private readonly cover = createElement("div", "page-cover");
  private readonly backdrop = createElement("div", "page-backdrop");
  private readonly picture = createElement("img", "page-picture");
  private readonly shade = createElement("div", "page-shade");
  private canvas: HTMLCanvasElement | null = null;

  constructor(
    readonly entry: CatalogEntry,
    readonly title: TitleScreen,
  ) {
    const { card } = entry;
    this.element.dataset.painting = card.identifier;
    this.element.style.setProperty("--backdrop", card.background);
    this.picture.src = `${card.folder}/thumbnail.webp`;
    this.picture.alt = "";
    this.picture.draggable = false;
    this.cover.append(this.backdrop, this.picture);
    this.element.append(this.cover, title.element, this.shade);
    this.element.hidden = true;
    // The title writes its own texts first.
    whenTranslated(() => this.layout());
  }

  /** A canvas whose graphics context was given back cannot be used again: each visit has a new one. */
  createCanvas(): HTMLCanvasElement {
    this.removeCanvas();
    this.canvas = createElement("canvas", "stage");
    this.element.prepend(this.canvas);
    return this.canvas;
  }

  removeCanvas(): void {
    this.canvas?.remove();
    this.canvas = null;
  }

  layout(): void {
    // A page beside the screen is measured too.
    const { hidden } = this.element;
    this.element.hidden = false;
    this.title.arrange();
    this.element.hidden = hidden;
    // The first measure asks for the fonts. They change the height of the title.
    if (document.fonts.status === "loading") void document.fonts.ready.then(() => this.layout());
    const { left, top, width, height } = this.home;
    Object.assign(this.picture.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
  }

  private get home(): Placed {
    return titlePicture(window.innerWidth, window.innerHeight, this.entry.card.aspect, this.title.pose, this.entry.card.maxSheetWidth?.(window.innerWidth, window.innerHeight));
  }

  /** Distance from the middle of the screen, in pages. Pages that were turned stay below the others. */
  setOffset(offset: number, lowerTravel: number, lowerShade: number): void {
    this.element.hidden = Math.abs(offset) >= 1;
    this.element.style.transform = `translateX(${(offset < 0 ? offset * lowerTravel : offset) * 100}%)`;
    this.shade.style.opacity = String(Math.max(-offset, 0) * lowerShade);
  }

  /** Hides the scene behind the finished painting, for the next time the page is seen. */
  hideScene(): void {
    gsap.killTweensOf(this.cover);
    gsap.set(this.cover, { autoAlpha: 1 });
  }

  /** The picture dissolves into the canvas, in its scene. */
  revealScene(): void {
    gsap.to(this.cover, { autoAlpha: 0, duration: VISIT.revealDuration, ease: "power1.inOut", overwrite: true });
  }

  /** The painting leaves its frame on the wall, and the rest of the page appears around it. */
  async openFrom(frame: DOMRect): Promise<void> {
    // Keep the already decoded wall image in the frame until the larger cover arrives.
    if (!this.picture.complete) {
      this.picture.style.background = `url("${this.entry.card.folder}/gallery.webp") center / cover`;
      this.picture.onload = () => { this.picture.style.background = ""; };
    }
    this.hideScene();
    this.title.setVisible(false);
    this.setCanvasVisible(false);
    gsap.set(this.backdrop, { opacity: 0 });
    gsap.set(this.picture, this.placeOn(frame));
    const flight = gsap.timeline();
    flight.to(this.picture, { x: 0, y: 0, scale: 1, duration: VISIT.flightDuration, ease: "power3.inOut" }, 0);
    flight.to(this.backdrop, { opacity: 1, duration: VISIT.flightDuration * 0.7, ease: "power1.inOut" }, 0);
    flight.call(() => this.title.setVisible(true), [], VISIT.flightDuration * 0.75);
    await flight;
    this.setCanvasVisible(true);
  }

  /** The way back: the scene turns into the painting again, which returns to its frame. */
  async closeTo(frame: DOMRect): Promise<void> {
    this.title.setVisible(false);
    await gsap.to(this.cover, { autoAlpha: 1, duration: VISIT.coverDuration, ease: "power1.out", overwrite: true });
    this.setCanvasVisible(false);
    const flight = gsap.timeline();
    flight.to(this.picture, { ...this.placeOn(frame), duration: VISIT.flightDuration, ease: "power3.inOut" }, 0);
    flight.to(this.backdrop, { opacity: 0, duration: VISIT.flightDuration * 0.8, ease: "power1.inOut" }, 0);
    await flight;
  }

  private setCanvasVisible(isVisible: boolean): void {
    if (this.canvas) this.canvas.style.visibility = isVisible ? "" : "hidden";
  }

  /** The move that puts the picture over a frame. Pictures keep their shape: the frame may belong to another painting. */
  private placeOn(frame: DOMRect): { x: number; y: number; scale: number } {
    const { home } = this;
    const scale = Math.min(frame.width / home.width, frame.height / home.height);
    return {
      x: frame.left + frame.width / 2 - (home.left + home.width / 2),
      y: frame.top + frame.height / 2 - (home.top + home.height / 2),
      scale,
    };
  }
}
