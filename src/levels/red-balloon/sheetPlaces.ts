import type { HomeView } from "../../scene/cameraRig";

/** Left, bottom, width and height, in painting units. The same numbers as in `tools/pipeline/scenes/red_balloon.py`. */
export type Box = readonly [number, number, number, number];

/** "short" is for standing tablets and short phones: two low strips. */
export type LayoutName = "phone" | "short" | "wide";

export interface Layout {
  name: LayoutName;
  /** The drawing is above and below the canvas, instead of on both sides. */
  isStanding: boolean;
  sheet: Box;
  /** The parts of the sheet held by the pictures of the washes: above then below, or left then right. */
  panels: readonly [Box, Box];
  /** Half of the canvas, in the direction in which the drawing is squeezed. */
  edge: number;
  /** How far the drawing goes from the middle, on each side: above and below, or right and left. */
  reach: readonly [number, number];
  /** How high both sides stand in the finished town, where no pots ask for room. 0: they stay as they are. */
  unfolded: readonly [number, number];
  /** The line across which the drawing shrinks. */
  axis: number;
}

export const LAYOUTS: Record<LayoutName, Layout> = {
  phone: { name: "phone", isStanding: true, sheet: [-6, -12.9, 12, 25.5], panels: [[-5.45, 5.1, 10.9, 5.45], [-5.45, -10.55, 10.9, 5.45]], edge: 5.217, reach: [10.6, 9.1], unfolded: [1, 1], axis: 0 },
  short: { name: "short", isStanding: true, sheet: [-6, -8.9, 12, 17.1], panels: [[-5.45, 5.1, 10.9, 5.45], [-5.45, -10.55, 10.9, 5.45]], edge: 5.217, reach: [7.25, 6.95], unfolded: [1.1, 1.35], axis: 0 },
  wide: { name: "wide", isStanding: false, sheet: [-15.3, -8.95, 30.6, 17.1], panels: [[-13.9, -8, 9, 18], [4.9, -8, 9, 18]], edge: 5, reach: [14, 14], unfolded: [0, 0], axis: 0.4 },
};

/** A drawing made narrower by this much is also made shorter, but less: figures may look a little wide or slim, never flat. */
const CROSS_POWER = 0.6;
const SMALLEST_SHARE = 0.35;
/** The palette is this many times higher than what it moves the middle of the view by. */
const PALETTE_SHARE = 4.86;
const MARGIN = 0.12;
/** Room on each side of the canvas, in painting units, from which the drawing stands beside it. */
const SMALLEST_SIDE = 3.5;
/** Under this share of its height, the drawing of a tall phone would look flat. */
const SMALLEST_TALL_SHARE = 0.68;

/** How the drawing is squeezed to fit this screen: on each side of the canvas, and across. */
export interface Fit {
  layout: Layout;
  sides: [number, number];
  across: number;
}

/** Room on each side of the canvas, compared to what this drawing needs. */
function sharesOf({ isStanding, edge, reach }: Layout, home: HomeView): [number, number] {
  const above = home.centerY + home.height / 2;
  const below = home.height / 2 + home.centerY * (PALETTE_SHARE - 1);
  const rooms = isStanding ? [above, below] : [home.width / 2, home.width / 2];
  return rooms.map((room, side) => Math.min(Math.max((room - MARGIN - edge) / (reach[side]! - edge), SMALLEST_SHARE), 1)) as [number, number];
}

export function fitOf(home: HomeView): Fit {
  const hasSideRoom = home.width / 2 - LAYOUTS.wide.edge > SMALLEST_SIDE;
  const isTall = Math.min(...sharesOf(LAYOUTS.phone, home)) > SMALLEST_TALL_SHARE;
  const layout = hasSideRoom ? LAYOUTS.wide : isTall ? LAYOUTS.phone : LAYOUTS.short;
  const sides = sharesOf(layout, home);
  // Above and below the canvas, figures stand too close to it to be moved sideways: the line would bend.
  return { layout, sides, across: layout.isStanding ? 1 : Math.min(...sides) ** CROSS_POWER };
}

/** The finished town takes the room that the pots leave. `share`: 0 while painting, 1 at the end. */
export function unfold(fit: Fit, share: number): Fit {
  const sides = fit.sides.map((side, index) => side + Math.max(fit.layout.unfolded[index]! - side, 0) * share) as [number, number];
  return { ...fit, sides };
}

/** From the drawing to the sheet, and back. Both follow `Fit`. */
export const FIT_SHADER = /* glsl */ `
  uniform float uIsStanding;
  uniform vec4 uFit; // scale above or on the right, scale below or on the left, scale across, middle across
  uniform float uEdge;

  float crossScale(float beyond) {
    return mix(1.0, uFit.z, smoothstep(0.2, 0.75, beyond));
  }

  vec2 fitted(vec2 place) {
    vec2 turned = uIsStanding > 0.5 ? place.yx : place;
    float beyond = abs(turned.x) - uEdge;
    turned.y = uFit.w + (turned.y - uFit.w) * crossScale(beyond);
    if (beyond > 0.0) turned.x = sign(turned.x) * (uEdge + beyond * (turned.x > 0.0 ? uFit.x : uFit.y));
    return uIsStanding > 0.5 ? turned.yx : turned;
  }

  vec2 unfitted(vec2 place) {
    vec2 turned = uIsStanding > 0.5 ? place.yx : place;
    float beyond = (abs(turned.x) - uEdge) / (turned.x > 0.0 ? uFit.x : uFit.y);
    if (beyond > 0.0) turned.x = sign(turned.x) * (uEdge + beyond);
    turned.y = uFit.w + (turned.y - uFit.w) / crossScale(beyond);
    return uIsStanding > 0.5 ? turned.yx : turned;
  }
`;

export interface FitUniforms {
  [name: string]: { value: unknown };
  uIsStanding: { value: number };
  uFit: { value: number[] };
  uEdge: { value: number };
}

export function createFitUniforms(): FitUniforms {
  return { uIsStanding: { value: 1 }, uFit: { value: [1, 1, 1, 0] }, uEdge: { value: 5 } };
}

export function applyFit(uniforms: FitUniforms, { layout, sides, across }: Fit): void {
  uniforms.uIsStanding.value = layout.isStanding ? 1 : 0;
  uniforms.uFit.value = [sides[0], sides[1], across, layout.axis];
  uniforms.uEdge.value = layout.edge;
}

/** The same as `fitted` in the shader. */
export function fitPlace({ layout, sides, across }: Fit, [x, y]: readonly [number, number]): [number, number] {
  let [out, cross] = layout.isStanding ? [y, x] : [x, y];
  const beyond = Math.abs(out) - layout.edge;
  const share = Math.min(Math.max((beyond - 0.2) / 0.55, 0), 1);
  cross = layout.axis + (cross - layout.axis) * (1 + (across - 1) * share * share * (3 - 2 * share));
  if (beyond > 0) out = Math.sign(out) * (layout.edge + beyond * (out > 0 ? sides[0] : sides[1]));
  return layout.isStanding ? [cross, out] : [out, cross];
}
