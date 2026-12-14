import { DoubleSide, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, RepeatWrapping, ShaderMaterial, Vector3, type IUniform, type Object3D, type Texture } from "three";
import { createRandom } from "../../painting/noiseTexture";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import { GardenLayer, type Garden } from "./garden";

/** Upper corners of the canvas where the ropes appear, and how far they lean toward each other for each unit they climb. */
const ROPE = { x: 4.45, lean: 0.085, width: 0.34, length: 13, turnLength: 1.36 };
/** The seat is a little wider than the canvas, which stands on its velvet. */
const SEAT = { width: 10.9, height: 0.72, sunk: 0.08 };
const FRINGE = { width: 10.5, height: 0.6, overlap: 0.05 };
const ROSES_PER_ROPE = 7;
const FIRST_ROSE = 0.55;
const ROSE_DISTANCE = 0.62;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPicture;
  varying float vAlong;
  uniform vec2 uRepeat;
  uniform float uTime;
  void main() {
    vPicture = uv * uRepeat;
    vAlong = uv.y;
    vec4 place = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      place = instanceMatrix * place;
    #endif
    #ifdef HANGS
      place.x += (1.0 - uv.y) * 0.07 * sin(uTime * 1.2 + position.x * 0.9);
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * place;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying float vAlong;
  uniform sampler2D uPicture;
  uniform float uPresence;
  uniform float uFinale;
  uniform float uLight;
  uniform vec4 uWindow;
  void main() {
    vec4 picture = texture2D(uPicture, uWindow.xy + vPicture * uWindow.zw);
    float alpha = picture.a;
    #ifdef CLIMBS
      alpha *= smoothstep(vAlong - 0.02, vAlong + 0.02, uPresence * 1.05);
    #endif
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(picture.rgb * uLight * mix(0.86, 1.06, uFinale), alpha);
  }
`;

interface Look {
  light?: number;
  repeat?: [number, number];
  /** Part of the picture that is used: its lower left corner, then its size. */
  window?: [number, number, number, number];
  defines?: Record<string, boolean>;
}

export interface SwingPictures {
  rope: Texture;
  ribbon: Texture;
  seat: Texture;
  fringe: Texture;
  roses: Texture;
}

/** The swing that holds the canvas. It is the only thing that does not move: the garden does. */
export class Swing implements SceneModule {
  readonly objects: Object3D[];
  readonly ribbon: SceneElement;
  readonly fringe: SceneElement;
  readonly garland: SceneElement;
  private readonly layer = new GardenLayer("swing");
  private readonly presences: { entrance: Entrance; uniform: IUniform<number>; mesh: Mesh }[] = [];
  private readonly roses: InstancedMesh<PlaneGeometry, ShaderMaterial>;
  private readonly top: number;
  private grown = -1;

  constructor(
    pictures: SwingPictures,
    private readonly garden: Garden,
    paintingHeight: number,
  ) {
    this.top = paintingHeight / 2;
    for (const texture of [pictures.rope, pictures.ribbon]) texture.wrapT = RepeatWrapping;

    const bottom = -this.top;
    const fringe = this.add(pictures.fringe, new PlaneGeometry(FRINGE.width, FRINGE.height), { defines: { HANGS: true }, light: 0.95 });
    const fringeTop = bottom + SEAT.sunk - SEAT.height + FRINGE.overlap;
    fringe.mesh.geometry.translate(0, -FRINGE.height / 2, 0);
    fringe.mesh.position.y = fringeTop;
    for (const side of [-1, 1]) this.addRope(pictures.rope, side, { light: 0.9 });
    const ribbons = [-1, 1].map((side) => this.addRope(pictures.ribbon, side, { defines: { CLIMBS: true } }, 1.3));
    const seat = this.add(pictures.seat, new PlaneGeometry(SEAT.width, SEAT.height), {});
    seat.mesh.position.y = bottom + SEAT.sunk - SEAT.height / 2;

    const rosesMaterial = this.material(pictures.roses, { window: [0.36, 0.035, 0.35, 0.2], light: 0.98 });
    this.roses = new InstancedMesh(new PlaneGeometry(1, 0.92), rosesMaterial, ROSES_PER_ROPE * 2);
    this.layer.hold(this.roses);
    this.objects = [this.layer];

    const ribbonEntrance = new Entrance(2.4, "sine.inOut");
    for (const { mesh, uniform } of ribbons) this.presences.push({ entrance: ribbonEntrance, uniform, mesh });
    this.ribbon = { entrance: ribbonEntrance, destination: () => new Vector3(ROPE.x - 0.1, this.top + 1.5, 0) };
    const fringeEntrance = new Entrance(1.4, "back.out(1.6)");
    this.presences.push({ entrance: fringeEntrance, uniform: fringe.uniform, mesh: fringe.mesh });
    this.fringe = { entrance: fringeEntrance, destination: () => new Vector3(0, fringeTop - 0.2, 0) };
    this.garland = { entrance: new Entrance(2.6, "none"), destination: () => new Vector3(-ROPE.x + 0.1, this.top + 1.5, 0) };
  }

  private material(picture: Texture, { light = 1, repeat = [1, 1], window = [0, 0, 1, 1], defines = {} }: Look): ShaderMaterial { // prettier-ignore
    return new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines,
      uniforms: { ...this.garden.shared, uPicture: { value: picture }, uPresence: { value: 0 }, uLight: { value: light }, uRepeat: { value: repeat }, uWindow: { value: window } },
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    });
  }

  private add(picture: Texture, geometry: PlaneGeometry, look: Look): { mesh: Mesh; uniform: IUniform<number> } {
    const material = this.material(picture, look);
    const mesh = new Mesh(geometry, material);
    this.layer.hold(mesh);
    return { mesh, uniform: material.uniforms.uPresence as IUniform<number> };
  }

  /** From behind the canvas up into the leaves. */
  private addRope(picture: Texture, side: number, look: Look, thickness = 1): { mesh: Mesh; uniform: IUniform<number> } {
    const geometry = new PlaneGeometry(ROPE.width * thickness, ROPE.length).translate(0, ROPE.length / 2, 0);
    const rope = this.add(picture, geometry, { ...look, repeat: [1, ROPE.length / ROPE.turnLength] });
    rope.mesh.position.set(side * (ROPE.x + ROPE.lean), this.top - 1, 0);
    rope.mesh.rotation.z = side * Math.atan(ROPE.lean);
    return rope;
  }

  layout(home: HomeView): void {
    this.layer.fit(home);
  }

  update(_moment: SceneMoment): void {
    for (const { entrance, uniform, mesh } of this.presences) {
      uniform.value = entrance.presence;
      mesh.visible = entrance.isVisible;
    }
    const fringe = this.presences.at(-1)!;
    fringe.mesh.scale.y = Math.max(fringe.entrance.presence, 0.001);
    this.growRoses();
  }

  /** The roses open one after the other, from the canvas upwards. */
  private growRoses(): void {
    const { presence, isVisible } = this.garland.entrance;
    this.roses.visible = isVisible;
    if (!isVisible || presence === this.grown) return;
    this.grown = presence;
    const random = createRandom(7);
    const [matrix, turn, up] = [new Matrix4(), new Quaternion(), new Vector3(0, 0, 1)];
    for (let index = 0; index < ROSES_PER_ROPE * 2; index++) {
      const side = index % 2 === 0 ? -1 : 1;
      const step = Math.floor(index / 2);
      const height = FIRST_ROSE + step * ROSE_DISTANCE;
      const opened = Math.min(Math.max(presence * (ROSES_PER_ROPE + 2) - step, 0), 2) / 2;
      const size = (0.78 + random() * 0.4) * Math.sin((opened * Math.PI) / 2);
      const x = side * (ROPE.x - height * ROPE.lean) + (step % 2 === 0 ? 0.14 : -0.14);
      turn.setFromAxisAngle(up, random() * Math.PI * 2);
      matrix.compose(new Vector3(x, this.top + height, 0), turn, new Vector3(size * (step % 2 === 0 ? 1 : -1), size, 1));
      this.roses.setMatrixAt(index, matrix);
    }
    this.roses.instanceMatrix.needsUpdate = true;
  }
}
