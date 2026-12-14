import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, Vector4, type IUniform, type Texture } from "three";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import { aspectOf } from "../../scene/cutout";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { SceneElement } from "../../scene/sceneModule";
import { BREATH_SHADER, type Breath } from "./breath";
import type { Spot } from "./landPlaces";

/** Enough to bend softly, few enough to cost nothing. */
const GRID = { across: 18, up: 12 };
/** One long breath in, then back to rest. */
const ARRIVAL_SECONDS = 4.2;
/** Seconds that the breath takes to travel one painting unit away from the canvas. */
const TRAVEL = 0.25;

/** Thickness of the morning light on a crest, in painting units. */
const CREST_REACH = 0.11;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  varying float vAir;
  varying float vLungs;
  // Left, foot, width and height of the picture, as they look from the framed view.
  uniform vec4 uBox;
  uniform vec4 uBody;
  uniform float uPresence;
  uniform float uReach;
  uniform float uDelay;
  uniform float uLean;
  // The hill it lies on.
  uniform vec4 uHostBody;
  uniform float uHostPresence;
  uniform float uHostReach;
  uniform float uHostDelay;
  // Middle of the view, enlargement and distance that give a far thing the look wanted at the canvas.
  uniform vec3 uView;
  ${BREATH_SHADER}
  void main() {
    vPicture = uv;
    vAir = airAt(uDelay);
    vLungs = lungsOf(uPresence);
    vec2 place = uBox.xy + uv * uBox.zw;
    float above = max(place.y - uBody.y, 0.0);
    place = breathe(place, uBody, vLungs, uReach, vAir);
    // Grass and trees bend with each breath of the ground.
    place.x += uLean * above * above * (vAir - 0.4);
    if (uHostReach > 0.0) {
      vec2 ground = uBody.xy;
      place += breathe(ground, uHostBody, lungsOf(uHostPresence), uHostReach, airAt(uHostDelay)) - ground;
    }
    vPlace = place;
    vec3 inScene = vec3(place.x * uView.y, uView.x + (place.y - uView.x) * uView.y, -uView.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(inScene, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  varying float vAir;
  varying float vLungs;
  uniform sampler2D uPicture;
  uniform sampler2D uNoise;
  uniform float uPresence;
  uniform float uMorning;
  uniform float uCalm;
  uniform float uAwake;
  uniform float uCrest;
  void main() {
    vec4 picture = texture2D(uPicture, vPicture);
    float alpha = picture.a * smoothstep(0.0, 0.12, uPresence);
    if (alpha < 0.004) discard;
    vec3 color = picture.rgb;
    #ifdef CREST
      // The morning: strokes of cream inside the form, just under its dark line, which stays dark.
      if (uMorning > 0.0) {
        #define SHAPE(steps) texture2D(uPicture, vPicture + vec2(0.0, uCrest * steps)).a
        float under = (SHAPE(1.0) + SHAPE(1.6)) * 0.5 * (1.0 - (SHAPE(2.0) + SHAPE(2.6) + SHAPE(3.2) + SHAPE(3.8) + SHAPE(4.4)) / 5.0);
        // Broad patches: the light comes and goes along the back, and the paint under it keeps its hairs.
        float share = smoothstep(0.34, 0.7, texture2D(uNoise, vPlace * 0.014).r);
        color += vec3(0.62, 0.47, 0.24) * (0.35 + color) * under * uMorning * share;
      }
    #endif
    #ifdef SHADED
      // The canvas leans on the body: a soft night-blue shadow, longer below.
      vec2 past = max(abs(vPlace - vec2(0.06, -0.16)) - vec2(4.95, 2.8), 0.0);
      color = mix(color, color * vec3(0.3, 0.3, 0.48), 0.85 * exp(-2.6 * length(past)));
    #endif
    // The form carries its own light: dark while it is empty, brighter when its lungs are full.
    float gray = dot(color, vec3(0.3, 0.55, 0.15));
    color = mix(vec3(gray), color, mix(uCalm, 1.0, uAwake)) * mix(0.9, 1.0, uAwake) * mix(0.5, 1.0, min(vLungs, 1.0)) * (0.97 + 0.09 * vAir);
    gl_FragColor = vec4(color, alpha);
  }
`;

export interface LandPieceOptions {
  /** Distance behind the canvas. */
  depth: number;
  /** Order in which flat things are drawn, from far to near. Always negative: the canvas is drawn last. */
  order: number;
  /** How far a breath lifts it, as a share of its height. */
  reach: number;
  /** Empty border and hidden foot of the picture, as shares of its width: the spot of a thing speaks of the thing itself. */
  margin: number;
  foot?: number;
  lean?: number;
  /** Share of the colors that is kept: the scene stays calmer than the canvas. */
  calm?: number;
  hasCrest?: boolean;
  seconds?: number;
  host?: LandPiece;
  /** Lies behind the canvas, and takes its shadow. */
  isShaded?: boolean;
}

/** A rectangle: left, bottom, width, height. */
export type Box = readonly [number, number, number, number];

const STILL_GROUND = (): LandPiece["ground"] => ({
  uHostBody: { value: new Vector4(0, 0, 1, 1) },
  uHostPresence: { value: 1 },
  uHostReach: { value: 0 },
  uHostDelay: { value: 0 },
});

/** A hill or a sleeper. It swells out of the ground in one breath, then follows the breath of the land. */
export class LandPiece implements SceneElement {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly entrance: Entrance;
  private readonly aspect: number;
  /** What something lying on it needs, to rise and sink with it. */
  readonly ground: Record<"uHostBody" | "uHostPresence" | "uHostReach" | "uHostDelay", IUniform>;
  private readonly presence: IUniform<number> = { value: 0 };
  private readonly body: IUniform<Vector4> = { value: new Vector4(0, 0, 1, 1) };
  private readonly delay: IUniform<number> = { value: 0 };
  private readonly reach: IUniform<number>;
  private readonly box: IUniform<Vector4> = { value: new Vector4() };
  private readonly view: IUniform<Vector3> = { value: new Vector3() };
  private readonly crest: IUniform<number> = { value: 0 };
  private readonly middle = new Vector3();

  constructor(
    picture: Texture,
    noise: Texture,
    breath: Breath,
    private readonly options: LandPieceOptions,
  ) {
    const { order, reach, lean = 0, calm = 0.76, hasCrest = false, host, isShaded = false, seconds = ARRIVAL_SECONDS } = options;
    this.entrance = new Entrance(seconds, "none");
    this.aspect = aspectOf(picture);
    this.reach = { value: reach };
    this.ground = { uHostBody: this.body, uHostPresence: this.presence, uHostReach: this.reach, uHostDelay: this.delay };
    const geometry = new PlaneGeometry(1, 1, GRID.across, GRID.up);
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines: { ...(hasCrest && { CREST: true }), ...(isShaded && { SHADED: true }) },
      uniforms: {
        ...breath.uniforms,
        uPicture: { value: picture },
        uNoise: { value: noise },
        uBox: this.box,
        uBody: this.body,
        uPresence: this.presence,
        uReach: this.reach,
        uDelay: this.delay,
        uLean: { value: lean },
        uCalm: { value: calm },
        uCrest: this.crest,
        uView: this.view,
        ...(host?.ground ?? STILL_GROUND()),
      },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }

  /** Reads its entrance: called once per frame. */
  update(): void {
    this.presence.value = this.entrance.presence;
    this.mesh.visible = this.entrance.isVisible;
  }

  destination(): Vector3 {
    return this.middle;
  }

  place(home: HomeView, { x, y, width }: Spot): void {
    const { margin, foot = margin } = this.options;
    const full = width / (1 - 2 * margin);
    const height = full / this.aspect;
    const bottom = y - foot * full;
    const visibleHeight = height - (foot + margin) * full;
    this.placeBox(home, [x - full / 2, bottom, full, height], [x, y, width / 2, visibleHeight]);
  }

  /** The picture and the body inside it: middle of the chest, ground line, half width, height. */
  placeBox(home: HomeView, box: Box, body: Box): void {
    const { depth } = this.options;
    const scale = scaleAtDepth(home, depth);
    const [x, y, , height] = body;
    this.box.value.set(...box);
    this.body.value.set(...body);
    this.view.value.set(home.centerY, scale, depth);
    this.delay.value = Math.hypot(x, y) * TRAVEL;
    this.crest.value = CREST_REACH / box[3];
    this.middle.set(x * scale, heightAtDepth(home, depth, y + height * 0.6), -depth);
  }
}
