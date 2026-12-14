import type { Sound } from "../types";
import { element } from "./element";

/** One sound at a time in the whole page. */
const audio = new Audio();
audio.preload = "none";
let playing: SoundRow | undefined;

function asClock(seconds: number): string {
  if (!Number.isFinite(seconds)) return "";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

class SoundRow {
  readonly button = element("button", "sound-button");
  readonly time = element("span", "sound-time");
  readonly position = element("input", "sound-position");
  readonly root: HTMLElement;

  constructor(readonly sound: Sound) {
    this.button.type = "button";
    this.position.type = "range";
    this.position.min = "0";
    this.position.step = "0.1";
    this.position.value = "0";
    this.position.disabled = true;
    this.position.setAttribute("aria-label", `Position : ${sound.name}`);
    this.button.addEventListener("click", () => (playing === this && !audio.paused ? audio.pause() : this.play()));
    this.position.addEventListener("input", () => (audio.currentTime = Number(this.position.value)));
    const name = element("span", "sound-name", sound.name);
    const file = element("span", "sound-file", sound.file.split("/").at(-1));
    this.root = element("li", "sound", this.button, element("div", "sound-texts", name, file), this.time, this.position);
    this.show();
  }

  show(): void {
    const isPlaying = playing === this && !audio.paused;
    this.button.setAttribute("aria-label", `${isPlaying ? "Arrêter" : "Écouter"} : ${this.sound.name}`);
    this.root.classList.toggle("is-playing", isPlaying);
    if (playing !== this) return;
    this.position.disabled = false;
    if (Number.isFinite(audio.duration)) this.position.max = String(audio.duration);
    this.position.value = String(audio.currentTime);
    this.time.textContent = audio.error ? "Illisible" : `${asClock(audio.currentTime)} / ${asClock(audio.duration)}`;
  }

  private play(): void {
    if (playing !== this) {
      const previous = playing;
      audio.pause();
      playing = this;
      audio.src = this.sound.file;
      audio.volume = this.sound.volume;
      if (previous) {
        previous.position.disabled = true;
        previous.position.value = "0";
        previous.time.textContent = "";
        previous.show();
      }
    }
    // Refused when the file is missing: the row then says so.
    audio.play().catch(() => this.show());
  }
}

for (const event of ["play", "pause", "timeupdate", "durationchange", "ended", "error"]) audio.addEventListener(event, () => playing?.show());

export function createSoundList(sounds: Sound[]): HTMLElement {
  return element("ul", "sounds", ...sounds.map((sound) => new SoundRow(sound).root));
}

/** The game has its own sound. */
export function pauseSound(): void {
  audio.pause();
}
