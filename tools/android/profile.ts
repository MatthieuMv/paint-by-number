/**
 * Plays the installed game on a connected phone and measures every frame.
 *
 *   bun run profile:android                          The Starry Night, cosy, on the only connected phone
 *   bun run profile:android --serial 100.x.x.x:port  one phone among several
 *   bun run profile:android --painting great-wave --cut detailed
 *   bun run profile:android --spikes                 also lists what the page was doing during the slowest frames
 *
 * The screen of the phone must be on, with the app in front. The saves of the player are never touched:
 * the session plays on a copy of the storage that lives in memory, then the page is loaded again.
 */
import { parseArgs } from "node:util";
import { CAMERA } from "../../src/config/cameraConfig";
import { BOTTOM_INSET, TOP_INSET } from "../../src/config/interfaceConfig";
import { movementOf } from "../../src/levels/catalog";
import { openGame } from "./gamePage";
import { connectedPhones } from "./phones";

/** A frame that misses two refreshes in a row can be seen. */
const VISIBLE_STUTTER_MS = 34;
const TAPS = 25;
const TAP_INTERVAL_MS = 180;

const { values: options } = parseArgs({
  options: {
    serial: { type: "string" },
    painting: { type: "string", default: "starry-night" },
    cut: { type: "string", default: "cosy" },
    spikes: { type: "boolean", default: false },
  },
});

const serial = options.serial ?? connectedPhones()[0];
if (!serial) throw new Error("No phone is connected to adb. Run `bun run deploy:android` first.");

const movement = movementOf(options.painting);
if (!movement) throw new Error(`There is no painting called ${options.painting}.`);

interface Frame {
  milliseconds: number;
  ratio: number;
  /** Slow calls made since the frame before, longest first. */
  calls: [string, number][];
}

/** Runs in the page before the game: times frames and slow graphics calls. */
function instrument(): void {
  const frames: Frame[] = [];
  let calls = new Map<string, number>();
  const time = (name: string, owner: any, method: string): void => {
    const original = owner[method];
    owner[method] = function (...parameters: unknown[]) {
      const start = performance.now();
      const result = original.apply(this, parameters);
      calls.set(name, (calls.get(name) ?? 0) + performance.now() - start);
      return result;
    };
  };
  for (const method of ["texImage2D", "texSubImage2D", "texStorage2D", "generateMipmap", "compileShader", "linkProgram", "getProgramParameter", "getProgramInfoLog", "getShaderInfoLog", "bufferData", "bufferSubData", "renderbufferStorageMultisample", "drawElements", "drawElementsInstanced", "drawArrays"])
    time(method, WebGL2RenderingContext.prototype, method);
  for (const name of ["width", "height"] as const) {
    const { get, set } = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, name)!;
    Object.defineProperty(HTMLCanvasElement.prototype, name, {
      get,
      set(value: number) {
        const start = performance.now();
        set!.call(this, value);
        calls.set("resize canvas", (calls.get("resize canvas") ?? 0) + performance.now() - start);
      },
    });
  }
  const requestFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    requestFrame((now) => {
      const start = performance.now();
      callback(now);
      calls.set("all frame callbacks", (calls.get("all frame callbacks") ?? 0) + performance.now() - start);
    });
  let previous = performance.now();
  const watch = (now: number): void => {
    requestFrame(watch);
    const canvas = document.querySelector<HTMLCanvasElement>(".stage");
    frames.push({ milliseconds: now - previous, ratio: canvas ? canvas.width / canvas.clientWidth : 0, calls: [...calls].filter(([, spent]) => spent > 1).sort((first, second) => second[1] - first[1]) });
    calls = new Map();
    previous = now;
  };
  requestFrame(watch);
  Object.assign(window, { takeFrames: () => JSON.stringify(frames.splice(0)) });
}

const wait = (milliseconds: number): Promise<void> => Bun.sleep(milliseconds);
const page = await openGame(serial);
const settings = { muted: true, language: "en", cut: options.cut, painting: options.painting, developerMode: true, reducedMotion: false };
await page.playOnCopy(settings);
await page.runFirst(instrument);

async function measure(name: string, play: () => Promise<void>): Promise<void> {
  await page.evaluate("takeFrames()");
  await play();
  const frames = JSON.parse(await page.evaluate<string>("takeFrames()")) as Frame[];
  const times = frames.map(({ milliseconds }) => milliseconds).sort((first, second) => first - second);
  const total = times.reduce((sum, milliseconds) => sum + milliseconds, 0);
  const at = (share: number): string => times[Math.min(Math.floor(times.length * share), times.length - 1)]!.toFixed(0).padStart(4);
  const stutters = times.filter((milliseconds) => milliseconds > VISIBLE_STUTTER_MS).length;
  console.log(`${name.padEnd(26)} ${((times.length * 1000) / total).toFixed(1).padStart(5)} fps · p95 ${at(0.95)} ms · p99 ${at(0.99)} ms · max ${at(1)} ms · ${String(stutters).padStart(3)} stutters · ×${frames.at(-1)!.ratio.toFixed(2)}`);
  if (!options.spikes) return;
  const slowest = frames.filter(({ milliseconds }) => milliseconds > VISIBLE_STUTTER_MS).sort((first, second) => second.milliseconds - first.milliseconds);
  for (const { milliseconds, calls } of slowest.slice(0, 5)) console.log(`    ${milliseconds.toFixed(0)} ms: ${calls.map(([call, spent]) => `${call} ${spent.toFixed(0)}`).join(", ")}`);
}

const press = (selector: string): Promise<void> => page.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);

/** Taps the regions of the first color one by one, like a fast player. */
async function paintByHand(): Promise<void> {
  // Where the whole painting stands on a phone held upright, see `CameraRig.resize`.
  const places = await page.evaluate<[number, number][]>(`(async () => {
    const { width, height, regions } = await (await fetch("/paintings/${options.painting}/${options.cut}/regions.json")).json();
    const scale = (innerWidth * ${CAMERA.fitWidthShare}) / width;
    const middle = (${TOP_INSET} + innerHeight - ${BOTTOM_INSET}) / 2;
    return regions.filter(({ color }) => color === 0).map(({ label: [x, y] }) => [innerWidth / 2 + (x - width / 2) * scale, middle + (y - height / 2) * scale]);
  })()`);
  for (const [x, y] of places.slice(0, TAPS)) {
    await page.call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await page.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await wait(TAP_INTERVAL_MS);
  }
}

try {
  await page.load();
  await page.openMovement(movement.identifier);
  console.log(`${options.painting}, ${options.cut}, on ${page.phoneModel}`);
  await measure("title", () => wait(4000));
  await measure("start", async () => {
    await press(".is-current .main-button");
    await wait(3500);
  });
  await measure("idle", () => wait(4000));
  await press(".swatch");
  await measure("paint by hand", paintByHand);
  const painted = await page.evaluate<number>(`Object.entries(localStorage.saves()).reduce((total, [, save]) => total + (JSON.parse(save).filledRegions?.length ?? 0), 0)`);
  console.log(`    ${painted} regions painted by hand`);
  const paintColor = (): Promise<void> => press(".whole-color-button");
  const isPainting = (): Promise<boolean> => page.evaluate(`!document.querySelector(".whole-color-button").classList.contains("is-hidden")`);
  for (let color = 1; color <= 6; color++)
    await measure(`color ${color}`, async () => {
      await paintColor();
      await wait(4500);
    });
  await measure("idle, half built", () => wait(4000));
  await measure("colors without a pause", async () => {
    while (await isPainting()) {
      await paintColor();
      await wait(250);
    }
  });
  await measure("finale", () => wait(9000));
  await measure("finished", () => wait(6000));
} finally {
  await page.close();
}
process.exit(0);
