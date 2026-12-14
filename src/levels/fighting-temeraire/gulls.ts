import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { AIR, PLACED_VERTEX, type Evening } from "./evening";
import { spotOnRiver, type Spots } from "./riverPlaces";

const DEPTH = 0.3;
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  uniform float uPresence;
  uniform float uMirror;
  uniform float uBeat;
  ${AIR}
  void main() {
    vec2 place = vPicture + vec2(0.0, 0.5);
    // The wings bend a little, around the body.
    place.y += uBeat * (abs(place.x - 0.52) - 0.16);
    place.x = mix(place.x, 1.0 - place.x, uMirror);
    float soft = 1.0 - uPresence;
    vec4 picture = texture2D(uPicture, place, soft * soft * 5.0);
    vec2 border = min(place, 1.0 - place);
    float alpha = picture.a * smoothstep(0.0, 0.03 + 0.2 * soft, min(border.x, border.y)) * uPresence;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(picture.rgb * mix(vec3(1.0), uLight, 0.75) * 1.12, airAt(vPlace), 0.08 + 0.9 * soft), alpha);
  }
`;

interface Gull extends Spots {
  isMirrored: boolean;
  seconds: number;
}

/** Low over the water, all on the wind. */
const GULLS: readonly Gull[] = [
  { portrait: { x: -1.9, y: -5.0, height: 0.52 }, landscape: { x: -6.5, y: -2.45, height: 0.62 }, isMirrored: false, seconds: 11 },
  { portrait: { x: -0.75, y: -5.5, height: 0.36 }, landscape: { x: -5.7, y: -3.0, height: 0.42 }, isMirrored: false, seconds: 9 },
  { portrait: { x: 0.35, y: -4.85, height: 0.26 }, landscape: { x: -7.3, y: -1.95, height: 0.3 }, isMirrored: true, seconds: 13 },
];

/** Three gulls, each one three touches of white that Turner scraped and dabbed in front of Staffa. */
export class Gulls implements SceneModule, SceneElement {
  readonly entrance = new Entrance(4, "sine.inOut");
  readonly objects: Object3D[];
  private readonly birds: { gull: Gull; mesh: Mesh<PlaneGeometry, ShaderMaterial>; resting: Vector3; scale: number }[];

  constructor(
    picture: Texture,
    evening: Evening,
  ) {
    const aspect = aspectOf(picture);
    const geometry = new PlaneGeometry(1, 1);
    this.birds = GULLS.map((gull) => {
      const material = new ShaderMaterial({
        vertexShader: PLACED_VERTEX,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          ...evening.uniforms,
          uPicture: { value: picture },
          uPresence: { value: 0 },
          uMirror: { value: gull.isMirrored ? 1 : 0 },
          uBeat: { value: 0 },
          uPlace: { value: [0, 0, aspect, 1] },
        },
        transparent: true,
        depthWrite: false,
      });
      const mesh = new Mesh(geometry, material);
      mesh.position.z = -DEPTH;
      drawInDepthOrder(mesh);
      return { gull, mesh, resting: new Vector3(), scale: 1 };
    });
    this.objects = this.birds.map(({ mesh }) => mesh);
  }

  destination(): Vector3 {
    return this.birds[0]!.resting.clone();
  }

  layout(home: HomeView): void {
    for (const bird of this.birds) {
      const { x, y, height } = spotOnRiver(home, bird.gull);
      const scale = scaleAtDepth(home, DEPTH);
      const [, , aspect] = bird.mesh.material.uniforms.uPlace!.value as number[];
      const width = (aspect! / (bird.mesh.material.uniforms.uPlace!.value as number[])[3]!) * height;
      bird.resting.set(x * scale, heightAtDepth(home, DEPTH, y), -DEPTH);
      bird.scale = scale;
      bird.mesh.scale.set(width * scale, height * scale, 1);
      bird.mesh.material.uniforms.uPlace!.value = [x, y, width, height];
    }
  }

  update({ time }: SceneMoment): void {
    const { presence } = this.entrance;
    for (const { gull, mesh, resting, scale } of this.birds) {
      const turn = (time * Math.PI * 2) / gull.seconds;
      mesh.visible = presence > 0;
      mesh.position.set(resting.x + Math.sin(turn) * 0.22 * scale, resting.y + Math.sin(turn * 1.7 + gull.seconds) * 0.09 * scale, resting.z);
      const { uniforms } = mesh.material;
      uniforms.uPresence!.value = presence;
      // Long glides, then a few slow beats.
      uniforms.uBeat!.value = 0.12 * Math.sin(time * 4.2 + gull.seconds) * Math.max(Math.sin(turn * 0.9 + gull.seconds), 0);
    }
  }
}
