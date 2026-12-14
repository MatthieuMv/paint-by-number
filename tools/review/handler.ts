import { InvalidChange, type AnswerStore } from "./answers";
import type { LightPictures } from "./lightPictures";
import { readReview } from "./reviewData";
import { fileInside } from "./safeFiles";
import type { ReviewData } from "./types";

const FOREVER = "public, max-age=31536000, immutable";
const PICTURE = /\.(png|webp|jpe?g)$/i;

export interface ReviewSite {
  /** The production build of the game. */
  game: string;
  /** The pictures taken by the agents. */
  shots: string;
  lightPictures: LightPictures;
  answers: AnswerStore;
  /** The files of the review page, by address. */
  page: Map<string, Blob>;
}

const notFound = (): Response => new Response("Introuvable.", { status: 404 });

/** `cache` is for addresses that change with their content. Everything else is checked again at each visit. */
function sendFile(file: string | Blob | undefined, cache = "no-cache"): Response {
  if (!file) return notFound();
  return new Response(typeof file === "string" ? Bun.file(file) : file, { headers: { "Cache-Control": cache } });
}

async function saveAnswers(request: Request, answers: AnswerStore): Promise<Response> {
  // Another website, open in the same browser, must not be able to answer.
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return new Response("Refusé.", { status: 403 });
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) return new Response("JSON attendu.", { status: 415 });
  try {
    answers.add(await request.json());
  } catch (error) {
    if (error instanceof InvalidChange || error instanceof SyntaxError) return new Response(error.message, { status: 400 });
    throw error;
  }
  return Response.json(answers.answers);
}

/** The review page under `/review`, its pictures, and the game everywhere else. */
export async function answerRequest(request: Request, site: ReviewSite): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname === "/review/answers" && request.method === "POST") return saveAnswers(request, site.answers);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Lecture seule.", { status: 405 });

  if (pathname === "/review/data") {
    const data: ReviewData = { ...(await readReview(site.shots)), answers: site.answers.answers };
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  }
  if (pathname === "/review" || pathname === "/review/") return sendFile(site.page.get("/review/index.html"));
  if (pathname.startsWith("/review/")) return sendFile(site.page.get(pathname), FOREVER);

  const [, folder, ...rest] = pathname.split("/");
  if (folder === "shots" || folder === "pictures") {
    const picture = fileInside(site.shots, rest.join("/"));
    if (!picture || !PICTURE.test(picture)) return notFound();
    return sendFile(folder === "shots" ? picture : await site.lightPictures.of(picture), FOREVER);
  }
  return sendFile(fileInside(site.game, pathname === "/" ? "index.html" : pathname));
}
