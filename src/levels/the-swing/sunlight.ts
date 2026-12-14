import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { createRandom } from "../../painting/noiseTexture";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { GardenLayer, LAYERS, SWAY, SWING_SECONDS, type Garden } from "./garden";
import { settle } from "./gardenPlaces";

const SPECKS = 30;
const PETALS = 90;
const SEED = 1732;
/** Petals cross the view once for each of these, in seconds. */
const PETAL_SECONDS = 11;

const BEAM_VERTEX = /* glsl */ `
  varying vec2 vPicture;
  ${SWAY}
  void main() {
    vPicture = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(swayed(position.xy, ${LAYERS.light.reach.toFixed(2)}), 0.0, 1.0);
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uPresence;
  void main() {
    // Several rays side by side, as leaves let them through. They spread and grow faint on their way.
    float across = (vPicture.x - 0.5) * 2.0;
    float rays = texture2D(uNoise, vec2(vPicture.x * 0.05 + uTime * 0.0006, 0.3)).r * 0.7 + texture2D(uNoise, vec2(vPicture.x * 0.13 - uTime * 0.001, 0.7)).r * 0.3;
    float light = smoothstep(0.22, 0.8, rays) * (1.0 - across * across) * smoothstep(0.0, 0.5, vPicture.y) * smoothstep(1.0, 0.86, vPicture.y);
    // It comes down from the hole.
    light *= smoothstep(1.0 - vPicture.y, 1.0 - vPicture.y + 0.3, uPresence * 1.3);
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.52) * light * 0.38, 1.0);
  }
`;

const SPECK_VERTEX = /* glsl */ `
  attribute vec4 speck;
  uniform float uTime;
  uniform float uPresence;
  uniform float uPixels;
  uniform mat4 uBeam;
  varying float vLight;
  ${SWAY}
  void main() {
    vec2 drift = fract(speck.xy + vec2(0.011 + 0.01 * speck.z, -0.008 - 0.008 * speck.w) * uTime * 0.6);
    float shine = pow(0.5 + 0.5 * sin(uTime * (0.4 + speck.z) + speck.w * 40.0), 2.0);
    vec2 toEdge = smoothstep(0.0, 0.15, drift) * smoothstep(1.0, 0.85, drift);
    vLight = toEdge.x * toEdge.y * (0.2 + 0.8 * shine) * uPresence;
    vec2 place = (uBeam * vec4(drift - 0.5, 0.0, 1.0)).xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(swayed(place, ${LAYERS.light.reach.toFixed(2)}), 0.0, 1.0);
    gl_PointSize = uPixels * mix(0.07, 0.16, speck.z);
  }
`;

const SPECK_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying float vLight;
  void main() {
    float radius = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.92, 0.66) * smoothstep(1.0, 0.1, radius) * vLight * 0.9, 1.0);
  }
`;

const PETAL_VERTEX = /* glsl */ `
  attribute vec4 speck;
  uniform float uTime;
  uniform float uFinale;
  uniform float uPixels;
  uniform vec4 uView;
  varying float vTurn;
  varying float vTone;
  varying float vAlpha;
  void main() {
    // Thrown from the left, they follow the arc of the swing while they fall.
    float life = fract(speck.x + uTime / ${PETAL_SECONDS}.0);
    float arc = sin(uTime * 6.2832 / ${SWING_SECONDS}.0 + speck.z * 2.0);
    vec2 place = vec2(-0.6 + 1.25 * life + 0.05 * arc + (speck.w - 0.5) * 0.3, 0.62 - 1.3 * life * life + speck.y * 0.55 - 0.05 * arc * arc);
    place += 0.012 * vec2(sin(uTime * 2.0 + speck.w * 30.0), cos(uTime * 1.6 + speck.y * 30.0));
    vTurn = uTime * (0.8 + speck.w) + speck.z * 20.0;
    vTone = speck.z;
    vAlpha = smoothstep(0.15, 0.6, uFinale) * smoothstep(0.0, 0.06, life) * smoothstep(1.0, 0.9, life);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(uView.xy + place * uView.zw, 0.0, 1.0);
    gl_PointSize = uPixels * mix(0.2, 0.42, speck.w);
  }
`;

const PETAL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vTurn;
  varying float vTone;
  varying float vAlpha;
  void main() {
    vec2 point = (gl_PointCoord - 0.5) * 2.0;
    point = vec2(point.x * cos(vTurn) - point.y * sin(vTurn), point.x * sin(vTurn) + point.y * cos(vTurn));
    // A petal turns on itself: sometimes seen from its edge.
    point.y /= 0.35 + 0.6 * abs(sin(vTurn * 0.7));
    float shape = length(point * vec2(1.15, 1.0 + 0.35 * point.x));
    float alpha = smoothstep(0.82, 0.7, shape) * vAlpha;
    if (alpha < 0.01) discard;
    vec3 color = mix(vec3(0.91, 0.60, 0.55), vec3(0.98, 0.88, 0.82), vTone) * (0.82 + 0.25 * point.x);
    gl_FragColor = vec4(color, alpha);
  }
`;

function randomPoints(count: number): BufferGeometry {
  const random = createRandom(SEED);
  const geometry = new BufferGeometry();
  geometry.setAttribute("speck", new BufferAttribute(Float32Array.from({ length: count * 4 }, random), 4));
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  return geometry;
}

/** Sun through the widest hole, with the dust that shows it, and the petals of the end. All of it passes behind the canvas. */
export class Sunlight implements SceneModule, SceneElement {
  readonly objects: Object3D[];
  readonly entrance = new Entrance(3.5, "sine.inOut");
  private readonly layers = [new GardenLayer("light"), new GardenLayer("petals")] as const;
  private readonly beam: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly specks: Points<BufferGeometry, ShaderMaterial>;
  private readonly petals: Points<BufferGeometry, ShaderMaterial>;
  private readonly uPixels = { value: 1 };

  constructor(
    noise: Texture,
    private readonly garden: Garden,
  ) {
    const shared = { ...garden.shared, uPresence: { value: 0 }, uPixels: this.uPixels };
    const look = { transparent: true, depthWrite: false } as const;
    this.beam = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ vertexShader: BEAM_VERTEX, fragmentShader: BEAM_FRAGMENT, uniforms: { ...shared, uNoise: { value: noise } }, blending: AdditiveBlending, ...look }));
    this.beam.matrixAutoUpdate = false;
    const speckUniforms = { ...shared, uBeam: { value: this.beam.matrix } };
    this.specks = new Points(randomPoints(SPECKS), new ShaderMaterial({ vertexShader: SPECK_VERTEX, fragmentShader: SPECK_FRAGMENT, uniforms: speckUniforms, blending: AdditiveBlending, ...look }));
    this.petals = new Points(randomPoints(PETALS), new ShaderMaterial({ vertexShader: PETAL_VERTEX, fragmentShader: PETAL_FRAGMENT, uniforms: { ...shared, uView: { value: [0, 0, 1, 1] } }, ...look }));
    this.layers[0].hold(this.beam);
    this.layers[0].hold(this.specks);
    this.layers[1].hold(this.petals);
    this.objects = [...this.layers];
  }

  destination(): Vector3 {
    return new Vector3().setFromMatrixPosition(this.beam.matrix).setZ(0);
  }

  layout(home: HomeView): void {
    for (const layer of this.layers) layer.fit(home);
    const fit = this.garden.fit!;
    const { fromX, fromY, toX, toY, width } = fit.plan.sunbeam;
    const [start, end] = [settle(fit, fromX, fromY), settle(fit, toX, toY)];
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    this.beam.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, 0);
    this.beam.rotation.z = Math.atan2(start.y - end.y, start.x - end.x) - Math.PI / 2;
    this.beam.scale.set(width * 2 * fit.scale, length, 1);
    this.beam.updateMatrix();
    this.petals.material.uniforms.uView!.value = [0, home.centerY, home.width * 1.35, home.height * 1.2];
  }

  update({ pixelRatio, pixelsPerUnit }: SceneMoment): void {
    this.beam.visible = this.specks.visible = this.entrance.isVisible;
    for (const part of [this.beam, this.specks]) part.material.uniforms.uPresence!.value = this.entrance.presence;
    this.petals.visible = this.garden.finale.entrance.isVisible;
    this.uPixels.value = pixelsPerUnit * pixelRatio;
  }
}
