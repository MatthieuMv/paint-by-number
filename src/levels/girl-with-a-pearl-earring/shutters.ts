import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { LENS, PLACED_VERTEX } from "./lens";
import { ROOM_LIGHT, type RoomLight } from "./roomLight";
import { sideShare, spotOnWall, type Spots } from "./roomPlaces";

const DEPTH = 1.2;
const SPOTS: Spots = { portrait: { x: -5.4, y: 5, width: 1.7 }, landscape: { x: -15.1, y: -4.45, width: 3.9 } };
const MARGIN = 0.07;
const CORNER_GAP = 0.1;
/** On a wide screen the side wall is seen less from the side, so the window is wider for the same height. */
const WIDENING = { portrait: 1, landscape: 1.45 };

/** The small hole that draws the town on the wall, in shares of the width and height of the leaf. Until the first color, this pinhead of day is all there is to see. */
const HOLE = { across: 0.78, up: { portrait: 0.36, landscape: 0.6 }, radius: 0.055 };

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uWindow;
  uniform sampler2D uShutter;
  uniform sampler2D uCracks;
  uniform float uPresence;
  uniform vec2 uHole;
  ${ROOM_LIGHT}
  ${LENS}
  const float EDGE = ${(MARGIN / (1 + 2 * MARGIN)).toFixed(4)};
  void main() {
    vec4 shutter = texture2D(uShutter, vPicture);
    if (shutter.a < 0.004) discard;
    // The leaf turns on its hinges, on the left: it gets narrower, and the window appears behind it.
    float opening = smoothstep(0.0, 0.42, uDay);
    float across = (vPicture.x - EDGE) / (1.0 - 2.0 * EDGE);
    float leaf = 1.0 - 0.95 * opening;
    float isLeaf = smoothstep(leaf + 0.012, leaf - 0.012, across);
    vec2 onLeaf = vec2(EDGE + clamp(across / leaf, 0.0, 1.0) * (1.0 - 2.0 * EDGE), vPicture.y);
    vec3 boards = inTheRoom(texture2D(uShutter, onLeaf).rgb, vPlace.x) * mix(1.0, 0.55, opening);
    vec3 cracks = throughLens(uCracks, onLeaf, focusOf(uPresence), vec2(0.25, 0.02)).rgb * opacityOf(uPresence);
    boards += cracks * vec3(0.95, 0.97, 1.0) * (1.0 - opening);
    float toHole = length(vPlace - uHole);
    boards += vec3(1.0, 0.97, 0.90) * (exp(-pow(toHole / ${HOLE.radius.toFixed(3)}, 4.0)) + 0.16 * exp(-toHole * 5.0)) * (1.0 - opening);
    vec3 glass = texture2D(uWindow, vPicture).rgb * mix(0.9, 1.16, opening);
    gl_FragColor = vec4(mix(glass, boards, isLeaf), shutter.a);
  }
`;

/** The only window of the room. Its shutters let thin lines of day through, until the painting is finished and they open. */
export class Shutters implements SceneModule {
  readonly objects: Object3D[];
  readonly cracks: SceneElement;
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly aspect: number;
  private middle = { x: 0, y: 0 };
  /** Where the side wall with the window meets the wall behind the canvas. */
  corner = 0;
  readonly hole = { x: 0, y: 0 };

  constructor(
    pictures: { window: Texture; shutter: Texture; cracks: Texture },
    light: RoomLight,
    private readonly paintingHeight: number,
  ) {
    this.aspect = aspectOf(pictures.window);
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        ...light.uniforms,
        uWindow: { value: pictures.window },
        uShutter: { value: pictures.shutter },
        uCracks: { value: pictures.cracks },
        uPresence: { value: 0 },
        uHole: { value: [0, 0] },
        uPlace: { value: [0, 0, 1, 1] },
      },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
    this.cracks = { entrance: new Entrance(3, "power1.inOut"), destination: () => new Vector3(this.middle.x, this.middle.y, -DEPTH) };
  }

  layout(home: HomeView): void {
    const spot = spotOnWall(home, SPOTS, this.paintingHeight / 2, true);
    const width = spot.width * (1 + 2 * MARGIN);
    const height = (width / this.aspect) / mix(WIDENING.portrait, WIDENING.landscape, sideShare(home));
    this.middle = { x: spot.x, y: spot.y + height / 2 };
    this.corner = spot.x + spot.width * (0.5 + CORNER_GAP);
    this.hole.x = spot.x + spot.width * (HOLE.across - 0.5);
    this.hole.y = spot.y + height * mix(HOLE.up.portrait, HOLE.up.landscape, sideShare(home));
    const scale = scaleAtDepth(home, DEPTH);
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.set(this.middle.x * scale, heightAtDepth(home, DEPTH, this.middle.y), -DEPTH);
    this.mesh.material.uniforms.uPlace!.value = [this.middle.x, this.middle.y, width, height];
    this.mesh.material.uniforms.uHole!.value = [this.hole.x, this.hole.y];
  }

  update(_moment: SceneMoment): void {
    this.mesh.material.uniforms.uPresence!.value = this.cracks.entrance.presence;
  }
}
