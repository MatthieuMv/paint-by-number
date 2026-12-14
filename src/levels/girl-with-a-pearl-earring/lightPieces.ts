import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, Shape, ShapeGeometry, Vector3, type BufferGeometry, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { SceneElement } from "../../scene/sceneModule";
import type { LightElementName } from "./elements";
import { sideShare } from "./roomPlaces";

export class Gesture implements SceneElement {
  readonly entrance: Entrance;
  private readonly point = new Vector3();

  constructor(seconds = 1.5) {
    this.entrance = new Entrance(seconds, "sine.inOut");
  }

  get value(): number {
    return this.entrance.presence;
  }

  aim(home: HomeView, x: number, y: number, depth: number): void {
    this.point.set(x * scaleAtDepth(home, depth), heightAtDepth(home, depth, y), -depth);
  }

  destination(): Vector3 {
    // The flight projects its target in place.
    return this.point.clone();
  }
}

export type Gestures = Record<LightElementName | "daylight", Gesture>;
type Rectangle = [left: number, top: number, right: number, bottom: number];

interface Piece {
  source: Rectangle;
  depth: number;
  arrival?: Gesture;
  /** Boundary in pixels of the painted study. */
  outline?: Shape;
  /** Extra vertices for a fold or a hanging hem. */
  grid?: [number, number];
  bend?: string;
  paint?: string;
}

/** Trace the contour once. Positions and UVs both use the same local unit square,
 * with (0,0) at its lower left, so every articulated detail keeps its registration. */
function geometryOf({ source, outline, grid }: Piece): BufferGeometry {
  if (!outline) return new PlaneGeometry(1, 1, ...(grid ?? [1, 1])).translate(0.5, 0.5, 0);
  const geometry = new ShapeGeometry(outline);
  const [left, top, right, bottom] = source;
  const positions = geometry.getAttribute("position");
  const coordinates = geometry.getAttribute("uv");
  for (let index = 0; index < positions.count; index++) {
    const x = (positions.getX(index) - left) / (right - left);
    const y = (bottom - positions.getY(index)) / (bottom - top);
    positions.setXY(index, x, y);
    coordinates.setXY(index, x, y);
  }
  return geometry;
}

export class PaintedPiece {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly depth: number;
  private readonly arrival?: Gesture;
  private readonly closeView = { value: 0 };

  constructor(picture: Texture, gestures: Gestures, piece: Piece) {
    this.depth = piece.depth;
    this.arrival = piece.arrival;
    const [left, top, right, bottom] = piece.source;
    const { width, height } = picture.image as HTMLImageElement;
    const declarations = Object.keys(gestures).map((name) => `uniform float ${name};`).join("\n");
    const material = new ShaderMaterial({
      uniforms: {
        ...gestures, uPicture: { value: picture }, uArrival: piece.arrival ?? { value: 1 },
        uCloseView: this.closeView,
        uPatch: { value: [left / width, 1 - bottom / height, (right - left) / width, (bottom - top) / height] },
      },
      vertexShader: `
        ${declarations}
        uniform float uArrival;
        varying vec2 vLocal;
        varying float vShade;
        void main() {
          vLocal = uv;
          vShade = 1.;
          vec3 point = position;
          ${piece.bend ?? ""}
          gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.);
        }
      `,
      fragmentShader: `
        ${declarations}
        uniform sampler2D uPicture;
        uniform float uCloseView;
        uniform vec4 uPatch;
        uniform float uArrival;
        varying vec2 vLocal;
        varying float vShade;
        vec3 pigment(vec2 at) { return texture2D(uPicture, uPatch.xy + at * uPatch.zw).rgb; }
        float reveal(float distanceAlong) {
          return smoothstep(distanceAlong * .85, distanceAlong * .85 + .15, uArrival);
        }
        void main() {
          vec2 at = vLocal;
          vec3 color = pigment(at);
          float alpha = uArrival;
          ${piece.paint ?? ""}
          // The room borrows the blue of the scarf in shadow and ochre in daylight.
          float light = .30 + .16 * opening + .13 * panes + .09 * reflection + .1 * sun + .10 * morning + .12 * daylight;
          vec3 tone = mix(vec3(.8,.87,1.08), vec3(1.), light);
          gl_FragColor = vec4(color * tone * light * vShade, alpha);
        }
      `,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
    });
    this.mesh = new Mesh(geometryOf(piece), material);
    this.mesh.renderOrder = -piece.depth;
    this.mesh.frustumCulled = false;
  }

  place(home: HomeView, left: number, bottom: number, width: number, height: number): void {
    const scale = scaleAtDepth(home, this.depth);
    this.closeView.value = 1 - sideShare(home);
    this.mesh.position.set(left * scale, heightAtDepth(home, this.depth, bottom), -this.depth);
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.arrival?.aim(home, left + width / 2, bottom + height / 2, this.depth);
  }

  update(): void {
    this.mesh.visible = !this.arrival || this.arrival.value > 0;
  }
}

export type Paint = (piece: Piece) => PaintedPiece;
