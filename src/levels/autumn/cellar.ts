import { Mesh, PlaneGeometry, MirroredRepeatWrapping, ShaderMaterial, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { SceneModule } from "../../scene/sceneModule";
import { CELLAR_LIGHT, WAKING_LIGHT } from "./cellarLight";

const PLACED_VERTEX = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform vec4 uPlace;
  void main() {
    vPicture = uv;
    vPlace = uPlace.xy + position.xy * uPlace.zw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GROUND_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  ${CELLAR_LIGHT}
  void main() {
    float relief = texture2D(uPicture, vPlace / 13.0).r - 0.5;
    // The light reaches the ground at the upper left, behind him.
    float glow = exp(-dot((vPlace - vec2(-7.5, 6.5)) * vec2(0.085, 0.12), (vPlace - vec2(-7.5, 6.5)) * vec2(0.085, 0.12)));
    vec3 color = LEES * (0.62 + 1.25 * glow) + vec3(0.020, 0.012, 0.004) * glow;
    color *= 1.0 + relief * (0.55 + 0.5 * glow);
    color = mix(color, LEES * 0.45, smoothstep(-7.0, -13.0, vPlace.y));
    gl_FragColor = vec4(color, 1.0);
  }
`;

const WOOD_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  ${CELLAR_LIGHT}
  void main() {
    vec4 picture = texture2D(uPicture, vPicture);
    if (picture.a < 0.004) discard;
    gl_FragColor = vec4(inTheCellar(picture.rgb, vPlace), picture.a);
  }
`;

const SHADOW_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform vec2 uHalf;
  void main() {
    // The canvas stands in front of him, and the light comes from the upper left.
    vec2 outside = max(abs(vPlace - vec2(0.34, -0.3)) - uHalf + 0.35, 0.0);
    float shade = 0.62 * (1.0 - smoothstep(0.0, 1.05, length(outside)));
    if (shade < 0.004) discard;
    gl_FragColor = vec4(0.035, 0.012, 0.016, shade);
  }
`;

interface Plane {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  depth: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export const CELLAR_DEPTH = { ground: 7, vatInside: 0.95, plank: 0.62, vat: 0.5, shadow: 0.1 };
/** Sizes written in the scenery script, `autumn_vat.py`. */
const VAT = { width: 14, top: -5.95, insideTop: -6.23 };
const PLANK = { width: 11.9, thickness: 0.42 };
/** Wide enough for the title, where the view is larger. */
const OVERSIZE = 2.1;

/** A dark ground without any wall or shelf, and a vat where the painting stands, ready to be pressed like the grapes. */
export class Cellar implements SceneModule {
  readonly objects: Mesh[];
  private readonly planes: Plane[];
  private readonly ground: Plane;

  constructor(pictures: { ground: Texture; vat: Texture; inside: Texture; plank: Texture }, paintingHeight: number) {
    pictures.ground.wrapS = pictures.ground.wrapT = MirroredRepeatWrapping;
    pictures.ground.needsUpdate = true;
    const bottom = -paintingHeight / 2;
    const create = (depth: number, fragmentShader: string, uniforms: ShaderMaterial["uniforms"], isOpaque = false): Mesh<PlaneGeometry, ShaderMaterial> => {
      const material = new ShaderMaterial({ vertexShader: PLACED_VERTEX, fragmentShader, uniforms: { ...uniforms, uWaking: WAKING_LIGHT, uPlace: { value: [0, 0, 1, 1] } }, transparent: !isOpaque, depthWrite: false });
      const mesh = new Mesh(new PlaneGeometry(1, 1), material);
      mesh.frustumCulled = false;
      mesh.position.z = -depth;
      drawInDepthOrder(mesh);
      return mesh;
    };
    const wood = (picture: Texture, depth: number, top: number, width: number, height = width / aspectOf(picture)): Plane => ({
      mesh: create(depth, WOOD_FRAGMENT, { uPicture: { value: picture } }),
      depth,
      x: 0,
      y: top - height / 2,
      width,
      height,
    });
    this.ground = { mesh: create(CELLAR_DEPTH.ground, GROUND_FRAGMENT, { uPicture: { value: pictures.ground } }, true), depth: CELLAR_DEPTH.ground, x: 0, y: 0, width: 1, height: 1 };
    const shadowSize = { width: 13, height: paintingHeight + 3 };
    this.planes = [
      this.ground,
      wood(pictures.inside, CELLAR_DEPTH.vatInside, VAT.insideTop, VAT.width),
      wood(pictures.plank, CELLAR_DEPTH.plank, bottom, PLANK.width, PLANK.thickness),
      wood(pictures.vat, CELLAR_DEPTH.vat, VAT.top, VAT.width),
      { mesh: create(CELLAR_DEPTH.shadow, SHADOW_FRAGMENT, { uHalf: { value: [5, paintingHeight / 2] } }), depth: CELLAR_DEPTH.shadow, x: 0, y: 0, ...shadowSize },
    ];
    this.objects = this.planes.map(({ mesh }) => mesh);
  }

  layout(home: HomeView): void {
    Object.assign(this.ground, { y: home.centerY, width: home.width * OVERSIZE, height: home.height * OVERSIZE });
    for (const { mesh, depth, x, y, width, height } of this.planes) {
      const scale = scaleAtDepth(home, depth);
      mesh.position.x = x * scale;
      mesh.position.y = heightAtDepth(home, depth, y);
      mesh.scale.set(width * scale, height * scale, 1);
      mesh.material.uniforms.uPlace!.value = [x, y, width, height];
    }
  }

  update(): void {
    // A still life: nothing moves.
  }
}
