import { texts, whenTranslated } from "../i18n/language";
import { createIconButton, setVisible } from "./elements";
import { ICONS } from "./icons";

/** Back, sound and "see the whole painting". The back button carries the progress ring. */
export class CornerButtons {
  readonly home: HTMLButtonElement;
  readonly sound: HTMLButtonElement;
  readonly whole: HTMLButtonElement;
  readonly settings: HTMLButtonElement;
  private isMuted = false;

  constructor(handlers: { onHome(): void; onSound(): void; onWhole(): void; onSettings(): void }) {
    this.home = createIconButton("home-button is-hidden", "", ICONS.home, handlers.onHome);
    this.sound = createIconButton("sound-button", "", ICONS.soundOn, handlers.onSound);
    this.whole = createIconButton("whole-button is-hidden", "", ICONS.whole, handlers.onWhole);
    this.settings = createIconButton("settings-button", "", ICONS.settings, handlers.onSettings);
    this.home.inert = this.whole.inert = true;
    whenTranslated(() => {
      this.home.setAttribute("aria-label", texts().backToTitle);
      this.whole.setAttribute("aria-label", texts().seeWholePainting);
      this.settings.setAttribute("aria-label", texts().settings);
      this.labelSound();
    });
  }

  setProgress(progress: number): void {
    this.home.querySelector<SVGElement>(".value")!.style.strokeDashoffset = String(1 - progress);
  }

  setMuted(isMuted: boolean): void {
    this.sound.innerHTML = isMuted ? ICONS.soundOff : ICONS.soundOn;
    this.isMuted = isMuted;
    this.labelSound();
  }

  private labelSound(): void {
    this.sound.setAttribute("aria-label", this.isMuted ? texts().turnSoundOn : texts().turnSoundOff);
  }

  setHomeVisible(isVisible: boolean): void {
    setVisible(this.home, isVisible);
  }

  setSettingsVisible(isVisible: boolean): void {
    setVisible(this.settings, isVisible);
  }

  setWholeVisible(isVisible: boolean): void {
    if (this.whole.inert === isVisible) setVisible(this.whole, isVisible);
  }
}
