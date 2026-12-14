import { LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import { Entrance } from "../../scene/entrance";
import { scaleAtDepth } from "../../scene/placement";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { LOGGIA_ORDER } from "./elements";
import { loggiaLayout } from "./loggiaLayout";
import { LOGGIA_FRAGMENT } from "./loggiaShader";

const DEPTH = 1.2;
const OVERSCAN = 2.4;

export async function loadLoggia(tools: SceneTools): Promise<SceneBuilder> {
  const [mistWide, valleyWide, terraceWide, stepsWide, mistPhone, valleyPhone, terracePhone, stepsPhone] = await Promise.all([
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia/mist-wide.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia/valley-wide.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia-wide.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia/steps-wide.png", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia/mist-phone.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia/valley-phone.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia-phone.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/mona-lisa-v2/loggia/steps-phone.png", import.meta.url)),
  ]);
  // Avoid blending neighbouring steps when the camera pulls back.
  for (const atlas of [stepsPhone, stepsWide]) {
    atlas.generateMipmaps = false;
    atlas.minFilter = LinearFilter;
  }
  return (paintingHeight) => {
    const elements = LOGGIA_ORDER.map((name) => {
      const point = new Vector3();
      return { name, point, entrance: new Entrance(name === "bridge" ? 2.5 : 1.45, "sine.inOut"), destination: () => point.clone() };
    });
    const uniforms = {
      mist: { value: mistWide }, valley: { value: valleyWide }, terrace: { value: terraceWide }, steps: { value: stepsWide },
      homeDistance: { value: 1 }, progress: { value: 0 }, studyWidth: { value: 1 }, borders: { value: [0, 0, 0, 0] },
      panel: { value: [0, 0, 0, 0] }, bridge: { value: [0, 0, 0, 0] },
    };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform float homeDistance;
        varying vec2 screen;
        varying vec2 composition;
        void main() {
          screen = .5 + vec2(position.x, -position.y);
          // Allow room for the title and closing words while the panel pulls away.
          float retreat = max(0., cameraPosition.z / homeDistance - 1.);
          composition = .5 + (screen - .5) / (1. + .85 * retreat);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
      fragmentShader: LOGGIA_FRAGMENT,
    });
    const mesh = new Mesh(new PlaneGeometry(OVERSCAN, OVERSCAN), material);
    const loggia: SceneModule = {
      objects: [mesh],
      layout(home) {
        const { phone, width, borders, point } = loggiaLayout(home, paintingHeight);
        const scale = scaleAtDepth(home, DEPTH);
        mesh.scale.set(home.width * scale, home.height * scale, 1);
        mesh.position.set(0, home.centerY, -DEPTH);
        uniforms.mist.value = phone ? mistPhone : mistWide;
        uniforms.valley.value = phone ? valleyPhone : valleyWide;
        uniforms.terrace.value = phone ? terracePhone : terraceWide;
        uniforms.steps.value = phone ? stepsPhone : stepsWide;
        uniforms.homeDistance.value = home.distance;
        uniforms.studyWidth.value = width;
        uniforms.borders.value = borders;
        uniforms.bridge.value = phone ? [541 / 852, 250 / 1846, 155 / 852, 32 / 1846] : [1192 / 1672, 493 / 941, 184 / 1672, 45 / 941];
        uniforms.panel.value = [.505, .508 + home.centerY / home.height, PAINTING_WIDTH / (2 * home.width), paintingHeight / (2 * home.height)];
        for (const element of elements) {
          const { x, y } = point(element.name);
          element.point.set(x * mesh.scale.x, home.centerY + (.5 - y) * mesh.scale.y, -DEPTH);
        }
      },
      update() {
        // A shared timeline keeps overlapping flights in order. A restore sets
        // each presence to zero or one, reaching the same frame immediately.
        uniforms.progress.value = elements.reduce((sum, element) => sum + element.entrance.presence, 0);
      },
    };
    return { modules: [loggia], elements, finale: [] };
  };
}
