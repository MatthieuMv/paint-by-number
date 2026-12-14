import { LinearFilter, Vector3 } from "three";
import { Entrance } from "../../scene/entrance";
import { paintedBackdrop } from "../../scene/paintedBackdrop";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { vintageLayout, VINTAGE_MARKS } from "./vintageLayout";
import { VINTAGE_FRAGMENT } from "./vintageShader";

// The easel touches the board. A distant background plane would let the
// shelf slide away from the painting when the player tilts the phone.
const EASEL_DEPTH = .01;

export async function loadLastVintage(tools: SceneTools): Promise<SceneBuilder> {
  const [wide, phone, stepsWide, stepsPhone] = await Promise.all([
    tools.loadTexture(new URL("../../../briefs/easels/painted/box-c-front-wide.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/easels/painted/box-c-front-phone.webp", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/autumn-v2/vintage/steps-wide.png", import.meta.url)),
    tools.loadTexture(new URL("../../../briefs/autumn-v2/vintage/steps-phone.png", import.meta.url)),
  ]);
  // Adjacent bands can sample distant parts of the picture. Mipmaps at
  // that seam would bleed the blank study canvas beyond the actual panel.
  for (const art of [phone, wide]) {
    art.generateMipmaps = false;
    art.minFilter = LinearFilter;
  }
  return (paintingHeight) => {
    const elements = VINTAGE_MARKS.map((mark) => {
      const point = new Vector3();
      return { mark, point, entrance: new Entrance(mark[0] === "swallow" ? 2.8 : .88, "none"), destination: () => point.clone() };
    });
    const uniforms = {
      vineyard: { value: wide }, upright: { value: false }, widths: { value: [0, 0] }, crown: { value: 0 },
    };
    const backdrop = paintedBackdrop(stepsWide, stepsPhone, VINTAGE_FRAGMENT, uniforms, EASEL_DEPTH);
    const { mesh } = backdrop;
    const vintage: SceneModule = {
      objects: [mesh],
      layout(home) {
        const composition = vintageLayout(home, paintingHeight);
        backdrop.layout(home, paintingHeight, composition);
        uniforms.vineyard.value = composition.phone ? phone : wide;
        uniforms.upright.value = composition.phone;
        uniforms.widths.value = [composition.halfPanel, composition.halfStudy];
        uniforms.crown.value = composition.crown;
        for (const element of elements) {
          const { x, y } = composition.point(element.mark);
          element.point.set(x * mesh.scale.x, home.centerY + (.5 - y) * mesh.scale.y, mesh.position.z);
        }
      },
      update() {
        backdrop.progress.value = elements.reduce((sum, element) => sum + element.entrance.presence, 0);
      },
    };
    return { modules: [vintage], elements, finale: [] };
  };
}
