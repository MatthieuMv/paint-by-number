import type { PaintingCard } from "../level";

export const PANEL_WIDTH = (0.86 * 542 * 920) / 923;

export const theKissCard: PaintingCard = {
  identifier: "the-kiss",
  texts: {
    en: {
      title: "The Kiss",
      artist: "Gustav Klimt",
      origin: "Vienna, 1908",
      story:
        "Klimt’s father was an engraver of gold, and this is gold: the painter laid real leaf on his canvas. Two lovers kneel in a meadow of flowers that stops short, at the edge of nothing. His robe is made of rectangles, hers of circles. In the summer of 1908 the painting was the great attraction of an exhibition in Vienna, under the title “Lovers”. The Austrian state bought it on the spot, before it was quite finished. Nobody knows for certain who they are.",
      closingLine: "“Whoever wants to know something about me … should look carefully at my pictures.”",
      closingCredit: "Gustav Klimt, on a self-portrait that does not exist, undated",
    },
    fr: {
      title: "Le Baiser",
      artist: "Gustav Klimt",
      origin: "Vienne, 1908",
      story:
        "Le père de Klimt était graveur sur or, et ceci est de l’or\u00a0: le peintre a posé de vraies feuilles sur sa toile. Deux amants sont à genoux dans un pré de fleurs qui s’arrête net, au bord du vide. Sa robe à lui est faite de rectangles, la sienne à elle de cercles. À l’été 1908, le tableau est la grande attraction d’une exposition à Vienne, sous le titre «\u00a0Les Amants\u00a0». L’État autrichien l’achète aussitôt, avant même qu’il soit tout à fait terminé. Personne ne sait avec certitude qui ils sont.",
      closingLine: "«\u00a0Qui veut savoir quelque chose de moi… doit regarder attentivement mes tableaux.\u00a0»",
      closingCredit: "Gustav Klimt, à propos d’un autoportrait qui n’existe pas, sans date",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / 945, height / 1190),
  folder: import.meta.env.MODE === "meadow-study" ? import.meta.env.BASE_URL + "paintings/the-kiss" : "/paintings/the-kiss",
  aspect: 920 / 923,
  background: "#021513",
};
