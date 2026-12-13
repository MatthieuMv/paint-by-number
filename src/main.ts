import "@fontsource-variable/figtree";
import "@fontsource/cormorant/latin-500-italic.css";
import "@fontsource/shippori-mincho/latin-600.css";
import "./ui/style.css";
import "./levels/great-wave/theme.css";
import { Exhibition } from "./core/exhibition";
import { SaveSystem } from "./core/saveSystem";
import { preferredLanguage, setLanguage } from "./i18n/language";
import { findPainting } from "./levels/catalog";

const saves = SaveSystem.forBrowser();
setLanguage(saves.loadSettings().language ?? preferredLanguage(navigator.languages));

const exhibition = new Exhibition(document.querySelector<HTMLElement>("#interface")!, saves);
// The address can name a painting, for links and for automated play sessions.
const linked = findPainting(new URLSearchParams(location.search).get("painting"));
if (linked) exhibition.openPainting(linked);
