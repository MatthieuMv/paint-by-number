import { readdirSync, readFileSync, statSync } from "node:fs";
import { AUDIO, EFFECT_VOLUMES } from "../../src/config/audioConfig";
import { findPainting } from "../../src/levels/catalog";
import { pictureSize } from "../check/pictureSize";
import type { NamedPicture, Picture, ReviewCard, ReviewEntry, ReviewFile, Sound } from "./types";

const REVIEW_FILE = `${import.meta.dir}/paintings.json`;

const STORY_STEPS = [
  ["Au départ", "phone-start"],
  ["2 couleurs", "phone-2-colors"],
  ["6 couleurs", "phone-6-colors"],
  ["12 couleurs", "phone-12-colors"],
  ["Terminé", "phone-living"],
] as const;

const SHEET_NAMES: Record<string, string> = {
  full: "Tous les moments",
  story: "Le décor, couleur après couleur",
  comfort: "Daltonien et grands numéros",
  detailed: "Découpe détaillée",
  "lying-tablet": "Téléphone couché et tablette",
};

function readPicture(shots: string, path: string): Picture | undefined {
  try {
    const file = `${shots}/${path}`;
    const { width, height } = pictureSize(readFileSync(file));
    // The browser keeps each version for good: a picture taken again has another address.
    const version = Math.round(statSync(file).mtimeMs);
    return { light: `/pictures/${path}?v=${version}`, original: `/shots/${path}?v=${version}`, width, height };
  } catch {
    // Not taken yet, or being written.
    return undefined;
  }
}

/** The finished painting on one screen, if possible without the last words that cover it ("living"). */
function finishedPicture(shots: string, identifier: string, screen: "phone" | "wide"): Picture | undefined {
  const folders = ["story", "full", "quick", "story-wide"];
  const named = (start: string): string[] =>
    folders.flatMap((folder) => {
      try {
        const files = readdirSync(`${shots}/${identifier}/${folder}`).filter((file) => file.startsWith(start) && file.endsWith(".png"));
        // The latest moment first: everything has arrived.
        return files.sort((first, second) => second.localeCompare(first, "en", { numeric: true })).map((file) => `${identifier}/${folder}/${file}`);
      } catch {
        return [];
      }
    });
  for (const path of [...named(`${screen}-living`), ...named(`${screen}-finished`)]) {
    const picture = readPicture(shots, path);
    if (picture) return picture;
  }
  return undefined;
}

function namedPictures(shots: string, list: readonly (readonly [string, string])[]): NamedPicture[] {
  return list.flatMap(([name, path]) => {
    const picture = readPicture(shots, path);
    return picture ? [{ name, picture }] : [];
  });
}

/** The sounds of a painting, read from its level as the game does. */
async function soundsOf(identifier: string): Promise<Sound[]> {
  const level = await findPainting(identifier)?.loadLevel();
  if (!level) return [];
  const { music, ambience, chimes } = level;
  return [
    { name: "Musique du titre", file: music.menu, volume: AUDIO.musicVolume },
    { name: "Musique pendant la peinture", file: music.painting, volume: AUDIO.musicVolume },
    { name: "Musique de la fin", file: music.completion, volume: AUDIO.completionVolume },
    { name: "Ambiance", file: ambience, volume: AUDIO.ambienceVolume },
    { name: "Carillon : une couleur terminée", file: chimes.colorFinished, volume: EFFECT_VOLUMES.colorFinished },
    { name: "Carillon : un élément s’éveille", file: chimes.awakening, volume: EFFECT_VOLUMES.awakening },
    { name: "Carillon : le tableau terminé", file: chimes.paintingFinished, volume: EFFECT_VOLUMES.paintingFinished },
  ].filter((sound): sound is Sound => sound.file !== undefined);
}

async function readCard(shots: string, entry: ReviewEntry): Promise<ReviewCard> {
  const { identifier } = entry;
  return {
    ...entry,
    isPlayable: findPainting(identifier) !== undefined,
    phone: finishedPicture(shots, identifier, "phone"),
    wide: finishedPicture(shots, identifier, "wide"),
    story: namedPictures(shots, STORY_STEPS.map(([name, file]) => [name, `${identifier}/story/${file}.png`])),
    sheets: namedPictures(shots, entry.sheets.map((folder) => [SHEET_NAMES[folder] ?? folder, `${identifier}/${folder}/sheet.png`])),
    sounds: await soundsOf(identifier),
  };
}

/** Read again for each visit, so `paintings.json` and the pictures can change while the server runs. */
export async function readReview(shots: string): Promise<{ paintings: ReviewCard[]; setAside: ReviewFile["setAside"] }> {
  const { paintings, setAside } = (await Bun.file(REVIEW_FILE).json()) as ReviewFile;
  return { paintings: await Promise.all(paintings.map((entry) => readCard(shots, entry))), setAside };
}

/** Every picture that the page shows. */
export function picturesOf({ phone, wide, story, sheets }: ReviewCard): Picture[] {
  return [phone, wide, ...story.map(({ picture }) => picture), ...sheets.map(({ picture }) => picture)].filter((picture) => picture !== undefined);
}
