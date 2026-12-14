/**
 * How the harvest arrives: by its own weight. Everything here is a function of the seconds since the thing let go,
 * so that a scene shown without animation is simply a scene where time has passed.
 */
export type Motion = "fall" | "rollFromLeft" | "rollFromRight" | "float" | "dart";

export interface Displacement {
  /** In painting units, from the final place. */
  x: number;
  y: number;
  /** In radians. */
  turn: number;
}

interface MotionTiming {
  /** Seconds until it touches something. */
  flight: number;
  /** Seconds until it is perfectly still. */
  rest: number;
  /** How much the others feel it. */
  weight: number;
}

export const MOTION_TIMING: Record<Motion, MotionTiming> = {
  fall: { flight: 0.52, rest: 0.62, weight: 1 },
  rollFromLeft: { flight: 1.15, rest: 0.7, weight: 0.7 },
  rollFromRight: { flight: 1.15, rest: 0.7, weight: 0.7 },
  float: { flight: 1.15, rest: 0.8, weight: 0.25 },
  dart: { flight: 0.26, rest: 0.8, weight: 0.12 },
};

const BOUNCE = { height: 0.3, seconds: 0.24 };
const ROCK = { angle: 0.045, speed: 17, calm: 6 };
const SWING = { angle: 0.5, drift: 0.9, turns: 1.4 };
const QUIVER = { angle: 0.09, speed: 42, calm: 6.5 };

/** Starts outside the screen, `height` above its place, or `distance` beside it. */
export function displacementOf(motion: Motion, seconds: number, height: number, distance: number, radius: number, turn: number): Displacement {
  const { flight } = MOTION_TIMING[motion];
  const share = Math.min(Math.max(seconds / flight, 0), 1);
  const after = seconds - flight;
  switch (motion) {
    case "fall": {
      if (after < 0) return { x: 0, y: height * (1 - share * share), turn: ROCK.angle * 3 * (1 - share) };
      const bounce = Math.min(after / BOUNCE.seconds, 1);
      return { x: 0, y: BOUNCE.height * Math.min(radius, 1) * 4 * bounce * (1 - bounce) * 0.5, turn: rocking(after) };
    }
    case "rollFromLeft":
    case "rollFromRight": {
      const side = motion === "rollFromLeft" ? -1 : 1;
      // Slows down, goes a little too far, and rolls back.
      const left = after < 0 ? (1 - share) ** 1.7 : 0;
      const beyond = after < 0 ? 0 : -0.12 * Math.sin(Math.min(after / 0.5, 1) * Math.PI) * Math.exp(-after * 2);
      const x = side * (distance * left + beyond);
      return { x, y: 0, turn: -x / Math.max(radius, 0.2) };
    }
    case "float": {
      const left = 1 - share;
      const swing = Math.sin(share * SWING.turns * 2 * Math.PI) * left;
      return { x: swing * SWING.drift, y: height * left ** 1.25, turn: swing * SWING.angle + (after > 0 ? rocking(after) * 0.6 : 0) };
    }
    case "dart": {
      // Along its own axis, like an arrow.
      const left = 1 - share;
      const quiver = after > 0 ? QUIVER.angle * Math.exp(-after * QUIVER.calm) * Math.sin(after * QUIVER.speed) : 0;
      return { x: Math.cos(turn) * distance * left, y: Math.sin(turn) * distance * left, turn: quiver };
    }
  }
}

function rocking(seconds: number): number {
  return ROCK.angle * Math.exp(-seconds * ROCK.calm) * Math.sin(seconds * ROCK.speed);
}

const YIELD = { depth: 0.07, calm: 8, speed: 15, reach: 2.4 };

/** What has just landed pushes the others down a little, and they come back. */
export function yieldingTo(distance: number, secondsSinceLanding: number, weight: number): number {
  if (secondsSinceLanding < 0) return 0;
  return -YIELD.depth * weight * Math.exp(-distance / YIELD.reach) * Math.exp(-secondsSinceLanding * YIELD.calm) * Math.sin(secondsSinceLanding * YIELD.speed);
}

const PUSH = { early: 0.12, seconds: 0.5 };

/** A thing that slips under the others lifts them: from 0 to 1, a little too high first. */
export function pushedUp(secondsSinceLanding: number): number {
  const share = Math.min(Math.max((secondsSinceLanding + PUSH.early) / PUSH.seconds, 0), 1);
  const back = 1.4;
  return 1 + (back + 1) * (share - 1) ** 3 + back * (share - 1) ** 2;
}
