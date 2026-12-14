import { Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector2, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule } from "../../scene/sceneModule";
import { OPENINGS } from "./elements";
import { GardenLayer, LAYERS, SWAY, type Garden } from "./garden";

/** Larger than the framed view: the title and the last picture are seen from further away. */
const OVERSIZE = { width: 1.75, height: 2.1 };
/** Fine enough for the holes: what happens between two corners is a straight line. */
const GRID = { columns: 128, rows: 118 };
/** Painting units covered by the picture, which repeats without a seam. */
const TILE = { narrow: 15, wide: 21 };

/** How far the leaves are open at a place, from 0 to 1. Shared by the corners of the thicket. */
const HOLES = /* glsl */ `
  #define HOLES ${OPENINGS.length}
  uniform vec4 uHoles[HOLES];
  uniform float uPresence[HOLES];
  uniform vec3 uWindow;
  uniform float uFinale;

  /** Distance to the middle of the window that stays open at the end: 1 on its border. */
  float windowDistance(vec2 place) {
    vec2 share = abs(place - vec2(0.0, uWindow.z)) / uWindow.xy;
    share *= share;
    return sqrt(sqrt(dot(share, share)));
  }
`;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vLeaves;
  varying vec2 vPlace;
  varying float vOpen;
  varying float vLight;
  ${HOLES}
  ${SWAY}
  void main() {
    vec2 place = position.xy;
    vec2 pushed = vec2(0.0);
    float closed = 1.0;
    float light = 0.0;
    for (int index = 0; index < HOLES; index++) {
      float presence = uPresence[index];
      if (presence <= 0.0) continue;
      vec4 hole = uHoles[index];
      vec2 away = (place - hole.xy) / hole.zw;
      // Nobody cut this hole: its border goes in and out.
      float around = atan(away.y, away.x);
      float distance = length(away) * (1.0 + 0.13 * sin(around * 3.0 + float(index) * 2.4) + 0.08 * sin(around * 5.0 + float(index) * 1.3));
      float reach = max(presence, 0.001);
      closed *= 1.0 - (1.0 - smoothstep(0.55 * reach, 1.3 * reach, distance)) * min(presence * 1.6, 1.0);
      // The leaves are pushed aside: they come from closer to the middle.
      pushed += away * hole.zw * 0.55 * reach * exp(-distance * distance * 1.1);
      light = max(light, presence * exp(-distance * distance * 0.55));
    }
    // Between two holes that touch, no leaf stays alone in the air.
    closed = pow(closed, 1.7);
    // At the end everything opens, from the canvas outwards.
    float edge = windowDistance(place);
    float opened = smoothstep(1.16, 0.84, edge) * smoothstep(0.0, 0.25, uFinale * 1.3 - edge * 1.05);
    vOpen = max(1.0 - closed, opened);
    vLight = max(light, opened * 0.6 + uFinale * 0.5 * smoothstep(1.7, 1.0, edge));
    vLeaves = place - pushed;
    vPlace = place;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(swayed(place, ${LAYERS.thicket.reach.toFixed(2)}), 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vLeaves;
  varying vec2 vPlace;
  varying float vOpen;
  varying float vLight;
  uniform sampler2D uPicture;
  uniform sampler2D uTurn;
  uniform vec2 uTile;
  uniform float uTime;
  uniform float uAwake;
  void main() {
    // Air in the leaves: each bunch trembles on its own.
    vec2 air = 0.02 * vec2(sin(uTime * 0.9 + vPlace.x * 1.7 + vPlace.y * 2.3), sin(uTime * 0.7 + vPlace.x * 2.1 - vPlace.y * 1.3));
    vec2 place = (vLeaves + air) / uTile;
    // Each touch of the brush has its own moment to turn aside, so a hole always ends on whole leaves.
    float turn = texture2D(uTurn, place).r * 0.86 + 0.07;
    float alpha = 1.0 - smoothstep(turn - 0.035, turn + 0.035, vOpen);
    if (alpha < 0.01) discard;
    vec3 color = texture2D(uPicture, place).rgb;
    float leaf = max(color.g, color.r);
    // The light of the park comes through the leaves around a hole, yellow-green.
    float border = smoothstep(0.34, 0.0, turn - vOpen) * step(0.002, vOpen);
    // The sun does not reach all the leaves: large spots of light wander over them.
    float spots = sin(vPlace.x * 0.46 + sin(vPlace.y * 0.37 + uTime * 0.05) * 1.7) * sin(vPlace.y * 0.55 + sin(vPlace.x * 0.29 - uTime * 0.04) * 1.9);
    spots = smoothstep(-0.35, 0.95, spots);
    color *= (0.6 + 0.2 * uAwake) * mix(0.8, 1.75, spots) + 0.75 * vLight;
    color += vec3(0.05, 0.045, 0.0) * leaf * spots;
    color += vec3(0.52, 0.56, 0.2) * leaf * border * 0.95;
    gl_FragColor = vec4(color, alpha);
  }
`;

/** The dark leaves in front of the park. Touch by touch, they turn aside where a color opens them. */
export class Thicket implements SceneModule {
  readonly objects: Object3D[];
  private readonly layer = new GardenLayer("thicket");
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(
    picture: Texture,
    turn: Texture,
    private readonly garden: Garden,
  ) {
    for (const texture of [picture, turn]) texture.wrapS = texture.wrapT = RepeatWrapping;
    const { uHoles, uPresence, uWindow } = garden;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { ...garden.shared, uHoles, uPresence, uWindow, uPicture: { value: picture }, uTurn: { value: turn }, uTile: { value: new Vector2(1, 1) } },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.layer.hold(this.mesh);
    this.objects = [this.layer];
  }

  layout(home: HomeView): void {
    this.layer.fit(home);
    const geometry = new PlaneGeometry(home.width * OVERSIZE.width, home.height * OVERSIZE.height, GRID.columns, GRID.rows);
    geometry.translate(0, home.centerY, 0);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    this.mesh.material.uniforms.uTile!.value.setScalar(this.garden.fit!.isWide ? TILE.wide : TILE.narrow);
  }

  update(): void {}
}
