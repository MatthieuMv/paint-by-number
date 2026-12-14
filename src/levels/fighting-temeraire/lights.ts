import { AdditiveBlending, Mesh, PlaneGeometry, ShaderMaterial, type Object3D } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { Entrance } from "../../scene/entrance";
import { drawInDepthOrder } from "../../scene/cutout";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { SceneElement, SceneModule, SceneMoment } from "../../scene/sceneModule";
import type { Evening } from "./evening";
import { SHIPS, type Fleet, type ShipName } from "./fleet";
import { spotOnRiver } from "./riverPlaces";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying vec2 vPlace;
  uniform float uPresence;
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uColor;
  uniform vec3 uHeart;
  uniform float uWater;
  void main() {
    // The flame, its halo in the mist, and its broken thread on the water.
    float flicker = 0.9 + 0.07 * sin(uTime * 2.3 + uSeed) + 0.05 * sin(uTime * 5.1 + uSeed * 2.0);
    float far = length(vPlace * vec2(1.0, 0.92));
    float halo = exp(-far * 5.5) * 0.5 * smoothstep(1.0, 0.5, far);
    float heart = exp(-far * far * 260.0);
    float below = uWater - vPlace.y;
    float thread = 0.0;
    if (below > 0.0) {
      float waves = sin(below * 46.0 + uSeed + uTime * 1.1) * 0.5 + 0.5;
      thread = exp(-abs(vPlace.x + 0.025 * sin(below * 19.0 + uSeed + uTime * 0.7)) * 24.0) * (0.35 + 0.65 * waves) * smoothstep(1.0, 0.1, below) * smoothstep(0.0, 0.05, below) * 0.55;
    }
    vec3 color = uColor * (halo + thread) + uHeart * heart;
    gl_FragColor = vec4(color * flicker * smoothstep(0.0, 1.0, uPresence), 1.0);
  }
`;

interface Light {
  ship: ShipName;
  /** On its ship: across from -0.5 to 0.5, and up from the waterline, as shares of the size of the picture. */
  across: number;
  up: number;
  /** Half of its halo, compared to the height of the ship. */
  size: number;
}

const FIRE = { color: [1, 0.42, 0.2], heart: [1, 0.86, 0.5] };
const LANTERN = { color: [0.95, 0.66, 0.3], heart: [1, 0.93, 0.7] };

type LightKind = "fires" | "ridingLights";
/** Where Turner himself lit fires to load the coal, in his moonlit Keelmen. */
const LIGHTS: Record<LightKind, readonly Light[]> = {
  fires: [
    { ship: "masts", across: -0.215, up: 0.115, size: 0.2 },
    { ship: "masts", across: 0.115, up: 0.175, size: 0.26 },
    { ship: "masts", across: 0.335, up: 0.145, size: 0.22 },
  ],
  ridingLights: [
    { ship: "farShip", across: 0.1, up: 0.1, size: 0.2 },
    { ship: "barge", across: 0.34, up: 0.15, size: 0.15 },
    { ship: "greatShip", across: -0.02, up: 0.19, size: 0.12 },
    { ship: "brownSail", across: -0.2, up: 0.2, size: 0.22 },
    { ship: "smack", across: 0.28, up: 0.2, size: 0.26 },
    // The near one, on the post of the boat: the only large one on a phone.
    { ship: "loading", across: 0.145, up: 0.6, size: 0.75 },
  ],
};

/** The few lights that do not come from the sun: coal fires, then one lantern on each anchored ship. */
export class Lights implements SceneModule {
  readonly objects: Object3D[];
  readonly elements: Record<LightKind, SceneElement>;
  private readonly lamps: { kind: LightKind; light: Light; mesh: Mesh<PlaneGeometry, ShaderMaterial> }[];

  constructor(
    private readonly fleet: Fleet,
    private readonly evening: Evening,
  ) {
    const geometry = new PlaneGeometry(2, 2);
    this.lamps = (Object.keys(LIGHTS) as LightKind[]).flatMap((kind) =>
      LIGHTS[kind].map((light, index) => {
        const { color, heart } = kind === "fires" ? FIRE : LANTERN;
        const uniforms = { uPresence: { value: 0 }, uTime: evening.uniforms.uTime, uSeed: { value: index * 2.4 }, uColor: { value: color }, uHeart: { value: heart }, uWater: { value: 0 } };
        const material = new ShaderMaterial({ vertexShader: VERTEX_SHADER, fragmentShader: FRAGMENT_SHADER, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending });
        const mesh = new Mesh(geometry, material);
        mesh.frustumCulled = false;
        return { kind, light, mesh };
      }),
    );
    this.objects = this.lamps.map(({ mesh }) => mesh);
    const element = (kind: LightKind, shown: number): SceneElement => ({
      entrance: new Entrance(5, "sine.inOut"),
      destination: () => this.lamps.filter((lamp) => lamp.kind === kind)[shown]!.mesh.position.clone(),
    });
    this.elements = { fires: element("fires", 1), ridingLights: element("ridingLights", 1) };
  }

  layout(home: HomeView): void {
    for (const { light, mesh } of this.lamps) {
      const spot = spotOnRiver(home, SHIPS[light.ship]);
      const { aspect, depth } = this.fleet.pieces[light.ship];
      const scale = scaleAtDepth(home, depth);
      const size = light.size * spot.height;
      mesh.position.set((spot.x + light.across * spot.height * aspect) * scale, heightAtDepth(home, depth, spot.y + light.up * spot.height), -depth + 0.01);
      mesh.scale.set(size * scale, size * scale, 1);
      mesh.material.uniforms.uWater!.value = -light.up / light.size;
      drawInDepthOrder(mesh);
    }
  }

  update(_moment: SceneMoment): void {
    const { value: retreat } = this.evening.uniforms.uRetreat;
    for (const { kind, light, mesh } of this.lamps) {
      // A lantern is lit only on a ship that is there.
      const presence = this.elements[kind].entrance.presence * this.fleet.elements[light.ship].entrance.presence;
      mesh.material.uniforms.uPresence!.value = presence * (0.6 + 0.4 * this.evening.hour) * (SHIPS[light.ship].isNear ? 1 : 1 - retreat);
      mesh.visible = presence > 0;
    }
  }
}
