import type { Answer, Answers, Change } from "../types";

const STORAGE_KEY = "allegory-review-unsent";
/** While somebody is typing, one sending after the last letter is enough. */
const TYPING_PAUSE = 800;
const RETRY_PAUSE = 5000;
const LONGEST_WAIT = 10_000;
/** Browsers refuse to finish larger sendings after the page is closed. */
const LARGEST_FAREWELL = 30_000;
const NO_ANSWER: Answer = { verdict: null, comment: "", at: new Date(0).toISOString() };

export type SyncState = "saved" | "sending" | "offline";

/**
 * Keeps the answers on this device until the server has them on its disk.
 * Every change is stored here first, so a dropped network or a closed tab loses nothing.
 */
export class AnswerSync {
  state: SyncState = "saved";
  private server: Answers = {};
  /** The last change of each painting that the server has not confirmed. */
  private readonly unsent: Record<string, Change>;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private isSending = false;

  constructor(
    private readonly storage: Pick<Storage, "getItem" | "setItem">,
    private readonly send: (address: string, options: RequestInit) => Promise<Response>,
    private readonly onChange: () => void,
  ) {
    this.unsent = this.readUnsent();
  }

  answerTo(painting: string): Answer {
    const saved = this.server[painting];
    const unsent = this.unsent[painting];
    if (!unsent || (saved && saved.at > unsent.at)) return saved ?? NO_ANSWER;
    return unsent;
  }

  receive(answers: Answers): void {
    this.server = answers;
    this.onChange();
  }

  change(painting: string, change: Partial<Pick<Answer, "verdict" | "comment">>): void {
    const { verdict, comment, at } = this.answerTo(painting);
    // The clocks of a phone and of a computer may differ: an answer always comes after the one it replaces.
    const now = Math.max(Date.now(), Date.parse(at) + 1);
    // A new identifier each time: an earlier version may already be on its way.
    this.unsent[painting] = { change: `${now}-${Math.random().toString(36).slice(2)}`, painting, verdict, comment, ...change, at: new Date(now).toISOString() };
    this.store();
    if (this.state === "saved") this.state = "sending";
    this.onChange();
    this.sendIn(change.verdict === undefined ? TYPING_PAUSE : 0);
  }

  /** Sends at once what is left, for example when the network is back or the page is about to close. */
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    const changes = Object.values(this.unsent);
    if (this.isSending || changes.length === 0) return;
    this.isSending = true;
    try {
      const body = JSON.stringify(changes);
      const response = await this.send("/review/answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: body.length < LARGEST_FAREWELL,
        signal: AbortSignal.timeout(LONGEST_WAIT),
      });
      if (!response.ok) throw new Error(`${response.status}`);
      this.server = (await response.json()) as Answers;
      for (const { painting, change } of changes) if (this.unsent[painting]?.change === change) delete this.unsent[painting];
      this.store();
      this.state = "saved";
    } catch {
      this.state = "offline";
    } finally {
      this.isSending = false;
    }
    if (Object.keys(this.unsent).length > 0) {
      const isOffline = this.state === "offline";
      if (!isOffline) this.state = "sending";
      this.sendIn(isOffline ? RETRY_PAUSE : TYPING_PAUSE);
    }
    this.onChange();
  }

  private sendIn(milliseconds: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), milliseconds);
  }

  private readUnsent(): Record<string, Change> {
    try {
      return (JSON.parse(this.storage.getItem(STORAGE_KEY) ?? "{}") ?? {}) as Record<string, Change>;
    } catch {
      return {};
    }
  }

  private store(): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.unsent));
    } catch {
      // Private browsing: the answers still go to the server, only the copy is missing.
    }
  }
}
