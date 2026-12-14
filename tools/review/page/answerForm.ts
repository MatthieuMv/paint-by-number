import type { Answer, Verdict } from "../types";
import type { AnswerSync } from "./answerSync";
import { element } from "./element";

export const VERDICT_NAMES: Record<Verdict, string> = { validated: "Validé", redo: "À refaire", remove: "Retirer" };

const COMMENT_HINTS: Record<Verdict | "none", string> = {
  none: "Une remarque ?",
  validated: "Une remarque ? (facultatif)",
  redo: "Qu’est-ce qui doit changer ?",
  remove: "Pourquoi ? (facultatif)",
};

const LONGEST_COMMENT = 5000;

export interface AnswerForm {
  root: HTMLElement;
  show(answer: Answer): void;
}

/** The three answers and the comment box of one painting. A second tap takes an answer back. */
export function createAnswerForm(painting: string, title: string, sync: AnswerSync): AnswerForm {
  const comment = element("textarea", "comment");
  comment.rows = 2;
  comment.maxLength = LONGEST_COMMENT;
  comment.setAttribute("aria-label", `Remarque sur ${title}`);
  comment.addEventListener("input", () => sync.change(painting, { comment: comment.value }));

  const buttons = (Object.keys(VERDICT_NAMES) as Verdict[]).map((verdict) => {
    const button = element("button", `verdict is-${verdict}`, VERDICT_NAMES[verdict]);
    button.type = "button";
    button.addEventListener("click", () => {
      const isTakenBack = sync.answerTo(painting).verdict === verdict;
      sync.change(painting, { verdict: isTakenBack ? null : verdict });
      if (verdict === "redo" && !isTakenBack) comment.focus();
    });
    return { verdict, button };
  });

  const choices = element("div", "verdicts", ...buttons.map(({ button }) => button));
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", `Votre réponse pour ${title}`);

  return {
    root: element("div", "answer", choices, comment),
    show(answer) {
      for (const { verdict, button } of buttons) button.setAttribute("aria-pressed", String(answer.verdict === verdict));
      comment.placeholder = COMMENT_HINTS[answer.verdict ?? "none"];
      // Never under the fingers of somebody who is typing.
      if (comment.value !== answer.comment && document.activeElement !== comment) comment.value = answer.comment;
    },
  };
}
