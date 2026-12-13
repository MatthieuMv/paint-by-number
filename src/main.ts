import "@fontsource-variable/figtree";
import "@fontsource/cormorant/latin-500-italic.css";
import "@fontsource/shippori-mincho/latin-600.css";
import "./ui/style.css";
import "./levels/great-wave/theme.css";
import { Game } from "./core/game";
import { SaveSystem } from "./core/saveSystem";
import { preferredLanguage, setLanguage } from "./i18n/language";
import { CATALOG, findPainting } from "./levels/catalog";
import type { PaintingCard } from "./levels/level";
import { Stage } from "./scene/stage";
import { createElement } from "./ui/elements";
import { Gallery } from "./ui/gallery";
import { TitleScreen } from "./ui/titleScreen";

const CURTAIN_MILLISECONDS = 450;

const canvas = document.querySelector<HTMLCanvasElement>("#stage")!;
const container = document.querySelector<HTMLElement>("#interface")!;

const saves = SaveSystem.forBrowser();
const settings = saves.loadSettings();
setLanguage(settings.language ?? preferredLanguage(navigator.languages));

// The address can name a painting, for links and for automated play sessions.
const { card, loadLevel } = findPainting(new URLSearchParams(location.search).get("painting"), settings.painting);
const { dataset, style } = document.documentElement;
dataset.painting = card.identifier;
style.setProperty("--backdrop", card.background);
document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = card.background;

/** Starts again from a fresh page: the surest way to free the memory of the painting on stage. */
function openPainting(next: PaintingCard): void {
  saves.saveSettings({ painting: next.identifier });
  saves.saveBackdrop(next.background);
  const curtain = createElement("div", "curtain");
  curtain.style.background = next.background;
  curtain.style.opacity = "0";
  container.append(curtain);
  requestAnimationFrame(() => (curtain.style.opacity = "1"));
  window.setTimeout(() => location.assign(location.pathname), CURTAIN_MILLISECONDS);
}

let game: Game | undefined;
const title = new TitleScreen(card, settings.cut, {
  onStart: () => game?.start(),
  onRestart: () => game?.restart(),
  onCut: (cut) => void game?.chooseCut(cut),
  onLanguage: (language) => {
    setLanguage(language);
    saves.saveSettings({ language });
  },
  onGallery: () => {
    title.setCovered(true);
    gallery.open();
  },
});
const gallery = new Gallery(
  CATALOG.map((entry) => entry.card),
  card.identifier,
  { progressOf: (painting) => saves.bestProgress(painting), onChoose: openPainting, onClose: () => title.setCovered(false) },
);
container.append(title.element);

try {
  const level = await loadLevel();
  const stage = await Stage.load(canvas, level, settings.cut);
  game = new Game(level, stage, title, saves, canvas, container);
  await game.resize();
  game.run();
  // Lets automated play sessions find regions. Removed from production builds.
  if (import.meta.env.DEV) Object.assign(window, { paintedAtmospheres: { game, stage } });
} catch (error) {
  console.error(error);
  title.showError();
}
// Above the buttons that the game adds.
container.append(gallery.element);
