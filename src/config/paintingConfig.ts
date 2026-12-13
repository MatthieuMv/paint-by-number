/** Width of the canvas in world units. Everything else in the scene is measured against it. */
export const PAINTING_WIDTH = 10;

export const PAINTING_LOOK = {
  paperColor: "#f3ead7",
  inkColor: "#4d4a5e",
  /** Seconds for the paint to cover a region, whatever its size. */
  spreadDuration: 0.62,
  /** Seconds after the tap when flat wet paint starts and ends turning into real brush strokes. */
  settleStart: 0.35,
  settleEnd: 1.5,
  outlinePixels: 0.55,
  /** Outlines are faint when a typical region is this small on screen, and at full strength from the second size on. */
  crowdedRegionPixels: 7,
  clearRegionPixels: 15,
  glintDuration: 1.5,
  wrongDuration: 0.5,
};

export const LABEL_LOOK = {
  fontFamily: '"Figtree Variable", system-ui, sans-serif',
  fontWeight: 650,
  /** Number height compared to the free radius around the label point. */
  radiusShare: 1.02,
  largestPixels: 24,
  /** Bigger numbers grow at most this much inside small regions, or they would cover their neighbors. */
  crowdedScale: 1.25,
  /** Numbers fade in between these two sizes: smaller ones would only be noise. */
  hiddenPixels: 6,
  visiblePixels: 8.5,
};

/** Number height for each size the player can choose, compared to the normal one. */
export const NUMBER_SCALE = { normal: 1, large: 1.3, largest: 1.6 };

export const TAP = {
  /** A tap this close to a matching region counts, in CSS pixels. */
  tolerancePixels: 20,
  /** A region whose free radius is smaller than this on screen is too small to aim at. */
  tinyRadiusPixels: 7,
  /** Wanted radius after zooming in on a region, in CSS pixels. */
  comfortableRadiusPixels: 17,
  /** The brush paints at points this far apart when dragged, in CSS pixels. */
  brushStepPixels: 6,
};

export const GUIDE = {
  /** From this zoom on, the player has chosen a distance: keep close to it when showing a region. */
  closeUpZoom: 1.6,
  /** Seconds without painting before the remaining regions call for attention. */
  idleDelay: 9,
};
