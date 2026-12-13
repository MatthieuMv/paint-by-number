import { ClampToEdgeWrapping, Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial, type Object3D, type Texture } from "three";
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
  uniform float uOpacity;
  void main() {
    vec4 picture = texture2D(uPicture, vCoordinate);
    if (picture.a * uOpacity < 0.004) discard;
    float fiber = texture2D(uNoise, vPaper * vec2(0.3, 0.05)).r + texture2D(uNoise, vPaper * vec2(0.06, 0.35)).r - 1.0;
    gl_FragColor = vec4(picture.rgb * (1.0 + fiber * 0.05), picture.a * uOpacity);
  }
`;

/** Sorting by distance to the camera fails for large flat things once the camera turns: draws them by their place in the scene. */
export function drawInDepthOrder(object: Object3D): void {
  object.renderOrder = object.position.z;
}

interface CutoutOptions {
  /** Width divided by height of the picture. */
  aspect: number;
  depth: number;
  /** Continues below the picture by this many times its height. */
  extension?: number;
}

/** A flat picture cut out of paper and stood up in the scene, like theatre scenery. Its origin is the middle of its foot. */
export class Cutout {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(
    picture: Texture,
    noise: Texture,
    private readonly options: CutoutOptions,
  ) {
    const geometry = new PlaneGeometry(1, 1);
    const positions = geometry.getAttribute("position");
    // The two last corners of a plane are the bottom ones.
    for (let corner = 0; corner < 4; corner++) positions.setY(corner, corner < 2 ? 1 : -(options.extension ?? 0));
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uPicture: { value: picture },
        uNoise: { value: noise },
        uOpacity: { value: 1 },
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

  /** Repeats the picture sideways, for rows that are wider than their picture. The offset counts in pictures. */
  repeat(times: number, offset: number): void {
    const { uRepeat, uPicture } = this.mesh.material.uniforms;
    const picture = uPicture!.value as Texture;
    picture.wrapS = RepeatWrapping;
    picture.wrapT = ClampToEdgeWrapping;
    uRepeat!.value = [times, offset];
  }

  set opacity(opacity: number) {
    this.mesh.material.uniforms.uOpacity!.value = opacity;
    this.mesh.visible = opacity > 0;
  }

  /** Position and width as they look from the framed view, in painting units. The picture keeps its proportions for the given width. */
  place(home: HomeView, x: number, y: number, width: number, pictureWidth = width): void {
    const { depth, aspect } = this.options;
    const scale = scaleAtDepth(home, depth);
    const height = pictureWidth / aspect;
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.x = x * scale;
    this.mesh.position.y = heightAtDepth(home, depth, y);
    this.mesh.material.uniforms.uPaperScale!.value = [width, height];
  }
}
