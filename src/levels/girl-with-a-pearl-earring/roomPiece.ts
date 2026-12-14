import { Mesh, PlaneGeometry, ShaderMaterial, type IUniform, type Texture } from "three";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import { LENS, PLACED_VERTEX } from "./lens";
import { ROOM_LIGHT, type RoomLight } from "./roomLight";
import type { Spot } from "./roomPlaces";

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  uniform float uPresence;
  uniform float uAspect;
  ${ROOM_LIGHT}
  ${LENS}
  void main() {
    vec4 picture = throughLens(uPicture, vPicture, focusOf(uPresence), vec2(0.11, 0.11 * uAspect));
    float alpha = picture.a * opacityOf(uPresence);
    if (alpha < 0.004) discard;
    #ifdef PROJECTED
      // Part of the picture on the wall: only light, which the day washes away.
      gl_FragColor = vec4(picture.rgb * PROJECTED, alpha * (1.0 - daylightAt(vPlace.x)) * (1.0 - sideWallAt(vPlace.x)));
    #else
      gl_FragColor = vec4(inTheRoom(picture.rgb, vPlace.x), alpha);
    #endif
  }
`;

/** Empty border of every picture, as a share of the width of the thing: room for the blur. Same value as in the pipeline. */
const MARGIN = 0.07;

interface RoomPieceOptions {
  depth: number;
  /** Belongs to the projected town: brightness on the wall. */
  projected?: number;
  stretch?: number;
  /** Placed by its middle instead of its foot: something that turns. */
  isCentered?: boolean;
}

/** A thing cut out of a painting, that arrives out of focus. Its origin is the middle of its foot. */
export class RoomPiece {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly aspect: number;
  private readonly presence: IUniform<number> = { value: 0 };

  constructor(
    picture: Texture,
    light: RoomLight,
    private readonly options: RoomPieceOptions,
  ) {
    this.aspect = aspectOf(picture) / (options.stretch ?? 1);
    const geometry = new PlaneGeometry(1, 1);
    if (!options.isCentered) geometry.translate(0, 0.5, 0);
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      defines: options.projected ? { PROJECTED: options.projected.toFixed(3) } : {},
      uniforms: { ...light.uniforms, uPicture: { value: picture }, uPresence: this.presence, uAspect: { value: this.aspect }, uPlace: { value: [0, 0, 1, 1] } },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -options.depth;
    drawInDepthOrder(this.mesh);
  }

  show(presence: number): void {
    this.presence.value = presence;
    this.mesh.visible = presence > 0;
  }

  /** How far its foot is below the line at this share of the picture, counted from the top. */
  footBelow(width: number, share: number): number {
    return (width * (1 + 2 * MARGIN) * (1 - share)) / this.aspect - MARGIN * width;
  }

  /** Moves sideways only. */
  slide(home: HomeView, x: number): void {
    this.mesh.position.x = x * scaleAtDepth(home, this.options.depth);
    this.mesh.material.uniforms.uPlace!.value[0] = x;
  }

  spin(angle: number): void {
    this.mesh.rotation.z = angle;
  }

  place(home: HomeView, { x, y, width }: Spot, isUpsideDown = false): void {
    const { depth } = this.options;
    const scale = scaleAtDepth(home, depth);
    const full = width * (1 + 2 * MARGIN);
    const height = full / this.aspect;
    const turn = isUpsideDown ? -1 : 1;
    const foot = this.options.isCentered ? y : y - MARGIN * width * turn;
    this.mesh.position.x = x * scale;
    this.mesh.position.y = heightAtDepth(home, depth, foot);
    this.mesh.rotation.z = isUpsideDown ? Math.PI : 0;
    this.mesh.scale.set(full * scale, height * scale, 1);
    this.mesh.material.uniforms.uPlace!.value = [x, foot, full * turn, height * turn];
  }
}
