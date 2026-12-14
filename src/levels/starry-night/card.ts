import type { PaintingCard } from "../level";

export const starryNightCard: PaintingCard = {
  identifier: "starry-night",
  texts: {
    en: {
      title: "The Starry Night",
      artist: "Vincent van Gogh",
      origin: "Saint-Rémy, June 1889",
      story:
        "In May 1889, Van Gogh entered an asylum in Saint-Rémy, in the south of France. A month later he painted this sky, from the view before sunrise at his window and from memory. The village could not be seen from his room: he added it. He was not satisfied with the result. It is now one of the best-known paintings in the world.",
      closingLine: "“Looking at the stars always makes me dream.”",
      closingCredit: "Vincent van Gogh, letter to his brother Theo, 1888",
    },
    fr: {
      title: "La Nuit étoilée",
      artist: "Vincent van Gogh",
      origin: "Saint-Rémy, juin 1889",
      story:
        "En mai 1889, Van Gogh entre à l’asile de Saint-Rémy, en Provence. Un mois plus tard, il peint ce ciel d’après la vue de sa fenêtre avant l’aube, et de mémoire. Le village n’était pas visible de sa chambre\u00a0: il l’a ajouté. Le résultat ne le satisfait pas. C’est aujourd’hui l’un des tableaux les plus connus au monde.",
      closingLine: "«\u00a0Toujours la vue des étoiles me fait rêver.\u00a0»",
      closingCredit: "Vincent van Gogh, lettre à son frère Théo, 1888",
    },
  },
  folder: import.meta.env.MODE === "cypress-study" ? import.meta.env.BASE_URL + "paintings/starry-night" : "/paintings/starry-night",
  aspect: 920 / 726,
  keepsTitlePlace: true,
  background: "#0b1230",
};
