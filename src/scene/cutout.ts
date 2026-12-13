import { ClampToEdgeWrapping, Mesh, MirroredRepeatWrapping, PlaneGeometry, RepeatWrapping, ShaderMaterial, type Object3D, type Texture } from "three";
import type { HomeView } from "./cameraRig";
import { heightAtDepth, scaleAtDepth } from "./placement";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vCoordinate;
  varying vec2 vPaper;
  uniform vec2 uRepeat;
  uniform vec2 uPaperScale;
  void main() {
    // Below the picture the coordinate turns negative: its last line continues down.
    vCoordinate = vec2((position.x + 0.5) * uRepeat.x + uRepeat.y, position.y);
    vPaper = position.xy * uPaperScale;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vCoordinate;
  varying vec2 vPaper;
  uniform sampler2D uPicture;
  uniform sampler2D uNoise;
  uniform float uTime;
  void main() {
    vec2 coordinate = vCoordinate;
    #ifdef HANGS
      // Cloth is fixed at its top. The wind runs along it, and moves the hem most.
      float loose = 1.0 - coordinate.y;
      float wind = vPaper.x * 1.1 - uTime * 0.9;
      coordinate += loose * vec2(0.012 * sin(wind * 0.7), 0.05 * sin(wind) + 0.02 * sin(wind * 2.7 + 1.0));
    #endif
    vec4 picture = texture2D(uPicture, coordinate);
    if (picture.a < 0.004) discard;
    float fiber = texture2D(uNoise, vPaper * vec2(0.3, 0.05)).r + texture2D(uNoise, vPaper * vec2(0.06, 0.35)).r - 1.0;
    gl_FragColor = vec4(picture.rgb * (1.0 + fiber * 0.05), picture.a);
  }
`;

/** Sorting by distance to the camera fails for large flat things once the camera turns: draws them by their place in the scene. */
export function drawInDepthOrder(object: Object3D): void {
  object.renderOrder = object.position.z;
}

interface CutoutOptions {
  depth: number;
  /** Continues below the picture by this many times its height. */
  extension?: number;
  /** Moves in the wind like cloth that hangs from its top. */
  isCloth?: boolean;
}

/** Width divided by height of a loaded picture. */
export function aspectOf(picture: Texture): number {
  const { width, height } = picture.image as { width: number; height: number };
  return width / height;
}

/** A flat picture cut out of paper and stood up in the scene, like theatre scenery. Its origin is the middle of its foot. */
export class Cutout {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly aspect: number;

  constructor(
    picture: Texture,
    noise: Texture,
    private readonly options: CutoutOptions,
  ) {
    this.aspect = aspectOf(picture);
    const geometry = new PlaneGeometry(1, 1);
    const positions = geometry.getAttribute("position");
    // The two last corners of a plane are the bottom ones.
    for (let corner = 0; corner < 4; corner++) positions.setY(corner, corner < 2 ? 1 : -(options.extension ?? 0));
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines: options.isCloth ? { HANGS: true } : {},
      uniforms: {
        uPicture: { value: picture },
        uNoise: { value: noise },
        uTime: { value: 0 },
        uRepeat: { value: [1, 0] },
        uPaperScale: { value: [1, 1] },
      },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -options.depth;
    drawInDepthOrder(this.mesh);
  }

  set isMirrored(isMirrored: boolean) {
    this.mesh.material.uniforms.uRepeat!.value = isMirrored ? [-1, 1] : [1, 0];
  }

  /**
   * Covers a width with copies of the picture, for rows that are wider than it. One copy is centered, then moved to the right
   * by the given distance. Copies in a mirror hide the seam of a picture that does not repeat by itself.
   */
  repeat(width: number, pictureWidth: number, distance = 0, isMirrored = false): void {
    const { uRepeat, uPicture } = this.mesh.material.uniforms;
    const picture = uPicture!.value as Texture;
    picture.wrapS = isMirrored ? MirroredRepeatWrapping : RepeatWrapping;
    picture.wrapT = ClampToEdgeWrapping;
    const times = width / pictureWidth;
    uRepeat!.value = [times, 0.5 - times / 2 - distance / pictureWidth];
  }

  set time(time: number) {
    this.mesh.material.uniforms.uTime!.value = time;
  }

  /** Position and width as they look from the framed view, in painting units. The picture keeps its proportions for the given width. */
  place(home: HomeView, x: number, y: number, width: number, pictureWidth = width): void {
    const { depth } = this.options;
    const scale = scaleAtDepth(home, depth);
    const height = pictureWidth / this.aspect;
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.x = x * scale;
    this.mesh.position.y = heightAtDepth(home, depth, y);
    this.mesh.material.uniforms.uPaperScale!.value = [width, height];
  }
}
