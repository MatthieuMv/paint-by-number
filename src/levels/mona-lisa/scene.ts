import { Mesh, MirroredRepeatWrapping, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { details, IMAGES, type LoggiaArt } from "./details";
import { ELEMENT_ORDER, type Cue } from "./elements";
import { loggiaLayout, UNIT, type Loggia } from "./loggiaLayout";
import { LANDSCAPE, SPRITE, VERTEX } from "./loggiaShader";

type Layer = keyof LoggiaArt | "shadow" | "reflection";

export function buildLoggia(art: LoggiaArt, height: number) {
  const entrances = Object.fromEntries(ELEMENT_ORDER.map((key) => [key, new Entrance(0.9, "power1.inOut")])) as Record<
    Cue,
    Entrance
  >;
  const objects: Mesh[] = [];
  let room: Loggia;
  const cue = new Float32Array(13);
  const banks = new Vector4(),
    mist = new Vector2();

  // All meshes and textures, including the reflection, are ready for warm-up.
  function layer(name: Layer, depth: number) {
    const landscape = name === "mist";
    const ink = name === "shadow" ? null : name === "reflection" ? art.bridge : art[name];
    const uniforms = {
      ink: { value: ink },
      size: { value: new Vector2() },
      opacity: { value: 1 },
      progress: { value: 0 },
      ...(landscape
        ? {
            valley: { value: art.valley },
            washes: { value: art.washes },
            cue: { value: cue },
            banks: { value: banks },
            mist: { value: mist },
          }
        : {}),
    };
    const custom = ["shadow", "sill", "column", "crags", "bridge", "reflection", "lift"].includes(name);
    const mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: landscape ? LANDSCAPE : SPRITE,
        uniforms,
        defines: custom ? { [name.toUpperCase()]: 1 } : {},
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.name = name;
    mesh.renderOrder = -1 + objects.length / 100;
    objects.push(mesh);
    const scale = UNIT * (1 + depth);
    // Anchor each cutout by its bottom centre in reference pixels.
    return (x: number, y: number, w: number, h: number, opacity = 1, progress = 0, angle = 0) => {
      mesh.visible = opacity > 0;
      if (!mesh.visible) return;
      room.project(x, y - h / 2, depth, mesh.position);
      mesh.scale.set(w * scale, h * scale, 1);
      mesh.rotation.z = angle;
      uniforms.size.value.set(Math.abs(w), h);
      uniforms.opacity.value = opacity;
      uniforms.progress.value = progress;
    };
  }
  function shadow(depth: number) {
    const draw = layer("shadow", depth);
    return (x: number, y: number, rx: number, ry: number, opacity = 0.72) => draw(x, y + ry, 2 * rx, 2 * ry, opacity);
  }
  function woods() {
    const draw = layer("woods", 0.08);
    return (x: number, y: number, h: number, opacity: number) => draw(x, y, (h * 592) / 468, h, opacity);
  }
  const sky = layer("mist", 0.16);
  const edges = [false, true].map((east) => ({ east, shade: shadow(0.1), trees: Array.from({ length: 4 }, woods) }));
  const rock = layer("crags", 0.11);
  const west = woods(),
    grove = woods(),
    slope = woods(),
    east = woods(),
    bank = woods();
  const water = shadow(0.105),
    bridge = layer("bridge", 0.105),
    reflection = layer("reflection", 0.105);
  const table = 0.006;
  const sill = layer("sill", table);
  const columns = [false, true].map((east) => ({ east, shade: shadow(table), column: layer("column", table) }));
  const paperShade = shadow(table),
    paper = layer("scroll", table);
  const herbShade = shadow(table),
    stem = layer("stem", table),
    needles = layer("needles", table),
    flowers = layer("rosemary", table);
  const standShade = shadow(table),
    left = shadow(table),
    right = shadow(table);
  const clamp = layer("lift", 0.0005),
    feet = layer("lift", 0.0005);

  const module: SceneModule = {
    objects,
    layout(home) {
      room = loggiaLayout(home, height);
      const { top, up, back, crossing, road, river } = room;
      const y = (top - 104) * (1 - up) - up * 125;
      mist.set(y, Math.min(back, y + (940 * 1280) / 1672));
      banks.set(road, river, crossing - (555 * 1280) / 1672, up);
    },
    update({ reducedMotion }) {
      const at = (key: Cue) => (reducedMotion && entrances[key].isVisible ? 1 : entrances[key].presence);
      for (let i = 0; i < cue.length; i++) cue[i] = at(ELEMENT_ORDER[i]!);
      const { w, h, mid, top, bottom, back, up, river, road, crossing, lip, column, base, scroll, scrollY, herb, herbY } = room;
      sky(mid, 1.5 * h, 2 * w, 2 * h);
      const reach = mid - 640;
      for (const edge of edges) {
        const x = edge.east ? w : 0;
        edge.shade(x, back - 89, reach + 216, back * 0.9, reach > 0 ? 0.76 : 0);
        edge.trees.forEach((tree, i) => {
          const dx = 74 + 260 * i;
          tree(edge.east ? w - dx : dx, back + 14, 391, reach > 0 && dx < reach + 130 ? at(edge.east ? "eastBank" : "woods") : 0);
        });
      }
      rock(river + 150, crossing - 22 + 18 * (1 - at("crags")), (221 * 464) / 382, 221, at("crags"));
      west(road - 64, back + 13, 422, at("woods") * up * 0.86);
      grove(road - 161, back + 57, 276, at("woods"));
      slope(road + 77, back + 66, 180, at("woods"));
      east(river + 87, back + 21, 382, at("eastBank") * up * 0.73);
      bank(river + 146, back + 35, 201, at("eastBank"));
      const span = (148 * 131) / 515;
      water(river, crossing, 88, 6, at("piers") * 0.45);
      bridge(river, crossing - 34 + span, 148, span, at("piers") * 0.8, at("bridge"));
      reflection(river, crossing + 24, 148, 24, at("bridge") * 0.45);

      sill(mid, back + h, 2 * w, h, 1, lip - back);
      for (const side of columns) {
        const x = side.east ? w - column : column;
        const plinth = at(side.east ? "eastBank" : "leftBase");
        side.shade(x + 12, base - 8, 161, 22, plinth * 0.72);
        side.column(x, base, side.east ? -198 : 198, base + h / 2, plinth, at(side.east ? "rightColumn" : "leftColumn"));
      }
      const y = scrollY - 17 * (1 - at("scroll"));
      paperShade(scroll + 11, y - 9, 99, 15, at("scroll") * 0.72);
      paper(scroll, y, (54 * 535) / 210, 54, at("scroll"));
      const bloom = at("flowers");
      herbShade(herb - 25 + 31 * bloom, herbY - 6, 75 + 44 * bloom, 10, at("stem") * (0.27 + 0.29 * at("needles")));
      const length = (46 * 714) / 158;
      stem(herb - 1.84, herbY, length, 46, at("stem"), 0, 0.08);
      needles(herb - 1.84, herbY, length, 46, at("needles") * (1 - bloom), 0, 0.08);
      flowers(herb - 1.84, herbY, length, 46, bloom, 0, 0.08);

      standShade(mid + 32, bottom + 96, 235, 66);
      left(mid - 92, bottom + 132, 56, 11, 0.96);
      right(mid + 106, bottom + 132, 56, 11, 0.96);
      clamp(mid, top + 0.4, 804 * 0.4, 230 * 0.4);
      feet(mid, bottom - 1 + 356 * 0.4, 804 * 0.4, 356 * 0.4, 1, 1);
    },
  };
  const elements = ELEMENT_ORDER.map((key) => ({ entrance: entrances[key], destination: () => room.targets[key] }));
  return { modules: [module], elements, finale: [] };
}

export async function loadLoggia(tools: SceneTools): Promise<SceneBuilder> {
  const entries = await Promise.all(IMAGES.map(async (name) => [name, await tools.loadTexture(name + ".webp")] as const));
  const images = Object.fromEntries(entries) as Parameters<typeof details>[0];
  images.mist.wrapS = images.sill.wrapS = MirroredRepeatWrapping;
  const art = details(images);
  return (height) => buildLoggia(art, height);
}
