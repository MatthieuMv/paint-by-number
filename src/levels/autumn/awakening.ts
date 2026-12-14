/** He wakes up slowly, and then does almost nothing. Distances are in hundredths of the portrait, angles in radians. */
export const AWAKENING = {
  seconds: 7.5,
  /** The pea pods hang over his eyes while he sleeps. */
  lidDrop: 2.3,
  /** Wide awake, they are a little higher than in the portrait. */
  lidRise: 0.45,
  eyeSize: 1.12,
  lidTurn: 0.02,
  lidCurve: 0.12,
  lookBelow: { x: 0, y: -0.55 },
  lookBeside: { x: 0.7, y: -0.2 },
  cheekRise: 0.55,
  moustacheTurn: 0.07,
  moustacheBend: 0.16,
};

export interface FaceState {
  /** His head is up. */
  rise: number;
  open: number;
  /** 1 when he looks at the painting, 0 when he looks at the player. */
  look: number;
  smile: number;
}

/** Seconds of the awakening when each thing starts and ends. */
const MOMENTS = { rise: [0.3, 3.4], open: [2.6, 4.3], lookUp: [5.2, 5.9], smile: [5.7, 7.2] } as const;
const BLINK = { every: 6.7, seconds: 0.26 };
const GLANCE = { every: 31, seconds: 5 };

export function faceAt(seconds: number, time: number): FaceState {
  const rise = eased(seconds, MOMENTS.rise);
  const opening = eased(seconds, MOMENTS.open);
  const smile = eased(seconds, MOMENTS.smile);
  if (smile < 1) return { rise, open: opening, look: 1 - eased(seconds, MOMENTS.lookUp), smile };
  const blink = (time % BLINK.every) / BLINK.seconds;
  const glance = time % GLANCE.every;
  // From time to time he looks at the painting again, then back at the player.
  const look = eased(glance, [0, 0.35]) * (1 - eased(glance, [GLANCE.seconds, GLANCE.seconds + 0.35]));
  return { rise, open: blink < 1 ? 1 - Math.sin(blink * Math.PI) : 1, look, smile };
}

function eased(value: number, [start, end]: readonly [number, number]): number {
  const share = Math.min(Math.max((value - start) / (end - start), 0), 1);
  return share * share * (3 - 2 * share);
}
