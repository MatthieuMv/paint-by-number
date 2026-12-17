import "@fontsource-variable/figtree";
import "@fontsource/cormorant/latin-500-italic.css";
import "@fontsource/shippori-mincho/latin-600.css";
import "./ui/style.css";
import "./levels/great-wave/theme.css";
import { Exhibition } from "./core/exhibition";
import { SaveSystem } from "./core/saveSystem";
import { preferredLanguage, setLanguage } from "./i18n/language";

const saves = SaveSystem.forBrowser();
setLanguage(saves.loadSettings().language ?? preferredLanguage(navigator.languages));

new Exhibition(document.querySelector<HTMLElement>("#interface")!, saves);
