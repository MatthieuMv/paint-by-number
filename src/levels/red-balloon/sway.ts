import { ELEMENT_ORDER, type ElementName } from "./elements";
import type { Walk } from "./walk";
import type { WalkData } from "./walkData";

/** How a figure moves once the whole town is awake. Travel in painting units, the rest as a slope or in radians. */
interface Motion {
  acrossReach?: number;
  upReach?: number;
  turn?: number;
  slant?: number;
  seconds: number;
}

/** Small on purpose: the town trembles on its paper, it does not become a cartoon. */
const MOTIONS: Partial<Record<ElementName, Motion>> = {
  fir: { slant: 0.018, seconds: 5.2 },
  sun: { upReach: 0.03, seconds: 9 },
  telegraph: { slant: 0.008, seconds: 6.1 },
  kite: { turn: 0.045, acrossReach: 0.04, seconds: 4.3 },
  kiteTail: { upReach: 0.05, seconds: 2.9 },
  ship: { turn: 0.03, upReach: 0.03, seconds: 4.8 },
  fish: { acrossReach: 0.09, upReach: 0.02, seconds: 6.4 },
  horse: { slant: 0.012, seconds: 3.1 },
  flag: { slant: 0.02, seconds: 2.4 },
  bird: { slant: 0.03, seconds: 2.2 },
  crank: { upReach: 0.035, seconds: 1.1 },
  smoke: { slant: 0.03, seconds: 5.7 },
  cat: { slant: 0.02, seconds: 7.3 },
  lamp: { slant: 0.01, seconds: 5.5 },
  fermata: { turn: 0.02, seconds: 6.8 },
  walker: { slant: 0.035, seconds: 3.4 },
};

/** The hand thinks about what it has drawn, and goes over it again: two drawings a second, for a moment. */
const BOIL = { every: 11, duration: 1.6, perSecond: 2.5 };
/** One shiver through the whole town when the balloon leaves. */
const GUST = { reach: 2.6 };

export class Sway {
  readonly values = new Float32Array(ELEMENT_ORDER.length * 4);
  readonly pivots = new Float32Array(ELEMENT_ORDER.length * 2);
  readonly boil = [-1, -1, 0];

  setPivots(pivots: WalkData["pivots"]): void {
    pivots.forEach(([x, y], figure) => this.pivots.set([x, y], figure * 2));
  }

  /** `joy`: 0 until the balloon leaves, then 1. */
  update(time: number, walk: Walk, joy: number): void {
    const strength = joy + GUST.reach * joy * (1 - joy) * 4;
    ELEMENT_ORDER.forEach((name, figure) => {
      const motion = MOTIONS[name];
      if (!motion) return;
      const { acrossReach = 0, upReach = 0, turn = 0, slant = 0, seconds } = motion;
      const phase = (time * 2 * Math.PI) / seconds + figure;
      const wave = Math.sin(phase) * strength;
      const late = Math.sin(phase * 0.5 + 1) * strength;
      this.values.set([acrossReach * late, upReach * wave, turn * wave, slant * wave], figure * 4);
    });
    const turn = Math.floor(time / BOIL.every);
    const since = time - turn * BOIL.every;
    const last = walk.currentFigure;
    // While painting, the last figure. In the finished town, each of them in turn.
    const figure = joy > 0 ? (turn * 7) % ELEMENT_ORDER.length : last;
    const isBoiling = since < BOIL.duration && walk.speed === 0 && walk.moment > 0;
    this.boil[0] = isBoiling ? walk.startOf(figure) : -1;
    this.boil[1] = isBoiling ? walk.endOf(figure) : -1;
    this.boil[2] = Math.floor(time * BOIL.perSecond);
  }
}
