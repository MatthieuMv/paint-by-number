import type { HomeView } from "../../scene/cameraRig";
import type { LightLayout } from "./lightLayout";
import type { Gestures, Paint } from "./lightPieces";

/** The shutter turns about the right edge of the glass. Its moving edge admits
 * the first light, then a soft projection of the leaded panes crosses the wall. */
export function leadedWindow(paint: Paint, cues: Gestures) {
  const plaster = paint({
    source: [689, 15, 1370, 781], depth: 8,
    paint: `
      vec2 distanceFromPanel = (at - .5) * vec2(2.9, 2.5);
      color *= 1.05 - .57 * dot(distanceFromPanel, distanceFromPanel);
      color *= 1. - .32 * smoothstep(.34, .6, at.x) * (1. - opening);
    `,
  });
  const cast = paint({
    source: [265, 3, 690, 525], depth: 7.9, arrival: cues.panes,
    paint: `
      float edge = 1. - smoothstep(.54, 1., at.x);
      // The upright crop exposes the plaster below the hinge. Lose the seam there.
      edge *= mix(1., smoothstep(0., .18, at.x), uCloseView);
      float softness = smoothstep(0., .35, at.y) * (1.-smoothstep(.70,1.,at.y));
      alpha = reveal(at.x * .64 + (1.-at.y) * .36) * edge * softness;
      color = mix(vec3(dot(color,vec3(.333))), color, .3 + .7 * amber);
      color *= .81 + .16 * morning;
    `,
  });
  const jamb = paint({
    source: [87, 2, 138, 499], depth: 6.8, arrival: cues.jamb,
    paint: `alpha = reveal(at.y); color *= 2.75;`,
  });
  const sill = paint({
    source: [0, 545, 150, 624], depth: 6.7, arrival: cues.sill,
    bend: `point.x -= (1. - uArrival) * .9;`,
    paint: `alpha *= smoothstep(0., .36, at.y) * (1.-smoothstep(.84,1.,at.x)); color *= 1.6;`,
  });
  const glass = paint({
    source: [2, 1, 91, 543], depth: 7, arrival: cues.glass,
    paint: `
      color = pigment(vec2(abs(fract((1. - at.x) * 1.65) * 2. - 1.), at.y));
      // First silver glass, then the two stained colors return independently.
      float silver = dot(color,vec3(.3,.55,.15));
      float stain = color.b > color.r ? cobalt : amber;
      color = mix(vec3(silver * .91, silver * .96, silver), color, stain);
      color *= 1. + stain * .12;
      alpha = reveal(floor(at.y * 5.) * .16 + .28 * at.x);
      color *= (1.67 - .82 * opening) * (.64 + .36 * smoothstep(.34,1.,at.x));
    `,
  });
  const shutter = paint({
    source: [116, 0, 257, 510], depth: 6.2, arrival: cues.shutter,
    bend: `
      float angle = 2.07 * (1. - opening);
      point.x = position.x * cos(angle);
      point.z = position.x * sin(angle) * 2.45;
      point.y += (1. - uArrival) * .32;
      vShade = 1. + .8 * sin(angle);
    `,
    paint: `color *= 1.32 + .56 * (1. - opening);`,
  });

  return (home: HomeView, { left, top, windowWidth, hinge, sill: bottom, castBottom, castHeight, frameHeight }: LightLayout) => {
    const height = top - bottom;
    const frame = windowWidth * 0.129;
    const glassLeft = left - home.width * .19;
    const ledge = height * 0.082;
    // Carry the wall beyond the framed view for the oblique title and admire poses.
    plaster.place(home, -home.width, home.centerY - home.height, home.width * 2, home.height * 2);
    cast.place(home, hinge, castBottom, windowWidth * 2.43, castHeight);
    jamb.place(home, hinge - frame, bottom + ledge, frame, frameHeight);
    sill.place(home, glassLeft, bottom - ledge * 0.44, hinge - glassLeft + windowWidth * .42, ledge * 1.5);
    glass.place(home, glassLeft, bottom + ledge, hinge - glassLeft - frame * .94, frameHeight);
    shutter.place(home, hinge, bottom + ledge, windowWidth * 0.56, frameHeight);
    cues.sill.aim(home, hinge, bottom, 6.7);
    cues.jamb.aim(home, hinge, bottom + height * 0.48, 6.8);
    cues.glass.aim(home, left + frame, bottom + height * 0.38, 7);
    cues.shutter.aim(home, hinge - frame, bottom + height * 0.23, 6.2);
    cues.opening.aim(home, hinge + frame, bottom + height * 0.24, 6.2);
    cues.panes.aim(home, hinge + windowWidth, bottom + height * 0.6, 7.9);
    cues.cobalt.aim(home, left + frame, bottom + height * 0.66, 7);
    cues.amber.aim(home, left + frame, bottom + height * 0.33, 7);
    cues.morning.aim(home, hinge + windowWidth * 1.2, bottom + height * 0.46, 7.9);
  };
}
