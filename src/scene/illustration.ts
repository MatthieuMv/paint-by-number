import { Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from "three";
import { PAINTING_WIDTH } from "../config/paintingConfig";
import type { HomeView } from "./cameraRig";
import { Entrance } from "./entrance";
import { ATLAS_SIZE, type Artwork, type Cutouts } from "./illustrationAtlas";
import type { SceneModule } from "./sceneModule";
import { spriteLayer } from "./spriteLayer";

const SUPPORT = 0.0005;
const BACKGROUND = 0.16;

export function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

/** Shared camera for the 466-pixel-high studies. Only the viewpoint and
 * placement change with the screen, never a prop's size relative to the sheet. */
export function illustrationView(home: HomeView, height: number, panelWidth: number) {
  const unit = PAINTING_WIDTH / panelWidth;
  const mid = home.width / (2 * unit);
  const h = home.height / unit;
  const left = mid - panelWidth / 2;
  const top = (home.height / 2 + home.centerY - height / 2) / unit;
  const wide = smooth((left - 35) / 255);
  function mix(phone: number, desktop: number) {
    return phone + wide * (desktop - phone);
  }
  function target(x: number, y: number) {
    if (y >= top && y <= top + height / unit && Math.abs(x - mid) < panelWidth / 2) {
      x = x < mid ? left - 12 : 2 * mid - left + 12;
    }
    const visibleX = Math.max(8, Math.min(2 * mid - 8, x));
    const visibleY = Math.max(8, Math.min(h - 8, y));
    return new Vector3((visibleX - mid) * unit, home.centerY + (h / 2 - visibleY) * unit, 0);
  }
  return { home, mid, h, top, bottom: top + height / unit, left, right: 2 * mid - left, mix, target };
}

type View = ReturnType<typeof illustrationView>;
type Group = ReturnType<ReturnType<typeof spriteLayer<string>>["begin"]>;

function drawing(view: View, group: Group) {
  const { mid, h, top } = view;
  const span = mid * 4;
  const place = group(0, 0, SUPPORT);
  function sprite(name: string, x: number, y: number, width: number, opacity = 1, angle = 0, reveal = 1.24) {
    // Match the soft boundary that uncovers the foal, in local UV coordinates.
    const fade = reveal < 1.23;
    place(name, x, y, Math.abs(width), opacity, width < 0 ? -angle : angle, 0.5, 1, width < 0,
      fade ? reveal / 0.23 : 1, fade ? 1 / 0.23 : 0);
  }
  function strip(name: string, center: number, y: number, width: number, opacity: number, anchor = 1, rowHeight?: number) {
    if (!opacity) return;
    const start = center - width / 2;
    const first = Math.floor((-mid - start) / width);
    for (let index = first; start + index * width < mid * 3; index++) {
      place(name, center + index * width, y, width + 0.8, opacity, 0, 0.5, anchor, index % 2 !== 0, 1, 0, rowHeight);
    }
  }
  function rect(name: string, y: number, rows: number, opacity: number) {
    if (rows > 0) place(name, mid, y, span, opacity, 0, 0.5, 0, false, 1, 0, rows);
  }
  function wash(name: string, start: number, end: number, opacity = 1, extend: "up" | "down" | "both" = "down") {
    if (extend !== "down") rect(name + "Above", -h / 2, start + h / 2, opacity);
    rect(name, start, end - start, opacity);
    if (extend !== "up") rect(name + "Below", end, h * 1.5 - end, opacity);
  }
  function shade(x: number, y: number, radius: number, depth: number, opacity: number) {
    place("shadow", x, y, radius * 2, opacity, 0, 0.5, 0.5, false, 1, 0, depth * 2);
  }
  function sheetShadow() {
    place("sheet", mid, top - 30, 1052, 1, 0, 0.5);
  }
  return { sprite, strip, wash, shade, place, sheetShadow };
}
export type Drawing = ReturnType<typeof drawing>;

export function buildIllustration<Name extends string, Layout extends View & {
  targets: Record<Name, Vector3>;
  panorama: { x: number; y: number; width: number; anchorX: number; anchorY: number };
}>(
  art: Artwork, height: number, panelWidth: number, tiles: Cutouts,
  order: readonly Name[], finaleDuration: number,
  layout: (view: View) => Layout,
  compose: (view: Layout, draw: Drawing, amount: Record<Name, number>) => void,
) {
  const origin = new Vector2();
  const scale = new Vector2();
  const background = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    uniforms: { picture: { value: art.panorama }, origin: { value: origin }, scale: { value: scale } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 at;
      uniform vec2 origin;
      uniform vec2 scale;
      void main() {
        at = origin + (uv * 2. - .5) * scale;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D picture;
      varying vec2 at;
      void main() { gl_FragColor = texture2D(picture, at); }
    `,
  }));
  background.renderOrder = -2;
  const layer = spriteLayer(art.atlas, tiles, ATLAS_SIZE, ATLAS_SIZE, PAINTING_WIDTH / panelWidth, "painted scenery", 256);
  const elements = order.map((name, index) => ({
    name,
    entrance: new Entrance(index === order.length - 1 ? finaleDuration : 0.72, "power1.inOut"),
    destination: () => view.targets[name].clone(),
  }));
  const amount = {} as Record<Name, number>;
  let dirty = true;
  let view: Layout;
  const module: SceneModule = {
    objects: [background, layer.mesh],
    layout(home) {
      view = layout(illustrationView(home, height, panelWidth));
      const { x, y, width, anchorX, anchorY } = view.panorama;
      const image = art.panorama.image as HTMLImageElement;
      const rows = width * image.height / image.width;
      scale.set(2 * view.mid / width, view.h / rows);
      origin.set(anchorX - x / width, 1 - anchorY + (y - view.h) / rows);
      background.position.set(0, home.centerY, -home.distance * BACKGROUND);
      background.scale.set(2 * home.width * (1 + BACKGROUND), 2 * home.height * (1 + BACKGROUND), 1);
      dirty = true;
    },
    update({ reducedMotion }) {
      for (const { name, entrance } of elements) {
        const value = reducedMotion && entrance.isVisible ? 1 : entrance.presence;
        if (amount[name] !== value) dirty = true;
        amount[name] = value;
      }
      if (!dirty) return;
      const draw = drawing(view, layer.begin(view));
      compose(view, draw, amount);
      draw.sheetShadow();
      layer.finish();
      dirty = false;
    },
  };
  return { modules: [module], elements, finale: [] };
}
export type IllustrationView = View;
