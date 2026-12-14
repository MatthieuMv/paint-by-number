import { Mesh, PlaneGeometry, ShaderMaterial, type Object3D, type Texture } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import type { HomeView } from "../../scene/cameraRig";
import { mix } from "../../scene/placement";
import type { SceneModule, SceneMoment } from "../../scene/sceneModule";
import { AIR, PLACED_VERTEX, type Evening } from "./evening";
import { FloatingPiece } from "./floatingPiece";
import { sideShare, spotOnRiver } from "./riverPlaces";

/** Same values as in the pipeline, in painting units. */
const SPAR = { width: 12.8, height: 1.6, middle: 0.62 };
const PILE = { x: 4.05, headHeight: 1.7, footHeight: 3.2 };
/** From the edge of the canvas to the middle of a spar. */
const SPAR_GAP = 0.41;
/** The sailcloth goes a little past the painted canvas, up to its bolt rope. */
const HEM = 0.1;
const DEPTH = { pile: 0.35, spar: 0.06, cloth: 0.03 };
/** A little above the upper spar. */
const PILE_TOP = 0.92;
const WATERLINE = { portrait: -6.05, landscape: -5.25 };

const PIECE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  ${AIR}
  void main() {
    vec4 picture = texture2D(uPicture, vPicture + vec2(0.0, 0.5));
    if (picture.a < 0.004) discard;
    gl_FragColor = vec4(mix(picture.rgb * uLight * (1.0 + 0.35 * glowAt(vPlace)), airAt(vPlace), 0.05), picture.a);
  }
`;

const CLOTH_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform vec2 uHalf;
  ${AIR}
  void main() {
    // Only a narrow border shows around the canvas: cloth, then the rope sewn to its edge.
    float inside = min(uHalf.x - abs(vPlace.x), uHalf.y - abs(vPlace.y));
    float rope = 1.0 - smoothstep(0.02, 0.045, abs(inside - 0.03));
    float strands = 0.82 + 0.18 * sin((vPlace.x + vPlace.y) * 95.0 + inside * 60.0);
    vec3 color = mix(vec3(0.74, 0.69, 0.57), vec3(0.62, 0.52, 0.38) * strands, rope);
    color *= 0.72 + 0.28 * smoothstep(0.0, 0.03, inside);
    gl_FragColor = vec4(color * uLight, 1.0);
  }
`;

interface MooringPictures {
  "spar-top": Texture;
  "spar-bottom": Texture;
  "pile-head": Texture;
  "pile-foot": Texture;
}

/** The canvas is laced like a sail between two spars, on two oak piles that stand in the river. It holds still, because the player aims at it. */
export class Mooring implements SceneModule {
  readonly objects: Object3D[];
  private readonly feet: FloatingPiece[];

  constructor(pictures: MooringPictures, evening: Evening, paintingHeight: number) {
    const half = paintingHeight / 2;
    const create = (picture: Texture, width: number, x: number, y: number, depth: number): Mesh => {
      const height = width / aspectOf(picture);
      const material = new ShaderMaterial({
        vertexShader: PLACED_VERTEX,
        fragmentShader: PIECE_FRAGMENT,
        uniforms: { ...evening.uniforms, uPicture: { value: picture }, uPlace: { value: [x, y, width, height] } },
        transparent: true,
        depthWrite: false,
      });
      const mesh = new Mesh(new PlaneGeometry(1, 1), material);
      mesh.position.set(x, y, -depth);
      mesh.scale.set(width, height, 1);
      drawInDepthOrder(mesh);
      return mesh;
    };
    const [clothWidth, clothHeight] = [PAINTING_WIDTH + HEM * 2, paintingHeight + HEM * 2];
    const cloth = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: PLACED_VERTEX,
        fragmentShader: CLOTH_FRAGMENT,
        uniforms: { ...evening.uniforms, uPlace: { value: [0, 0, clothWidth, clothHeight] }, uHalf: { value: [clothWidth / 2, clothHeight / 2] } },
        transparent: true,
        depthWrite: false,
      }),
    );
    cloth.position.z = -DEPTH.cloth;
    cloth.scale.set(clothWidth, clothHeight, 1);
    drawInDepthOrder(cloth);

    const sparY = half + SPAR_GAP;
    /** The middle of the picture of a spar is not the axis of the spar: the canvas side is shorter. */
    const shift = SPAR.height / 2 - SPAR.middle;
    this.feet = [false, true].map((isMirrored) => new FloatingPiece(pictures["pile-foot"], evening, { veil: 0.03, isMirrored, isNear: true }));
    this.objects = [
      ...this.feet.map(({ mesh }) => mesh),
      ...[-1, 1].map((side) => create(pictures["pile-head"], PILE.headHeight * aspectOf(pictures["pile-head"]), side * PILE.x, half + PILE_TOP - PILE.headHeight / 2, DEPTH.pile)),
      create(pictures["spar-top"], SPAR.width, 0, sparY + shift, DEPTH.spar),
      create(pictures["spar-bottom"], SPAR.width, 0, -sparY - shift, DEPTH.spar),
      cloth,
    ];
  }

  layout(home: HomeView): void {
    const waterline = spotOnRiver(home, { portrait: { x: 0, y: WATERLINE.portrait, height: 1 }, landscape: { x: 0, y: WATERLINE.landscape, height: 1 } }).y;
    const y = mix(waterline, WATERLINE.landscape, sideShare(home));
    this.feet.forEach((foot, index) => {
      foot.place(home, { x: PILE.x * (index * 2 - 1), y, height: PILE.footHeight }, DEPTH.pile);
      foot.show(1);
    });
  }

  update(_moment: SceneMoment): void {}
}
