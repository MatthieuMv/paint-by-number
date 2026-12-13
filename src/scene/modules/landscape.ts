import { Mesh, MirroredRepeatWrapping, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import type { LayerSettings } from "../../config/sceneConfig";
import type { HomeView } from "../cameraRig";
import { Entrance } from "../entrance";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "../placement";
import type { SceneElement, SceneModule, SceneMoment } from "../sceneModule";

/** Ground painted below the texture, as a share of its height, so camera moves never uncover the sky under it. */
const GROUND_EXTENSION = 0.85;
/** The meadow hides the rest of everything behind it: no need to draw more. */
const FAR_GROUND_EXTENSION = 0.25;
const MEADOW_DEPTH = 5;
const SIDE_EXTENSION = 2;
const PAINTING_SECONDS = 3;
/** On a wide screen, the middle of a full width layer is hidden: the reward flies to its right side. */
const VISIBLE_SIDE = 7.2;

const LAYER_VERTEX_SHADER = /* glsl */ `
  varying vec2 vCoordinate;
  varying vec2 vWorld;
  void main() {
    // Below the texture the coordinate turns negative: that part is plain dark ground.
    vCoordinate = position.xy + 0.5;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const LAYER_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vCoordinate;
  varying vec2 vWorld;
  uniform sampler2D uStrokes;
  uniform sampler2D uNoise;
  uniform float uPresence;
  uniform vec3 uTint;
  uniform float uTime;
  uniform float uSway;
  uniform float uSwayFrequency;
  uniform float uGroundLine;
  uniform float uOpacity;
  uniform float uAwake;
  uniform vec2 uLantern;
  uniform float uLanternReach;
  uniform float uFlicker;

  void main() {
    // Stems are fixed at the ground and bend more towards their tips.
    float bend = 0.0;
    #ifdef SWAYS
      float stem = max(vCoordinate.y - (1.0 - uGroundLine) + 0.25, 0.0);
      float gust = sin(uTime * uSwayFrequency + vCoordinate.x * 9.0) + 0.5 * sin(uTime * uSwayFrequency * 2.3 + vCoordinate.x * 31.0);
      bend = gust * uSway * stem;
    #endif
    float below = max(-vCoordinate.y, 0.0);
    // Mirroring the texture continues the strokes into the ground.
    vec4 stroke = texture2D(uStrokes, vec2(vCoordinate.x - bend, abs(vCoordinate.y)));
    stroke.a = below > 0.0 ? 1.0 : stroke.a;
    vec3 color = stroke.rgb * uTint * mix(0.82, 1.12, uAwake) * (1.0 - 0.6 * min(below * 2.5, 1.0));
    #ifdef NEAR_FLAME
      vec2 fromLantern = (vWorld - uLantern) / uLanternReach;
      color += stroke.rgb * vec3(1.9, 1.25, 0.5) * exp(-dot(fromLantern, fromLantern)) * uFlicker;
    #endif
    // It is painted in front of the player, patch after patch, from left to right.
    float painted = 1.0;
    if (uPresence < 1.0) {
      float patches = texture2D(uNoise, vWorld * vec2(0.011, 0.034)).r * 0.75 + texture2D(uNoise, vWorld * vec2(0.05, 0.16)).r * 0.25;
      float turn = patches * 0.7 + clamp(vCoordinate.x, 0.0, 1.0) * 0.3;
      painted = 1.0 - smoothstep(uPresence - 0.04, uPresence, turn);
    }
    gl_FragColor = vec4(color, stroke.a * uOpacity * painted);
  }
`;

class LandscapeLayer {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly entrance = new Entrance(PAINTING_SECONDS, "none");
  private home: HomeView | null = null;

  constructor(
    readonly settings: LayerSettings,
    texture: Texture,
    noise: Texture,
    readonly isNearFlame: boolean,
  ) {
    const material = new ShaderMaterial({
      vertexShader: LAYER_VERTEX_SHADER,
      fragmentShader: LAYER_FRAGMENT_SHADER,
      // Most layers cover the whole width of the screen: each one only pays for what it uses.
      defines: { ...(settings.sway > 0 && { SWAYS: true }), ...(isNearFlame && { NEAR_FLAME: true }) },
      uniforms: {
        uStrokes: { value: texture },
        uNoise: { value: noise },
        uPresence: { value: 0 },
        uTint: { value: settings.tint },
        uTime: { value: 0 },
        uSway: { value: settings.sway },
        uSwayFrequency: { value: settings.swayFrequency },
        uGroundLine: { value: settings.groundLine },
        uOpacity: { value: 1 },
        uAwake: { value: 0 },
        uLantern: { value: [0, 0] },
        uLanternReach: { value: 0 },
        uFlicker: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
    });
    const geometry = new PlaneGeometry(1, 1);
    const positions = geometry.getAttribute("position");
    if (settings.hasGround || settings.isEndless) {
      texture.wrapS = MirroredRepeatWrapping;
      for (let corner = 0; corner < positions.count; corner++) positions.setX(corner, positions.getX(corner) * SIDE_EXTENSION);
    }
    if (settings.hasGround) {
      // The two last corners of a plane are the bottom ones.
      const extension = settings.depth > MEADOW_DEPTH ? FAR_GROUND_EXTENSION : GROUND_EXTENSION;
      positions.setY(2, -0.5 - extension);
      positions.setY(3, -0.5 - extension);
    }
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -settings.depth;
  }

  layout(home: HomeView): void {
    this.home = home;
    const { portrait, landscape, depth, aspect, groundLine } = this.settings;
    const wide = landscapeShare(home);
    const scale = scaleAtDepth(home, depth);
    const width = mix(portrait.width, landscape.width, wide) * scale;
    const height = width / aspect;
    this.mesh.scale.set(width, height, 1);
    const groundY = heightAtDepth(home, depth, mix(portrait.y, landscape.y, wide));
    this.mesh.position.x = mix(portrait.x, landscape.x, wide) * scale;
    this.mesh.position.y = groundY + (groundLine - 0.5) * height;
  }

  destination(): Vector3 {
    const { portrait, landscape, depth, hasGround, isEndless } = this.settings;
    const { home } = this;
    if (!home) return new Vector3(0, 0, -depth);
    const { x, y } = this.mesh.position;
    if (!hasGround && !isEndless) return new Vector3(x, y, -depth);
    const wide = landscapeShare(home);
    return new Vector3(wide * VISIBLE_SIDE * scaleAtDepth(home, depth), heightAtDepth(home, depth, mix(portrait.y, landscape.y, wide)), -depth);
  }
}

/** A flame close to the canvas that also lights the layers around it. */
export interface Flame {
  readonly x: number;
  readonly y: number;
  readonly reach: number;
  /** Changes all the time: read it on every frame. */
  readonly strength: number;
}

/** Farther layers are out of reach of the flame. */
const FLAME_DEPTH = 5;

/** The painted world behind and in front of the canvas. */
export class Landscape<Name extends string> implements SceneModule {
  readonly objects: Mesh[];
  readonly elements: Record<Name, SceneElement & { mesh: Mesh }>;
  private readonly layers: LandscapeLayer[];

  constructor(
    settings: Record<Name, LayerSettings>,
    textures: Record<Name, Texture>,
    noise: Texture,
    private readonly flame: Flame | null = null,
  ) {
    const names = Object.keys(settings) as Name[];
    this.layers = names.map((name) => new LandscapeLayer(settings[name], textures[name], noise, flame !== null && Math.abs(settings[name].depth) < FLAME_DEPTH));
    this.elements = Object.fromEntries(names.map((name, index) => [name, this.layers[index]!])) as Record<Name, LandscapeLayer>;
    this.objects = this.layers.map((layer) => layer.mesh);
  }

  layout(home: HomeView): void {
    for (const layer of this.layers) {
      layer.layout(home);
      if (!this.flame || !layer.isNearFlame) continue;
      layer.mesh.material.uniforms.uLantern!.value = [this.flame.x, this.flame.y];
      layer.mesh.material.uniforms.uLanternReach!.value = this.flame.reach;
    }
  }

  update({ time, awake, zoom }: SceneMoment): void {
    const nearOpacity = 1 - Math.min(Math.max((zoom - 1.05) / 0.45, 0), 1);
    for (const layer of this.layers) {
      const { uTime, uAwake, uOpacity, uFlicker, uPresence } = layer.mesh.material.uniforms;
      uTime!.value = time;
      uAwake!.value = awake;
      uFlicker!.value = this.flame?.strength ?? 0;
      // Grass in front of the lens would cover the canvas.
      const opacity = layer.settings.hidesWhenZoomed ? nearOpacity : 1;
      uOpacity!.value = opacity;
      uPresence!.value = layer.entrance.presence;
      layer.mesh.visible = layer.entrance.isVisible && opacity > 0;
      const { spinPeriod } = layer.settings;
      if (spinPeriod) layer.mesh.rotation.z = (time / spinPeriod) * Math.PI * 2;
    }
  }
}
