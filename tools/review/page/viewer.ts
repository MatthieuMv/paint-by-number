import type { NamedPicture, Picture } from "../types";
import { element, find } from "./element";

const dialog = find<HTMLDialogElement>(".viewer");
const sheet = find<HTMLElement>(".viewer-sheet");
const image = find<HTMLImageElement>(".viewer-sheet img");
const original = find<HTMLAnchorElement>(".viewer-bar a");

find(".viewer-bar button").addEventListener("click", () => dialog.close());
// A tap goes from the full size to the whole picture, and back.
image.addEventListener("click", () => sheet.classList.toggle("is-whole"));
dialog.addEventListener("close", () => image.removeAttribute("src"));

function openPicture({ name, picture }: NamedPicture): void {
  image.src = picture.light;
  image.alt = name;
  image.width = picture.width;
  image.height = picture.height;
  original.href = picture.original;
  sheet.classList.remove("is-whole");
  dialog.showModal();
  sheet.scrollTo(0, 0);
}

/** A picture in the page. A tap opens `target`, or the picture itself, at full size. */
export function createPictureButton({ name, picture }: NamedPicture, className: string, target: NamedPicture = { name, picture }): HTMLButtonElement {
  const button = element("button", `picture ${className}`, createImage(name, picture));
  button.type = "button";
  button.addEventListener("click", () => openPicture(target));
  return button;
}

export function createSheetButton(sheetPicture: NamedPicture): HTMLButtonElement {
  const button = element("button", "sheet-button", sheetPicture.name);
  button.type = "button";
  button.addEventListener("click", () => openPicture(sheetPicture));
  return button;
}

function createImage(name: string, { light, width, height }: Picture): HTMLImageElement {
  const created = element("img");
  created.loading = "lazy";
  created.decoding = "async";
  created.width = width;
  created.height = height;
  created.alt = name;
  created.src = light;
  return created;
}
