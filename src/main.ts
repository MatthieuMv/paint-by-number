import "@fontsource-variable/figtree";
import "@fontsource/cormorant/latin-500-italic.css";
import "./ui/style.css";
import { Game } from "./core/game";
import { SaveSystem } from "./core/saveSystem";
import { preferredLanguage, setLanguage } from "./i18n/language";
import { starryNight } from "./levels/starry-night/level";
import { Stage } from "./scene/stage";
import { TitleScreen } from "./ui/titleScreen";

const canvas = document.querySelector<HTMLCanvasElement>("#stage")!;
const container = document.querySelector<HTMLElement>("#interface")!;

const saves = SaveSystem.forBrowser();
const settings = saves.loadSettings();
setLanguage(settings.language ?? preferredLanguage(navigator.languages));

let game: Game | undefined;
const title = new TitleScreen(starryNight, settings.cut, {
  onStart: () => game?.start(),
  onRestart: () => game?.restart(),
  onCut: (cut) => void game?.chooseCut(cut),
  onLanguage: (language) => {
    setLanguage(language);
    saves.saveSettings({ language });
  },
});
container.append(title.element);

try {
  const stage = await Stage.load(canvas, starryNight, settings.cut);
  game = new Game(starryNight, stage, title, saves, canvas, container);
  await game.resize();
  game.run();
  // Lets automated play sessions find regions. Removed from production builds.
  if (import.meta.env.DEV) Object.assign(window, { paintedAtmospheres: { game, stage } });
} catch (error) {
  console.error(error);
  title.showError();
}
