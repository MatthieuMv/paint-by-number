import type { NumberSize } from "../core/comfort";
import type { Cut } from "../levels/level";

/** Every word of the interface. The texts of a painting live in its level. */
export interface Texts {
  mood: string;
  cuts: Record<Cut, string>;
  language: string;
  paint: string;
  resume(percentage: number): string;
  admire: string;
  preparing: string;
  startOver: string;
  confirmStartOver: string;
  lookAround: string;
  loadingFailed: string;
  tryAgain: string;
  backToTitle: string;
  turnSoundOn: string;
  turnSoundOff: string;
  seeWholePainting: string;
  colors: string;
  colorNumber(number: number): string;
  settings: string;
  colorblindMode: string;
  reducedMotion: string;
  numberSize: string;
  numberSizes: Record<NumberSize, string>;
  developerMode: string;
  paintWholeColor: string;
  done: string;
  paintings: string;
  close: string;
}

const NO_BREAK_SPACE = " ";

export const ENGLISH: Texts = {
  mood: "Mood",
  cuts: { cosy: "Cosy", detailed: "Detailed" },
  language: "Language",
  paint: "Paint",
  resume: (percentage) => `Continue, ${percentage}%`,
  admire: "Admire",
  preparing: "Preparing…",
  startOver: "Start over",
  confirmStartOver: "Tap again to erase your painting",
  lookAround: "Look around",
  loadingFailed: "The painting could not be loaded. Check your connection, then try again.",
  tryAgain: "Try again",
  backToTitle: "Back to the title",
  turnSoundOn: "Turn sound on",
  turnSoundOff: "Turn sound off",
  seeWholePainting: "See the whole painting",
  colors: "Colors",
  colorNumber: (number) => `Color ${number}`,
  settings: "Settings",
  colorblindMode: "Colorblind mode",
  reducedMotion: "Reduced motion",
  numberSize: "Number size",
  numberSizes: { normal: "Normal", large: "Large" },
  developerMode: "Developer mode",
  paintWholeColor: "Paint the whole color",
  done: "Done",
  paintings: "Paintings",
  close: "Close",
};

export const FRENCH: Texts = {
  mood: "Ambiance",
  cuts: { cosy: "Cosy", detailed: "Détaillé" },
  language: "Langue",
  paint: "Peindre",
  resume: (percentage) => `Continuer, ${percentage}${NO_BREAK_SPACE}%`,
  admire: "Admirer",
  preparing: "Préparation…",
  startOver: "Recommencer",
  confirmStartOver: "Touchez encore pour effacer votre tableau",
  lookAround: "Contempler",
  loadingFailed: "Le tableau n’a pas pu être chargé. Vérifiez votre connexion, puis réessayez.",
  tryAgain: "Réessayer",
  backToTitle: "Retour au titre",
  turnSoundOn: "Activer le son",
  turnSoundOff: "Couper le son",
  seeWholePainting: "Voir tout le tableau",
  colors: "Couleurs",
  colorNumber: (number) => `Couleur ${number}`,
  settings: "Réglages",
  colorblindMode: "Mode daltonien",
  reducedMotion: "Moins de mouvement",
  numberSize: "Taille des numéros",
  numberSizes: { normal: "Normale", large: "Grande" },
  developerMode: "Mode développeur",
  paintWholeColor: "Peindre toute la couleur",
  done: "Terminé",
  paintings: "Tableaux",
  close: "Fermer",
};
