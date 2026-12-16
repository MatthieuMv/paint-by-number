import type { PaintingCard } from "../level";
// With the card, so the colors are there as soon as the painting can be opened.
import "./theme.css";

export const PANEL_WIDTH = (466 * 920) / 1167;

export const theSwingCard: PaintingCard = {
  identifier: "the-swing",
  texts: {
    en: {
      title: "The Swing",
      artist: "Jean-Honoré Fragonard",
      origin: "Paris, about 1767",
      story:
        "In October 1767 the painter Doyen told an odd story in Paris. A gentleman of the court wanted his mistress painted on a swing, pushed by a bishop, with himself placed where he could see her legs. Doyen, who had just painted a saint, was stunned, and sent him to Fragonard. The bishop became an older man, half lost in the shadows. The admirer is there, lying in the bushes. And the slipper flies off towards a little stone Cupid, who puts a finger to his lips.",
      closingLine: "“… make Madame’s slippers fly through the air, and let Cupids catch them.”",
      closingCredit: "The painter Doyen, quoted in the journal of Charles Collé, October 1767",
    },
    fr: {
      title: "Les Hasards heureux de l’escarpolette",
      artist: "Jean-Honoré Fragonard",
      origin: "Paris, vers 1767",
      story:
        "En octobre 1767, le peintre Doyen raconte à Paris une drôle d’histoire. Un homme de la cour voulait faire peindre sa maîtresse sur une escarpolette, poussée par un évêque, et lui-même placé de façon à voir ses jambes. Doyen, qui venait de peindre une sainte, en reste pétrifié et l’envoie à Fragonard. L’évêque est devenu un homme plus âgé, à demi perdu dans l’ombre. L’admirateur est bien là, couché dans les buissons. Et la mule s’envole vers un petit Amour de pierre, qui pose un doigt sur ses lèvres.",
      closingLine: "«\u00a0… en faisant voler en l’air les pantoufles de madame, et que des amours les retiennent.\u00a0»",
      closingCredit: "Le peintre Doyen, cité dans le journal de Charles Collé, octobre 1767",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / (PANEL_WIDTH + 350), height / 1160),
  folder: import.meta.env.MODE === "garden-study" ? import.meta.env.BASE_URL + "paintings/the-swing" : "/paintings/the-swing",
  aspect: 920 / 1167,
  background: "#0f2327",
};
