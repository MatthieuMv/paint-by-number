import { ENGLISH, FRENCH, type Texts } from "./texts";

export const LANGUAGES = ["en", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Each language is written in itself, so everyone recognizes their own. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: "English", fr: "Français" };

const TEXTS: Record<Language, Texts> = { en: ENGLISH, fr: FRENCH };

let current: Language = "en";
const writers = new Set<() => void>();

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language);
}

/** The first language of the device that the game speaks, or English. */
export function preferredLanguage(deviceLanguages: readonly string[]): Language {
  return deviceLanguages.map((tag) => tag.slice(0, 2).toLowerCase()).find(isLanguage) ?? "en";
}

export function currentLanguage(): Language {
  return current;
}

export function texts(): Texts {
  return TEXTS[current];
}

export function setLanguage(language: Language): void {
  current = language;
  document.documentElement.lang = language;
  document.title = texts().gameName;
  writers.forEach((write) => write());
}

/** Writes texts now, and again each time the language changes, until the signal says that the element is gone. */
export function whenTranslated(write: () => void, signal?: AbortSignal): void {
  writers.add(write);
  signal?.addEventListener("abort", () => writers.delete(write));
  write();
}
