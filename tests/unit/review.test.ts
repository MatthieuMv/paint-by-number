import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { AnswerStore, InvalidChange } from "../../tools/review/answers";
import { answerRequest, type ReviewSite } from "../../tools/review/handler";
import { LightPictures } from "../../tools/review/lightPictures";
import { AnswerSync } from "../../tools/review/page/answerSync";
import type { Answers, Change } from "../../tools/review/types";

const folder = mkdtempSync(`${tmpdir()}/allegory-review-`);
const shots = `${folder}/shots`;
mkdirSync(`${shots}/the-kiss`, { recursive: true });
mkdirSync(`${folder}/game`);
writeFileSync(`${folder}/secret.png`, "secret");
writeFileSync(`${shots}/the-kiss/sheet.png`, "sheet");
writeFileSync(`${shots}/the-kiss/notes.txt`, "notes");
writeFileSync(`${folder}/game/index.html`, "game");
symlinkSync(`${folder}/secret.png`, `${shots}/the-kiss/link.png`);
afterAll(() => rmSync(folder, { recursive: true }));

let fileCount = 0;
const newFile = (): string => `${folder}/answers-${++fileCount}.json`;
const siteWith = (answers: AnswerStore): ReviewSite => ({ game: `${folder}/game`, shots, lightPictures: new LightPictures(`${folder}/light`), answers, page: new Map() });
const site = siteWith(new AnswerStore(newFile()));
const ask = (path: string, options?: RequestInit): Promise<Response> => answerRequest(new Request(`http://review.test${path}`, options), site);

const change = (name: string, values: Partial<Change> = {}): Change => ({ change: name, painting: "the-kiss", verdict: "validated", comment: "", at: "2026-12-14T12:00:00.000Z", ...values });

test("pictures and the game are served", async () => {
  expect(await (await ask("/shots/the-kiss/sheet.png?v=1")).text()).toBe("sheet");
  expect(await (await ask("/?painting=the-kiss")).text()).toBe("game");
});

test("no address leaves its folder", async () => {
  const addresses = ["/shots/../secret.png", "/shots/..%2Fsecret.png", "/shots/the-kiss/%2e%2e%2f%2e%2e%2fsecret.png", "/shots/%2Fetc%2Fpasswd", "/pictures/..%2Fsecret.png", "/..%2Fsecret.png", "/shots/the-kiss/link.png"];
  for (const address of addresses) expect((await ask(address)).status).toBe(404);
});

test("broken addresses, folders and other files are not served", async () => {
  for (const address of ["/shots/%", "/shots/%00", "/shots/", "/shots/the-kiss", "/shots/the-kiss/notes.txt"]) expect((await ask(address)).status).toBe(404);
});

test("answers are on disk, with every change, and come back after a restart", () => {
  const file = newFile();
  const store = new AnswerStore(file);
  store.add([change("a")]);
  store.add([change("b", { verdict: "redo", comment: "Moins d’or", at: "2026-12-14T12:01:00.000Z" })]);
  expect(new AnswerStore(file).answers["the-kiss"]).toEqual({ verdict: "redo", comment: "Moins d’or", at: "2026-12-14T12:01:00.000Z" });
  expect((JSON.parse(readFileSync(file, "utf8")) as { changes: Change[] }).changes.map((saved) => saved.change)).toEqual(["a", "b"]);
});

test("a change sent twice counts once, and an old one does not replace a newer answer", () => {
  const file = newFile();
  const store = new AnswerStore(file);
  store.add([change("new", { at: "2026-12-14T13:00:00.000Z" })]);
  store.add([change("new", { at: "2026-12-14T13:00:00.000Z" }), change("late", { verdict: "remove" })]);
  expect(store.answers["the-kiss"]?.verdict).toBe("validated");
  expect((JSON.parse(readFileSync(file, "utf8")) as { changes: Change[] }).changes).toHaveLength(2);
});

test("a wrong change is refused, and nothing is written", () => {
  const file = newFile();
  const store = new AnswerStore(file);
  for (const wrong of [null, [null], [change("a", { painting: "../x" })], [change("a"), change("b", { verdict: "maybe" as "redo" })]]) expect(() => store.add(wrong)).toThrow(InvalidChange);
  expect(store.answers).toEqual({});
});

test("a file of answers that cannot be read is kept aside", () => {
  const file = newFile();
  writeFileSync(file, "{ broken");
  new AnswerStore(file).add([change("a")]);
  const kept = readdirSync(folder).find((name) => file.endsWith(name.split(".unreadable-")[0]!) && name.includes(".unreadable-"));
  expect(readFileSync(`${folder}/${kept}`, "utf8")).toBe("{ broken");
});

test("the server saves answers from its own page only", async () => {
  const post = (headers: Record<string, string>, body = JSON.stringify([change("a")])): Promise<Response> => ask("/review/answers", { method: "POST", headers, body });
  const json = { "Content-Type": "application/json" };
  expect((await post({ ...json, Origin: "http://elsewhere.test" })).status).toBe(403);
  expect((await post({ "Content-Type": "text/plain" })).status).toBe(415);
  expect((await post(json, "{")).status).toBe(400);
  expect(site.answers.answers).toEqual({});
  const saved = await post({ ...json, Origin: "http://review.test" });
  expect(((await saved.json()) as Answers)["the-kiss"]?.verdict).toBe("validated");
});

test("without a network, the page keeps the answer and sends it later", async () => {
  const kept = new Map<string, string>();
  const storage = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) };
  const store = new AnswerStore(newFile());
  let isOnline = false;
  const send = (path: string, options: RequestInit): Promise<Response> =>
    isOnline ? answerRequest(new Request(`http://review.test${path}`, options), siteWith(store)) : Promise.reject(new Error("offline"));

  const before = new AnswerSync(storage, send, () => undefined);
  before.change("the-kiss", { verdict: "redo" });
  before.change("the-kiss", { comment: "Moins d’or" });
  await before.flush();
  expect(before.state).toBe("offline");
  expect(store.answers).toEqual({});

  // The page is opened again.
  const after = new AnswerSync(storage, send, () => undefined);
  expect(after.answerTo("the-kiss")).toMatchObject({ verdict: "redo", comment: "Moins d’or" });
  isOnline = true;
  await after.flush();
  expect(after.state).toBe("saved");
  expect(store.answers["the-kiss"]).toMatchObject({ verdict: "redo", comment: "Moins d’or" });
  expect(kept.get("allegory-review-unsent")).toBe("{}");
});
