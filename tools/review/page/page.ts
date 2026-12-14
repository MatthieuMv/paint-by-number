import type { ReviewData } from "../types";
import { VERDICT_NAMES } from "./answerForm";
import { AnswerSync, type SyncState } from "./answerSync";
import { createCard, type CardView } from "./card";
import { element, find } from "./element";

const SAVING_TEXTS: Record<SyncState, string> = { saved: "Enregistré", sending: "Enregistrement…", offline: "Hors ligne, gardé ici" };

const cards = new Map<string, CardView>();
const steps = new Map<string, HTMLAnchorElement>();
const sync = new AnswerSync(localStorage, (address, options) => fetch(address, options), showAnswers);

function showAnswers(): void {
  const verdicts = [...cards].map(([painting, { form }]) => {
    const answer = sync.answerTo(painting);
    form.show(answer);
    const step = steps.get(painting)!;
    step.className = answer.verdict ? `is-${answer.verdict}` : "";
    step.title = `${step.dataset.title} : ${answer.verdict ? VERDICT_NAMES[answer.verdict] : "à juger"}`;
    step.setAttribute("aria-label", step.title);
    return answer.verdict;
  });
  if (verdicts.length === 0) return;
  const left = verdicts.filter((verdict) => verdict === null).length;
  find(".count").textContent = left === 0 ? "Tout est jugé, merci" : `${left} ${left > 1 ? "tableaux" : "tableau"} à juger`;
  const hasAnswers = left < verdicts.length || sync.state !== "saved";
  find(".saving").textContent = hasAnswers ? SAVING_TEXTS[sync.state] : "";
  find(".saving").classList.toggle("is-offline", sync.state === "offline");
}

async function readData(): Promise<ReviewData> {
  const response = await fetch("/review/data");
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as ReviewData;
}

function build({ paintings, setAside, answers }: ReviewData): void {
  for (const painting of paintings) {
    const { identifier, title } = painting;
    cards.set(identifier, createCard(painting, sync));
    const step = element("a");
    step.href = `#${identifier}`;
    step.dataset.title = title;
    steps.set(identifier, step);
  }
  find(".steps").append(...steps.values());
  find(".cards").append(...[...cards.values()].map(({ root }) => root));
  find(".set-aside").hidden = setAside.length === 0;
  find(".set-aside dl").append(...setAside.flatMap(({ title, reason }) => [element("dt", "", title), element("dd", "", reason)]));
  sync.receive(answers);
  // The cards did not exist when the browser looked for the address.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

async function start(): Promise<void> {
  try {
    build(await readData());
  } catch (error) {
    find(".count").textContent = "La page n’a pas pu se charger";
    const retry = element("button", "retry", "Réessayer");
    retry.addEventListener("click", () => location.reload());
    find(".cards").append(element("p", "failure", String(error)), retry);
    return;
  }
  await sync.flush();
}

window.addEventListener("online", () => void sync.flush());
document.addEventListener("visibilitychange", () => {
  void sync.flush();
  // Back from the game, or from another device.
  if (!document.hidden && cards.size > 0) readData().then(({ answers }) => sync.receive(answers), () => undefined);
});

void start();
