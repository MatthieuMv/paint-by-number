import { Mesh, MirroredRepeatWrapping, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { details, IMAGES, type RoomArt } from "./details";
import { ELEMENT_ORDER, type Cue } from "./elements";
import { lightLayout, UNIT, type Room } from "./lightLayout";

const VERTEX = `
  varying vec2 at;
  void main() {
    at = vec2(uv.x, 1.-uv.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

const FRAGMENT = `
  varying vec2 at;
  uniform sampler2D ink, second;
  uniform float opacity, blend;
  uniform vec4 data;
  uniform vec2 size;
  float pool(vec2 p, vec2 radius) { return max(0.,1.-length(p/radius)); }
  void main() {
    vec2 p = at * size;
    vec2 st = at;
    #if defined(PLASTER)
      // Let the plaster run beyond the camera for the title and final pullback.
      p -= data.xy * .5;
      float scale = max(1., max(data.x/1420., (data.z+36.)/799.));
      vec3 wall = texture2D(ink,vec2(0.,1.)+p/vec2(1420.,-799.)/scale).rgb;
      wall = mix(wall,vec3(.09,.055,.035),.63*pool(p-vec2(.88*data.x,.58*data.z),vec2(.82*data.x,.93*data.z)));
      wall = mix(wall,vec3(.094,.055,.035),.56*pool(p-vec2(.5*data.x+119.,data.w+247.),vec2(301.,426.)));
      vec2 q = mat2(.868,-.497,.497,.868)*p;
      float bars = .47*pool(q-vec2(346.,-76.),vec2(254.,21.)) + .33*pool(q-vec2(312.,115.),vec2(267.,23.));
      gl_FragColor = vec4(mix(wall,vec3(.14,.098,.067),bars*blend),opacity);
      return;
    #elif defined(OAK)
      // Reflect just the flat planks above the single rounded front lip.
      float row = (p.y-data.y)/(data.x/3.)+.35;
      if (row < 0.) row = .29-abs(mod(-row,.58)-.29);
      st = vec2((p.x-.25*size.x)/data.x,min(.99,row));
    #elif defined(WINDOW)
      if (p.x < 128.-129.*data.x || p.x > 143.+131.*data.z || p.y > 474.+54.*data.y) discard;
    #elif defined(SHUTTER)
      if (p.x + 190.*528./724. > 143.+131.*blend) discard;
    #elif defined(VELVET)
      float y = p.y-size.y+694.;
      st.y = y < 27. ? (28.+24.*p.y/(size.y-667.))/724. : y/694.;
    #elif defined(STAND)
      if (p.y < 186.*433./937.) {
        if (abs(p.x-216.5)>35.) discard;
        st.y = p.y/(1300.*433./937.);
      } else st.y = 1.-(size.y-p.y)/(1300.*433./937.);
    #elif defined(SILK)
      if (at.x > blend) discard;
    #elif defined(BEADS)
      float roll = smoothstep(0.,1.,3.*data.x-2.*at.x);
      st.y -= (1.-roll)*.21;
      if (st.y<0.) discard;
    #endif
    vec4 pigment = texture2D(ink, vec2(st.x,1.-st.y));
    #ifdef PAIR
      pigment = mix(pigment,texture2D(second,vec2(st.x,1.-st.y)),blend);
    #endif
    #ifdef BEADS
      pigment.a *= roll;
      pigment.rgb += .58*max(0.,1.-abs(at.x-data.y)*9.)*sin(data.y*3.14159);
    #endif
    gl_FragColor = vec4(pigment.rgb,pigment.a*opacity);
  }
`;

type Amount = (key: Cue) => number;
type Point = (r: Room) => [number, number, number, number];
type Values = { opacity: number; blend: number; dx: number; dy: number; data: Vector4 };

export function buildRoom(art: RoomArt, height: number) {
  const entrances = Object.fromEntries(ELEMENT_ORDER.map((key) => [key, new Entrance(0.9, "power1.inOut")])) as Record<
    Cue,
    Entrance
  >;
  const objects: Mesh[] = [];
  const layout: ((r: Room) => void)[] = [];
  const animate: ((at: Amount) => void)[] = [];
  let room: Room;
  // Coordinates use the top left of each picture in reference pixels.
  function add(
    name: keyof RoomArt,
    place: Point,
    depth: number,
    options: {
      cue?: Cue;
      alternate?: keyof RoomArt;
      angle?: number;
      adjust?: (v: Values, at: Amount, r: Room) => void;
    } = {},
  ) {
    const { cue, alternate, angle = 0, adjust } = options;
    const uniforms = {
      ink: { value: art[name] },
      second: { value: alternate ? art[alternate] : null },
      size: { value: new Vector2() },
      opacity: { value: 1 },
      blend: { value: 0 },
      data: { value: new Vector4() },
    };
    const defines: Record<string, number> = {};
    if (["plaster", "oak", "window", "shutter", "velvet", "stand", "silk", "beads"].includes(name))
      defines[name.toUpperCase()] = 1;
    if (alternate) defines.PAIR = 1;
    const mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms,
        defines,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.name = name;
    mesh.renderOrder = -1 + objects.length / 100;
    mesh.rotation.z = angle;
    const scale = UNIT * (1 + depth);
    const anchor = mesh.position.clone();
    layout.push((r) => {
      const [x, y, w, h] = place(r);
      anchor.copy(r.project(x + w / 2, y + h / 2, depth));
      mesh.position.copy(anchor);
      mesh.scale.set(w * scale, h * scale, 1);
      uniforms.size.value.set(w, h);
    });
    const v = { opacity: 1, blend: 0, dx: 0, dy: 0, data: uniforms.data.value };
    animate.push((at) => {
      v.opacity = cue ? at(cue) : 1;
      adjust?.(v, at, room);
      mesh.visible = v.opacity > 0;
      mesh.position.set(anchor.x + scale * v.dx, anchor.y - scale * v.dy, anchor.z);
      uniforms.opacity.value = v.opacity;
      uniforms.blend.value = v.blend;
    });
    objects.push(mesh);
  }

  add("plaster", (r) => [-r.w / 2, -r.h / 2, 2 * r.w, 2 * r.h], 0.18, {
    adjust(v, at, r) {
      v.data.set(r.w, r.h, r.bottom, r.top);
      v.blend = at("panes");
      v.opacity = 0.55 + 0.1 * at("glass") + 0.18 * v.blend + 0.06 * at("pins") + 0.11 * at("morning");
    },
  });
  const windowScale = 528 / 724;
  add("window", (r) => [r.windowX, r.sill - 528, 374 * windowScale, 528], 0.14, {
    cue: "jamb",
    adjust: (v, at) => v.data.set(at("glass"), at("sill"), at("shutter"), 0),
  });
  add("shutter", (r) => [r.windowX + 190 * windowScale, r.sill - 303 * windowScale, 170 * windowScale, 140 * windowScale], 0.14, {
    adjust(v, at) {
      v.blend = at("shutter");
      v.opacity = v.blend > 0 ? 1 - at("hinge") : 0;
    },
  });
  const table = 0.006;
  add("oak", (r) => [-r.w / 2, r.bottom + 7, 2 * r.w, r.h], table, {
    adjust(v, at, r) {
      v.data.set(Math.max(r.w, 1300), r.front - r.bottom - 7, 0, 0);
      v.opacity = 0.56 + 0.25 * at("grain") + 0.19 * at("bevel");
    },
  });
  add("shadow", (r) => [r.mid - 236, r.ledge + 11, 612, 88], table);
  for (const x of [-170, 170]) add("shadow", (r) => [r.mid + x - 62, r.ledge + 53, 150, 24], table);
  const curtain = (v: Values) => {
    v.dx = (1 - v.opacity) * 94;
  };
  add("shadow", (r) => [r.velvetX - 52, r.hem - 54, 412, 82], table, { cue: "velvet", adjust: curtain });
  add("velvet", (r) => [r.velvetX, -r.h / 2, (694 * 396) / 724, r.hem + r.h / 2], 0.012, { cue: "velvet", adjust: curtain });
  const standScale = 433 / 937;
  add("stand", (r) => [r.mid - 216.5, r.top - 186 * standScale, 433, r.ledge - r.top + 352 * standScale], 0.0005, {
    alternate: "lit",
    adjust(v, at) {
      v.blend = at("pins");
    },
  });
  add("shadow", (r) => [r.jug - 104, r.foot - 23, 294, 36], table, { cue: "jug" });
  add("shadow", (r) => [r.jug - 55, r.foot - 13, 124, 16], table, { cue: "jug" });
  const pot: Point = (r) => [r.jug - 78, r.foot - 213, (213 * 388) / 535, 213];
  add("vessel", pot, table, {
    cue: "jug",
    alternate: "open",
    adjust(v, at) {
      v.blend = at("handle");
    },
  });
  add("lid", pot, table, {
    cue: "lid",
    adjust(v) {
      v.dy = -16 * (1 - v.opacity);
    },
  });
  add("glint", (r) => [r.jug - 36, r.foot - 113, 38, 46], table, { cue: "reflection" });
  const fold = (v: Values, at: Amount) => {
    v.dx = -56 * (1 - at("fold"));
  };
  add("shadow", (r) => [r.linenX - 68, r.linenY - 60, 452, 72], table, { cue: "linen", adjust: fold });
  add("linen", (r) => [r.linenX, r.linenY - 125, (125 * 726) / 260, 125], table, {
    cue: "linen",
    alternate: "striped",
    adjust(v, at) {
      fold(v, at);
      v.opacity *= 0.8;
      v.blend = at("border");
    },
  });
  function brush(cue: Cue, size: number, angle: number, offset: number) {
    const adjust = (v: Values) => {
      v.dy = -24 * (1 - v.opacity);
    };
    add("shadow", (r) => [r.brushX - 107 * size, r.brushY + offset - size, 250 * size, 12 * size], table, { cue, angle, adjust });
    add("brush", (r) => [r.brushX - 110 * size, r.brushY + offset - 7 * size, ((12 * 640) / 34) * size, 12 * size], table, {
      cue,
      angle,
      adjust,
    });
  }
  brush("fineBrush", 0.77, 0.05, -13);
  brush("brush", 1, 0.115, 0);
  const strand: Point = (r) => [r.pearls - 120, r.necklace - 18, 240, 50];
  add("silk", strand, table, {
    cue: "thread",
    adjust(v) {
      v.blend = v.opacity;
    },
  });
  add("beads", strand, table, { cue: "pearls", adjust: (v, at) => v.data.set(v.opacity, at("drop"), 0, 0) });
  add("clasp", strand, table, {
    cue: "clasp",
    adjust(v) {
      v.dy = -15 * (1 - v.opacity);
    },
  });
  add("drop", strand, table, {
    cue: "drop",
    adjust(v) {
      v.dx = -5 * (1 - v.opacity);
    },
  });

  const module: SceneModule = {
    objects,
    layout(home) {
      room = lightLayout(home, height);
      layout.forEach((place) => place(room));
    },
    update({ reducedMotion }) {
      const at = (key: Cue) => (reducedMotion && entrances[key].isVisible ? 1 : entrances[key].presence);
      animate.forEach((move) => move(at));
    },
  };
  const elements = ELEMENT_ORDER.map((key) => ({ entrance: entrances[key], destination: () => room.targets[key] }));
  return { modules: [module], elements, finale: [] };
}

export async function loadRoomOfLight(tools: SceneTools): Promise<SceneBuilder> {
  const entries = await Promise.all(IMAGES.map(async (name) => [name, await tools.loadTexture(name + ".webp")] as const));
  const images = Object.fromEntries(entries) as Parameters<typeof details>[0];
  images.plaster.wrapS = images.plaster.wrapT = images.oak.wrapS = MirroredRepeatWrapping;
  const art = details(images);
  return (height) => buildRoom(art, height);
}
