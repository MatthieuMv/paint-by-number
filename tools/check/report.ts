const MARKS = { yes: "yes ", warning: "look", no: "NO  " } as const;

/** One line per check, then one answer for the whole painting. */
export class Report {
  private failures = 0;

  line(answer: keyof typeof MARKS, subject: string, detail = ""): void {
    if (answer === "no") this.failures += 1;
    console.log(`${MARKS[answer]} ${subject}${detail ? `: ${detail}` : ""}`);
  }

  /** The detail says what was measured, or everything that is wrong. */
  check(subject: string, faults: readonly string[], detail = ""): void {
    this.line(faults.length === 0 ? "yes" : "no", subject, faults.length === 0 ? detail : faults.join("; "));
  }

  advise(subject: string, remarks: readonly string[]): void {
    if (remarks.length > 0) this.line("warning", subject, remarks.join("; "));
  }

  get isGood(): boolean {
    return this.failures === 0;
  }
}
