import { Mesh, PlaneGeometry, ShaderMaterial, type Texture, Vector2 } from "three";
import type { Presence } from "./elements";
import type { Vintage } from "./vintageLayout";

/** A single view across the vineyards. Each clearing uncovers more of the same hillside. */
export function vineyardLayer(vista: Texture) {
  const size = new Vector2();
  const landmark = new Vector2();
  const mist = { value: 0 };
  const mesh = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms: { vista: { value: vista }, size: { value: size }, landmark: { value: landmark }, mist },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 at;
        void main() {
          at = vec2(uv.x, 1. - uv.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
      fragmentShader: `
        varying vec2 at;
        uniform sampler2D vista;
        uniform vec2 size;
        uniform vec2 landmark;
        uniform float mist;
        void main() {
          vec2 offset = (at * 2. - .5) * size - landmark;
          vec2 sampleAt = vec2(.14, .56) + offset / vec2(1340., -1340. * 941. / 1672.);
          vec3 colour = texture2D(vista, sampleAt).rgb;
          colour = mix(vec3(86., 52., 32.) / 255., colour, clamp((offset.y + 365.) / 215., 0., 1.));
          float height = clamp((offset.y + 160.) / 440., 0., 1.);
          vec3 haze = mix(vec3(79., 46., 35.), vec3(232., 180., 108.), min(1., height / .38));
          haze = mix(haze, vec3(84., 45., 26.), max(0., (height - .38) / .62));
          gl_FragColor = vec4(mix(colour, haze / 255., mist), 1.);
        }
      `,
    }),
  );
  mesh.name = "vineyard";
  mesh.renderOrder = -2;
  return {
    mesh,
    layout({ home, width, h, tower, horizon }: Vintage) {
      const depth = 0.16;
      mesh.position.set(0, home.centerY, -home.distance * depth);
      mesh.scale.set(home.width * 2 * (1 + depth), home.height * 2 * (1 + depth), 1);
      size.set(width, h);
      landmark.set(tower, horizon);
    },
    update(amount: Presence) {
      mist.value = 0.22 * (1 - amount.valley) + 0.16 * (1 - amount.cypresses) + 0.16 * (1 - amount.clouds)
        + 0.14 * (1 - amount.fields) + 0.12 * (1 - amount.mist);
    },
  };
}
