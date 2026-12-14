/** The drawings, written by `tools/pipeline/scenes/red_balloon.py`. Whole numbers keep the files small. */
export interface LineData {
  /** Thousandths of a painting unit. */
  x: number[];
  y: number[];
  /** Hundredths. */
  pressure: number[];
  /** When the pen is there, in milliseconds. */
  moment: number[];
}

export interface WalkData extends LineData {
  /** 1 where the line is under the canvas. */
  isHidden: number[];
  figure: number[];
  /** Hundredths: 100 on a figure, 0 on the way to it. */
  firmness: number[];
  /** From this point on, the line is the hat, which leaves with the balloon. */
  floatsFrom: number;
  /** When each figure is finished, in milliseconds. */
  ends: number[];
  middles: [number, number][];
  /** The middle of the foot of each figure, and its height. */
  pivots: [number, number, number][];
  /** x, y, half width, half height, strength, moment. */
  smudges: [number, number, number, number, number, number][];
  balloon: LineData & { center: [number, number]; radius: number };
}

const UNITS = 1000;
const PERCENT = 100;

/** One short piece of line: both ends, their moments in seconds, and the pressure of the hand. */
export interface LinePiece {
  from: [number, number];
  to: [number, number];
  moments: [number, number];
  pressures: [number, number];
  figure: number;
  firmness: [number, number];
}

/** The pieces that can be seen between two points of a line. */
export function piecesOf(line: LineData & Partial<Pick<WalkData, "isHidden" | "figure" | "firmness">>, first = 0, last = line.x.length - 1): LinePiece[] {
  const pieces: LinePiece[] = [];
  for (let index = first; index < last; index++) {
    const next = index + 1;
    if (line.isHidden?.[next]) continue;
    const pair = (values: number[] | undefined, scale: number, otherwise: number): [number, number] => [
      (values?.[index] ?? otherwise) / scale,
      (values?.[next] ?? otherwise) / scale,
    ];
    pieces.push({
      from: [line.x[index]! / UNITS, line.y[index]! / UNITS],
      to: [line.x[next]! / UNITS, line.y[next]! / UNITS],
      moments: pair(line.moment, UNITS, 0),
      pressures: pair(line.pressure, PERCENT, PERCENT),
      figure: line.figure?.[next] ?? 0,
      firmness: pair(line.firmness, PERCENT, 0),
    });
  }
  return pieces;
}
