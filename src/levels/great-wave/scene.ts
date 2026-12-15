import { Mesh, MirroredRepeatWrapping, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type Texture } from "three";
import { aspectOf } from "../../scene/cutout";
import { Entrance } from "../../scene/entrance";
import type { HomeView } from "../../scene/cameraRig";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { compose, IMAGES, project, UNIT, type ImageName, type Piece } from "./composition";
import { ELEMENT_ORDER, type Reward } from "./elements";

const VERTEX = /* glsl */ `
  varying vec2 at;
  uniform float breeze;
  void main() {
    at = uv;
    vec3 local = position;
    local.x -= breeze * local.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(local, 1.);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec2 at;
  uniform sampler2D ink;
  uniform vec2 copies, startAt, wash;
  uniform float opacity, cloth;
  // Extend the outermost 122 pixels of each wash. Mirroring the whole
  // seascape would paint another horizon below the paper on a tall screen.
  float edge(float pixels) {
    return 122. - abs(mod(pixels, 244.) - 122.);
  }
  void main() {
    #ifdef CORD
      gl_FragColor = vec4(.15, .21, .23, opacity);
    #elif defined(SHADOW)
      float r = length(2. * at - 1.);
      gl_FragColor = vec4(.22, .14, .09, .32 * opacity * (1. - smoothstep(.83, 1., r)));
    #else
      vec2 uv = startAt + at * copies;
      #ifdef BAY
        float y = uv.y;
        if (y < 0.) uv.y = edge(-y) / 941.;
        else if (y > 941.) uv.y = 1. - edge(y - 941.) / 941.;
        else uv.y = y / 941.;
        vec3 pigment = texture2D(ink, uv).rgb;
        float amount = y < 469. ? wash.x : wash.y;
        gl_FragColor = vec4(mix(vec3(.945, .875, .75), pigment, .15 + .85 * amount), 1.);
      #else
        vec4 color = texture2D(ink, uv);
        #ifdef CURTAIN
          if (at.y < .94 - cloth) discard;
        #endif
        gl_FragColor = vec4(color.rgb, color.a * opacity);
      #endif
    #endif
  }
`;

type Images = Record<ImageName, Texture>;

function makePiece(piece: Piece, images: Images, index: number) {
  const { image, pivot = 0 } = piece;
  const texture = image === "shadow" || image === "cord" ? null : images[image];
  const uniforms = {
    ink: { value: texture }, opacity: { value: 0 }, copies: { value: new Vector2(1, 1) },
    startAt: { value: new Vector2() }, wash: { value: new Vector2() }, cloth: { value: 0 }, breeze: { value: 0 },
  };
  const special = ["bay", "cord", "shadow", "curtain"].includes(image);
  const material = new ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT,
    defines: special ? { [image.toUpperCase()]: 1 } : {}, transparent: true, depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5 - pivot, 0), material);
  mesh.name = image;
  mesh.renderOrder = -1 + index / 100;
  const anchor = new Vector3();
  function layout(home: HomeView, current: Piece) {
    const { x, y, height, depth, repeat } = current;
    const width = current.width ?? height * aspectOf(texture!);
    const scale = UNIT * (1 + depth);
    anchor.copy(project(home, x, y, depth));
    mesh.position.copy(anchor);
    mesh.scale.set(width * scale, height * scale, 1);
    if (image === "bay") {
      uniforms.copies.value.set(width / 1672, height);
      uniforms.startAt.value.set(-width / (3 * 1672), 469 - height / 2);
    } else if (repeat) {
      const along = width / (repeat * aspectOf(texture!));
      const rows = height / repeat;
      uniforms.copies.value.set(along, rows);
      uniforms.startAt.value.set(current.angle ? 0 : -along / 3, pivot ? 1 - rows : 0);
    }
  }
  return { mesh, anchor, uniforms, layout };
}

function build(images: Images, paintingHeight: number) {
  const entrances = Object.fromEntries(ELEMENT_ORDER.map((key) => [key, new Entrance(1.35, "power1.inOut")])) as Record<Reward, Entrance>;
  let plan = compose({ width: 1280 * UNIT, height: 720 * UNIT, centerY: -23 * UNIT, distance: 1, aspect: 16 / 9 }, paintingHeight);
  const parts = plan.pieces.map((piece, index) => makePiece(piece, images, index));
  const module: SceneModule = {
    objects: parts.map((part) => part.mesh),
    layout(home) {
      plan = compose(home, paintingHeight);
      parts.forEach((part, index) => part.layout(home, plan.pieces[index]!));
    },
    update({ reducedMotion }) {
      const at = (key: Reward) => reducedMotion && entrances[key].isVisible ? 1 : entrances[key].presence;
      const bow = Math.sin(Math.PI * at("bow"));
      plan.pieces.forEach(({ image, angle = 0, depth, reward, fromX = 0, fromY = 0, alpha = 1 }, index) => {
        const { mesh, anchor, uniforms } = parts[index]!;
        const amount = image === "curtain" ? at("rod") : reward ? at(reward) : 1;
        mesh.visible = amount > 0;
        if (!mesh.visible) return;
        const shift = (1 - amount) * UNIT * (1 + depth);
        mesh.position.set(anchor.x + fromX * shift, anchor.y - fromY * shift, anchor.z);
        mesh.rotation.z = -angle;
        uniforms.opacity.value = amount * alpha;
        if (image === "bay") uniforms.wash.value.set(at("water"), at("sky"));
        if (image === "curtain") {
          uniforms.cloth.value = at("curtain");
          uniforms.breeze.value = (0.13 * (1 - at("breeze")) + 0.035 * bow) / aspectOf(images.curtain);
        }
        if (image === "child") mesh.rotation.z = 0.11 * (1 - at("lean")) - 0.07 * bow;
        if (image === "server") mesh.rotation.z = 0.065 * (1 - at("look"));
        if (reward === "plovers") mesh.position.x -= 42 * UNIT * (1 + depth) * (1 - at("bow"));
      });
    },
  };
  const elements = ELEMENT_ORDER.map((key) => ({ entrance: entrances[key], destination: () => plan.targets.get(key)! }));
  return { modules: [module], elements, finale: [] };
}

export async function loadWaveScene(tools: SceneTools): Promise<SceneBuilder> {
  const entries = await Promise.all(IMAGES.map(async (name) => {
    const picture = await tools.loadTexture(name + ".webp");
    if (["beam", "deck", "rail", "bay"].includes(name)) picture.wrapS = picture.wrapT = MirroredRepeatWrapping;
    return [name, picture] as const;
  }));
  const images = Object.fromEntries(entries) as Images;
  return (height) => build(images, height);
}
