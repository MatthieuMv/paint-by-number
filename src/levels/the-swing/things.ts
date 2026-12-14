import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type IUniform, type Object3D, type Texture } from "three";
import { aspectOf } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import type { ElementName } from "./elements";
import { GardenLayer, LAYERS, SWAY, type Garden } from "./garden";
import type { ThingName } from "./gardenPlaces";

/** Empty border of every cut-out, as a share of its width. Same value as in the pipeline. */
const MARGIN = 0.05;
const UNCOVER_SECONDS = 1.7;
const SHADOW = 0.6;

interface ThingLook {
  texture: string;
  isMirrored?: boolean;
  /** Stands in the park from the start, behind the leaves. Others hang in front of them and are uncovered. */
  isStatue?: boolean;
  /** Tucked behind the upper edge of the canvas: it does not swing with the garden. */
  isTucked?: boolean;
  /** Lies on the leaves behind it. Others stand against the sky, or against the canvas. */
  hasShadow?: boolean;
  light?: number;
  /** Angle at rest, in radians, and how far it dangles. */
  angle?: number;
  dangle?: number;
}

export const THINGS: Record<ThingName, ThingLook> = {
  cupid: { texture: "cupid.webp", isStatue: true, light: 0.9 },
  venus: { texture: "venus.webp", isStatue: true, light: 1, isMirrored: true },
  lover: { texture: "lover.webp", isStatue: true, light: 0.92, isMirrored: true },
  urn: { texture: "urn.webp", light: 0.86 },
  "pink-roses": { texture: "pink-roses.webp", hasShadow: true, isMirrored: true, light: 1.1 },
  "white-roses": { texture: "white-roses.webp", hasShadow: true, light: 0.95 },
  "golden-twig": { texture: "golden-twig.webp", light: 1, angle: 0.25, dangle: 0.03 },
  letter: { texture: "letter.webp", isTucked: true, light: 0.96, angle: 0.08 },
  spaniel: { texture: "spaniel.webp", isTucked: true, light: 0.92, isMirrored: true },
  "red-flowers": { texture: "red-flowers.webp", hasShadow: true, light: 1 },
  slipper: { texture: "slipper.webp", isMirrored: true, light: 0.96, angle: -0.35, dangle: 0.05 },
};

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform float uReach;
  uniform vec4 uPlace;
  uniform float uAngle;
  ${SWAY}
  void main() {
    vPicture = uv;
    // Things hang from their top.
    vec2 point = position.xy * uPlace.zw - vec2(0.0, uPlace.w);
    point = vec2(point.x * cos(uAngle) - point.y * sin(uAngle), point.x * sin(uAngle) + point.y * cos(uAngle)) + vec2(0.0, uPlace.w);
    vPlace = uPlace.xy + point;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(swayed(vPlace, uReach), 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  uniform sampler2D uTurn;
  uniform float uPresence;
  uniform float uLight;
  uniform float uFinale;
  uniform float uShadow;
  uniform float uMirror;
  uniform vec4 uPlace;
  void main() {
    vec2 place = vec2(mix(vPicture.x, 1.0 - vPicture.x, uMirror), vPicture.y);
    vec4 picture = texture2D(uPicture, place);
    vec3 color = picture.rgb * uLight;
    float alpha = picture.a;
    #ifdef IN_LEAVES
      // Its shadow on the leaves behind it, until they are gone.
      vec2 away = vec2(mix(-0.10, 0.10, uMirror), 0.13) / uPlace.zw;
      float shadow = texture2D(uPicture, place + away, 2.0).a * uShadow * (1.0 - uFinale);
      float both = alpha + shadow * (1.0 - alpha);
      color *= alpha / max(both, 0.001);
      // The leaves in front of it turn aside, touch by touch, from its middle.
      float turn = texture2D(uTurn, vPlace * 0.085).r * 0.6 + length(vPicture - 0.5) * 0.5;
      alpha = both * smoothstep(turn - 0.06, turn + 0.02, uPresence * 1.1);
    #endif
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

/** A thing cut out of a painting by Fragonard, that stands in the park or hangs in the leaves. */
class Thing implements SceneElement {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly entrance = new Entrance(UNCOVER_SECONDS, "power1.inOut");
  private readonly presence: IUniform<number> = { value: 1 };

  constructor(
    private readonly name: ThingName,
    picture: Texture,
    turn: Texture,
    private readonly garden: Garden,
  ) {
    const { isStatue = false, isTucked = false, isMirrored = false, hasShadow = false, light = 1 } = THINGS[name];
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines: isStatue ? {} : { IN_LEAVES: true },
      uniforms: {
        ...garden.shared,
        uPicture: { value: picture },
        uTurn: { value: turn },
        uPresence: this.presence,
        uLight: { value: light },
        uShadow: { value: hasShadow ? SHADOW : 0 },
        uMirror: { value: isMirrored ? 1 : 0 },
        uPlace: { value: [0, 0, 1, 1] },
        uAngle: { value: 0 },
        uReach: { value: isTucked ? 0 : LAYERS[isStatue ? "statues" : "finds"].reach },
      },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), material);
  }

  destination(): Vector3 {
    const [x, y, , height] = this.mesh.material.uniforms.uPlace!.value as number[];
    return new Vector3(x, y! + height! / 2, 0);
  }

  layout(): void {
    const spot = this.garden.spotOf(this.name);
    // What is tucked behind the canvas keeps its height: the canvas is as large in every plan.
    const { x, y, width } = THINGS[this.name].isTucked ? { ...spot, y: this.garden.fit!.plan.things[this.name].y } : spot;
    const full = width * (1 + 2 * MARGIN);
    this.mesh.material.uniforms.uPlace!.value = [x, y, full, full / aspectOf(this.mesh.material.uniforms.uPicture!.value as Texture)];
  }

  update(time: number): void {
    const { isStatue = false, angle = 0, dangle = 0 } = THINGS[this.name];
    if (isStatue) return;
    this.presence.value = this.entrance.presence;
    this.mesh.visible = this.entrance.isVisible;
    this.mesh.material.uniforms.uAngle!.value = angle + dangle * Math.sin(time * 1.1 + this.mesh.id);
  }
}

const FOUND: Partial<Record<ThingName, ElementName>> = {
  urn: "urn",
  "pink-roses": "pinkRoses",
  "white-roses": "whiteRoses",
  "golden-twig": "goldenTwig",
  letter: "letter",
  spaniel: "spaniel",
  "red-flowers": "redFlowers",
  slipper: "slipper",
};

/** The statues behind the leaves, and what the leaves themselves had kept. */
export class Things implements SceneModule {
  readonly objects: Object3D[];
  readonly elements = {} as Record<"urn" | "pinkRoses" | "whiteRoses" | "goldenTwig" | "letter" | "spaniel" | "redFlowers" | "slipper", SceneElement>;
  private readonly layers = [new GardenLayer("statues"), new GardenLayer("finds")] as const;
  private readonly things: Thing[];

  constructor(pictures: Record<ThingName, Texture>, turn: Texture, garden: Garden) {
    this.things = (Object.keys(THINGS) as ThingName[]).map((name) => {
      const thing = new Thing(name, pictures[name], turn, garden);
      this.layers[THINGS[name].isStatue ? 0 : 1].hold(thing.mesh);
      const element = FOUND[name] as keyof typeof this.elements | undefined;
      if (element) this.elements[element] = thing;
      return thing;
    });
    this.objects = [...this.layers];
  }

  layout(home: HomeView): void {
    for (const layer of this.layers) layer.fit(home);
    for (const thing of this.things) thing.layout();
  }

  update({ time }: { time: number }): void {
    for (const thing of this.things) thing.update(time);
  }
}
