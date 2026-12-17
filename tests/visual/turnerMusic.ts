import { turnerLevels } from "../../src/levels/fighting-temeraire/music/astern";
import { checkScore } from "./checkScore";

await checkScore("fighting-temeraire", "astern.mp3", "scottish-adagio.mp3", { cosy: 5, detailed: 5 }, turnerLevels);
