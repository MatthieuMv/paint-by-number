/**
 * What each color brings, in this order. Both cuts end with the same scene, and the larger palette has 24 colors.
 * Openings in the leaves take turns with what hangs on the swing and on the leaves themselves.
 */
export const ELEMENT_ORDER = [
  "sky", "cupid", "pinkRoses", "pines", "fountain", "ribbon", "rock", "lady", "whiteRoses", "players", "tallTree", "letter",
  "venus", "fringe", "storm", "picnic", "goldenTwig", "urn", "sunbeam", "lover", "redFlowers", "spaniel", "garland", "slipper",
] as const; // prettier-ignore

export type ElementName = (typeof ELEMENT_ORDER)[number];

/** Secrets of the park: the leaves in front of them turn aside. */
export const OPENINGS = ["sky", "cupid", "pines", "fountain", "rock", "lady", "players", "tallTree", "venus", "storm", "picnic", "lover"] as const satisfies readonly ElementName[]; // prettier-ignore

export type OpeningName = (typeof OPENINGS)[number];
