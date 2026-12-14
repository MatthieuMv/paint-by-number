import { closeSync, existsSync, mkdirSync, openSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dlopen, FFIType } from "bun:ffi";

/** One browser without a graphics card keeps two processor cores busy: more at once would only make each other slower. */
const SLOT_COUNT = 2;
const NIGHT_FOLDER = `${homedir()}/paint-by-number-night/locks`;
const RETRY_MILLISECONDS = 500;
const LOCK_EXCLUSIVE = 2;
const LOCK_NON_BLOCKING = 4;

const { symbols: system } = dlopen("libc.so.6", { flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 } });

/** Shared by every session on this machine. `flock <folder>/browser-1 <command>` in a shell takes the same slots. */
function locksFolder(): string {
  return process.env.BROWSER_LOCKS ?? (existsSync(NIGHT_FOLDER) ? NIGHT_FOLDER : `${tmpdir()}/allegory-browser-locks`);
}

/**
 * Waits for one of the browser slots of the machine, and returns how to give it back.
 * The system frees the slot by itself when this process ends, even when it is killed.
 */
export async function takeBrowserSlot(): Promise<() => void> {
  const folder = locksFolder();
  mkdirSync(folder, { recursive: true });
  for (let attempt = 0; ; attempt++) {
    for (let slot = 1; slot <= SLOT_COUNT; slot++) {
      const file = openSync(`${folder}/browser-${slot}`, "a");
      if (system.flock(file, LOCK_EXCLUSIVE | LOCK_NON_BLOCKING) === 0) return () => closeSync(file);
      closeSync(file);
    }
    if (attempt === 0) console.error("Waiting for a free browser slot…");
    await Bun.sleep(RETRY_MILLISECONDS);
  }
}
