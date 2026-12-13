import { createIconButton, setVisible } from "./elements";
import { ICONS } from "./icons";

/** Back, sound and "see the whole painting". The back button carries the progress ring. */
export class CornerButtons {
  readonly home: HTMLButtonElement;
  readonly sound: HTMLButtonElement;
  readonly whole: HTMLButtonElement;

  constructor(handlers: { onHome(): void; onSound(): void; onWhole(): void }) {
    this.home = createIconButton("home-button is-hidden", "Back to the title", ICONS.home, handlers.onHome);
    this.sound = createIconButton("sound-button", "Sound", ICONS.soundOn, handlers.onSound);
    this.whole = createIconButton("whole-button is-hidden", "See the whole painting", ICONS.whole, handlers.onWhole);
    this.home.inert = this.whole.inert = true;
  }

  setProgress(progress: number): void {
    this.home.querySelector<SVGElement>(".value")!.style.strokeDashoffset = String(1 - progress);
  }

  setMuted(isMuted: boolean): void {
    this.sound.innerHTML = isMuted ? ICONS.soundOff : ICONS.soundOn;
    this.sound.setAttribute("aria-label", isMuted ? "Turn sound on" : "Turn sound off");
  }

  setHomeVisible(isVisible: boolean): void {
    setVisible(this.home, isVisible);
  }

  setWholeVisible(isVisible: boolean): void {
    if (this.whole.inert === isVisible) setVisible(this.whole, isVisible);
  }
}
