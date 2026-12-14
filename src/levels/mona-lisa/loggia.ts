import { Vector3 } from "three";
import { Entrance } from "../../scene/entrance";
import { paintedBackdrop } from "../../scene/paintedBackdrop";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { LOGGIA_ORDER } from "./elements";
import { loggiaLayout } from "./loggiaLayout";
import { LOGGIA_FRAGMENT } from "./loggiaShader";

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
  return (paintingHeight) => {
    const elements = LOGGIA_ORDER.map((name) => {
      const point = new Vector3();
      return { name, point, entrance: new Entrance(name === "bridge" ? 2.5 : 1.45, "sine.inOut"), destination: () => point.clone() };
    });
    const uniforms = {
      mist: { value: mistWide }, valley: { value: valleyWide }, terrace: { value: terraceWide },
      bridge: { value: [0, 0, 0, 0] },
    };
    const backdrop = paintedBackdrop(stepsWide, stepsPhone, LOGGIA_FRAGMENT, uniforms);
    const { mesh } = backdrop;
    const loggia: SceneModule = {
      objects: [mesh],
      layout(home) {
        const composition = loggiaLayout(home, paintingHeight);
        const { phone, point } = composition;
        backdrop.layout(home, paintingHeight, composition);
        uniforms.mist.value = phone ? mistPhone : mistWide;
        uniforms.valley.value = phone ? valleyPhone : valleyWide;
        uniforms.terrace.value = phone ? terracePhone : terraceWide;
        uniforms.bridge.value = phone ? [541 / 852, 250 / 1846, 155 / 852, 32 / 1846] : [1192 / 1672, 493 / 941, 184 / 1672, 45 / 941];
        for (const element of elements) {
          const { x, y } = point(element.name);
          element.point.set(x * mesh.scale.x, home.centerY + (.5 - y) * mesh.scale.y, mesh.position.z);
        }
      },
      update() {
        // A shared timeline keeps overlapping flights in order. A restore sets
        // each presence to zero or one, reaching the same frame immediately.
        backdrop.progress.value = elements.reduce((sum, element) => sum + element.entrance.presence, 0);
      },
    };
    return { modules: [loggia], elements, finale: [] };
  };
}
