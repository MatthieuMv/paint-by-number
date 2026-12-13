import { currentLanguage, texts, whenTranslated } from "../i18n/language";
import type { PaintingCard } from "../levels/level";
import { createElement } from "./elements";
import { Sheet } from "./sheet";

/** A few sentences about a painting and its era, for those who want them. */
export class StorySheet extends Sheet {
  private readonly story = createElement("p", "story-text");
  private card: PaintingCard | null = null;

  constructor(onClose: () => void) {
    super("story-panel", onClose);
    this.panel.append(this.story, this.closeButton);
    whenTranslated(() => this.write());
  }

  tell(card: PaintingCard): void {
    this.card = card;
    this.write();
  }

  private write(): void {
    this.panel.setAttribute("aria-label", texts().aboutPainting);
    this.closeButton.textContent = texts().close;
    this.story.textContent = this.card?.texts[currentLanguage()].story ?? "";
  }
}
