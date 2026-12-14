import { Color, MirroredRepeatWrapping, Mesh, PlaneGeometry, ShaderMaterial, type IUniform, type Object3D, type Texture } from "three";
import { drawInDepthOrder } from "../../scene/cutout";
import { heightAtDepth, mix, scaleAtDepth } from "../../scene/placement";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Frame } from "./frame";

const DEPTH = 17;
/** The sheet goes past the edges of the view, because the camera leans and steps back. */
const OVERSIZE = 1.9;
const HORIZON = { portrait: 8.2, landscape: 3.6 };
const AIR_REACH = { portrait: 4.2, landscape: 9 };

const toColor = (color: string): IUniform<Color> => ({ value: new Color().setStyle(color, "srgb-linear") });

/** Passes the place as seen from the framed view, in painting units, and the place in the picture. */
export const PLACED_VERTEX = /* glsl */ `
  uniform vec4 uPlace;
  varying vec2 vPicture;
  varying vec2 vPlace;
  void main() {
    vPicture = uv;
    vPlace = uPlace.xy + (uv - vec2(0.5, 0.0)) * uPlace.zw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * The red paper everything is drawn on. Drawings that hide what is behind them show it too, so a dry hill is made of the same sheet.
 * The air turns blue with the progress of the painting: first above the horizon, where far things are.
 */
export const RED_PAPER = /* glsl */ `
  uniform sampler2D uPaper;
  uniform vec3 uPaperColor;
  uniform vec3 uAirColor;
  uniform vec3 uHighAir;
  uniform vec3 uGroundColor;
  uniform float uHorizon;
  uniform float uAirReach;
  uniform float uAir;
  uniform float uAwake;

  float grainAt(vec2 place) {
    // Two copies at an angle: no mark of the sheet comes back.
    vec2 turned = vec2(place.x * 0.8 - place.y * 0.6, place.x * 0.6 + place.y * 0.8);
    return (texture2D(uPaper, place * 0.086).r + texture2D(uPaper, turned * 0.071 + 0.37).r - 1.0) * 0.72;
  }

  vec3 paperAt(vec2 place, float grain) {
    float above = (place.y - uHorizon) / uAirReach;
    float wander = texture2D(uPaper, place * 0.013 + 0.2).r - 0.5;
    vec3 color = uPaperColor;
    float air = exp(-above * above * (above > 0.0 ? 1.5 : 18.0));
    vec3 sky = mix(uAirColor, uHighAir, smoothstep(0.15, 1.1, above + wander));
    color = mix(color, sky, clamp(air * uAir * (0.86 + wander * 1.2), 0.0, 0.9));
    color = mix(color, uGroundColor, smoothstep(0.1, -0.6, above) * uAwake * 0.55);
    return color * (1.0 + grain * 0.62);
  }
`;

/** Values shared by every material of the scene: one update per frame. */
export class RedPaper implements SceneModule {
  readonly objects: Object3D[];
  readonly uniforms: Record<string, IUniform>;
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(
    grain: Texture,
    private readonly frame: () => Frame,
    /** How far the blue of the distance has come, from 0 to 1. */
    private readonly air: () => number,
  ) {
    grain.wrapS = grain.wrapT = MirroredRepeatWrapping;
    this.uniforms = {
      uPaper: { value: grain },
      uPaperColor: toColor("#9f5b42"),
      uAirColor: toColor("#b0c4ba"),
      uHighAir: toColor("#ccae94"),
      uGroundColor: toColor("#8a5a38"),
      uInk: toColor("#45150d"),
      uWhite: toColor("#f7ead6"),
      uHorizon: { value: 0 },
      uAirReach: { value: 1 },
      uAir: { value: 0 },
      uAwake: { value: 0 },
      uTime: { value: 0 },
    };
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vPlace;
        ${RED_PAPER}
        void main() {
          gl_FragColor = vec4(paperAt(vPlace, grainAt(vPlace)), 1.0);
        }
      `,
      uniforms: { ...this.uniforms, uPlace: { value: [0, 0, 1, 1] } },
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -DEPTH;
    drawInDepthOrder(this.mesh);
    this.objects = [this.mesh];
  }

  layout(home: HomeView): void {
    const { sideShare } = this.frame();
    const scale = scaleAtDepth(home, DEPTH);
    const [width, height] = [home.width * OVERSIZE, home.height * OVERSIZE];
    this.mesh.scale.set(width * scale, height * scale, 1);
    this.mesh.position.y = heightAtDepth(home, DEPTH, home.centerY);
    this.mesh.material.uniforms.uPlace!.value = [0, home.centerY - height / 2, width, height];
    this.uniforms.uHorizon!.value = mix(HORIZON.portrait, HORIZON.landscape, sideShare);
    this.uniforms.uAirReach!.value = mix(AIR_REACH.portrait, AIR_REACH.landscape, sideShare);
  }

  update({ time, awake }: SceneMoment): void {
    this.uniforms.uTime!.value = time;
    this.uniforms.uAwake!.value = awake;
    this.uniforms.uAir!.value = this.air() * (0.55 + 0.45 * awake);
  }
}
