import { Vector3 } from "three";
import { Entrance } from "../../scene/entrance";
import { paintedBackdrop } from "../../scene/paintedBackdrop";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { MEADOW_ORDER } from "./elements";
import { meadowLayout } from "./meadowLayout";
import { MEADOW_FRAGMENT } from "./meadowShader";

export async function loadHangingMeadow(tools: SceneTools): Promise<SceneBuilder> {
  const [wide, phone, stepsWide, stepsPhone] = await Promise.all([
    tools.loadTexture(new URL("../../../briefs/the-kiss-v2/garden-wide.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/the-kiss-v2/garden-phone.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/the-kiss-v2/meadow/steps-wide.png", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/the-kiss-v2/meadow/steps-phone.png", import.meta.url)),
  ]);
  return (paintingHeight) => {
    const elements = MEADOW_ORDER.map((name) => {
      const point = new Vector3();
      const entrance = new Entrance(name === "crescent" ? 2.5 : .88, "none");
      return { name, point, entrance, destination: () => point.clone() };
    });
    // The finale starts with the recording, independently of the spark flight.
    const moon = new Entrance(3, "none");
    const uniforms = {
      garden: { value: wide }, upright: { value: false }, finale: { value: 0 },
    };
    const backdrop = paintedBackdrop(stepsWide, stepsPhone, MEADOW_FRAGMENT, uniforms);
    const { mesh } = backdrop;
    const meadow: SceneModule = {
      objects: [mesh],
      layout(home) {
        const composition = meadowLayout(home, paintingHeight);
        backdrop.layout(home, paintingHeight, composition);
        uniforms.upright.value = composition.phone;
        uniforms.garden.value = composition.phone ? phone : wide;
        for (const element of elements) {
          const { x, y } = composition.point(element.name);
          element.point.set(x * mesh.scale.x, home.centerY + (.5 - y) * mesh.scale.y, mesh.position.z);
        }
      },
      update() {
        backdrop.progress.value = elements.reduce((sum, element) => sum + element.entrance.presence, 0);
        uniforms.finale.value = moon.presence;
      },
    };
    return { modules: [meadow], elements, finale: [{ entrance: moon, destination: () => mesh.position.clone() }] };
  };
}
