import type { PaintingCard } from "../level";
import "./theme.css";

export const PANEL_WIDTH = (0.86 * 542 * 920) / 1387;

export const monaLisaCard: PaintingCard = {
  identifier: "mona-lisa",
  texts: {
    en: {
      title: "Mona Lisa",
      artist: "Leonardo da Vinci",
      origin: "Florence, from about 1503",
      story:
        "She is most probably Lisa Gherardini, the wife of a Florentine silk merchant, Francesco del Giocondo. Leonardo began her portrait around 1503 and worked on it for years. He never handed it over: he took it with him to France, where he died in 1519. There is no line around her smile, only shadows that melt into one another, like smoke. In 1911, a man who had worked at the Louvre walked out with her. She was missing for two years.",
      closingLine: "“A smile so pleasing that it was a thing more divine than human to behold.”",
      closingCredit: "Giorgio Vasari, Lives of the Artists, 1568",
    },
    fr: {
      title: "La Joconde",
      artist: "Léonard de Vinci",
      origin: "Florence, à partir de 1503 environ",
      story:
        "C’est très probablement Lisa Gherardini, la femme d’un marchand de soie florentin, Francesco del Giocondo. Léonard commence son portrait vers 1503 et y travaille pendant des années. Il ne le livrera jamais\u00a0: il l’emporte avec lui en France, où il meurt en 1519. Autour de son sourire, aucune ligne, seulement des ombres qui se fondent l’une dans l’autre, comme de la fumée. En 1911, un homme qui avait travaillé au Louvre sort du musée avec elle. On ne la retrouvera que deux ans plus tard.",
      closingLine: "«\u00a0Un sourire si plaisant que c’était chose plus divine qu’humaine à voir.\u00a0»",
      closingCredit: "Giorgio Vasari, Les Vies des artistes, 1568",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / 930, height / 1040),
  folder: import.meta.env.MODE === "loggia-study" ? import.meta.env.BASE_URL + "paintings/mona-lisa" : "/paintings/mona-lisa",
  aspect: 920 / 1387,
  background: "#302813",
};
