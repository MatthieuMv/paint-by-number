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
  backToMovements: string;
  previousPainting: string;
  nextPainting: string;
  seeWholePainting: string;
  colors: string;
  colorNumber(number: number): string;
  settings: string;
  switches: Record<"sound" | "colorblind" | "reducedMotion" | "developerMode", string>;
  numberSize: string;
  numberSizes: Record<NumberSize, string>;
  paintWholeColor: string;
  done: string;
  gameName: string;
  /** For screen readers: the wall only shows "1 / 3". */
  paintingsFinished(finished: number, total: number): string;
  aboutPainting: string;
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
  backToMovements: "Back to the art movements",
  previousPainting: "Previous painting",
  nextPainting: "Next painting",
  seeWholePainting: "See the whole painting",
  colors: "Colors",
  colorNumber: (number) => `Color ${number}`,
  settings: "Settings",
  switches: { sound: "Sound", colorblind: "Colorblind mode", reducedMotion: "Reduced motion", developerMode: "Developer mode" },
  numberSize: "Number size",
  numberSizes: { normal: "Normal", large: "Large" },
  paintWholeColor: "Paint the whole color",
  done: "Done",
  gameName: "Painted Atmospheres",
  paintingsFinished: (finished, total) => `${finished} of ${total} paintings finished`,
  aboutPainting: "About the painting",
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
  backToMovements: "Retour aux mouvements artistiques",
  previousPainting: "Tableau précédent",
  nextPainting: "Tableau suivant",
  seeWholePainting: "Voir tout le tableau",
  colors: "Couleurs",
  colorNumber: (number) => `Couleur ${number}`,
  settings: "Réglages",
  switches: { sound: "Son", colorblind: "Mode daltonien", reducedMotion: "Moins de mouvement", developerMode: "Mode développeur" },
  numberSize: "Taille des numéros",
  numberSizes: { normal: "Normale", large: "Grande" },
  paintWholeColor: "Peindre toute la couleur",
  done: "Terminé",
  gameName: "Painted Atmospheres",
  paintingsFinished: (finished, total) => `Tableaux terminés${NO_BREAK_SPACE}: ${finished} sur ${total}`,
  aboutPainting: "À propos du tableau",
  close: "Fermer",
};
