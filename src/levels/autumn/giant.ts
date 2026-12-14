import type { Mesh, Texture } from "three";
import { Vector3 } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { AWAKENING, faceAt, type FaceState } from "./awakening";
import { WAKING_LIGHT } from "./cellarLight";
import { ELEMENT_ORDER, type ElementName } from "./elements";
import { displacementOf, MOTION_TIMING, pushedUp, yieldingTo, type Motion } from "./falling";
import { FruitPiece, type PieceData, type PiecePlace } from "./fruitPiece";
import { besideCanvas, CHIN, giantFrame, sideScale, type GiantFrame } from "./giantPlaces";
import { GIANT, IN_THE_VAT, OVER_THE_RIM, type Fruit, type Place, type Support } from "./harvest";

/** How far below his place in the portrait the pile lies while a part of it is missing, in hundredths of the portrait. */
const LIFTS: { element: ElementName; raises: Support[]; beside: number; above: number }[] = [
  { element: "cheeks", raises: ["crown"], beside: 11, above: 8 },
  { element: "artichoke", raises: ["crown", "face"], beside: 13, above: 0 },
  { element: "squash", raises: ["crown", "face", "beard"], beside: 21, above: 0 },
];
/** Distance behind the canvas of the first piece of each layer. The next ones come a little nearer. */
const LAYERS = [
  { fruits: GIANT, depth: 1.75, step: 0.013 },
  { fruits: IN_THE_VAT, depth: 0.9, step: 0.02 },
  { fruits: OVER_THE_RIM, depth: 0.45, step: 0.05 },
];
/** Beyond the edge of the screen, in painting units. */
const OUTSIDE = 1.5;

/** Now and then, one thing gives way. Seconds, then radians. */
const GIVING_WAY = { every: 21, angle: 0.05, speed: 7, calm: 1.7 };

interface Thing {
  fruit: Fruit;
  motion: Motion;
  piece: FruitPiece;
  box: PieceData["box"];
  /** Where it ends up, or null when this screen does not show it. */
  place: PiecePlace | null;
  landsAt: number;
  /** Height above its place, and distance beside it, from which it comes into view. */
  fallHeight: number;
  rollDistance: number;
}

interface Harvest {
  things: Thing[];
  entrance: Entrance;
  seconds: number;
}

/** A giant made of the harvest. Each color brings a fruit, which falls into the one place where it is also a part of him. */
export class Giant implements SceneModule {
  readonly objects: Mesh[];
  readonly elements: Record<ElementName, SceneElement>;
  /** Once the painting is finished, he wakes up. */
  readonly awakening: SceneElement;
  private readonly harvests: Record<ElementName, Harvest>;
  private readonly things: Thing[];
  private readonly hanging: Thing[];
  private frame: GiantFrame;
  private chin = { x: 0, y: 0 };
  private home: HomeView | null = null;
  private readonly moving: PiecePlace = { x: 0, y: 0, width: 1, turn: 0 };

  constructor(
    data: Record<string, PieceData>,
    atlases: Record<PieceData["atlas"], Texture>,
    private readonly paintingHeight: number,
  ) {
    this.things = LAYERS.flatMap(({ fruits, depth, step }) =>
      fruits.map((fruit, index): Thing => {
        const piece = data[fruit.picture]!;
        const motion = fruit.motion ?? "fall";
        const landsAt = (fruit.delay ?? 0) + MOTION_TIMING[motion].flight;
        return { fruit, motion, piece: new FruitPiece(atlases[piece.atlas], piece, depth - index * step, fruit.isMirrored), box: piece.box, place: null, landsAt, fallHeight: 0, rollDistance: 0 };
      }),
    );
    this.hanging = this.things.filter(({ fruit }) => fruit.hangs);
    this.objects = this.things.map(({ piece }) => piece.mesh);
    this.frame = { isBeside: false, width: 1, x: 0, y: 0, anchor: { x: 0, y: 0 }, rise: 0, tilt: 0, nod: 0 };
    const harvest = (element: ElementName): Harvest => {
      const things = this.things.filter(({ fruit }) => fruit.element === element);
      const seconds = Math.max(...things.map(({ landsAt, motion }) => landsAt + MOTION_TIMING[motion].rest));
      return { things, seconds, entrance: new Entrance(seconds, "none") };
    };
    this.harvests = Object.fromEntries(ELEMENT_ORDER.map((element) => [element, harvest(element)])) as Record<ElementName, Harvest>;
    this.elements = Object.fromEntries(
      ELEMENT_ORDER.map((element): [ElementName, SceneElement] => [element, { entrance: this.harvests[element].entrance, destination: () => this.placeOf(this.harvests[element]) }]),
    ) as Record<ElementName, SceneElement>;
    this.awakening = { entrance: new Entrance(AWAKENING.seconds, "none"), destination: () => new Vector3(this.frame.x, this.frame.y, 0) };
  }

  layout(home: HomeView): void {
    this.home = home;
    this.frame = giantFrame(home, this.paintingHeight);
    this.chin = this.onPortrait(CHIN.x, CHIN.y);
    const top = home.centerY + home.height / 2;
    for (const thing of this.things) {
      const { fruit, piece } = thing;
      const wanted = this.frame.isBeside ? fruit.wide : fruit.phone;
      thing.place = wanted ? this.resolve(wanted, thing.box) : null;
      if (!thing.place) continue;
      const { x, y, width } = thing.place;
      thing.fallHeight = Math.max(top - y, 0) + width * piece.slope * 0.5 + OUTSIDE;
      thing.rollDistance = thing.motion === "dart" ? home.width * 0.4 : home.width / 2 - x * (thing.motion === "rollFromLeft" ? -1 : 1) + width / 2 + OUTSIDE;
    }
  }

  update({ time }: SceneMoment): void {
    if (!this.home) return;
    const face = faceAt(this.awakening.entrance.presence * AWAKENING.seconds, time);
    WAKING_LIGHT.value = face.rise;
    const landings = ELEMENT_ORDER.map((element) => this.harvests[element]).filter(({ entrance }) => entrance.presence > 0 && entrance.presence < 1);
    const loose = this.hanging[Math.floor(Math.abs(Math.sin(Math.floor(time / GIVING_WAY.every) * 12.9898)) * this.hanging.length)];
    for (const thing of this.things) {
      const { entrance, seconds } = this.harvests[thing.fruit.element];
      const since = entrance.presence * seconds - (thing.fruit.delay ?? 0);
      const isShown = thing.place !== null && entrance.presence > 0 && since > 0;
      thing.piece.mesh.visible = isShown;
      if (isShown) this.move(thing, since, face, landings, thing === loose ? time % GIVING_WAY.every : null);
    }
  }

  private move(thing: Thing, since: number, face: FaceState, landings: Harvest[], givesWayFor: number | null): void {
    const { fruit, motion, piece } = thing;
    const place = thing.place!;
    const moving = this.moving;
    Object.assign(moving, place);
    this.moveFace(moving, fruit, piece, face);
    if (fruit.support && fruit.support !== "body") this.followHead(moving, fruit.support, face);
    // Nearly always everything is at rest.
    if (since < MOTION_TIMING[motion].flight + MOTION_TIMING[motion].rest) {
      const radius = (Math.min(1, piece.slope) * place.width) / 2;
      const displacement = displacementOf(motion, since, thing.fallHeight, thing.rollDistance, radius, this.arrowAxis(thing));
      moving.x += displacement.x;
      moving.y += displacement.y;
      moving.turn += displacement.turn;
    }
    for (const harvest of landings) {
      const clock = harvest.entrance.presence * harvest.seconds;
      for (const other of harvest.things) {
        if (other === thing || !other.place) continue;
        moving.y += yieldingTo(Math.hypot(other.place.x - place.x, other.place.y - place.y), clock - other.landsAt, MOTION_TIMING[other.motion].weight);
      }
    }
    if (givesWayFor !== null) {
      const angle = GIVING_WAY.angle * Math.exp(-givesWayFor * GIVING_WAY.calm) * Math.sin(givesWayFor * GIVING_WAY.speed);
      // Around its stalk, at the top.
      moving.turn += angle;
      moving.x += (angle * place.width * piece.slope) / 2;
    }
    piece.put(this.home!, moving);
  }

  /** Parts of the face that open, look or smile, in hundredths of the portrait. */
  private moveFace(moving: PiecePlace, { part }: Fruit, piece: FruitPiece, face: FaceState): void {
    if (!part) return;
    const unit = this.frame.width / 100;
    if (part === "podLeft" || part === "podRight") {
      moving.y += (face.open * AWAKENING.lidRise - (1 - face.open) * AWAKENING.lidDrop) * unit;
      moving.turn += (1 - face.open) * (part === "podLeft" ? -1 : 1) * AWAKENING.lidTurn;
      piece.bend = (face.open - 1) * AWAKENING.lidCurve;
    } else if (part === "eye") {
      const look = this.frame.isBeside ? AWAKENING.lookBeside : AWAKENING.lookBelow;
      moving.width *= AWAKENING.eyeSize;
      moving.x += face.look * look.x * unit;
      moving.y += face.look * look.y * unit;
    } else if (part === "cheek") moving.y += face.smile * AWAKENING.cheekRise * unit;
    else if (part === "moustacheLeft" || part === "moustacheRight") {
      const side = part === "moustacheLeft" ? -1 : 1;
      moving.turn += side * face.smile * AWAKENING.moustacheTurn;
      moving.y += face.smile * AWAKENING.cheekRise * 1.4 * unit;
      piece.bend = face.smile * AWAKENING.moustacheBend;
    }
  }

  /** His head lies lower while something is missing under it, nods while he sleeps, and rises when he wakes up. */
  private followHead(moving: PiecePlace, support: Support, { rise }: FaceState): void {
    const { isBeside, width, tilt, nod } = this.frame;
    let missing = 0;
    for (const { element, raises, beside, above } of LIFTS) {
      if (!raises.includes(support)) continue;
      const { entrance, seconds, things } = this.harvests[element];
      const lift = entrance.presence === 0 ? 0 : pushedUp(entrance.presence * seconds - things[0]!.landsAt);
      missing += (isBeside ? beside : above) * (1 - lift);
    }
    const down = (missing * width) / 100;
    moving.x += Math.sin(tilt) * down;
    moving.y -= Math.cos(tilt) * down;
    const angle = nod * (1 - rise);
    if (angle !== 0) {
      const { chin } = this;
      const x = moving.x - chin.x;
      const y = moving.y - chin.y;
      moving.x = chin.x + x * Math.cos(angle) - y * Math.sin(angle);
      moving.y = chin.y + x * Math.sin(angle) + y * Math.cos(angle);
      moving.turn += angle;
    }
    moving.y += this.frame.rise * rise;
  }

  /** Ears of wheat fly along their own line, from the outside. */
  private arrowAxis({ place, motion }: Thing): number {
    if (motion !== "dart") return 0;
    const { x, y } = this.onPortrait(45, 24);
    return Math.atan2(place!.y - y, place!.x - x);
  }

  private onPortrait(x: number, y: number): { x: number; y: number } {
    const { anchor, width, tilt } = this.frame;
    const [right, up] = [((x - anchor.x) * width) / 100, ((anchor.y - y) * width) / 100];
    return { x: this.frame.x + right * Math.cos(tilt) - up * Math.sin(tilt), y: this.frame.y + right * Math.sin(tilt) + up * Math.cos(tilt) };
  }

  private resolve(wanted: Place, [left, top, width, height]: PieceData["box"]): PiecePlace {
    const own: [number, number, number] = [(left + width / 2) * 100, (top + height / 2) * 100, width * 100];
    if (wanted !== "native" && "at" in wanted) {
      const [x, y, size] = wanted.at;
      const isPhone = !this.frame.isBeside;
      return { x: isPhone ? x : besideCanvas(this.home!, x), y, width: size * (isPhone ? 1 : sideScale(this.home!)), turn: wanted.turn ?? 0 };
    }
    const [x, y, size] = wanted === "native" || wanted.on === "native" ? own : wanted.on;
    const turn = wanted === "native" ? 0 : (wanted.turn ?? 0);
    return { ...this.onPortrait(x, y), width: (size * this.frame.width) / 100, turn: turn + this.frame.tilt };
  }

  private placeOf({ things }: Harvest): Vector3 {
    const { x, y } = things.find(({ place }) => place)!.place!;
    return new Vector3(x, y, 0);
  }
}
