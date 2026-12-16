import type { PaintingCard } from "../level";

export const PANEL_WIDTH = (466 * 920) / 1125;

export const autumnCard: PaintingCard = {
  identifier: "autumn",
  texts: {
    en: {
      title: "Autumn",
      artist: "Giuseppe Arcimboldo",
      origin: "Vienna, 1573",
      story:
        "A pear for a nose, an apple for a cheek, a mushroom for an ear, an old barrel for a coat: step back, and a man appears in profile. Arcimboldo was a painter at the court of the Habsburg emperors. Maximilian II ordered this set of the four seasons in 1573, as a present for the Elector of Saxony. Long after the painter’s death, someone framed the four heads with garlands of flowers. A restoration finished in 2024 took them off. This is Autumn as he was, alone against the night.",
      closingLine: "“I differ from myself, and yet, so varied, I am only one.”",
      closingCredit: "Gregorio Comanini, poem about another of these heads, 1591",
    },
    fr: {
      title: "L’Automne",
      artist: "Giuseppe Arcimboldo",
      origin: "Vienne, 1573",
      story:
        "Une poire pour le nez, une pomme pour la joue, un champignon pour l’oreille, un vieux tonneau pour manteau\u00a0: reculez, et un homme apparaît de profil. Arcimboldo est peintre à la cour des empereurs Habsbourg. En 1573, Maximilien II commande cette série des quatre saisons pour l’offrir à l’Électeur de Saxe. Bien après la mort du peintre, quelqu’un a encadré les quatre têtes de guirlandes de fleurs. Une restauration achevée en 2024 les a retirées. Voici l’Automne tel qu’il était, seul devant la nuit.",
      closingLine: "«\u00a0Je diffère de moi-même, et pourtant, si divers, je ne suis qu’un.\u00a0»",
      closingCredit: "Gregorio Comanini, poème sur une autre de ces têtes, 1591",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / (PANEL_WIDTH + 350), height / 1160),
  folder: import.meta.env.MODE === "vintage-study" ? import.meta.env.BASE_URL + "paintings/autumn" : "/paintings/autumn",
  aspect: 920 / 1125,
  background: "#17110d",
};
