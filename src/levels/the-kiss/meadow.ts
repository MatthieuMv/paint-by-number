import { Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, type IUniform, type Object3D, type Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import { FlatLayer } from "./flatLayer";
import { PLACE_VERTEX } from "./goldLight";
import { layoutFor, placerFor } from "./scenePlacer";

/** The trees stand between the two sheets. Painting units covered by one copy of the picture of the meadow. */
const PICTURE = { width: 14.2, height: 4.99, top: -4.2 };
/** Share of the picture that is also in the next copy below it. */
const OVERLAP = 0.16;
const DEPTHS = { behind: 0.66, front: 0.35 };
/** The front sheet goes down before the bells and before the daisies: their places from left to right, and how far. */
const DIPS = { landscape: [-6.9, 6.5], portrait: [-1.75, 1.9] } as const;
const DIP_DEPTH = 0.75;
/** Ground line at the left edge, in the middle and at the cliff, then the place of the cliff. The front strip hides the feet of the trees. */
const GROUND = {
  landscape: { behind: [-4.75, -5.35, -5.6], front: [-6.9, -7.05, -6.85], cliff: 11.2 },
  portrait: { behind: [-4.9, -5.75, -5.95], front: [-7.45, -7.75, -7.35], cliff: 4.75 },
} as const;
const OVERSIZE = 1.9;
const HEIGHT = 9;
const TOP = -4;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform sampler2D uMeadow;
  uniform sampler2D uGrass;
  uniform sampler2D uFlowers;
  uniform vec3 uGround;
  uniform float uCliff;
  uniform float uEdge;
  uniform float uPresence;
  uniform vec3 uBloom;
  uniform vec2 uDips;

  float dice(vec2 cell) {
    vec3 mixed = fract(vec3(cell.xyx) * 0.1031);
    mixed += dot(mixed, mixed.yzx + 33.33);
    return fract((mixed.x + mixed.y) * mixed.z);
  }

  /** How far this place is inside a row of upright dabs of the brush, whose tops follow the line. */
  float dabs(vec2 place, float line, float width, float uneven, float seed) {
    float column = floor(place.x / width);
    float across = abs(fract(place.x / width) - 0.5) * 2.0;
    float top = line + (dice(vec2(column, seed)) - 0.5) * uneven - across * across * across * width * 0.9;
    return top - place.y;
  }

  /** Here and there a blade stands much higher than the others and leans a little, so the line of the grass is never a hedge. */
  float blades(vec2 place, float line) {
    float column = floor(place.x / 0.62);
    float height = 0.45 + 0.75 * dice(vec2(column, 21.0));
    float up = clamp((place.y - line) / height, 0.0, 1.0);
    float foot = (column + 0.3 + 0.4 * dice(vec2(column, 22.0))) * 0.62;
    float bend = (dice(vec2(column, 23.0)) - 0.5) * 0.4 * up * up;
    float across = 0.045 * (1.0 - up * up) - abs(place.x - foot - bend);
    return min(across, line + height - place.y) - step(0.62, dice(vec2(column, 24.0)));
  }

  void main() {
    float toCliff = uCliff - vPlace.x;
    float leftward = clamp(-vPlace.x / uEdge, 0.0, 1.0);
    float line = mix(uGround.y, vPlace.x < 0.0 ? uGround.x : uGround.z, vPlace.x < 0.0 ? leftward * leftward * 0.4 + leftward * 0.6 : smoothstep(0.0, uCliff, vPlace.x));
    line += WAVES * (0.13 * sin(vPlace.x * 0.75 + PICTURE_SHIFT * 9.0) + 0.06 * sin(vPlace.x * 1.9 + PICTURE_SHIFT * 5.0));
    vec2 toDips = (vPlace.x - uDips) / vec2(1.5);
    line -= DIP * dot(exp(-toDips * toDips), vec2(1.0));
    float inside = max(dabs(vPlace, line, 0.10, 0.34, 1.0), dabs(vPlace + vec2(0.04, 0.0), line - 0.05, 0.075, 0.42, 2.0));
    inside = max(inside, blades(vPlace, line));
    // At the cliff the dabs hang over the edge, and then there is nothing.
    float row = floor((vPlace.y + 0.13 * dice(vec2(floor(vPlace.x / 0.11), 5.0))) / 0.2);
    inside = min(inside, toCliff + 0.16 * sin(vPlace.y * 1.7) + (dice(vec2(row, 3.0)) - 0.5) * 0.26);
    float soft = fwidth(vPlace.y) * 0.8 + 0.006;
    float shape = smoothstep(0.0, soft * 2.0, inside);

    // It is painted dab after dab, from both trees toward the canvas.
    vec2 dab = floor(vPlace / vec2(0.13, 0.3) + vec2(0.0, dice(vec2(floor(vPlace.x / 0.13), 9.0))));
    float when = 0.55 * (1.0 - min(abs(vPlace.x) / uEdge, 1.0)) + 0.35 * dice(dab);
    shape *= smoothstep(when, when + 0.1, uPresence);
    if (shape < 0.004) discard;

    // Copies of the picture overlap from top to bottom, and the cut between two of them wanders from dab to dab.
    vec2 uv = vec2(vPlace.x / PICTURE_WIDTH + PICTURE_SHIFT, (vPlace.y - PICTURE_TOP) / PICTURE_HEIGHT + 1.0);
    vec2 across = dFdx(uv);
    vec2 along = dFdy(uv);
    float wander = 0.5 + 0.22 * sin(vPlace.x * 1.3) + 0.13 * sin(vPlace.x * 3.7) + 0.3 * (dice(vec2(floor(vPlace.x / 0.1), 13.0)) - 0.5);
    float copy = max(floor((1.0 - uv.y - OVERLAP * wander) / (1.0 - OVERLAP)), 0.0);
    uv += copy * vec2(0.43, 1.0 - OVERLAP);
    vec3 order = textureGrad(uFlowers, uv, across, along).rgb;
    vec3 opened = smoothstep(order - 0.14, order, uBloom) * smoothstep(0.07, 0.17, order);
    float bloom = max(opened.r, max(opened.g, opened.b));
    vec3 color = mix(textureGrad(uGrass, uv, across, along).rgb, textureGrad(uMeadow, uv, across, along).rgb, bloom);

    // Evening on the meadow: the canvas keeps the brightest greens. Deeper in the grass it is darker.
    float deep = clamp((line - vPlace.y) / DARKENS, 0.0, 1.0);
    vec3 dusk = mix(vec3(0.70, 0.68, 0.58), vec3(0.30, 0.28, 0.26), deep);
    color *= mix(dusk * 0.84, dusk * 1.1, bloom);
    // A dark line of soil along the cliff, and the edge of the grass against the void.
    color *= mix(0.45, 1.0, smoothstep(0.0, 0.12, inside));
    gl_FragColor = vec4(color, shape);
  }
`;

type Sheet = keyof typeof DEPTHS;
type Flowers = "blueFlowers" | "yellowFlowers" | "violetFlowers";

/** The meadow of the painting, sewn from its own paint. It stops at a cliff on the right, like in the painting. */
export class Meadow implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<"meadow" | Flowers, SceneElement>;
  private readonly sheets: Record<Sheet, { layer: FlatLayer; mesh: Mesh<PlaneGeometry, ShaderMaterial>; ground: IUniform<readonly number[]> }>;
  private readonly shared = { uPresence: { value: 0 }, uBloom: { value: [0, 0, 0] }, uCliff: { value: 1 }, uEdge: { value: 1 }, uDips: { value: [0, 0] } };
  private middle = new Vector3();

  constructor(pictures: { meadow: Texture; grass: Texture; flowers: Texture }) {
    for (const picture of Object.values(pictures)) picture.wrapS = picture.wrapT = RepeatWrapping;
    const createSheet = (name: Sheet): Meadow["sheets"][Sheet] => {
      const ground = { value: [0, 0, 0] as readonly number[] };
      const material = new ShaderMaterial({
        vertexShader: PLACE_VERTEX.replace("position.xy", "(modelMatrix * vec4(position, 1.0)).xy"),
        fragmentShader: FRAGMENT_SHADER,
        defines: {
          PICTURE_WIDTH: PICTURE.width.toFixed(2),
          PICTURE_HEIGHT: PICTURE.height.toFixed(2),
          PICTURE_TOP: PICTURE.top.toFixed(2),
          PICTURE_SHIFT: name === "front" ? "0.37" : "0.0",
          // Only the front sheet has a deep wave. The one behind stays clear down to its foot, or the two would look like hedges.
          WAVES: name === "front" ? "1.9" : "1.0",
          DIP: name === "front" ? DIP_DEPTH.toFixed(2) : "0.0",
          DARKENS: name === "front" ? "3.2" : "7.0",
          OVERLAP: OVERLAP.toFixed(2),
        },
        uniforms: { ...this.shared, uGround: ground, uMeadow: { value: pictures.meadow }, uGrass: { value: pictures.grass }, uFlowers: { value: pictures.flowers } },
        transparent: true,
        depthWrite: false,
      });
      const layer = new FlatLayer(DEPTHS[name]);
      const mesh = new Mesh(new PlaneGeometry(1, 1), material);
      layer.add(mesh);
      return { layer, mesh, ground };
    };
    this.sheets = { behind: createSheet("behind"), front: createSheet("front") };
    this.objects = Object.values(this.sheets).map(({ layer }) => layer.group);
    const flower = (seconds: number): SceneElement => ({ entrance: new Entrance(seconds, "none"), destination: () => this.middle.clone() });
    this.elements = { meadow: flower(4.5), blueFlowers: flower(4), yellowFlowers: flower(4), violetFlowers: flower(4) };
  }

  layout(home: HomeView): void {
    const ground = GROUND[layoutFor(home)];
    this.shared.uCliff.value = placerFor(home).point(ground.cliff, 0).x;
    this.shared.uEdge.value = home.width / 2;
    this.shared.uDips.value = DIPS[layoutFor(home)].map((x) => placerFor(home).point(x, 0).x);
    for (const name of Object.keys(this.sheets) as Sheet[]) {
      const { layer, mesh, ground: uniform } = this.sheets[name];
      layer.layout(home);
      uniform.value = ground[name];
      const width = home.width * OVERSIZE;
      const top = Math.max(...ground[name]) + 0.5;
      mesh.scale.set(width, HEIGHT, 1);
      mesh.position.y = top - HEIGHT / 2;
    }
    this.middle = new Vector3(0, TOP - 2, -DEPTHS.front);
  }

  update(): void {
    const { meadow, blueFlowers, yellowFlowers, violetFlowers } = this.elements;
    this.shared.uPresence.value = meadow.entrance.presence;
    this.shared.uBloom.value = [blueFlowers, yellowFlowers, violetFlowers].map(({ entrance }) => entrance.presence * 1.14);
    for (const { mesh } of Object.values(this.sheets)) mesh.visible = meadow.entrance.isVisible;
  }
}
