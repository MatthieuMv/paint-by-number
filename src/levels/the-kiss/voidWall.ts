import { Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import type { SceneElement, SceneModule } from "../../scene/sceneModule";
import { FlatLayer } from "./flatLayer";
import { GOLD_LIGHT, type GoldLight } from "./goldLight";

const DEPTH = 4;
/** Painting units covered by one copy of the picture. */
const PICTURE_SIZE = 19;
/** Where the reward flies to, for the spray around the canvas. */
const SPRAY_HEIGHT = 5.8;
/** The title shows more of the scene than the framed view. */
const OVERSIZE = 2;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPlace;
  void main() {
    vPlace = (modelMatrix * vec4(position, 1.0)).xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform sampler2D uVoid;
  uniform float uSpray;
  ${GOLD_LIGHT}
  /** Drops of gold from a stiff brush: at most one in each small square. The squares are turned and their rows slide, so no line of drops shows. */
  vec3 grains(vec2 place, float square, float crowd, float turn) {
    vec2 turned = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * place / square;
    turned.x += hash2(vec2(floor(turned.y), turn)).x * 17.0;
    vec2 cell = floor(turned);
    vec2 dice = hash2(cell + square * 100.0);
    vec2 more = hash2(cell + 57.0);
    vec2 spot = hash2(cell + 131.0);
    float radius = 0.08 + 0.26 * dice.x * dice.x * dice.x;
    float reach = length(fract(turned) - radius - spot * (1.0 - 2.0 * radius));
    float soft = fwidth(place.x) / square;
    float drop = (1.0 - smoothstep(radius - soft, radius + soft, reach)) * step(more.x, crowd) * min(radius / soft, 1.0);
    vec2 away = (more - 0.5) * 0.9 - shiningSlope(place);
    return drop * vec3(0.62, 0.45, 0.17) * (0.38 + 0.5 * more.y + 0.9 * exp(-dot(away, away) / 0.02));
  }

  void main() {
    vec3 paint = texture2D(uVoid, vPlace / PICTURE_SIZE + vec2(0.31, 0.12)).rgb;
    float light = dot(paint, vec3(0.35, 0.5, 0.15));
    // The ground of the painting, as if night had fallen on it: bronze, with its patches of tarnished leaf.
    vec3 color = vec3(0.252, 0.183, 0.090) * (0.30 + 2.1 * light * light * 1.6);
    // The dust of gold is metal too. Each grain shines for its own angle.
    float gold = smoothstep(0.40, 0.62, light);
    vec2 grain = hash2(floor(vPlace * 7.0));
    vec2 away = (grain - 0.5) * 0.9 - shiningSlope(vPlace);
    float glint = exp(-dot(away, away) / 0.012);
    color += gold * vec3(0.62, 0.42, 0.14) * (0.16 + 0.9 * glint);
    // The spray of gold around the canvas, like the one around the lovers. It comes from the canvas outward.
    vec2 beyond = max(abs(vPlace * (uEye.z / (uEye.z + FAR)) + vec2(0.0, uEye.y * FAR / (uEye.z + FAR))) - vec2(5.1, 5.2), 0.0);
    float reach = length(beyond);
    float thick = exp(-reach * 0.62) * smoothstep(0.0, 0.5, uSpray * 5.5 - reach);
    if (thick > 0.02) color += thick * (grains(vPlace, 0.21, 0.5 * thick, 0.47) + grains(vPlace + 3.7, 0.12, 0.6 * thick, 1.06) * 0.85 + grains(vPlace + 9.1, 0.07, 0.5 * thick, 2.0) * 0.7);
    // Darkest far from the canvas, above all below, under the meadow.
    vec2 fromMiddle = vPlace * vec2(0.052, 0.062);
    color *= 1.12 - 0.62 * smoothstep(0.15, 1.15, length(fromMiddle));
    color *= 0.55 + 0.45 * smoothstep(-10.5, -3.5, vPlace.y);
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** Nothing: the flat bronze ground behind the lovers, sprayed with gold. It is opaque, and covers the whole screen. */
export class VoidWall implements SceneModule {
  private readonly layer = new FlatLayer(DEPTH);
  readonly objects: Object3D[] = [this.layer.group];
  readonly spray: SceneElement = { entrance: new Entrance(4.5, "none"), destination: () => new Vector3(0, SPRAY_HEIGHT, 0) };
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(picture: Texture, light: GoldLight) {
    picture.wrapS = picture.wrapT = RepeatWrapping;
    this.mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        defines: { PICTURE_SIZE: PICTURE_SIZE.toFixed(1), FAR: DEPTH.toFixed(1) },
        uniforms: { ...light.uniforms, uVoid: { value: picture }, uSpray: { value: 0 } },
        depthWrite: false,
      }),
    );
    this.layer.add(this.mesh);
  }

  layout(home: HomeView): void {
    this.layer.layout(home);
    this.mesh.position.y = home.centerY;
    this.mesh.scale.set(home.width * OVERSIZE, home.height * OVERSIZE, 1);
  }

  update(): void {
    this.mesh.material.uniforms.uSpray!.value = this.spray.entrance.presence;
  }
}
