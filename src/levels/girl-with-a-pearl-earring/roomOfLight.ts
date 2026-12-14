import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { SceneBuilder, SceneModule, SceneTools } from "../../scene/sceneModule";
import { LIGHT_ORDER } from "./elements";
import { jugAndCurtain } from "./jugAndCurtain";
import { leadedWindow } from "./leadedWindow";
import { lightLayout } from "./lightLayout";
import { Gesture, PaintedPiece, type Gestures, type Paint } from "./lightPieces";
import { oakTable } from "./oakTable";
import { PearlStrand } from "./pearlStrand";

/** One shared oil study supplies the pigments. Every moving part has its own
 * geometry, depth and entrance, reconstructed from the number of earned colors. */
export async function loadRoomOfLight(tools: SceneTools): Promise<SceneBuilder> {
  const study = await tools.loadTexture(new URL("../../../briefs/vermeer-v2/light-wide.webp", import.meta.url));
  return (paintingHeight) => {
    const cues: Gestures = {
      jamb: new Gesture(), sill: new Gesture(), glass: new Gesture(1.9), shutter: new Gesture(),
      opening: new Gesture(2.4), panes: new Gesture(2), oak: new Gesture(2), bevel: new Gesture(),
      linen: new Gesture(2.3), fold: new Gesture(), jug: new Gesture(2), handle: new Gesture(),
      lid: new Gesture(), reflection: new Gesture(), velvet: new Gesture(2.7), gather: new Gesture(1.8),
      cobalt: new Gesture(), amber: new Gesture(), sun: new Gesture(2), thread: new Gesture(),
      pearls: new Gesture(2.5), clasp: new Gesture(), gleam: new Gesture(2), morning: new Gesture(2),
      daylight: new Gesture(3.6),
    };
    const pieces: PaintedPiece[] = [];
    const paint: Paint = (options) => {
      const piece = new PaintedPiece(study, cues, options);
      pieces.push(piece);
      return piece;
    };
    const shadow = paint({
      // Behind the pearls and their thread, even where the panel overlaps the oak.
      source: [800, 230, 980, 380], depth: 1,
      paint: `
        vec2 outside = max(abs(at-.5) - .425, 0.);
        float distanceToPanel = length(outside);
        alpha = .48 * (1.-smoothstep(.0,.072,distanceToPanel));
        color *= .17;
      `,
    });
    const window = leadedWindow(paint, cues);
    const table = oakTable(paint, cues);
    const stillLife = jugAndCurtain(paint, cues);
    const strand = new PearlStrand(paint, cues);
    const room: SceneModule = {
      objects: [...pieces.map((piece) => piece.mesh), strand.mesh],
      layout(home) {
        const layout = lightLayout(home, paintingHeight);
        // Keep the shadow close to the support through lean and zoom.
        shadow.place(home, -PAINTING_WIDTH * .58, -paintingHeight * .606, PAINTING_WIDTH * 1.18, paintingHeight * 1.18);
        window(home, layout);
        table(home, layout);
        stillLife(home, layout);
        strand.place(home, layout);
      },
      update() {
        for (const piece of pieces) piece.update();
        strand.update();
      },
    };
    return { modules: [room], elements: LIGHT_ORDER.map((name) => cues[name]), finale: [cues.daylight] };
  };
}
