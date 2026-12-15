import { CanvasTexture, type Texture } from "three";

export const IMAGES = ["plaster", "oak", "window", "velvet", "stand", "jug", "linen", "brush"] as const;
type Pictures = Record<(typeof IMAGES)[number], Texture<HTMLImageElement>>;

/** Mask each moving part once while loading. Only mesh transforms and shader uniforms animate. */
function painted(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  paint(sheet.getContext("2d")!);
  return new CanvasTexture(sheet);
}

function pool(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, color);
  shade.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = shade;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

export function stringY(t: number) {
  return -8 * Math.sin(t * 6.28 + 0.84) - 2 * Math.sin(t * 12.56 + 0.45);
}

function strand(part: "silk" | "beads" | "clasp" | "drop") {
  return painted(960, 200, (c) => {
    c.scale(4, 4);
    c.translate(120, 18);
    if (part === "silk") {
      c.beginPath();
      for (let i = 0; i <= 80; i++) c.lineTo((i / 80 - 0.5) * 214, stringY(i / 80));
      c.strokeStyle = "#e0b87d";
      c.lineWidth = 1.4;
      c.stroke();
    } else if (part === "drop") {
      c.translate(107, stringY(1));
      c.rotate(0.36);
      c.strokeStyle = "#e6af56";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, 7, 2.5, 3, 0, 0, 2 * Math.PI);
      c.stroke();
      pool(c, 4, 23, 16, 5, "#100701db");
      const glow = c.createRadialGradient(-3, 14, 1, 0, 17, 10);
      glow.addColorStop(0, "#fffcf0");
      glow.addColorStop(0.42, "#f7e6c6");
      glow.addColorStop(0.8, "#bba081");
      glow.addColorStop(1, "#755339");
      c.fillStyle = glow;
      c.fill(new Path2D("M0 9 C-6 9 -14 25 0 25 C14 25 6 9 0 9"));
    } else {
      const gold = part === "clasp";
      for (let i = gold ? 19 : 0; i <= (gold ? 19 : 18); i++) {
        const x = 214 * (i / 19 - 0.5),
          y = stringY(i / 19);
        pool(c, x + 4, y + 5, 10, 4, "#100701db");
        const glow = c.createRadialGradient(x - 2, y - 2, 0.5, x, y, 6);
        glow.addColorStop(0, "#fffef8");
        glow.addColorStop(0.4, gold ? "#ffdc7f" : "#fff3d8");
        glow.addColorStop(0.82, gold ? "#b17528" : "#c2a887");
        glow.addColorStop(1, "#82674b");
        c.fillStyle = glow;
        c.beginPath();
        c.ellipse(x, y, 5.85, 5.4, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
}

export function details(art: Pictures) {
  const jug = (outline: string) =>
    painted(388, 535, (c) => {
      c.clip(new Path2D(outline));
      c.drawImage(art.jug.image, 0, 0);
    });
  const vessel = jug(
    "M138 107 Q222 113 313 105 C298 165 296 201 319 231 C403 321 388 432 319 499 Q318 529 207 526 Q110 526 107 499 C58 445 51 366 77 308 C107 245 161 229 138 107 Z",
  );
  const open = jug("M0 125 L94 125 Q103 105 138 107 Q222 113 318 104 L388 218 L388 535 L0 535 Z");
  const lid = jug(
    "M90 123 Q85 96 114 92 L106 10 L159 5 L151 83 Q241 11 319 96 L319 107 Q224 116 144 111 L149 142 L112 151 L112 132 Z",
  );
  const shutter = painted(170, 140, (c) => {
    const fade = c.createLinearGradient(0, 0, 0, 140);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(0.22, "black");
    fade.addColorStop(0.76, "black");
    fade.addColorStop(1, "transparent");
    c.fillStyle = fade;
    c.fillRect(0, 0, 170, 140);
    c.globalCompositeOperation = "source-in";
    c.drawImage(art.window.image, -190, -310);
  });
  const striped = painted(726, 260, (c) => {
    c.drawImage(art.linen.image, 0, 0);
    const hem = new Path2D(
      "M165 194 C219 181 257 211 300 201 C330 194 346 226 373 225 S414 193 454 194 C489 196 510 181 542 181 S597 173 612 147 Q630 123 662 138",
    );
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = 0.7;
    c.strokeStyle = "#214571";
    c.lineWidth = 7;
    c.stroke(hem);
    c.translate(0, 10);
    c.lineWidth = 3;
    c.stroke(hem);
  });
  const lit = painted(800, 1110, (c) => {
    c.drawImage(art.stand.image, 0, 0);
    c.globalCompositeOperation = "screen";
    pool(c, 295, 982, 277, 10, "#ffd797a0");
    pool(c, 242, 998, 232, 24, "#eab76947");
    for (const x of [110, 402, 696]) {
      pool(c, x - 2, 997, 8, 7, "#f7b4529c");
      pool(c, x - 2, 997, 3, 3, "#fff3c9");
    }
  });
  return {
    ...art,
    vessel,
    open,
    lid,
    shutter,
    striped,
    lit,
    silk: strand("silk"),
    beads: strand("beads"),
    clasp: strand("clasp"),
    drop: strand("drop"),
    shadow: painted(256, 64, (c) => pool(c, 128, 32, 128, 32, "#100701db")),
    glint: painted(80, 96, (c) => pool(c, 40, 48, 40, 48, "#fff6deac")),
  };
}
export type RoomArt = ReturnType<typeof details>;
