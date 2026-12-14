import { closeSync, existsSync, fsyncSync, openSync, readFileSync, renameSync, writeSync } from "node:fs";
import { VERDICTS, type Answer, type Answers, type Change, type Verdict } from "./types";

const LONGEST_COMMENT = 20_000;

interface AnswersFile {
  /** The last answer about each painting: what to act on. */
  answers: Answers;
  /** Every change, in the order it arrived. */
  changes: Change[];
}

/** The sender is wrong, not the disk: sending it again would not help. */
export class InvalidChange extends Error {}

function readChange(value: unknown): Change {
  const { change, painting, verdict, comment, at } = (value ?? {}) as Record<string, unknown>;
  const isValid =
    typeof change === "string" &&
    change.length > 0 &&
    typeof painting === "string" &&
    /^[a-z0-9-]+$/.test(painting) &&
    (verdict === null || VERDICTS.includes(verdict as Verdict)) &&
    typeof comment === "string" &&
    comment.length <= LONGEST_COMMENT &&
    typeof at === "string" &&
    !Number.isNaN(Date.parse(at));
  if (!isValid) throw new InvalidChange("This is not a change of an answer.");
  return { change, painting, verdict: verdict as Verdict | null, comment, at: new Date(at).toISOString() };
}

/** The answers of the human, in one file that is always complete: it is replaced in one step, never written in place. */
export class AnswerStore {
  private readonly content: AnswersFile;

  constructor(private readonly file: string) {
    this.content = this.read();
  }

  get answers(): Answers {
    return this.content.answers;
  }

  /** All of them or none. A change that is already there, because the network dropped before our reply, is not added again. */
  add(values: unknown): void {
    if (!Array.isArray(values)) throw new InvalidChange("A list of changes is expected.");
    const known = new Set(this.content.changes.map(({ change }) => change));
    const changes = values.map(readChange).filter(({ change }) => !known.has(change));
    if (changes.length === 0) return;

    const answers = { ...this.content.answers };
    for (const { painting, verdict, comment, at } of changes) {
      const current: Answer | undefined = answers[painting];
      // A phone that was offline may send an answer that another device has replaced since.
      if (!current || at >= current.at) answers[painting] = { verdict, comment, at };
    }
    const next = { answers, changes: [...this.content.changes, ...changes] };
    this.write(next);
    Object.assign(this.content, next);
  }

  private read(): AnswersFile {
    if (!existsSync(this.file)) return { answers: {}, changes: [] };
    try {
      const { answers, changes } = JSON.parse(readFileSync(this.file, "utf8")) as AnswersFile;
      if (typeof answers !== "object" || !Array.isArray(changes)) throw new Error("Not a file of answers.");
      return { answers, changes };
    } catch (error) {
      // Never write over answers that we cannot read.
      const kept = `${this.file}.unreadable-${Date.now()}`;
      renameSync(this.file, kept);
      console.error(`The answers could not be read (${String(error)}). They are kept in ${kept}.`);
      return { answers: {}, changes: [] };
    }
  }

  private write(content: AnswersFile): void {
    const draft = `${this.file}.draft`;
    const descriptor = openSync(draft, "w");
    try {
      writeSync(descriptor, `${JSON.stringify(content, null, 2)}\n`);
      fsyncSync(descriptor);
    } finally {
      closeSync(descriptor);
    }
    renameSync(draft, this.file);
  }
}
