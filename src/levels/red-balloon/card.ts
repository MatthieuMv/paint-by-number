import type { PaintingCard } from "../level";
import "./theme.css";

export const PANEL_WIDTH = 466 * 23 / 24;

export const redBalloonCard: PaintingCard = {
  identifier: "red-balloon",
  texts: {
    en: {
      title: "Red Balloon",
      artist: "Paul Klee",
      origin: "Weimar, 1922",
      story:
        "Squares, a few triangles, one circle: that is enough for a town, its roofs, and a balloon going up. Klee was teaching at the Bauhaus in Weimar, the school where painters, weavers and architects worked side by side. The picture is barely larger than a sheet of paper. He painted it on gauze covered with chalk, and the weave still shows through the colors. Klee was the son of musicians and played the violin all his life. He numbered his works: this one is the 179th of 1922.",
      closingLine: "“An active line that wanders freely: a walk for its own sake, without a goal.”",
      closingCredit: "Paul Klee, Pedagogical Sketchbook, 1925",
    },
    fr: {
      title: "Ballon rouge",
      artist: "Paul Klee",
      origin: "Weimar, 1922",
      story:
        "Des carrés, quelques triangles, un cercle\u00a0: il n’en faut pas plus pour une ville, ses toits, et un ballon qui monte. Klee enseigne alors au Bauhaus, à Weimar, l’école où peintres, tisserands et architectes travaillent côte à côte. Le tableau est à peine plus grand qu’une feuille de papier. Il l’a peint sur une gaze couverte de craie, et la trame se devine encore sous les couleurs. Klee, fils de musiciens, a joué du violon toute sa vie. Il numérotait ses œuvres\u00a0: celle-ci est la 179ᵉ de 1922.",
      closingLine: "«\u00a0Une ligne active, qui va librement\u00a0: une promenade pour elle-même, sans but.\u00a0»",
      closingCredit: "Paul Klee, Esquisses pédagogiques, 1925",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / (PANEL_WIDTH + 350), height / 1160),
  folder: import.meta.env.MODE === "star-study" ? import.meta.env.BASE_URL + "paintings/red-balloon" : "/paintings/red-balloon",
  aspect: 920 / 960,
  background: "#12203c",
};
