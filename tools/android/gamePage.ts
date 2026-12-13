/** Drives the game inside the installed app, through the Chrome debugging protocol. Only debug builds allow it. */
import capacitorConfig from "../../capacitor.config";
import { ADB } from "./phones";

const LOCAL_PORT = 9333;
const READY_TIMEOUT_MS = 60_000;
const POLL_MS = 250;

type Adb = (...command: string[]) => string;

/** Runs in the page before the game. Nothing is written to the storage of the player. */
function replaceStorage(settings: string): void {
  const kept = new Map([["painted-atmospheres:settings", settings]]);
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, String(value)),
    removeItem: (key: string) => void kept.delete(key),
    /** For measurements: everything the game has saved. */
    saves: () => Object.fromEntries(kept),
  };
  Object.defineProperty(window, "localStorage", { value: storage });
}

export class GamePage {
  private next = 1;
  private readonly waiting = new Map<number, { resolve: (result: any) => void; reject: (error: Error) => void }>();

  constructor(
    private readonly socket: WebSocket,
    private readonly adb: Adb,
  ) {
    socket.onmessage = ({ data }) => {
      const { id, result, error } = JSON.parse(String(data));
      const call = this.waiting.get(id);
      this.waiting.delete(id);
      if (error) call?.reject(new Error(error.message));
      else call?.resolve(result);
    };
  }

  get phoneModel(): string {
    return this.adb("shell", "getprop", "ro.product.model");
  }

  call(method: string, parameters: object = {}): Promise<any> {
    const id = this.next++;
    this.socket.send(JSON.stringify({ id, method, params: parameters }));
    return new Promise((resolve, reject) => this.waiting.set(id, { resolve, reject }));
  }

  async evaluate<Value>(expression: string): Promise<Value> {
    const { result, exceptionDetails } = await this.call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }

  /** The function cannot use anything from outside of itself: only its text reaches the phone. */
  async runFirst(script: (...parameters: any[]) => void, ...parameters: unknown[]): Promise<void> {
    await this.call("Page.addScriptToEvaluateOnNewDocument", { source: `(${script})(${parameters.map((parameter) => JSON.stringify(parameter)).join(", ")})` });
  }

  /** Starts from these settings and an empty save, kept in memory only. */
  async playOnCopy(settings: object): Promise<void> {
    await this.runFirst(replaceStorage, JSON.stringify(settings));
  }

  /** Loads the game again, up to the first screen. Only from its own address: the app opens any other one in the browser of the phone. */
  async load(): Promise<void> {
    await this.evaluate("window.isOldPage = true");
    await this.call("Page.reload", { ignoreCache: true });
    await this.waitFor(`!window.isOldPage && !!document.querySelector(".movement")`);
    await this.keepScreenOn();
  }

  /** Opens a movement from the wall. It opens on the painting named in the settings, when that one belongs to it. */
  async openMovement(movement: string): Promise<void> {
    await this.evaluate(`document.querySelector('[data-movement="${movement}"]').click()`);
    await this.waitFor(`!!document.querySelector(".painting-page.is-current .title-screen:not(.is-loading)")`);
  }

  private async waitFor(condition: string): Promise<void> {
    const limit = Date.now() + READY_TIMEOUT_MS;
    do {
      if (Date.now() > limit) throw new Error("The game did not load.");
      await Bun.sleep(POLL_MS);
    } while (!(await this.evaluate<boolean>(condition).catch(() => false)));
  }

  /** Until the page is closed. Nothing touches the screen during a session, so the phone would fall asleep. */
  private async keepScreenOn(): Promise<void> {
    await this.call("Runtime.evaluate", { expression: `navigator.wakeLock.request("screen").then((lock) => { window.screenLock = lock; })`, awaitPromise: true, userGesture: true });
  }

  /** Gives the app back to the player, with their own saves. The scripts above end with the connection. */
  async close(): Promise<void> {
    this.socket.close();
    await Bun.sleep(POLL_MS);
    const clean = await openGame(this.adb);
    await clean.call("Page.reload", { ignoreCache: true });
    clean.socket.close();
    this.adb("forward", "--remove", `tcp:${LOCAL_PORT}`);
  }
}

export async function openGame(phone: string | Adb): Promise<GamePage> {
  const adb: Adb = typeof phone === "string" ? (...command) => Bun.spawnSync([ADB, "-s", phone, ...command]).stdout.toString().trim() : phone;
  const process = adb("shell", "pidof", capacitorConfig.appId!);
  if (!process) throw new Error("The app is not running on the phone.");
  // A page that is not on screen draws no frames.
  if (!adb("shell", "dumpsys", "window").match(new RegExp(`mCurrentFocus=.*${capacitorConfig.appId}`))) throw new Error("Unlock the phone and bring the app to the front.");
  adb("forward", `tcp:${LOCAL_PORT}`, `localabstract:webview_devtools_remote_${process}`);
  const pages = (await (await fetch(`http://localhost:${LOCAL_PORT}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const address = pages.find(({ type }) => type === "page")?.webSocketDebuggerUrl;
  if (!address) throw new Error("The app has no page to connect to.");
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const page = new GamePage(socket, adb);
  await page.call("Page.enable");
  return page;
}
