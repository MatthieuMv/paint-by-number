import { Group, Mesh, PlaneGeometry, ShaderMaterial, type Object3D, type Texture } from "three";
import { aspectOf } from "../../scene/cutout";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule, SceneMoment } from "../../scene/sceneModule";
import { GardenLayer, SHADE, SWAY, SWING_SECONDS, LAYERS, type Garden } from "./garden";
import { settle } from "./gardenPlaces";

/** Her hands on the ropes, from the middle of her picture, in shares of its height. */
const HANDS = [
  { x: -0.36, y: 0.33 },
  { x: -0.02, y: 0.3 },
] as const;
/** The second rope is tied a little further along the branch. */
const KNOT_DISTANCE = 0.3;
const ROPE_WIDTH = 0.035;
const SWING_ANGLE = 0.1;
/** She follows the garden half a beat late: she goes up when it goes down. */
const LATE = 0.5;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPlace;
  ${SWAY}
  uniform mat4 uTurned;
  void main() {
    vPicture = uv;
    vec2 place = (uTurned * vec4(position, 1.0)).xy;
    vPlace = place;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(swayed(place, ${LAYERS.statues.reach.toFixed(2)}), 0.0, 1.0);
  }
`;

const LADY_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  uniform float uFinale;
  ${SHADE}
  void main() {
    vec4 picture = texture2D(uPicture, vPicture);
    if (picture.a < 0.01) discard;
    gl_FragColor = vec4(picture.rgb * 0.96 * shadeAt(vPlace), picture.a);
  }
`;

const ROPE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  void main() {
    float twist = 0.75 + 0.35 * sin(vPicture.y * 260.0 + vPicture.x * 3.0);
    gl_FragColor = vec4(vec3(0.52, 0.34, 0.16) * twist, smoothstep(0.5, 0.25, abs(vPicture.x - 0.5)));
  }
`;

/** Somebody else's swing, very far away. The lady comes from another Swing that Fragonard painted ten years later. */
export class FarLady implements SceneModule {
  readonly objects: Object3D[];
  private readonly layer = new GardenLayer("statues");
  /** Turns around the branch. Only its matrix is used: the shader moves the corners, then swings them with the garden. */
  private readonly pivot = new Group();
  private readonly uTurned = { value: this.pivot.matrix };
  private readonly lady: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly ropes: Mesh<PlaneGeometry, ShaderMaterial>[];

  constructor(
    picture: Texture,
    private readonly garden: Garden,
  ) {
    const material = (fragmentShader: string, uniforms = {}) =>
      new ShaderMaterial({ vertexShader: VERTEX_SHADER, fragmentShader, uniforms: { ...garden.shared, uTurned: this.uTurned, ...uniforms }, transparent: true, depthWrite: false });
    this.ropes = HANDS.map(() => new Mesh(new PlaneGeometry(1, 1), material(ROPE_FRAGMENT)));
    this.lady = new Mesh(new PlaneGeometry(1, 1), material(LADY_FRAGMENT, { uPicture: { value: picture } }));
    // The far rope passes behind her.
    for (const mesh of [this.ropes[1]!, this.lady, this.ropes[0]!]) this.layer.hold(mesh);
    this.objects = [this.layer];
  }

  layout(home: HomeView): void {
    this.layer.fit(home);
    const fit = this.garden.fit!;
    const { x, y, height: planned, branch } = fit.plan.lady;
    const knot = settle(fit, branch.x, branch.y);
    const middle = settle(fit, x, y);
    const height = planned * fit.scale;
    this.pivot.position.set(knot.x, knot.y, 0);
    const [left, top] = [middle.x - knot.x, middle.y - knot.y];
    const replace = (mesh: Mesh, geometry: PlaneGeometry): void => {
      mesh.geometry.dispose();
      mesh.geometry = geometry;
    };
    replace(this.lady, new PlaneGeometry(height * aspectOf(this.lady.material.uniforms.uPicture!.value as Texture), height).translate(left, top, 0));
    HANDS.forEach((hand, index) => {
      const start = { x: index * KNOT_DISTANCE * fit.scale, y: index * -0.1 };
      const end = { x: left + hand.x * height, y: top + hand.y * height };
      const [across, down] = [end.x - start.x, end.y - start.y];
      const rope = new PlaneGeometry(ROPE_WIDTH * (fit.isWide ? 1.5 : 1.1), Math.hypot(across, down));
      rope.rotateZ(Math.atan2(down, across) + Math.PI / 2).translate((start.x + end.x) / 2, (start.y + end.y) / 2, 0);
      replace(this.ropes[index]!, rope);
    });
  }

  update({ time }: SceneMoment): void {
    this.pivot.rotation.z = SWING_ANGLE * Math.sin((time / SWING_SECONDS - LATE / 2) * Math.PI * 2);
    this.pivot.updateMatrix();
  }
}
