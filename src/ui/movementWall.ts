import { currentLanguage, texts, whenTranslated } from "../i18n/language";
import { progressOfMovement, type Movement } from "../levels/catalog";
import { createButton, createElement, focusWhenShown, setVisible } from "./elements";

interface WallHandlers {
  /** From 0 to 1: how far the player is in a painting. */
  progressOf(painting: string): number;
  onOpen(movement: Movement): void;
}

interface Hanging {
  movement: Movement;
  button: HTMLButtonElement;
  picture: HTMLElement;
  isFinished: boolean;
  write(): void;
}

/** The first screen: one painting for each art movement. A movement painted to the end gets a gilded frame. */
export class MovementWall {
  readonly element = createElement("main", "wall");
  private readonly hangings: Hanging[];

  constructor(
    movements: readonly Movement[],
    private readonly handlers: WallHandlers,
  ) {
    const heading = createElement("h1", "wall-heading");
    const grid = createElement("div", "wall-grid");
    this.hangings = movements.map((movement) => this.hang(movement));
    grid.append(...this.hangings.map(({ button }) => button));
    this.element.append(heading, grid);
    whenTranslated(() => {
      heading.textContent = texts().gameName;
      for (const hanging of this.hangings) hanging.write();
    });
  }

  private hang(movement: Movement): Hanging {
    const { card } = movement.paintings[0];
    const button = createButton("movement", "", () => this.handlers.onOpen(movement));
    button.dataset.movement = movement.identifier;
    const space = createElement("span", "movement-space");
    const frame = createElement("span", "frame");
    frame.style.setProperty("--aspect", String(card.aspect));
    const picture = createElement("img", "frame-picture");
    picture.src = `${card.folder}/thumbnail.webp`;
    picture.alt = "";
    picture.draggable = false;
    const gilt = createElement("span", "moulding is-gilt");
    gilt.append(createElement("span", "ornaments"));
    frame.append(createElement("span", "moulding is-wood"), gilt, picture, createElement("span", "frame-glint"));
    space.append(frame);
    const name = createElement("span", "movement-name");
    const dates = createElement("span", "movement-dates");
    const progress = createElement("span", "movement-progress");
    const line = createElement("span", "movement-line");
    const count = createElement("span", "movement-count");
    progress.append(line, count);
    button.append(space, name, dates, progress);
    const write = (): void => {
      const own = movement.texts[currentLanguage()];
      const { finished, total, share } = progressOfMovement(movement, this.handlers.progressOf);
      name.textContent = own.name;
      dates.textContent = own.dates;
      count.textContent = `${finished} / ${total}`;
      line.style.setProperty("--share", share.toFixed(3));
      button.setAttribute("aria-label", `${own.name}, ${own.dates}. ${texts().paintingsFinished(finished, total)}`);
    };
    const { finished, total } = progressOfMovement(movement, this.handlers.progressOf);
    const isFinished = finished === total;
    button.classList.toggle("is-finished", isFinished);
    return { movement, button, picture, isFinished, write };
  }

  setVisible(isVisible: boolean): void {
    setVisible(this.element, isVisible);
  }

  /** Where the painting of a movement hangs now. */
  frameOf(movement: Movement): DOMRect {
    return this.hangingOf(movement).picture.getBoundingClientRect();
  }

  /** While its painting is on the easel, the frame stays empty. */
  takeDown(movement: Movement): void {
    this.hangingOf(movement).picture.style.visibility = "hidden";
  }

  updateProgress(): void {
    for (const hanging of this.hangings) hanging.write();
  }

  /** The player is back in front of a movement. Returns true when its frame has just been gilded. */
  returnTo(movement: Movement): boolean {
    const hanging = this.hangingOf(movement);
    hanging.picture.style.visibility = "";
    focusWhenShown(hanging.button);
    const { finished, total } = progressOfMovement(movement, this.handlers.progressOf);
    const wasFinished = hanging.isFinished;
    hanging.isFinished = finished === total;
    hanging.button.classList.toggle("is-finished", hanging.isFinished);
    const isNew = hanging.isFinished && !wasFinished;
    hanging.button.classList.toggle("is-newly-finished", isNew);
    return isNew;
  }

  private hangingOf(movement: Movement): Hanging {
    return this.hangings.find((hanging) => hanging.movement === movement)!;
  }
}
