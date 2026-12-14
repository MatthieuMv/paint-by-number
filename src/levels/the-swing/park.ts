import { Mesh, PlaneGeometry, ShaderMaterial, Vector4, type Object3D, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneModule } from "../../scene/sceneModule";
import { GardenLayer, LAYERS, SHADE, SWAY, type Garden } from "./garden";
import { settle } from "./gardenPlaces";

/** More light on the lower half of the park. On a phone it is a small strip, and it must be read at once. */
const LOW_LIGHT = { tall: 0.24, wide: 0.12 };

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vPicture;
  varying vec2 vPark;
  varying vec2 vPlace;
  uniform vec4 uPark;
  uniform float uDrop;
  ${SWAY}
  void main() {
    vPicture = uv;
    vPlace = position.xy;
    // Heights of the plan, before the part above the canvas comes closer to it.
    vPark = vec2(uPark.x + uv.x * uPark.z, uPark.y - (1.0 - uv.y) * uPark.w);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(swayed(position.xy, ${LAYERS.park.reach.toFixed(2)}), 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPark;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  uniform sampler2D uNoise;
  uniform vec4 uPark;
  uniform vec4 uWater;
  uniform float uDrop;
  uniform float uLowLight;
  uniform float uTime;
  uniform float uFinale;
  ${SHADE}
  void main() {
    vec2 place = vPicture;
    place.y += uDrop / uPark.w * smoothstep(-3.0, 3.0, vPark.y);
    vec3 color = texture2D(uPicture, place).rgb;
    // Water that falls: only its light moves.
    vec2 fromWater = abs(vPark - uWater.xy) / uWater.zw;
    float water = (1.0 - smoothstep(0.5, 1.0, fromWater.x)) * (1.0 - smoothstep(0.8, 1.0, fromWater.y)) * smoothstep(0.42, 0.75, color.b);
    float glitter = texture2D(uNoise, vec2(vPark.x * 0.21, vPark.y * 0.05 + uTime * 0.11)).r - 0.42;
    color += water * glitter * 0.9;
    // Old varnish took the blue out of the sky, and half of the sun out of the terrace below the canvas.
    color = mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.22) * vec3(0.97, 1.0, 1.07);
    color *= 1.0 + uLowLight * smoothstep(2.0, -6.0, vPark.y);
    // Quieter than the canvas until it is finished.
    color *= mix(0.84, 1.04, uFinale) * shadeAt(vPlace);
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** The park in full sun, behind the leaves: two paintings of Fragonard that became one. It was there from the start. */
export class Park implements SceneModule {
  readonly objects: Object3D[];
  private readonly layer = new GardenLayer("park");
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(
    private readonly pictures: { tall: Texture; wide: Texture },
    noise: Texture,
    private readonly garden: Garden,
  ) {
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        ...garden.shared,
        uPicture: { value: pictures.tall },
        uNoise: { value: noise },
        uPark: { value: new Vector4(0, 0, 1, 1) },
        uWater: { value: new Vector4() },
        uDrop: { value: 0 },
        uLowLight: { value: 0 },
      },
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.layer.hold(this.mesh);
    this.objects = [this.layer];
  }

  layout(home: HomeView): void {
    const fit = this.garden.fit!;
    const { park, water } = fit.plan;
    this.layer.fit(home);
    const geometry = new PlaneGeometry(park.width * fit.scale, park.height * fit.scale);
    const middle = settle({ ...fit, drop: 0 }, park.left + park.width / 2, park.top - park.height / 2);
    geometry.translate(middle.x, middle.y, 0);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    const { uniforms } = this.mesh.material;
    uniforms.uPicture!.value = fit.isWide ? this.pictures.wide : this.pictures.tall;
    uniforms.uPark!.value.set(park.left, park.top, park.width, park.height);
    uniforms.uWater!.value.set(...water);
    uniforms.uDrop!.value = fit.drop;
    uniforms.uLowLight!.value = fit.isWide ? LOW_LIGHT.wide : LOW_LIGHT.tall;
  }

  update(): void {}
}
