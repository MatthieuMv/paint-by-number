import { Howler } from "howler";

/** Silence on demand, and whenever the game is not on screen. */
export function setMuted(isMuted: boolean): void {
  Howler.mute(isMuted);
}

export function pauseWhenHidden(): void {
  document.addEventListener("visibilitychange", () => {
    const context = Howler.ctx as AudioContext | null;
    if (!context) return;
    if (document.hidden) void context.suspend();
    else void context.resume();
  });
}
