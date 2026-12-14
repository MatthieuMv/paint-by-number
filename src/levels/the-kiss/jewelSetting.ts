import { Mesh, Path, ShaderMaterial, Shape, ShapeGeometry, type Object3D } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule } from "../../scene/sceneModule";
import { FlatLayer } from "./flatLayer";
import { GOLD_LIGHT, PLACE_VERTEX, type GoldLight } from "./goldLight";
import { BAND } from "./scenePlacer";

const DEPTH = 0.04;
/** Width of the dark line where the band meets the void. */
const SHADE = 0.3;
/** The band goes on a little behind the canvas, so no gap opens when the camera moves. */
const OVERLAP = 0.1;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPlace;
  uniform vec2 uCanvas;
  uniform vec2 uBand;
  ${GOLD_LIGHT}

  void main() {
    // From 0 at the canvas to 1 at the outer edge of the band, on all four sides.
    vec2 outside = (abs(vPlace) - uCanvas) / uBand;
    float across = max(outside.x, outside.y);
    float width = outside.x > outside.y ? uBand.x : uBand.y;
    float beyond = (across - 1.0) * width;

    // Dents of a small hammer, side by side and never in line.
    vec2 blow = vPlace / 0.30;
    vec2 base = floor(blow);
    float nearest = 9.0;
    float second = 9.0;
    vec2 dent = vec2(0.0);
    vec2 dice = vec2(0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      vec2 cell = base + vec2(float(x), float(y));
      vec2 random = hash2(cell + 40.0);
      vec2 toDent = blow - cell - 0.15 - 0.7 * random;
      float reach = length(toDent);
      if (reach < nearest) { second = nearest; nearest = reach; dent = toDent; dice = random; }
      else second = min(second, reach);
    }
    vec3 wear = texture2D(uLeaf, vPlace * 0.3).rgb;
    // Both rims of the band are rolled.
    float roll = (across - 0.5) * 2.0;
    vec2 slope = dent * 0.5 + (dice - 0.5) * 0.2 + (wear.rg - 0.5) * 0.35 + (outside.x > outside.y ? vec2(sign(vPlace.x), 0.0) : vec2(0.0, sign(vPlace.y))) * roll * abs(roll) * 0.35;
    vec2 away = slope - shiningSlope(vPlace) * 1.2 + vec2(0.06, -0.10);
    float square = dot(away, away);
    float light = 0.10 + 0.14 * dice.x + 0.36 * exp(-square / 0.10) + 0.5 * exp(-square / 0.008);
    light *= 0.78 + 0.22 * smoothstep(0.0, 0.16, second - nearest);
    light *= 0.7 + 0.5 * wear.b;
    vec3 color = goldRamp(light + 0.5 * waveAt(vPlace)) * vec3(0.90, 0.88, 0.80);
    // A dark line on each side, as around everything in this world.
    color *= smoothstep(0.0, 0.03, (1.0 - across) * width) * smoothstep(-0.005, 0.035, across * width);

    float band = 1.0 - smoothstep(0.0, 0.012, beyond);
    float shade = 0.55 * exp(-max(beyond, 0.0) * 13.0) * (1.0 - smoothstep(0.2, 0.3, beyond));
    gl_FragColor = vec4(mix(vec3(0.03, 0.015, 0.005), color, band), max(band, shade));
  }
`;

function rectangle<Outline extends Path>(outline: Outline, halfWidth: number, halfHeight: number): Outline {
  outline.moveTo(-halfWidth, -halfHeight);
  outline.lineTo(halfWidth, -halfHeight);
  outline.lineTo(halfWidth, halfHeight);
  outline.lineTo(-halfWidth, halfHeight);
  outline.closePath();
  return outline;
}

/** The canvas is set like a stone: a band of brass runs around it, hammered by hand. */
export class JewelSetting implements SceneModule {
  private readonly layer = new FlatLayer(DEPTH);
  readonly objects: Object3D[] = [this.layer.group];

  constructor(light: GoldLight, paintingHeight: number) {
    const canvas = [PAINTING_WIDTH / 2, paintingHeight / 2] as const;
    const shape = rectangle(new Shape(), canvas[0] + BAND.side + SHADE, canvas[1] + BAND.height + SHADE);
    shape.holes.push(rectangle(new Path(), canvas[0] - OVERLAP, canvas[1] - OVERLAP));
    const material = new ShaderMaterial({
      vertexShader: PLACE_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { ...light.uniforms, uCanvas: { value: canvas }, uBand: { value: [BAND.side, BAND.height] } },
      transparent: true,
      depthWrite: false,
    });
    this.layer.add(new Mesh(new ShapeGeometry(shape), material));
  }

  layout(home: HomeView): void {
    this.layer.layout(home);
  }

  update(): void {}
}
