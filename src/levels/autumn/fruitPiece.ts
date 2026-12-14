import { Mesh, PlaneGeometry, ShaderMaterial, type IUniform, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { drawInDepthOrder } from "../../scene/cutout";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import { CELLAR_LIGHT, WAKING_LIGHT } from "./cellarLight";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform vec4 uCell;
  uniform vec4 uPlace;
  uniform float uBend;
  void main() {
    vec2 place = position.xy;
    vPicture = uCell.xy + uv * uCell.zw;
    // Only a moustache bends.
    place.y += uBend * place.x * place.x * 4.0;
    float turn = uPlace.w;
    vPlace = uPlace.xy + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (place * uPlace.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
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

/** Where a piece is cut from, as written by the scenery script. */
export interface PieceData {
  atlas: "head" | "harvest";
  /** Left, bottom, width and height in the atlas, from 0 to 1. */
  cell: [number, number, number, number];
  /** Left, top, width and height in its painting, in shares of the width of the painting. */
  box: [number, number, number, number];
}

/** A place in the framed view, in painting units: the middle of the piece, its width and its turn. */
export interface PiecePlace {
  x: number;
  y: number;
  width: number;
  turn: number;
}

/** Cut lengthwise so that it can bend. */
const geometry = new PlaneGeometry(1, 1, 8, 1);

/** One fruit cut out of a painting of Arcimboldo. */
export class FruitPiece {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  /** Height divided by width. */
  readonly slope: number;
  private readonly place: IUniform<[number, number, number, number]> = { value: [0, 0, 1, 0] };
  private readonly bending: IUniform<number> = { value: 0 };

  constructor(
    picture: Texture,
    { cell, box }: PieceData,
    private readonly depth: number,
    private readonly isMirrored = false,
  ) {
    this.slope = box[3] / box[2];
    const [left, bottom, width, height] = cell;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uWaking: WAKING_LIGHT, uPicture: { value: picture }, uCell: { value: isMirrored ? [left + width, bottom, -width, height] : [left, bottom, width, height] }, uPlace: this.place, uBend: this.bending },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -depth;
    drawInDepthOrder(this.mesh);
  }

  set bend(bend: number) {
    this.bending.value = this.isMirrored ? -bend : bend;
  }

  put(home: HomeView, { x, y, width, turn }: PiecePlace): void {
    const scale = scaleAtDepth(home, this.depth);
    this.mesh.position.x = x * scale;
    this.mesh.position.y = heightAtDepth(home, this.depth, y);
    this.mesh.rotation.z = turn;
    this.mesh.scale.set(width * scale, width * this.slope * scale, 1);
    const place = this.place.value;
    place[0] = x;
    place[1] = y;
    place[2] = width;
    place[3] = turn;
  }
}
