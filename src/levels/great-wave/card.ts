import type { PaintingCard } from "../level";

export const PRINT_ASPECT = 2048 / 1370;
export const PAPER_WIDTH = 0.86 * 542 * PRINT_ASPECT;

export const greatWaveCard: PaintingCard = {
  identifier: "great-wave",
  texts: {
    en: {
      title: "The Great Wave",
      artist: "Katsushika Hokusai",
      origin: "Edo, about 1831",
      story:
        "Hokusai was about seventy when he drew this wave, for a series of views of Mount Fuji. The mountain is there, tiny, under the claws of foam. The boats are the fast ones that carried fish to the market of Edo, now Tokyo. Thousands of copies were printed from carved wood blocks, for little more than the price of a bowl of noodles. Van Gogh admired it.",
      closingLine: "“When I am one hundred and ten, every dot, every line will be alive.”",
      closingCredit: "Hokusai, One Hundred Views of Mount Fuji, 1834",
    },
    fr: {
      title: "La Grande Vague",
      artist: "Katsushika Hokusai",
      origin: "Edo, vers 1831",
      story:
        "Hokusai a environ soixante-dix ans quand il dessine cette vague, pour une série de vues du mont Fuji. La montagne est là, minuscule, sous les griffes d’écume. Les barques sont celles, rapides, qui portaient le poisson au marché d’Edo, l’actuelle Tokyo. Des milliers d’exemplaires ont été imprimés à partir de planches de bois gravées, vendus à peine plus cher qu’un bol de nouilles. Van Gogh l’admirait.",
      closingLine: "« Quand j’aurai cent dix ans, chaque point, chaque ligne sera vivant. »",
      closingCredit: "Hokusai, Cent vues du mont Fuji, 1834",
    },
  },
  folder: import.meta.env.MODE === "visitor-study" ? import.meta.env.BASE_URL + "paintings/great-wave" : "/paintings/great-wave",
  // A nearly square view needs room for the faces beside or below the print.
  maxSheetWidth: (width, height) => PAPER_WIDTH * Math.max(width / 1110, height / 1200),
  aspect: PRINT_ASPECT,
  keepsTitlePlace: true,
  background: "#ead9b4",
};
