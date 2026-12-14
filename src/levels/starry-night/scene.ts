import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import { CYPRESS, CYPRESS_IMAGES, type CypressImage } from "../../config/cypressConfig";
import { aspectOf } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import { Meteors } from "../../scene/modules/meteors";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { compose, project, UNIT, type Piece } from "./composition";
import { ELEMENT_ORDER, type Reward } from "./elements";
import { landscape } from "./landscape";

const VERTEX = /* glsl */ `
  uniform vec4 crop;
  varying vec2 at;
  void main() {
    at = crop.xy + uv * crop.zw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D picture;
  uniform vec3 tint;
  uniform float opacity;
  varying vec2 at;
  void main() {
    #ifdef GLOW
      gl_FragColor = vec4(tint, opacity * max(0., 1. - length(at * 2. - 1.)));
    #else
      vec4 ink = texture2D(picture, at);
      gl_FragColor = vec4(ink.rgb, ink.a * opacity);
    #endif
  }
`;

type Images = Record<CypressImage, Texture>;

/** Pivot at the roots or feet. The geometry is allocated once, even across orientation changes. */
function makePiece(piece: Piece, images: Images, index: number) {
  const picture = piece.image === "glow" ? null : images[piece.image];
  const tint = piece.tint ?? 0xffffff;
  const uniforms = {
    picture: { value: picture },
    crop: { value: piece.crop ?? [0, 0, 1, 1] },
    tint: { value: [tint >> 16, (tint >> 8) & 255, tint & 255].map((channel) => channel / 255) },
    opacity: { value: 0 },
  };
  const geometry = new PlaneGeometry(1, 1).translate(0, 0.5 - (piece.pivot ?? 0), 0);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT,
    defines: picture ? {} : { GLOW: 1 }, transparent: true, depthWrite: false,
  }));
  mesh.name = piece.reward ?? piece.image;
  // Keep the ground between stars and village, even at a tilted camera angle.
  mesh.renderOrder = (piece.depth === CYPRESS.depth.lights ? -3 : -1) + index / 100;
  const scale = UNIT * (1 + piece.depth);
  const width = (piece.width ?? piece.height * aspectOf(picture!)) * scale;
  const height = piece.height * scale;
  const origin = new Vector3();
  return { mesh, width, height, origin, opacity: uniforms.opacity };
}

function build(images: Images) {
  const sky = landscape(images.sky, false);
  const land = landscape(images.ground, true);
  const entrances = Object.fromEntries(ELEMENT_ORDER.map((name) => [name, new Entrance(CYPRESS.entranceSeconds)])) as Record<Reward, Entrance>;
  const presence = (name: Reward) => entrances[name].presence;
  // Stage collects its objects before the first layout.
  let plan = compose({
    width: CYPRESS.width * UNIT, height: CYPRESS.height * UNIT, distance: 1,
    centerY: (CYPRESS.paperCenter - CYPRESS.height / 2) * UNIT, aspect: CYPRESS.width / CYPRESS.height,
  });
  const pieces = plan.pieces.map((piece, index) => makePiece(piece, images, index));
  const module: SceneModule = {
    objects: [sky.mesh, land.mesh, ...pieces.map(({ mesh }) => mesh)],
    layout(home) {
      plan = compose(home);
      sky.layout(home, plan);
      land.layout(home, plan);
      plan.pieces.forEach(({ x, y, depth }, index) => {
        const part = pieces[index]!;
        part.origin.copy(project(home, x, y, depth));
        part.mesh.position.copy(part.origin);
      });
    },
    update({ time }) {
      sky.light[0] = presence("blue");
      // Reserve some of the spiral's light for the first silhouette and the final moon.
      sky.light[1] = 0.34 * presence("wind") + 0.14 * presence("sapling") + 0.4 * presence("spiral") + 0.12 * presence("moonlight");
      sky.light[2] = land.light[2] = presence("moonlight");
      land.light[0] = presence("gold");
      land.light[1] = presence("gust");
      const tree = 0.31 * presence("sapling") + 0.21 * presence("branches") + 0.28 * presence("crown") + 0.2 * presence("tip");
      plan.pieces.forEach(({ image, angle, reward, opacity, effect }, index) => {
        const part = pieces[index]!;
        const amount = reward ? presence(reward) : 1;
        const { mesh } = part;
        mesh.visible = amount > 0;
        if (!mesh.visible) return;
        const growth = image === "cypress" ? tree : 1;
        mesh.scale.set(part.width * growth, part.height * growth, 1);
        const entering = 1 - amount;
        const inSky = image === "star" || image === "moon";
        const rooted = image === "iris" || image === "wheat" || image === "poppies";
        mesh.rotation.z = -(angle ?? 0) + entering * (inSky ? 0.48 : -0.09);
        if (rooted) mesh.rotation.z += 0.012 * Math.sin(time * 1.3 + part.origin.x);
        mesh.position.y = part.origin.y - (inSky || image === "glow" ? 0 : entering * part.height * 0.13);
        part.opacity.value = amount * (opacity ?? 1);
        if (image === "village") part.opacity.value *= 0.67 + 0.33 * presence("steeple");
        if (effect === "shade") part.opacity.value *= 1 - presence("branches");
        if (effect === "flicker") part.opacity.value *= 0.97 + 0.03 * Math.sin(time * 3);
      });
    },
  };
  const elements = ELEMENT_ORDER.map((name) => ({ entrance: entrances[name], destination: () => plan.targets.get(name)! }));
  const shower = new Meteors(5, 9, 19);
  for (const meteor of shower.objects) meteor.renderOrder = -3.5;
  return { modules: [module, shower], elements, finale: [shower] };
}

export async function loadStarryScene(tools: SceneTools): Promise<SceneBuilder> {
  const entries = await Promise.all(CYPRESS_IMAGES.map(async (name) => [name, await tools.loadTexture(name + ".webp")] as const));
  return () => build(Object.fromEntries(entries) as Images);
}
