import type { PaintingCard } from "../level";
import "./theme.css";

export const PANEL_WIDTH = (466 * 920) / 524;

export const largeBlueHorsesCard: PaintingCard = {
  identifier: "large-blue-horses",
  texts: {
    en: {
      title: "The Large Blue Horses",
      artist: "Franz Marc",
      origin: "Sindelsdorf, 1911",
      story:
        "Three horses lower their heads, and their backs are as round as the hills behind them. Marc painted them in 1911 in Sindelsdorf, a village in Bavaria, close to the meadows and the animals. He found animals purer than people, and gave each color a character. Before the end of that year he founded The Blue Rider with his friend Kandinsky. He was killed at Verdun in 1916, at thirty-six. In 1937 the Nazis threw his paintings out of German museums. This one has been in Minneapolis since 1942.",
      closingLine: "“How does a horse see the world?”",
      closingCredit: "Franz Marc, notes, about 1911",
    },
    fr: {
      title: "Les Grands Chevaux bleus",
      artist: "Franz Marc",
      origin: "Sindelsdorf, 1911",
      story:
        "Trois chevaux baissent la tête, et leur dos est aussi rond que les collines derrière eux. Marc les peint en 1911 à Sindelsdorf, un village de Bavière, tout près des prés et des bêtes. Il trouve les animaux plus purs que les hommes, et donne à chaque couleur un caractère. Avant la fin de l’année, il fonde Le Cavalier bleu avec son ami Kandinsky. Il est tué à Verdun en 1916, à trente-six ans. En 1937, les nazis chassent ses tableaux des musées allemands. Celui-ci est à Minneapolis depuis 1942.",
      closingLine: "«\u00a0Comment un cheval voit-il le monde\u00a0?\u00a0»",
      closingCredit: "Franz Marc, notes, vers 1911",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / (PANEL_WIDTH + 350), height / 1160),
  folder: import.meta.env.MODE === "hill-study" ? import.meta.env.BASE_URL + "paintings/large-blue-horses" : "/paintings/large-blue-horses",
  aspect: 920 / 524,
  background: "#1b2350",
};
