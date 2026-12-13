import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, MirroredRepeatWrapping, PlaneGeometry, Points, ShaderMaterial, type Texture } from "three";
import { LANTERN, type LayerSettings } from "../config/sceneConfig";
import { createRandom } from "../painting/noiseTexture";
import type { HomeView } from "./cameraRig";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "./placement";

const WINDOW_SEED = 88;
/** Ground painted below the texture, as a share of its height, so camera moves never uncover the sky under it. */
const GROUND_EXTENSION = 0.85;
const SIDE_EXTENSION = 2;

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
    float stem = max(vCoordinate.y - (1.0 - uGroundLine) + 0.25, 0.0);
    float gust = sin(uTime * uSwayFrequency + vCoordinate.x * 9.0) + 0.5 * sin(uTime * uSwayFrequency * 2.3 + vCoordinate.x * 31.0);
    float below = max(-vCoordinate.y, 0.0);
    // Mirroring the texture continues the strokes into the ground.
    vec4 stroke = texture2D(uStrokes, vec2(vCoordinate.x - gust * uSway * stem, abs(vCoordinate.y)));
    stroke.a = below > 0.0 ? 1.0 : stroke.a;
    vec3 color = stroke.rgb * uTint * mix(0.82, 1.12, uAwake) * (1.0 - 0.6 * min(below * 2.5, 1.0));
    float lanternLight = exp(-pow(distance(vWorld, uLantern) / max(uLanternReach, 0.001), 2.0)) * step(0.001, uLanternReach);
    color += stroke.rgb * vec3(1.9, 1.25, 0.5) * lanternLight * uFlicker;
    gl_FragColor = vec4(color, stroke.a * uOpacity);
  }
`;

const WINDOW_VERTEX_SHADER = /* glsl */ `
  attribute float windowSeed;
  uniform float uTime;
  uniform float uAwake;
  uniform float uPixelSize;
  varying float vLight;
  void main() {
    // Windows light up one after the other as the painting advances.
    vLight = smoothstep(windowSeed * 0.85, windowSeed * 0.85 + 0.08, uAwake + 0.06);
    vLight *= 0.85 + 0.15 * sin(uTime * (2.0 + windowSeed * 3.0) + windowSeed * 60.0);
    gl_PointSize = uPixelSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WINDOW_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying float vLight;
  void main() {
    float radius = length(gl_PointCoord * 2.0 - 1.0);
    float glow = pow(max(1.0 - radius, 0.0), 2.2);
    gl_FragColor = vec4(vec3(1.0, 0.7, 0.26) * glow * vLight * 0.85, 1.0);
  }
`;

class LandscapeLayer {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(
    readonly settings: LayerSettings,
    texture: Texture,
  ) {
    const material = new ShaderMaterial({
      vertexShader: LAYER_VERTEX_SHADER,
      fragmentShader: LAYER_FRAGMENT_SHADER,
      uniforms: {
        uStrokes: { value: texture },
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
    if (settings.hasGround) {
      const positions = geometry.getAttribute("position");
      // Mirrored copies on both sides fill very wide screens.
      texture.wrapS = MirroredRepeatWrapping;
      for (let corner = 0; corner < positions.count; corner++) positions.setX(corner, positions.getX(corner) * SIDE_EXTENSION);
      // The two last corners of a plane are the bottom ones.
      positions.setY(2, -0.5 - GROUND_EXTENSION);
      positions.setY(3, -0.5 - GROUND_EXTENSION);
    }
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -settings.depth;
  }

  layout(home: HomeView): void {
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
}

/** The painted world behind and in front of the easel. */
export class Landscape {
  readonly meshes: (Mesh | Points)[];
  private readonly layers: LandscapeLayer[];
  private readonly windows: Points<BufferGeometry, ShaderMaterial>;

  constructor(settings: LayerSettings[], textures: Texture[], windowPlaces: [number, number][], villageLayer: number) {
    this.layers = settings.map((layer, index) => new LandscapeLayer(layer, textures[index]!));
    this.windows = this.createWindows(windowPlaces);
    this.layers[villageLayer]!.mesh.add(this.windows);
    this.meshes = this.layers.map((layer) => layer.mesh);
  }

  private createWindows(places: [number, number][]): Points<BufferGeometry, ShaderMaterial> {
    const random = createRandom(WINDOW_SEED);
    const geometry = new BufferGeometry();
    // The points live inside the village plane, which spans from -0.5 to 0.5.
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(places.flatMap(([x, y]) => [x - 0.5, 0.5 - y, 0.001])), 3));
    geometry.setAttribute("windowSeed", new BufferAttribute(new Float32Array(places.map(() => random())), 1));
    const material = new ShaderMaterial({
      vertexShader: WINDOW_VERTEX_SHADER,
      fragmentShader: WINDOW_FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 }, uAwake: { value: 0 }, uPixelSize: { value: 30 } },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    return new Points(geometry, material);
  }

  layout(home: HomeView, lanternX: number, lanternY: number): void {
    for (const layer of this.layers) {
      layer.layout(home);
      const isNearEasel = Math.abs(layer.settings.depth) < 5;
      layer.mesh.material.uniforms.uLantern!.value = [lanternX, lanternY];
      layer.mesh.material.uniforms.uLanternReach!.value = isNearEasel ? LANTERN.glowSize * 0.33 : 0;
    }
  }

  update(time: number, awake: number, zoom: number, flicker: number, pixelsPerUnit: number): void {
    const nearOpacity = 1 - Math.min(Math.max((zoom - 1.05) / 0.45, 0), 1);
    for (const layer of this.layers) {
      const { uTime, uAwake, uOpacity, uFlicker } = layer.mesh.material.uniforms;
      uTime!.value = time;
      uAwake!.value = awake;
      uFlicker!.value = flicker;
      // Grass in front of the lens would cover the canvas.
      if (layer.settings.hidesWhenZoomed) {
        uOpacity!.value = nearOpacity;
        layer.mesh.visible = nearOpacity > 0;
      }
    }
    const { uTime, uAwake, uPixelSize } = this.windows.material.uniforms;
    uTime!.value = time;
    uAwake!.value = awake;
    uPixelSize!.value = Math.min(pixelsPerUnit * 0.75, 160);
  }
}
