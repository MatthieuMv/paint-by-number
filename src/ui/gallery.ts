import { currentLanguage, texts, whenTranslated } from "../i18n/language";
import type { PaintingCard } from "../levels/level";
import { createButton, createElement, focusWhenShown, setVisible } from "./elements";

interface GalleryHandlers {
  /** From 0 to 1: how far the player is in a painting. */
  progressOf(painting: string): number;
  onChoose(card: PaintingCard): void;
  onClose(): void;
}

/** Every painting with its story. Choosing one opens it. */
export class Gallery {
  readonly element = createElement("section", "gallery is-hidden");
  private readonly items: { card: PaintingCard; button: HTMLButtonElement; write(): void }[];

  constructor(
    cards: readonly PaintingCard[],
    private readonly current: string,
    private readonly handlers: GalleryHandlers,
  ) {
    const wall = createElement("div", "gallery-wall");
    const closeButton = createButton("quiet-button gallery-close", "", () => this.close());
    this.items = cards.map((card) => this.createItem(card, wall));
    this.element.append(wall, closeButton);
    this.element.setAttribute("role", "dialog");
    this.element.inert = true;
    this.element.addEventListener("click", () => this.close());
    this.element.addEventListener("keydown", (event) => event.key === "Escape" && this.close());
    whenTranslated(() => {
      this.element.setAttribute("aria-label", texts().paintings);
      closeButton.textContent = texts().close;
      for (const item of this.items) item.write();
    });
  }

  private createItem(card: PaintingCard, wall: HTMLElement): Gallery["items"][number] {
    const article = createElement("article", "gallery-item");
    // Gives the title the typeface of its own painting.
    article.dataset.painting = card.identifier;
    const picture = createElement("img", "gallery-picture");
    picture.src = `${card.folder}/thumbnail.webp`;
    picture.alt = "";
    picture.decoding = "async";
    const title = createElement("h2", "gallery-title");
    const origin = createElement("p", "gallery-origin");
    const story = createElement("p", "gallery-story");
    const button = createButton("main-button gallery-choose", "", () => this.choose(card));
    article.append(picture, title, origin, story, button);
    article.addEventListener("click", (event) => event.stopPropagation());
    wall.append(article);
    const write = (): void => {
      const own = card.texts[currentLanguage()];
      title.textContent = own.title;
      origin.textContent = `${own.artist}, ${own.origin}`;
      story.textContent = own.story;
      button.textContent = this.labelFor(this.handlers.progressOf(card.identifier));
      button.setAttribute("aria-label", `${button.textContent}: ${own.title}`);
    };
    return { card, button, write };
  }

  private labelFor(progress: number): string {
    if (progress === 0) return texts().paint;
    if (progress >= 1) return texts().admire;
    return texts().resume(Math.min(Math.max(Math.round(progress * 100), 1), 99));
  }

  open(): void {
    for (const item of this.items) item.write();
    setVisible(this.element, true);
    const item = this.items.find(({ card }) => card.identifier === this.current);
    item?.button.parentElement!.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" });
    if (item) focusWhenShown(item.button);
  }

  private choose(card: PaintingCard): void {
    if (card.identifier === this.current) this.close();
    else this.handlers.onChoose(card);
  }

  private close(): void {
    setVisible(this.element, false);
    this.handlers.onClose();
  }
}
