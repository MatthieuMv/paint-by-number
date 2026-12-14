import type { ReviewCard } from "../types";
import { createAnswerForm, type AnswerForm } from "./answerForm";
import type { AnswerSync } from "./answerSync";
import { element } from "./element";
import { createSoundList, pauseSound } from "./soundPlayer";
import { createPictureButton, createSheetButton } from "./viewer";

const NOT_FILLED_IN = "Pas encore renseigné.";
const SCORE_NAMES = { idea: "Idée", beauty: "Beauté", craft: "Facture", difference: "Différence" } as const;

function createNote(title: string, content: string | string[]): HTMLElement {
  const texts = [content].flat().filter((text) => text.trim() !== "");
  const body = texts.length > 1 ? [element("ul", "", ...texts.map((text) => element("li", "", text)))] : [element("p", texts.length === 0 ? "is-empty" : "", texts[0] ?? NOT_FILLED_IN)];
  return element("section", "note", element("h3", "", title), ...body);
}

function createScores(scores: ReviewCard["scores"]): HTMLElement {
  const rows = Object.entries(SCORE_NAMES).map(([key, name]) => {
    const score = scores?.[key as keyof typeof SCORE_NAMES];
    return element("div", "", element("dt", "", name), element("dd", "", score === undefined ? "–" : score.toLocaleString("fr")));
  });
  return element("dl", "scores", ...rows);
}

function createPlayLink({ identifier, title, isPlayable }: ReviewCard): HTMLElement {
  if (!isPlayable) return element("p", "play is-missing", "Pas encore dans le jeu");
  const link = element("a", "play", "Jouer");
  link.href = `/?painting=${encodeURIComponent(identifier)}`;
  link.target = "_blank";
  link.rel = "noopener";
  link.setAttribute("aria-label", `Jouer ${title}, dans un nouvel onglet`);
  link.addEventListener("click", pauseSound);
  return link;
}

function createPictures({ title, phone, wide, story, sheets }: ReviewCard): HTMLElement[] {
  const finished = element(
    "div",
    "finished",
    phone && createPictureButton({ name: `${title}, terminé, sur un téléphone`, picture: phone }, "is-phone"),
    wide && createPictureButton({ name: `${title}, terminé, sur un écran large`, picture: wide }, "is-wide"),
  );
  if (!phone && !wide) finished.append(element("p", "is-empty", "Pas encore d’image."));
  const storySheet = sheets.find(({ picture }) => picture.light.includes("/story/"));
  const steps = story.map((step) => element("li", "", createPictureButton({ name: `${title}, ${step.name}`, picture: step.picture }, "is-step", storySheet), element("span", "", step.name)));
  return [
    finished,
    ...(steps.length > 0 ? [element("ol", "story", ...steps)] : []),
    ...(sheets.length > 0 ? [element("div", "sheet-buttons", element("h3", "", "Planches"), ...sheets.map(createSheetButton))] : []),
  ];
}

export interface CardView {
  root: HTMLElement;
  form: AnswerForm;
}

/** Everything about one painting, from the pictures to the answer. */
export function createCard(card: ReviewCard, sync: AnswerSync): CardView {
  const { identifier, title, painter, idea, lookFirst, listenTo, doubts, notChecked, rights, scores, sounds } = card;
  const form = createAnswerForm(identifier, title, sync);
  const heading = element("header", "heading", element("h2", "", title), element("p", "painter", painter), element("p", "idea", idea), createPlayLink(card));
  const listening = createNote("À écouter", listenTo);
  if (sounds.length > 0) listening.append(createSoundList(sounds));
  const notes = element(
    "div",
    "notes",
    element("div", "", createNote("À regarder d’abord", lookFirst), listening),
    element("div", "", createNote("Doutes du relecteur", doubts), createNote("Pas vérifié", notChecked), createNote("Droits", rights), element("section", "note", element("h3", "", "Notes du relecteur, sur 10"), createScores(scores))),
  );
  const root = element("article", "card", heading, ...createPictures(card), notes, form.root);
  root.id = identifier;
  return { root, form };
}
