import "@fontsource-variable/figtree";
import "@fontsource/cormorant/latin-500-italic.css";
import "./ui/style.css";
import { Game } from "./core/game";
import { starryNight } from "./levels/starry-night/level";
import { Stage } from "./scene/stage";
import { TitleScreen } from "./ui/titleScreen";

const canvas = document.querySelector<HTMLCanvasElement>("#stage")!;
const container = document.querySelector<HTMLElement>("#interface")!;

let game: Game | undefined;
const title = new TitleScreen(starryNight, {
  onStart: () => game?.start(),
  onRestart: () => game?.restart(),
});
container.append(title.element);

try {
  const stage = await Stage.load(canvas, starryNight);
  game = new Game(starryNight, stage, title, canvas, container);
  await game.resize();
  game.run();
  // Lets automated play sessions find regions. Removed from production builds.
  if (import.meta.env.DEV) Object.assign(window, { paintedAtmospheres: { game, stage } });
} catch (error) {
  console.error(error);
  title.showError("The painting could not be loaded. Check your connection, then try again.");
}
