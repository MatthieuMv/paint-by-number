import type { Mesh, Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import type { Breath } from "./breath";
import type { ElementName } from "./elements";
import { LandPiece, type LandPieceOptions } from "./landPiece";
import { spotOnLand, type Spots } from "./landPlaces";
import { Vector3 } from "three";

/** Width of the border of a hill, and depth of what is hidden under its ground line, in the units of the pipeline. */
const hill = (width: number, hidden: number): Pick<LandPieceOptions, "margin" | "foot" | "hasCrest"> => ({ margin: 0.25 / (width + 0.5), foot: hidden / (width + 0.5), hasCrest: true });
/** Same value as MARGIN in the pipeline: the empty border of a thing cut out of a painting, compared to its own width. */
const CUT = { margin: 0.04 / 1.08 };

type PieceName = Exclude<ElementName, "roseSky" | "mane" | "horse" | "morning"> | "firstHead" | "secondHead";

interface Piece extends Spots, Omit<LandPieceOptions, "host"> {
  picture: string;
  host?: PieceName;
}

/** From far to near. A host comes before what lies on it. */
const PIECES: Record<PieceName, Piece> = {
  disc: { picture: "disc", order: -95, depth: 12, reach: 0, margin: 0.04, seconds: 6, portrait: { x: -2.2, y: 7.2, width: 3.4 }, landscape: { x: 3.4, y: 2.5, width: 2.4 } },
  rainbow: { picture: "rainbow", order: -93, depth: 11, reach: 0.015, margin: 0, seconds: 6, portrait: { x: 0.6, y: 4.5, width: 12.5 }, landscape: { x: 0.4, y: -1.6, width: 15.5 } },
  clouds: { picture: "clouds", order: -92, depth: 10.5, reach: 0.02, margin: 0.04, seconds: 6, portrait: { x: 1.2, y: 9.5, width: 4.4 }, landscape: { x: -0.4, y: 3.05, width: 3.4 } },
  peaks: { picture: "peaks", order: -91, depth: 10, reach: 0.01, ...CUT, portrait: { x: 3.4, y: 7.25, width: 4.2 }, landscape: { x: -3.9, y: 2.7, width: 3 } },
  violetMountain: { picture: "violet-mountain", order: -89, depth: 9, reach: 0.04, ...hill(19.6, 4.4), seconds: 5.2, portrait: { x: 0.4, y: 6.3, width: 17.4 }, landscape: { x: 0.4, y: 1.4, width: 16.1 } },
  firHill: { picture: "fir-hill", order: -80, depth: 7, reach: 0.058, ...hill(11.6, 3.6), portrait: { x: -4.2, y: 5.8, width: 10.5 }, landscape: { x: -8.6, y: 2, width: 8.7 } },
  roseHill: { picture: "rose-hill", order: -79, depth: 7, reach: 0.058, ...hill(12.1, 3.6), portrait: { x: 4, y: 5.4, width: 11.2 }, landscape: { x: 7.4, y: 2.1, width: 9.1 } },
  firstHead: { picture: "head-1", order: -90, depth: 9.5, reach: 0.02, ...CUT, seconds: 7, portrait: { x: -2.4, y: 7, width: 2.7 }, landscape: { x: -3.6, y: 2.1, width: 1.9 } },
  deer: { picture: "deer", order: -77, depth: 6, reach: 0.04, ...CUT, portrait: { x: 0.75, y: 5.1, width: 3.8 }, landscape: { x: 6.9, y: 2, width: 2.3 } },
  bluePair: { picture: "blue-pair", order: -76, depth: 6, reach: 0.05, ...CUT, portrait: { x: 3.6, y: 5.75, width: 2.5 }, landscape: { x: 6.3, y: 2.9, width: 1.35 } },
  cow: { picture: "cow", order: -75, depth: 6, reach: 0.05, ...CUT, portrait: { x: -2.7, y: 5.5, width: 3 }, landscape: { x: -6.9, y: 2.6, width: 2.5 } },
  secondHead: { picture: "head-2", order: -90.5, depth: 9.5, reach: 0.02, ...CUT, seconds: 7, portrait: { x: 2.5, y: 7, width: 2.1 }, landscape: { x: 4.3, y: 2.2, width: 1.6 } },
  redHill: { picture: "red-hill", order: -70, depth: 4, reach: 0.075, ...hill(14, 4.6), portrait: { x: -3.3, y: 3.7, width: 13.7 }, landscape: { x: -8.2, y: 0.9, width: 10.9 } },
  yellowHill: { picture: "yellow-hill", order: -69, depth: 3.5, reach: 0.075, ...hill(12.2, 4.6), portrait: { x: 3.2, y: 3.4, width: 13.6 }, landscape: { x: 8.2, y: 0.8, width: 10.6 } },
  fox: { picture: "fox", order: -66, depth: 3.5, reach: 0.075, ...CUT, host: "redHill", portrait: { x: -2.8, y: 3.85, width: 2.6 }, landscape: { x: -6.6, y: 1.45, width: 1.9 } },
  fawn: { picture: "fawn", order: -65, depth: 3.5, reach: 0.075, ...CUT, host: "yellowHill", portrait: { x: 3, y: 4.1, width: 1.8 }, landscape: { x: 7, y: 1.2, width: 1.2 } },
  orangeHill: { picture: "orange-hill", order: -60, depth: 2, reach: 0.075, ...hill(8.7, 2.6), portrait: { x: 0, y: 3.2, width: 7.8 }, landscape: { x: 5, y: 0.4, width: 4.7 } },
  trunk: { picture: "trunk", order: -40, depth: 1, reach: 0, margin: 0, lean: 0.002, portrait: { x: -4.5, y: 2.6, width: 2 }, landscape: { x: -5.5, y: 0.4, width: 1.5 } },
  thinTrunk: { picture: "thin-trunk", order: -39, depth: 1, reach: 0, margin: 0, lean: -0.002, portrait: { x: 4.5, y: 2.6, width: 1.9 }, landscape: { x: 5.6, y: 0.2, width: 1.4 } },
  emeraldHill: { picture: "emerald-hill", order: -18, depth: 0.2, reach: 0.075, ...hill(9.8, 5.8), hasCrest: false, portrait: { x: -2.9, y: -9.1, width: 11 }, landscape: { x: -7, y: -4.4, width: 8 } },
  plumHill: { picture: "plum-hill", order: -17.5, depth: 0.18, reach: 0.075, ...hill(12.9, 5.8), hasCrest: false, portrait: { x: 2, y: -8.8, width: 11.6 }, landscape: { x: 7.25, y: -4.1, width: 10.3 } },
  dog: { picture: "dog", order: -15, depth: 0.18, reach: 0.05, ...CUT, host: "plumHill", portrait: { x: 2.4, y: -8.9, width: 4 }, landscape: { x: 6.5, y: -4, width: 2.9 } },
  agave: { picture: "agave", order: -18.5, depth: 0.1, reach: 0, ...CUT, lean: 0.02, portrait: { x: -4.5, y: -8.5, width: 2 }, landscape: { x: -7.9, y: -4.2, width: 1.5 } },
  blades: { picture: "blades", order: -17.8, depth: 0.1, reach: 0, ...CUT, lean: 0.012, portrait: { x: 4.4, y: -8.4, width: 2 }, landscape: { x: 8.1, y: -3.8, width: 1.6 } },
};

export const LAND_PICTURES = Object.values(PIECES).map(({ picture }) => picture);

/** Every hill and every sleeper around the great horse. */
export class Land implements SceneModule {
  readonly objects: Mesh[];
  readonly elements: Record<Exclude<PieceName, "firstHead" | "secondHead"> | "morning", SceneElement>;
  /** Two more horses, who come up from behind the hills on a breath. */
  readonly finale: SceneElement[];
  private readonly pieces: Record<PieceName, LandPiece>;
  private readonly morning = new Entrance(5, "sine.inOut");

  constructor(
    pictures: Record<string, Texture>,
    noise: Texture,
    private readonly breath: Breath,
  ) {
    const pieces: Partial<Record<PieceName, LandPiece>> = {};
    for (const [name, { picture, host, ...options }] of Object.entries(PIECES) as [PieceName, Piece][]) {
      pieces[name] = new LandPiece(pictures[picture]!, noise, breath, { ...options, host: host && pieces[host] });
    }
    this.pieces = pieces as Record<PieceName, LandPiece>;
    const { firstHead, secondHead, ...others } = this.pieces;
    this.finale = [firstHead, secondHead];
    this.elements = { ...others, morning: { entrance: this.morning, destination: () => this.sunrise } };
    this.objects = Object.values(this.pieces).map(({ mesh }) => mesh);
  }

  private readonly sunrise = new Vector3();

  layout(home: HomeView): void {
    for (const [name, piece] of Object.entries(this.pieces) as [PieceName, LandPiece][]) piece.place(home, spotOnLand(home, PIECES[name]));
    this.sunrise.copy(this.pieces.yellowHill.destination());
  }

  update(): void {
    this.breath.uniforms.uMorning.value = this.morning.presence;
    for (const piece of Object.values(this.pieces)) piece.update();
  }
}
