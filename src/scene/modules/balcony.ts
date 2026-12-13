import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../cameraRig";
import { Cutout, drawInDepthOrder } from "../cutout";
import { Entrance } from "../entrance";
import { heightAtDepth, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";
import { heightAround, sizeAround, type ByScreen } from "../sheetSurroundings";

const OVERSCAN = 1.7;
const DEPTHS = { roof: 0.35, curtain: 0.4, rail: 1.95, floor: 2 };
/** Width of one copy of the roof, in painting units. */
const ROOF_WIDTH = 8;
/** The rail picture starts this far below the line where the floor begins, as a share of its width. */
const RAIL_FOOT = 0.034;
const CURTAIN_SECONDS = 2.8;

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uSize;
  varying vec2 vPlace;
  void main() {
    vPlace = vec2(position.x, 0.5 - position.y) * uSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform sampler2D uNoise;
  uniform vec3 uWood;
  uniform vec3 uLine;
  uniform float uVanishing;
  uniform float uBoard;

  const float HALF_LINE = 0.017;

  void main() {
    // The boards run to one point, far above the line where the floor begins.
    float nearness = (uVanishing + vPlace.y) / uVanishing;
    float boards = vPlace.x / (nearness * uBoard);
    float board = floor(boards);
    float boardWidth = uBoard * nearness;
    float toSeam = min(boards - board, board + 1.0 - boards) * boardWidth;
    float softness = fwidth(vPlace.x) * 0.8;
    float seam = 1.0 - smoothstep(HALF_LINE - softness, HALF_LINE + softness, toSeam);
    // Some boards are made of two pieces.
    float chance = fract(sin(board * 91.7) * 437.5);
    float joint = chance < 0.45 ? 1.0 - smoothstep(HALF_LINE - softness, HALF_LINE + softness, abs(vPlace.y - chance * 9.0)) : 0.0;
    float grain = texture2D(uNoise, vec2(boards * 0.21 + chance, vPlace.y / nearness * 0.02)).r - 0.5;
    float fiber = texture2D(uNoise, vPlace * vec2(0.2, 0.033)).r + texture2D(uNoise, vPlace * vec2(0.04, 0.23)).r - 1.0;
    vec3 color = uWood * (0.95 + 0.07 * min(vPlace.y / 4.0, 1.0)) * (1.0 + grain * 0.12 + (chance - 0.5) * 0.03 + fiber * 0.045);
    gl_FragColor = vec4(mix(color, uLine, max(seam, joint) * 0.85), 1.0);
  }
`;

export interface BalconyPlaces {
  /** Where the floor begins, at the foot of the rail. */
  floor: ByScreen;
  /** Width of one copy of the rail, from post to post. */
  railWidth: ByScreen;
  /** Height of the point all the boards run to, above the beginning of the floor. */
  vanishing: ByScreen;
  boardWidth: ByScreen;
  /** Lower edge of the beam that carries the roof. */
  beam: ByScreen;
  curtainHeight: ByScreen;
}

/** The balcony of a tea house by the sea: a wooden floor, a rail and a straw roof. One color lets a curtain down from the beam. */
export class Balcony implements SceneModule {
  readonly objects: Object3D[];
  readonly curtain: SceneElement;
  private readonly floor: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly rail: Cutout;
  private readonly roof: Cutout;
  private readonly cloth: Cutout;
  private home: HomeView | null = null;

  constructor(
    pictures: { rail: Texture; roof: Texture; curtain: Texture },
    noise: Texture,
    colors: { wood: string; line: string },
    private readonly places: BalconyPlaces,
  ) {
    const toColor = (color: string): { value: Color } => ({ value: new Color().setStyle(color, "srgb-linear") });
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uNoise: { value: noise }, uWood: toColor(colors.wood), uLine: toColor(colors.line), uSize: { value: [1, 1] }, uVanishing: { value: 1 }, uBoard: { value: 1 } },
      // Transparent, like the cut-outs, so everything is drawn in order of depth.
      transparent: true,
      depthWrite: false,
    });
    this.floor = new Mesh(new PlaneGeometry(1, 1), material);
    this.floor.frustumCulled = false;
    this.floor.position.z = -DEPTHS.floor;
    drawInDepthOrder(this.floor);
    this.rail = new Cutout(pictures.rail, noise, { depth: DEPTHS.rail });
    this.roof = new Cutout(pictures.roof, noise, { depth: DEPTHS.roof });
    this.cloth = new Cutout(pictures.curtain, noise, { depth: DEPTHS.curtain, isCloth: true });
    this.objects = [this.floor, this.rail.mesh, this.roof.mesh, this.cloth.mesh];
    this.curtain = {
      entrance: new Entrance(CURTAIN_SECONDS, "power2.out"),
      destination: () => {
        const { home } = this;
        return new Vector3(0, home ? heightAtDepth(home, DEPTHS.curtain, heightAround(home, places.beam) - sizeAround(home, places.curtainHeight, "above") / 2) : 0, -DEPTHS.curtain);
      },
    };
  }

  layout(home: HomeView): void {
    this.home = home;
    const { floor, vanishing, boardWidth, beam } = this.places;
    const width = home.width * OVERSCAN;
    const floorStart = heightAround(home, floor);
    const floorHeight = home.height * 0.8;
    const scale = scaleAtDepth(home, DEPTHS.floor);
    this.floor.scale.set(width * scale, floorHeight * scale, 1);
    this.floor.position.y = heightAtDepth(home, DEPTHS.floor, floorStart - floorHeight / 2);
    const { uSize, uVanishing, uBoard } = this.floor.material.uniforms;
    uSize!.value = [width, floorHeight];
    uVanishing!.value = sizeAround(home, vanishing, "below");
    uBoard!.value = sizeAround(home, boardWidth, "below");
    const railWidth = sizeAround(home, this.places.railWidth, "below");
    this.rail.repeat(width, railWidth);
    this.rail.place(home, 0, floorStart - railWidth * RAIL_FOOT, width, railWidth);
    this.roof.repeat(width, ROOF_WIDTH);
    this.roof.place(home, 0, heightAround(home, beam), width, ROOF_WIDTH);
    this.placeCurtain();
  }

  update({ time }: SceneMoment): void {
    this.cloth.time = time;
    this.placeCurtain();
  }

  private placeCurtain(): void {
    const { home, cloth } = this;
    if (!home) return;
    const { presence, isVisible } = this.curtain.entrance;
    const height = sizeAround(home, this.places.curtainHeight, "above");
    const width = home.width * OVERSCAN;
    const pictureWidth = height * cloth.aspect;
    cloth.mesh.visible = isVisible;
    cloth.repeat(width, pictureWidth, 0, true);
    // It comes down from behind the beam.
    cloth.place(home, 0, heightAround(home, this.places.beam) - height * presence, width, pictureWidth);
  }
}
