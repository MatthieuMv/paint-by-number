import type { Mesh } from "three";
import type { SceneTools } from "../../scene/sceneModule";
import { createLineMesh, createSmudgeMesh, type InkUniforms } from "./inkLine";
import type { LayoutPictures } from "./sheet";
import type { LayoutName } from "./sheetPlaces";
import { piecesOf, type LinePiece, type WalkData } from "./walkData";

/** One version of the town, for one shape of screen. Only the one on screen is loaded. */
export interface Drawing {
  data: WalkData;
  pictures: LayoutPictures;
  line: Mesh;
  smudges: Mesh;
  /** The hat, the string and the circle of the balloon. */
  floatingPieces: LinePiece[];
}

export async function loadDrawing(tools: SceneTools, name: LayoutName, ink: InkUniforms): Promise<Drawing> {
  const [data, sheet, washes, times] = await Promise.all([
    tools.loadData<WalkData>(`line-${name}.json`),
    tools.loadTexture(`sheet-${name}.webp`),
    tools.loadTexture(`washes-${name}.webp`),
    tools.loadTexture(`washes-${name}-times.webp`),
  ]);
  return {
    data,
    pictures: { sheet, washes, times },
    line: createLineMesh(piecesOf(data, 0, data.floatsFrom), ink),
    smudges: createSmudgeMesh(data.smudges, ink),
    floatingPieces: floatingPieces(data),
  };
}

/** The hat is drawn with the walker. The string and the circle come after everything else. */
function floatingPieces(data: WalkData): LinePiece[] {
  const end = data.ends.at(-1)! / 1000;
  const still = { figure: 0, firmness: [0, 0] as [number, number] };
  const hat = piecesOf(data, data.floatsFrom).map((piece) => ({ ...piece, ...still }));
  const balloon = piecesOf(data.balloon).map((piece) => ({ ...piece, ...still, moments: [piece.moments[0] + end, piece.moments[1] + end] as [number, number] }));
  return [...hat, ...balloon];
}
