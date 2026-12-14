import { Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule } from "../../scene/sceneModule";
import { FlatLayer } from "./flatLayer";
import { GOLD_LIGHT, type GoldLight } from "./goldLight";

const DEPTH = 4;
/** Painting units covered by one copy of the picture. */
const PICTURE_SIZE = 19;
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
  ${GOLD_LIGHT}
  void main() {
    vec3 paint = texture2D(uVoid, vPlace / PICTURE_SIZE + vec2(0.31, 0.12)).rgb;
    float light = dot(paint, vec3(0.35, 0.5, 0.15));
    // The ground of the painting, as if night had fallen on it: bronze, with its patches of tarnished leaf.
    vec3 color = vec3(0.262, 0.178, 0.088) * (0.30 + 2.1 * light * light * 1.6);
    // The dust of gold is metal too. Each grain shines for its own angle.
    float gold = smoothstep(0.40, 0.62, light);
    vec2 grain = hash2(floor(vPlace * 7.0));
    vec2 away = (grain - 0.5) * 0.9 - shiningSlope(vPlace);
    float glint = exp(-dot(away, away) / 0.012);
    color += gold * vec3(0.62, 0.42, 0.14) * (0.16 + 0.9 * glint);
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
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(picture: Texture, light: GoldLight) {
    picture.wrapS = picture.wrapT = RepeatWrapping;
    this.mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        defines: { PICTURE_SIZE: PICTURE_SIZE.toFixed(1) },
        uniforms: { ...light.uniforms, uVoid: { value: picture } },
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

  update(): void {}
}
