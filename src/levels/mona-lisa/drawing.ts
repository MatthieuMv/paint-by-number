import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type IUniform, type Texture } from "three";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement } from "../../scene/sceneModule";
import type { Frame, Spot, Spots } from "./frame";
import { PLACED_VERTEX, RED_PAPER, type RedPaper } from "./redPaper";

/** Empty border of every picture, as a share of its width. Same value as in the pipeline. */
export const MARGIN = 0.03;
const LEAN = { seconds: 7, angle: 0.018 };

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  uniform vec3 uInk;
  uniform vec3 uWhite;
  uniform float uPresence;
  uniform float uMelting;
  uniform vec2 uFlow;
  uniform float uFar;
  uniform float uLine;
  uniform vec2 uTurn;
  uniform vec4 uFade;
  uniform float uQuiet;
  ${RED_PAPER}

  /** Hatching from the upper left to the lower right: where each stroke stops, from 0 to 1, and the stroke itself. */
  vec2 looseStrokes(vec2 place) {
    float across = dot(place, vec2(0.80, 0.60)) * 4.2 + (texture2D(uPaper, place * 0.02).r - 0.5) * 1.5;
    // One movement of the wrist is short: along the same line, the next stroke stops elsewhere.
    float along = dot(place, vec2(0.60, -0.80)) * 0.7 + fract(floor(across) * 0.618) * 5.0;
    float stop = fract(sin(floor(across) * 12.9898 + floor(along) * 78.233) * 43758.5453);
    stop = mix(stop, 0.5, smoothstep(0.35, 0.5, abs(fract(along) - 0.5)));
    float ridge = 1.0 - abs(fract(across) - 0.5) * 2.0;
    return vec2(stop * 0.75 + (1.0 - ridge) * 0.35, smoothstep(0.55, 0.85, ridge));
  }


  /** The strokes are rubbed up first, then the color flows over them. */
  const float DRAWN_AT = 0.27;

  void main() {
    vec2 spot = vPicture;
    #ifdef TURNS
      vec2 arm = spot - 0.5;
      spot = vec2(arm.x * uTurn.x - arm.y * uTurn.y, arm.x * uTurn.y + arm.y * uTurn.x) + 0.5;
      if (abs(spot.x - 0.5) > 0.499 || abs(spot.y - 0.5) > 0.499) discard;
    #endif
    #ifdef LIES
      spot = vec2(spot.y, 1.0 - spot.x);
    #endif
    vec4 chalk = texture2D(uPicture, vec2(spot.x, 0.5 + spot.y * 0.5));
    vec4 glaze = texture2D(uPicture, vec2(spot.x, spot.y * 0.5));
    float grain = grainAt(vPlace);

    float drawn = clamp(uPresence / DRAWN_AT, 0.0, 1.0);
    // Chalk catches the high points of the paper first.
    float caught = smoothstep(0.0, 0.45, drawn * 1.45 - (0.5 - grain * 1.6));
    float dark = max(1.0 - chalk.r * 2.0, 0.0) * caught;
    float white = max(chalk.r * 2.0 - 1.0, 0.0) * caught;
    float body = chalk.a * caught;
    // A landscape has no border: his hand became lighter, and stopped.
    vec4 inside = vec4(vPicture.x, 1.0 - vPicture.x, vPicture.y, 1.0 - vPicture.y) / max(uFade, vec4(0.001));
    float nearest = min(min(inside.x, inside.y), min(inside.z, inside.w));
    float edge = nearest + (texture2D(uPaper, vPlace * 0.037).r - 0.5) * 1.1;
    // Far away it melts. Near, the last strokes of the chalk are loose, and the paper shows between them.
    vec2 loose = looseStrokes(vPlace);
    float nearness = clamp(1.0 - uFar * 2.5, 0.0, 1.0);
    float kept = mix(smoothstep(0.25, 1.0, edge), smoothstep(loose.x - 0.16, loose.x + 0.24, edge - 0.12), nearness);
    body *= kept;
    dark *= smoothstep(-0.1, 0.75, edge) * (1.0 - uQuiet * 0.72);
    dark = max(dark, loose.y * smoothstep(loose.x - 0.45, loose.x - 0.3, edge - 0.12) * smoothstep(1.0, 0.6, edge) * smoothstep(0.12, 0.45, nearest) * chalk.a * caught * 0.42 * nearness);
    white *= kept * (1.0 - uQuiet * 0.5);
    if (body + dark < 0.004) discard;

    float way = dot(vPicture - 0.5, uFlow) + 0.5 + (texture2D(uPaper, vPlace * 0.031).r - 0.5) * 0.9 + grain * 0.25;
    float front = clamp((uPresence - DRAWN_AT) / (1.0 - DRAWN_AT), 0.0, 1.0) * 1.9 - 0.45;
    float wet = smoothstep(way - 0.16, way + 0.16, front);
    // Pigment gathers where a wash stops.
    float rim = wet * (1.0 - wet) * 4.0 * step(0.001, uPresence) * step(uPresence, 0.999);

    vec3 color = paperAt(vPlace, grain);
    vec3 tint = glaze.rgb * (1.0 + grain * 0.95) * (1.0 - rim * 0.18);
    tint = mix(tint, uAirColor * (1.0 + grain * 0.4), uFar);
    // Behind something that has to be seen, his shade is only hinted at.
    tint = mix(tint, vec3(0.70, 0.64, 0.44) * (1.0 + grain * 0.8), uQuiet * 0.8);
    color = mix(color, tint, wet * glaze.a * mix(1.0, kept, 0.6) * 0.93);
    float faint = 1.0 - uFar * 0.55;
    float strength = uLine * mix(0.82, 0.9, wet) * (1.0 - uMelting * (0.18 + uFar));
    vec3 ink = mix(uInk, uAirColor * 0.42, uFar * wet * 0.9);
    color = mix(color, uWhite, white * mix(0.5, 0.72, wet) * faint);
    float stroke = dark * strength * faint;
    float alpha = body + (1.0 - body) * stroke;
    color = (mix(color, ink, stroke) * body + ink * (1.0 - body) * stroke) / max(alpha, 0.004);
    gl_FragColor = vec4(color, alpha);
  }
`;

export interface DrawingSettings extends Spots {
  depth: number;
  /** Seconds to draw it and to let the color flow over it. 0: there from the start, without color. */
  seconds?: number;
  isMirrored?: boolean;
  /** Where the water comes from: the color flows this way, across and up. */
  flow?: [number, number];
  /** From 0, near, to 1, as blue as the air. */
  far?: number;
  /** How strong its strokes are. */
  line?: number;
  /** How much the shade is taken back, under a standing canvas and beside it. */
  quiet?: [portrait: number, landscape: number];
  turns?: boolean;
  /** Its picture is stored on its side, with its top to the right. */
  lies?: boolean;
  /** How much of the picture fades out at its left, right, foot and top. */
  fade?: [number, number, number, number];
}

/** One drawing of Leonardo, or of our pen, without its paper. Its origin is the middle of its foot. */
export class Drawing implements SceneElement {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly aspect: number;
  readonly entrance: Entrance;
  spot: Spot = { x: 0, y: 0, width: 1 };
  private readonly presence: IUniform<number> = { value: 0 };

  constructor(
    picture: Texture,
    paper: RedPaper,
    melting: IUniform<number>,
    readonly settings: DrawingSettings,
  ) {
    const { depth, seconds = 4.2, isMirrored = false, flow = [0, -1], far = 0, line = 1, turns = false, lies = false, fade = [0, 0, 0, 0] } = settings;
    // Strokes above, colors below: the picture is twice as high as the drawing.
    const aspect = aspectOf(picture) * 2;
    this.aspect = lies ? 1 / aspect : aspect;
    this.entrance = new Entrance(seconds, "none");
    const geometry = new PlaneGeometry(1, 1);
    geometry.translate(0, 0.5, 0);
    if (isMirrored) geometry.getAttribute("uv").setX(0, 1).setX(1, 0).setX(2, 1).setX(3, 0);
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      defines: { ...(turns && { TURNS: true }), ...(lies && { LIES: true }) },
      uniforms: {
        ...paper.uniforms,
        uPicture: { value: picture },
        uPresence: this.presence,
        uMelting: melting,
        uPlace: { value: [0, 0, 1, 1] },
        uFlow: { value: [isMirrored ? -flow[0] : flow[0], flow[1]] },
        uFar: { value: far },
        uLine: { value: line },
        uFade: { value: fade },
        uTurn: { value: [1, 0] },
        uQuiet: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -depth;
    drawInDepthOrder(this.mesh);
  }

  show(presence = this.entrance.presence): void {
    this.presence.value = presence;
    this.mesh.visible = presence > 0;
  }

  set angle(angle: number) {
    this.mesh.material.uniforms.uTurn!.value = [Math.cos(angle), Math.sin(angle)];
  }

  place(home: HomeView, frame: Frame, spot = frame.place(this.settings, this.aspect)): void {
    this.spot = spot;
    const { depth, quiet = [0, 0] } = this.settings;
    this.mesh.material.uniforms.uQuiet!.value = mix(...quiet, frame.sideShare);
    const scale = scaleAtDepth(home, depth);
    const full = spot.width * (1 + 2 * MARGIN);
    const height = full / this.aspect;
    const foot = spot.y - MARGIN * spot.width;
    this.mesh.position.x = spot.x * scale;
    this.mesh.position.y = heightAtDepth(home, depth, foot);
    this.mesh.scale.set(full * scale, height * scale, 1);
    this.mesh.material.uniforms.uPlace!.value = [spot.x, foot, this.settings.isMirrored ? -full : full, height];
  }

  /** A point of the drawing, from 0 to 1 from its left and from its top, in painting units. */
  pointAt(across: number, down: number): { x: number; y: number } {
    const { x, y, width } = this.spot;
    const height = width / this.aspect + MARGIN * width * (1 / this.aspect) * 2 - 2 * MARGIN * width;
    const side = this.settings.isMirrored ? 0.5 - across : across - 0.5;
    return { x: x + side * width, y: y + (1 - down) * height };
  }

  /** A stalk in very little wind. */
  lean(time: number): void {
    this.mesh.rotation.z = LEAN.angle * (Math.sin((time / LEAN.seconds) * 2 * Math.PI) + 0.5 * Math.sin((time / LEAN.seconds) * 5.1));
  }

  destination(): Vector3 {
    const { x, y, z } = this.mesh.position;
    return new Vector3(x, y + this.mesh.scale.y * 0.5, z);
  }
}
