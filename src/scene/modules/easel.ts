import {
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NormalBlending,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  TorusGeometry,
  type Texture,
} from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import { LANTERN } from "../../config/sceneConfig";
import type { SceneModule, SceneMoment } from "../sceneModule";
import type { Flame } from "./landscape";

const CANVAS_THICKNESS = 0.28;
const LEG_LENGTH = 20;
const LIGHT_INTENSITY = 40;
const TRAY = { width: 8.6, height: 0.24, depth: 0.9 };

const GLOW_VERTEX_SHADER = /* glsl */ `
  varying vec2 vOffset;
  void main() {
    vOffset = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLOW_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vOffset;
  uniform vec3 uColor;
  uniform float uStrength;
  uniform float uPower;
  void main() {
    float glow = pow(max(1.0 - length(vOffset), 0.0), uPower) * uStrength;
    gl_FragColor = vec4(uColor, glow);
  }
`;

function createGlow(width: number, height: number, color: string, power: number, isLight: boolean): Mesh<PlaneGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    vertexShader: GLOW_VERTEX_SHADER,
    fragmentShader: GLOW_FRAGMENT_SHADER,
    uniforms: { uColor: { value: new Color().setStyle(color, "srgb-linear") }, uStrength: { value: 1 }, uPower: { value: power } },
    blending: isLight ? AdditiveBlending : NormalBlending,
    transparent: true,
    depthWrite: false,
  });
  return new Mesh(new PlaneGeometry(width, height), material);
}

/** Wooden easel, stretched canvas edges and the lantern that lights them. */
export class Easel implements SceneModule {
  readonly objects: Group[];
  /** The lantern, for the grass around it. */
  readonly flame: Flame;
  private readonly group = new Group();
  private readonly lanternX = LANTERN.x;
  private readonly lanternY: number;
  private flicker = 0;
  private readonly lanternGlow: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly lanternCore: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly lanternLight = new PointLight("#ffb45e", LIGHT_INTENSITY, 22, 1.6);
  private readonly lantern = new Group();

  constructor(
    private readonly paintingHeight: number,
    woodTexture: Texture,
  ) {
    woodTexture.colorSpace = SRGBColorSpace;
    woodTexture.wrapS = woodTexture.wrapT = RepeatWrapping;
    const trayY = -paintingHeight / 2 - TRAY.height / 2;
    this.lanternY = trayY - LANTERN.dropBelowTray;
    this.objects = [this.group];
    const readFlicker = (): number => this.flicker;
    this.flame = {
      x: this.lanternX,
      y: this.lanternY,
      reach: LANTERN.glowSize * 0.33,
      get strength() {
        return readFlicker();
      },
    };
    this.buildShadow();
    this.buildCanvas();
    this.buildFrame(new MeshLambertMaterial({ map: woodTexture }), trayY);
    this.lanternGlow = createGlow(LANTERN.glowSize, LANTERN.glowSize, "#ff9a3c", 2.6, true);
    this.lanternCore = createGlow(2.1, 2.1, "#ffd27a", 2.2, true);
    this.buildLantern(trayY);
    const nightLight = new AmbientLight("#8fa6dd", 1.5);
    this.group.add(nightLight, this.lanternLight);
  }

  private addBox(width: number, height: number, depth: number, material: MeshLambertMaterial, x: number, y: number, z: number, tilt = 0): Mesh {
    const box = new Mesh(new BoxGeometry(width, height, depth), material);
    box.position.set(x, y, z);
    box.rotation.z = tilt;
    this.group.add(box);
    return box;
  }

  /** A soft dark halo that lifts the canvas from the busy scenery. */
  private buildShadow(): void {
    const shadow = createGlow(PAINTING_WIDTH * 2, this.paintingHeight * 2.1, "#050a1e", 1.1, false);
    shadow.material.uniforms.uStrength!.value = 0.95;
    shadow.position.set(0, -0.2, -1.6);
    this.group.add(shadow);
  }

  private buildCanvas(): void {
    const edge = new MeshLambertMaterial({ color: "#d9c9a8" });
    this.addBox(PAINTING_WIDTH + 0.05, this.paintingHeight + 0.05, CANVAS_THICKNESS, edge, 0, 0, -CANVAS_THICKNESS / 2 - 0.02);
  }

  private buildFrame(wood: MeshLambertMaterial, trayY: number): void {
    const behind = -CANVAS_THICKNESS - 0.25;
    const legTilt = 0.13;
    const legY = this.paintingHeight / 2 + 1.3 - LEG_LENGTH / 2;
    this.addBox(0.42, LEG_LENGTH, 0.3, wood, -1.15 - 0.065 * LEG_LENGTH, legY, behind, -legTilt);
    this.addBox(0.42, LEG_LENGTH, 0.3, wood, 1.15 + 0.065 * LEG_LENGTH, legY, behind, legTilt);
    // Flat, because the sides of a box would be seen edge-on and flicker through the canvas as a thin line.
    const post = new Mesh(new PlaneGeometry(0.5, LEG_LENGTH * 0.8), wood);
    post.position.set(0, legY + 2.6, behind + 0.2);
    this.group.add(post);
    this.addBox(TRAY.width, TRAY.height, TRAY.depth, wood, 0, trayY, 0.05);
    this.addBox(TRAY.width * 0.985, 0.12, 0.1, wood, 0, trayY + 0.16, 0.45);
    this.addBox(1.5, 0.3, 0.5, wood, 0, this.paintingHeight / 2 + 0.13, -0.08);
    this.addBox(5.6, 0.3, 0.2, wood, 0, trayY - 2.5, behind + 0.05);
  }

  private buildLantern(trayY: number): void {
    const metal = new MeshLambertMaterial({ color: "#3a3230" });
    const glass = new MeshBasicMaterial({ color: "#ffcf73" });
    const body = new Mesh(new CylinderGeometry(0.2, 0.24, 0.5, 12), glass);
    const roof = new Mesh(new CylinderGeometry(0.08, 0.33, 0.24, 12), metal);
    roof.position.y = 0.36;
    const base = new Mesh(new CylinderGeometry(0.31, 0.31, 0.1, 12), metal);
    base.position.y = -0.29;
    const ring = new Mesh(new TorusGeometry(0.15, 0.025, 6, 18), metal);
    ring.position.y = 0.6;
    const bars = [-0.21, 0.21].map((x) => {
      const bar = new Mesh(new BoxGeometry(0.04, 0.56, 0.04), metal);
      bar.position.set(x, 0, 0.12);
      return bar;
    });
    const cord = new Mesh(new BoxGeometry(0.03, LANTERN.dropBelowTray - 0.7, 0.03), metal);
    cord.position.y = 0.7 + (LANTERN.dropBelowTray - 0.7) / 2;
    const hanging = new Group();
    hanging.add(body, roof, base, ring, cord, ...bars);
    hanging.position.y = -LANTERN.dropBelowTray;
    this.lantern.add(hanging);
    this.lantern.position.set(this.lanternX, trayY, 0.4);
    this.lanternCore.position.set(this.lanternX, this.lanternY, 0.7);
    // Behind the canvas: in front, it would wash out the colors being painted.
    this.lanternGlow.position.set(this.lanternX, this.lanternY, -0.7);
    this.lanternLight.position.set(this.lanternX + 0.4, this.lanternY + 0.3, 2.4);
    this.group.add(this.lantern, this.lanternCore, this.lanternGlow);
  }

  layout(): void {}

  update({ time }: SceneMoment): void {
    this.flicker = 0.86 + 0.07 * Math.sin(time * 7.3) + 0.05 * Math.sin(time * 12.7 + 1) + 0.04 * Math.sin(time * 3.1 + 2);
    const { flicker } = this;
    this.lanternLight.intensity = LIGHT_INTENSITY * flicker;
    this.lanternCore.material.uniforms.uStrength!.value = 0.9 * flicker;
    this.lanternGlow.material.uniforms.uStrength!.value = 0.5 * flicker;
    this.lantern.rotation.z = Math.sin(time * 0.9) * 0.035;
  }
}
