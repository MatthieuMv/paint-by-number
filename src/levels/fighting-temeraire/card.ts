import type { PaintingCard } from "../level";
// With the card, so the colors are there as soon as the painting can be opened.
import "./theme.css";

export const PANEL_WIDTH = (466 * 920) / 683;

export const fightingTemeraireCard: PaintingCard = {
  identifier: "fighting-temeraire",
  texts: {
    en: {
      title: "The Fighting Temeraire",
      artist: "J. M. W. Turner",
      origin: "London, 1839",
      story:
        "The Temeraire fought at Trafalgar in 1805, next to Nelson’s ship. In September 1838 she was towed up the Thames to be broken up for her timber. Turner was sixty-three, and very probably did not see her pass: he imagined the scene. He gave her back the masts she had already lost, and set the sun where it could not have been. In front of the pale giant, the small dark steam tug already belongs to another age. Turner kept the painting until his death.",
      closingLine: "“No considerations of money or favour can induce me to lend my Darling again.”",
      closingCredit: "Turner about this painting, draft of a letter, about 1845",
    },
    fr: {
      title: "Le Dernier Voyage du Téméraire",
      artist: "J. M. W. Turner",
      origin: "Londres, 1839",
      story:
        "Le Téméraire a combattu à Trafalgar en 1805, tout près du navire de Nelson. En septembre 1838, on le remorque sur la Tamise jusqu’au chantier où son bois sera récupéré. Turner a soixante-trois ans et, très probablement, ne l’a pas vu passer\u00a0: il imagine la scène. Il lui rend ses mâts, déjà démontés, et place le soleil là où il ne pouvait pas être. Devant le géant pâle, le petit remorqueur à vapeur, tout sombre, appartient déjà à une autre époque. Turner a gardé le tableau jusqu’à sa mort.",
      closingLine: "«\u00a0Ni argent ni faveur ne me feront prêter de nouveau ma bien-aimée.\u00a0»",
      closingCredit: "Turner à propos de ce tableau, brouillon de lettre, vers\u00a01845",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / (PANEL_WIDTH + 350), height / 1160),
  folder: import.meta.env.MODE === "mooring-study" ? import.meta.env.BASE_URL + "paintings/fighting-temeraire" : "/paintings/fighting-temeraire",
  aspect: 920 / 683,
  background: "#402c24",
};
