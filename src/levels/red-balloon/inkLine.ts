import { CustomBlending, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MinEquation, OneFactor, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { ELEMENT_ORDER } from "./elements";
import { FIT_SHADER, type FitUniforms } from "./sheetPlaces";
import type { LinePiece, WalkData } from "./walkData";

/** Width and height of one tile of gauze, in painting units. */
export const GAUZE_TILE = 4.2;
const INK = "vec3(0.150, 0.112, 0.098)";
const FIGURE_COUNT = ELEMENT_ORDER.length;

/** Shared by every piece of ink: one clock, one hand. */
export interface InkUniforms extends FitUniforms {
  uPen: { value: number };
  uTime: { value: number };
  uGauze: { value: Texture };
  /** For each figure: travel to the right, travel up, turn, slant. */
  uSway: { value: Float32Array };
  uPivots: { value: Float32Array };
  /** The figure that the hand goes over again: first moment, last moment, and the number of the attempt. */
  uBoil: { value: number[] };
  /** Half of the width of the line, in painting units. */
  uWidth: { value: number };
}

/** Travel to the right, travel up, swing, and the height from which things hang. */
export interface FloatUniform {
  value: number[];
}

/** A figure may sway around its foot. The line that leads to it follows, less and less. */
export const SWAY_SHADER = /* glsl */ `
  uniform vec4 uSway[${FIGURE_COUNT}];
  uniform vec2 uPivots[${FIGURE_COUNT}];

  vec2 swayOf(vec2 place, int figure) {
    vec4 sway = uSway[figure];
    vec2 arm = place - uPivots[figure];
    return sway.xy + sway.z * vec2(-arm.y, arm.x) + vec2(sway.w * arm.y, 0.0);
  }
`;

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 pieceEnds;
  attribute vec4 pieceMoments; // moments of both ends, then their pressures
  attribute vec3 pieceFigure; // figure, then the firmness of both ends
  uniform float uPen;
  uniform vec3 uBoil;
  uniform float uWidth;
  uniform vec4 uFloat; // travel, swing of what hangs, height from which it hangs
  varying vec2 vPlace;
  varying vec3 vPiece; // along, across, length
  varying float vPressure;
  varying float vBoiling;
  ${FIT_SHADER}
  ${SWAY_SHADER}

  const float HALO = 0.1;

  /** The string bends between the balloon and the hat that hangs from it. */
  vec2 floated(vec2 place) {
    float below = max(uFloat.w - place.y, 0.0);
    return uFloat.xy + vec2(uFloat.z * (below + 0.35 * sin(below * 2.4)), 0.0);
  }

  vec2 placeOf(vec2 drawn, float firmness, float moment) {
    vec2 place = fitted(drawn + swayOf(drawn, int(pieceFigure.x + 0.5)) * firmness);
    float isBoiling = step(uBoil.x, moment) * step(moment, uBoil.y);
    place += isBoiling * firmness * 0.022 * vec2(sin(moment * 31.0 + uBoil.z * 11.0) + 0.5 * sin(moment * 73.0 + uBoil.z * 5.0), cos(moment * 37.0 + uBoil.z * 7.0));
    return place;
  }

  void main() {
    float drawn = clamp((uPen - pieceMoments.x) / max(pieceMoments.y - pieceMoments.x, 1e-4), 0.0, 1.0);
    vec2 start = placeOf(pieceEnds.xy, pieceFigure.y, pieceMoments.x);
    vec2 end = mix(start, placeOf(pieceEnds.zw, pieceFigure.z, pieceMoments.y), drawn);
    vec2 way = end - start;
    float length_ = max(length(way), 1e-4);
    way /= length_;
    vec2 side = vec2(-way.y, way.x);
    float along = position.x > 0.0 ? length_ + uWidth * 1.6 : -uWidth * 1.6;
    float across = sign(position.y) * (uWidth * 1.4 + HALO);
    vPiece = vec3(along, across, length_);
    vPressure = mix(pieceMoments.z, pieceMoments.w, position.x > 0.0 ? 1.0 : 0.0);
    vec2 place = start + way * along + side * across;
    vPlace = place;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place + floated(place), 0.0, 1.0);
    if (uPen <= pieceMoments.x) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uGauze;
  uniform float uWidth;
  varying vec2 vPlace;
  varying vec3 vPiece;
  varying float vPressure;

  void main() {
    float beyond = max(max(-vPiece.x, vPiece.x - vPiece.z), 0.0);
    float distance_ = length(vec2(beyond, vPiece.y));
    float grain = texture2D(uGauze, vPlace / ${GAUZE_TILE.toFixed(1)}).g;
    float width = uWidth * (0.55 + 0.5 * vPressure);
    float pixel = fwidth(vPiece.y);
    // The core takes nearly everywhere. Around it, the pressure of the hand leaves scattered grains, as in a transfer drawing.
    float core = (1.0 - smoothstep(width * 0.55, width * 1.25 + pixel * 0.5, distance_)) * (0.5 + 0.62 * vPressure);
    float fur = 0.56 * vPressure * exp(-distance_ * distance_ / (width * width * 6.0)) + 0.15 * exp(-distance_ / (width * 2.0));
    float ink = smoothstep(grain - 0.1, grain + 0.1, max(core, fur));
    gl_FragColor = vec4(mix(vec3(1.0), ${INK}, ink * 0.95), 1.0);
  }
`;

const SMUDGE_VERTEX = /* glsl */ `
  attribute vec4 smudgePlace;
  attribute vec2 smudgeInk; // strength, moment
  uniform float uPen;
  varying vec2 vPlace;
  varying vec2 vBlot;
  varying float vStrength;
  ${FIT_SHADER}
  void main() {
    vec2 place = fitted(smudgePlace.xy) + position.xy * 2.0 * smudgePlace.zw;
    vPlace = place;
    vBlot = position.xy * 2.0;
    vStrength = smudgeInk.x * smoothstep(0.0, 0.5, uPen - smudgeInk.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
    if (vStrength <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const SMUDGE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uGauze;
  varying vec2 vPlace;
  varying vec2 vBlot;
  varying float vStrength;
  void main() {
    vec2 gauze = vPlace / ${GAUZE_TILE.toFixed(1)};
    // The shape of the blot is torn by larger grain, its ink by the threads.
    float torn = texture2D(uGauze, gauze * 0.31 + 0.17).b;
    float blot = 1.0 - smoothstep(0.1, 1.0, length(vBlot) + (torn - 0.5) * 0.9);
    float grain = 0.5 * texture2D(uGauze, gauze * 1.35).b + 0.5 * texture2D(uGauze, gauze).g;
    float ink = smoothstep(grain - 0.09, grain + 0.09, blot * vStrength * 0.8);
    gl_FragColor = vec4(mix(vec3(1.0), ${INK}, ink * 0.88), 1.0);
  }
`;

/** Keeps the darker of the ink and the sheet. A line that crosses itself gets no darker, so its pieces leave no beads. */
const INK_BLENDING = { blending: CustomBlending, blendEquation: MinEquation, blendSrc: OneFactor, blendDst: OneFactor, transparent: true, depthTest: false, depthWrite: false } as const;

function instanced(count: number, attributes: Record<string, { size: number; of(index: number): number[] }>): InstancedBufferGeometry {
  const quad = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.getAttribute("position"));
  for (const [name, { size, of }] of Object.entries(attributes)) {
    const values = new Float32Array(count * size);
    for (let index = 0; index < count; index++) values.set(of(index), index * size);
    geometry.setAttribute(name, new InstancedBufferAttribute(values, size));
  }
  geometry.instanceCount = count;
  return geometry;
}

export function createLineMesh(pieces: readonly LinePiece[], uniforms: InkUniforms, float: FloatUniform = { value: [0, 0, 0, 0] }): Mesh<InstancedBufferGeometry, ShaderMaterial> {
  const geometry = instanced(pieces.length, {
    pieceEnds: { size: 4, of: (index) => [...pieces[index]!.from, ...pieces[index]!.to] },
    pieceMoments: { size: 4, of: (index) => [...pieces[index]!.moments, ...pieces[index]!.pressures] },
    pieceFigure: { size: 3, of: (index) => [pieces[index]!.figure, ...pieces[index]!.firmness] },
  });
  const material = new ShaderMaterial({ vertexShader: VERTEX_SHADER, fragmentShader: FRAGMENT_SHADER, uniforms: { ...uniforms, uFloat: float }, ...INK_BLENDING });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

export function createSmudgeMesh(smudges: WalkData["smudges"], uniforms: InkUniforms): Mesh<InstancedBufferGeometry, ShaderMaterial> {
  const geometry = instanced(smudges.length, {
    smudgePlace: { size: 4, of: (index) => smudges[index]!.slice(0, 4) },
    smudgeInk: { size: 2, of: (index) => [smudges[index]![4], smudges[index]![5] / 1000] },
  });
  const mesh = new Mesh(geometry, new ShaderMaterial({ vertexShader: SMUDGE_VERTEX, fragmentShader: SMUDGE_FRAGMENT, uniforms: { ...uniforms }, ...INK_BLENDING }));
  mesh.frustumCulled = false;
  return mesh;
}
