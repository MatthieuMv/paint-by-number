"""Scenery of the Mona Lisa: a valley put together from Leonardo's own landscape, plant and animal drawings.

    python -m scenes.mona_lisa [name ...]

His sheets have different papers and inks. Only the strokes are kept: how much darker, or lighter, than the paper around them.
The game then draws them all with one chalk on one red paper, and lets the color of the water flow over them.

Every picture of a drawing holds two things, one above the other:
- the strokes, in gray: darker than the middle is red chalk, lighter is white chalk. Transparency: the body that hides what is behind;
- the glaze: the color that comes with the water. Transparency: where this color reaches.
"""

import sys
from dataclasses import dataclass, field
from typing import Callable

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

from build_painting import PIPELINE_FOLDER
from scene_files import save_picture, scene_folder
from scenes import leonardo_machine as machine
from scenes.leonardo_pen import Pen

FOLDER = scene_folder("mona-lisa")
SEED = 1503
# Empty border around a drawing, as a share of its width.
MARGIN = 0.03
Point = tuple[float, float]
Color = tuple[int, int, int]


@dataclass
class Wash:
    """Three tones of one transparent color: on light paper, under few strokes, under many."""

    light: Color
    middle: Color
    dark: Color


# Near things are warm, far things turn to the blue of the air.
OCHER = Wash((214, 172, 108), (164, 112, 60), (84, 52, 32))
EARTH = Wash((196, 140, 84), (150, 88, 48), (78, 40, 26))
MEADOW = Wash((178, 168, 98), (116, 118, 62), (52, 58, 36))
LEAF = Wash((166, 176, 104), (92, 112, 62), (38, 52, 36))
ROCK = Wash((206, 178, 138), (146, 116, 84), (70, 52, 42))
FAR_ROCK = Wash((190, 196, 178), (124, 146, 140), (62, 86, 92))
DISTANCE = Wash((206, 218, 212), (134, 170, 178), (70, 112, 134))
WOOD = Wash((200, 160, 108), (148, 102, 60), (72, 44, 28))
OAK = Wash((184, 166, 90), (122, 108, 52), (58, 50, 30))
ACORN = Wash((206, 160, 92), (158, 102, 52), (78, 44, 26))
BERRY = Wash((150, 84, 82), (98, 44, 54), (46, 24, 36))
PETAL = Wash((232, 200, 98), (200, 148, 56), (112, 74, 32))
REED = Wash((204, 186, 112), (146, 128, 66), (68, 58, 34))
WICKER = Wash((214, 190, 146), (150, 112, 72), (92, 56, 36))
FEATHER = Wash((226, 204, 164), (170, 128, 84), (80, 52, 38))
STONE = Wash((208, 186, 150), (150, 124, 96), (70, 52, 44))
FUR = Wash((196, 160, 116), (140, 100, 66), (64, 42, 32))


@dataclass
class Drawing:
    source: str
    # Part of the sheet, from 0 to 1 across it: left, top, right, bottom.
    box: tuple[float, float, float, float]
    width: int
    # Outline of the body, from 0 to 1 across the sheet.
    body: list[Point]
    wash: Wash
    # Other colors inside the body: outline, wash.
    patches: list[tuple[list[Point], Wash]] = field(default_factory=list)
    # How dark a stroke is on its own paper when it counts as full.
    stroke: float = 0.22
    # Grain of the paper that does not count as a stroke.
    floor: float = 0.035
    # How far the first stroke may be from the drawn outline, as a share of the width. 0 keeps the drawn outline.
    follow: float = 0.0
    # Softness of the outline, as a share of the width, and of the foot of the body.
    softness: float = 0.008
    foot: float = 0.0
    sides: float = 0.0
    # White chalk on the sides that face the light, which comes from the upper left.
    white: float = 0.5
    # White chalk already on the sheet.
    has_white: bool = False
    # Strokes outside the body: the shade that he hatched around a plant.
    outside: float = 1.0
    erased: list[list[Point]] = field(default_factory=list)
    is_mirrored: bool = False


RIDGE = [(.60, .50), (.62, .44), (.645, .36), (.672, .275), (.70, .29), (.715, .24), (.735, .13), (.755, .13), (.775, .08), (.80, .055), (.82, .10), (.845, .10), (.862, .11), (.878, .05), (.90, .08), (.92, .13), (.94, .15), (.945, .21), (.985, .20), (1, .25)]

DRAWINGS: dict[str, Drawing] = {
    "range": Drawing("alps", (.10, .375, .90, .64), 1800, [(.10, .50), (.14, .47), (.17, .49), (.20, .497), (.235, .50), (.246, .482), (.262, .495), (.30, .455), (.325, .48), (.345, .465), (.367, .432), (.39, .462), (.42, .43), (.45, .42), (.475, .395), (.49, .405), (.51, .44), (.535, .43), (.56, .445), (.59, .488), (.62, .48), (.655, .47), (.69, .49), (.73, .485), (.765, .47), (.79, .497), (.83, .50), (.88, .47), (.90, .49), (.90, .62), (.10, .62)], DISTANCE, stroke=0.16, floor=0.02, has_white=True, white=0.35, foot=0.34, sides=0.05, softness=0.003, outside=0),
    "mountains": Drawing("mountains", (.072, .13, .908, .865), 1800, [(.072, .34), (.10, .30), (.125, .275), (.15, .30), (.18, .31), (.20, .27), (.22, .24), (.25, .23), (.28, .25), (.30, .31), (.335, .255), (.352, .32), (.385, .32), (.40, .27), (.43, .27), (.45, .25), (.49, .20), (.53, .165), (.56, .155), (.58, .20), (.605, .18), (.65, .165), (.69, .18), (.705, .25), (.73, .265), (.79, .30), (.82, .335), (.85, .30), (.885, .30), (.908, .29), (.908, .86), (.072, .86)], OCHER, follow=0.015, stroke=0.30, floor=0.03, foot=0.22, sides=0.06, softness=0.004, erased=[[(.88, .78), (.92, .78), (.92, .87), (.88, .87)], [(.815, .29), (.835, .29), (.835, .32), (.815, .32)]]),
    "crag": Drawing("crag", (.36, .035, 1, .72), 1500, [(.36, .56), (.40, .47), (.44, .395), (.47, .41), (.50, .445), (.55, .455), (.59, .46), *RIDGE, (1, .72), (.36, .72)], FAR_ROCK, follow=0.02, stroke=0.22, floor=0.03, foot=0.26, sides=0.06, softness=0.004),
    "valley": Drawing("adda", (.02, .035, .985, .93), 2000, [(.02, .06), (.10, .05), (.22, .03), (.5, .04), (.75, .03), (.985, .04), (.985, .93), (.02, .93)], MEADOW, stroke=0.30, floor=0.035, foot=0.2, sides=0.08, softness=0.01, erased=[[(.02, .85), (.055, .85), (.055, .97), (.02, .97)], [(.93, .97), (.99, .86), (.99, .97)]]),
    "ferry": Drawing("ferry", (.08, .15, .918, .80), 1800, [(.41, .24), (.45, .235), (.50, .22), (.57, .20), (.62, .165), (.67, .165), (.68, .20), (.75, .205), (.77, .235), (.82, .28), (.82, .34), (.80, .37), (.79, .42), (.80, .47), (.85, .455), (.87, .51), (.918, .53), (.918, .71), (.83, .70), (.77, .67), (.70, .705), (.66, .67), (.57, .65), (.50, .62), (.49, .68), (.42, .68), (.28, .67), (.33, .60), (.40, .55), (.40, .40), (.46, .38), (.46, .33), (.40, .28)], MEADOW, stroke=0.26, floor=0.04, sides=0.04, softness=0.006, erased=[[(.29, .78), (.38, .78), (.38, .86), (.29, .86)], [(.66, .10), (.70, .10), (.70, .13), (.66, .13)], [(.0, .0), (.28, .0), (.28, .66), (.0, .66)], [(.06, .67), (.385, .685), (.39, .72), (.06, .73)], [(.385, .685), (.43, .68), (.45, .665), (.475, .69), (.505, .735), (.57, .86), (.38, .86)]]),
    "boat": Drawing("ferry", (.35, .64, .56, .86), 700, [(.392, .70), (.425, .695), (.43, .68), (.445, .68), (.45, .71), (.475, .70), (.495, .735), (.497, .765), (.51, .765), (.527, .80), (.515, .807), (.49, .795), (.485, .81), (.47, .81), (.43, .78), (.40, .745), (.392, .715)], WOOD, follow=0.03, stroke=0.26, floor=0.05, softness=0.006, outside=0.55, erased=[[(.30, .77), (.385, .77), (.385, .86), (.30, .86)], [(.35, .64), (.43, .64), (.425, .685), (.38, .69), (.35, .69)], [(.45, .64), (.56, .64), (.56, .72), (.50, .715), (.485, .69), (.455, .675)]]),
    "strata": Drawing("strata", (.035, .05, .962, .92), 1900, [(.04, .50), (.05, .42), (.075, .36), (.11, .31), (.20, .29), (.23, .14), (.27, .07), (.36, .06), (.40, .13), (.46, .10), (.50, .20), (.55, .14), (.62, .10), (.70, .11), (.80, .10), (.962, .11), (.962, .52), (.83, .56), (.70, .60), (.70, .68), (.55, .72), (.45, .75), (.30, .76), (.25, .82), (.12, .86), (.04, .82)], ROCK, follow=0.02, stroke=0.26, floor=0.04, foot=0.10, sides=0.05, softness=0.006, erased=[[(.35, .77), (.40, .77), (.40, .82), (.35, .82)], [(.32, .92), (.38, .92), (.38, .97), (.32, .97)]]),
    "willows": Drawing("willows", (.09, .105, .90, .86), 1300, [(.12, .33), (.17, .27), (.22, .25), (.28, .255), (.29, .20), (.31, .20), (.33, .24), (.39, .25), (.40, .16), (.46, .145), (.48, .11), (.51, .11), (.52, .16), (.54, .19), (.55, .24), (.55, .30), (.60, .26), (.64, .28), (.66, .34), (.70, .30), (.75, .30), (.76, .38), (.76, .43), (.80, .48), (.81, .52), (.85, .56), (.89, .595), (.80, .62), (.65, .63), (.62, .67), (.50, .68), (.42, .68), (.28, .67), (.22, .62), (.27, .57), (.27, .52), (.21, .50), (.16, .46), (.15, .42), (.17, .39), (.13, .36)], LEAF, follow=0.02, stroke=0.24, floor=0.045, sides=0.05, softness=0.006, outside=0.9, erased=[[(.11, .84), (.21, .84), (.21, .92), (.11, .92)], [(.84, .80), (.92, .80), (.92, .92), (.84, .92)], [(.29, .14), (.385, .14), (.385, .23), (.29, .23)], [(.32, .235), (.385, .235), (.385, .262), (.32, .262)], [(.53, .20), (.63, .20), (.63, .262), (.585, .255), (.555, .24)], [(.09, .105), (.39, .105), (.39, .19), (.09, .19)]]),
    "oak": Drawing("oak", (.40, .06, .925, .80), 1100, [(.50, .24), (.53, .20), (.56, .195), (.59, .175), (.62, .18), (.64, .21), (.67, .22), (.68, .19), (.67, .17), (.69, .13), (.70, .10), (.74, .105), (.78, .115), (.785, .15), (.77, .19), (.785, .20), (.80, .19), (.80, .16), (.825, .15), (.848, .17), (.85, .20), (.925, .21), (.925, .40), (.89, .395), (.86, .38), (.82, .37), (.80, .385), (.835, .44), (.82, .48), (.80, .50), (.78, .52), (.80, .54), (.828, .56), (.82, .59), (.79, .595), (.75, .585), (.75, .64), (.74, .69), (.755, .725), (.735, .73), (.715, .70), (.70, .66), (.68, .66), (.665, .70), (.665, .73), (.62, .75), (.585, .74), (.575, .74), (.555, .76), (.53, .768), (.51, .755), (.512, .73), (.49, .705), (.495, .66), (.46, .665), (.43, .655), (.428, .635), (.47, .62), (.44, .605), (.435, .58), (.46, .56), (.50, .55), (.50, .525), (.52, .51), (.505, .49), (.52, .46), (.505, .43), (.51, .40), (.53, .39), (.51, .36), (.46, .345), (.465, .325), (.50, .33), (.515, .31), (.50, .28)], OAK, follow=0.022, stroke=0.36, floor=0.06, softness=0.004, outside=0.35, has_white=False, white=0.75, patches=[([(.425, .62), (.47, .62), (.49, .65), (.46, .67), (.43, .66)], ACORN), ([(.50, .64), (.565, .65), (.575, .68), (.55, .71), (.50, .70)], ACORN), ([(.51, .72), (.57, .70), (.575, .74), (.535, .77), (.51, .76)], ACORN), ([(.51, .27), (.545, .27), (.56, .31), (.54, .32), (.51, .31)], ACORN), ([(.59, .33), (.625, .325), (.64, .36), (.62, .40), (.59, .40)], ACORN), ([(.515, .40), (.55, .395), (.56, .43), (.53, .45), (.51, .44)], ACORN), ([(.60, .40), (.64, .39), (.645, .43), (.61, .44)], ACORN), ([(.55, .44), (.60, .43), (.60, .48), (.56, .49)], ACORN), ([(.80, .155), (.83, .15), (.85, .18), (.85, .23), (.81, .225)], ACORN), ([(.83, .24), (.88, .24), (.885, .29), (.85, .29)], ACORN), ([(.50, .53), (.54, .52), (.55, .57), (.52, .58), (.50, .56)], ACORN)]),
    "blackberry": Drawing("blackberry", (.072, .08, .925, .915), 1300, [(.08, .08), (.16, .08), (.20, .11), (.24, .15), (.26, .19), (.31, .19), (.34, .21), (.35, .24), (.36, .20), (.35, .16), (.39, .14), (.42, .09), (.46, .085), (.50, .10), (.52, .14), (.54, .16), (.57, .14), (.60, .16), (.64, .14), (.69, .15), (.71, .12), (.76, .13), (.80, .16), (.80, .21), (.74, .22), (.68, .215), (.68, .28), (.72, .28), (.78, .29), (.85, .295), (.91, .31), (.91, .35), (.86, .39), (.79, .39), (.76, .42), (.79, .46), (.80, .50), (.86, .50), (.92, .54), (.92, .60), (.84, .615), (.78, .60), (.75, .64), (.78, .69), (.84, .75), (.83, .80), (.77, .80), (.74, .83), (.75, .88), (.70, .89), (.60, .86), (.58, .91), (.56, .905), (.57, .86), (.53, .83), (.52, .78), (.56, .77), (.51, .76), (.50, .70), (.51, .66), (.55, .64), (.48, .645), (.465, .60), (.49, .58), (.47, .53), (.50, .49), (.51, .44), (.50, .37), (.46, .46), (.42, .46), (.39, .40), (.36, .455), (.32, .45), (.315, .41), (.33, .36), (.30, .34), (.25, .36), (.255, .42), (.22, .40), (.165, .425), (.155, .41), (.19, .36), (.16, .37), (.155, .33), (.18, .28), (.13, .28), (.13, .24), (.12, .21), (.09, .16)], LEAF, follow=0.02, stroke=0.30, floor=0.07, softness=0.005, outside=0.35, white=0.7, erased=[[(.08, .36), (.16, .36), (.16, .60), (.08, .60)], [(.12, .43), (.30, .43), (.30, .62), (.12, .62)], [(.26, .08), (.37, .08), (.36, .13), (.33, .17), (.27, .17), (.25, .13)]], patches=[([(.08, .08), (.16, .08), (.24, .16), (.23, .19), (.14, .23), (.09, .16)], BERRY), ([(.69, .12), (.76, .12), (.80, .17), (.79, .22), (.69, .21)], BERRY), ([(.79, .29), (.91, .30), (.91, .36), (.86, .40), (.79, .38)], BERRY), ([(.80, .50), (.92, .52), (.92, .60), (.82, .62), (.78, .58)], BERRY), ([(.31, .38), (.37, .34), (.40, .37), (.37, .45), (.32, .46)], BERRY), ([(.47, .59), (.56, .56), (.56, .62), (.48, .65)], BERRY), ([(.50, .50), (.60, .51), (.60, .58), (.50, .59)], BERRY), ([(.50, .70), (.58, .70), (.58, .75), (.51, .76)], BERRY), ([(.76, .71), (.84, .73), (.84, .80), (.76, .79)], BERRY), ([(.70, .83), (.76, .83), (.75, .89), (.70, .88)], BERRY)]),
    "marigold": Drawing("marigold", (.07, .105, .925, .88), 1300, [(.08, .63), (.10, .58), (.14, .53), (.19, .50), (.175, .47), (.17, .38), (.19, .34), (.20, .30), (.19, .28), (.20, .25), (.20, .18), (.23, .155), (.26, .17), (.29, .135), (.31, .16), (.335, .17), (.36, .13), (.39, .13), (.40, .17), (.445, .18), (.44, .21), (.41, .235), (.45, .27), (.48, .28), (.50, .20), (.52, .22), (.525, .26), (.56, .245), (.585, .21), (.60, .20), (.62, .15), (.66, .165), (.70, .165), (.75, .18), (.785, .21), (.79, .25), (.83, .215), (.865, .22), (.86, .30), (.85, .34), (.85, .37), (.89, .40), (.922, .46), (.89, .49), (.86, .50), (.875, .55), (.85, .60), (.855, .645), (.80, .62), (.76, .60), (.70, .60), (.655, .58), (.60, .57), (.585, .62), (.56, .65), (.585, .73), (.57, .78), (.54, .81), (.48, .77), (.42, .74), (.40, .705), (.365, .70), (.37, .78), (.345, .86), (.31, .84), (.28, .79), (.23, .81), (.185, .785), (.185, .75), (.22, .70), (.17, .70), (.12, .67)], LEAF, follow=0.010, stroke=0.34, floor=0.05, softness=0.004, outside=0.6, white=0.6, patches=[([(.19, .155), (.31, .14), (.32, .25), (.27, .34), (.18, .31)], PETAL), ([(.32, .14), (.40, .12), (.45, .19), (.41, .26), (.34, .26)], PETAL), ([(.17, .35), (.21, .34), (.22, .44), (.175, .49)], PETAL), ([(.56, .24), (.62, .14), (.67, .18), (.70, .23), (.62, .28)], PETAL)], erased=[[(.39, .79), (.50, .79), (.50, .88), (.39, .88)], [(.60, .78), (.66, .78), (.66, .88), (.60, .88)], [(.88, .77), (.93, .77), (.93, .87), (.88, .87)]]),
    "sedge": Drawing("sedge", (.29, .455, .91, .90), 1100, [(.31, .525), (.33, .512), (.40, .505), (.46, .52), (.50, .54), (.53, .525), (.58, .53), (.61, .51), (.65, .495), (.71, .495), (.74, .49), (.78, .47), (.83, .48), (.87, .50), (.885, .46), (.915, .42), (.915, .47), (.89, .53), (.87, .58), (.85, .61), (.79, .63), (.75, .67), (.72, .695), (.715, .75), (.72, .895), (.70, .897), (.70, .72), (.69, .71), (.64, .70), (.62, .68), (.57, .67), (.57, .65), (.60, .64), (.55, .645), (.54, .61), (.51, .59), (.50, .56), (.45, .535), (.40, .515), (.34, .52)], REED, follow=0.03, stroke=0.48, floor=0.05, softness=0.004, outside=0.45, white=0.6, erased=[[(.29, .535), (.49, .555), (.49, .70), (.51, .75), (.29, .90)], [(.85, .60), (.91, .56), (.91, .90), (.80, .90)], [(.875, .52), (.895, .52), (.895, .54), (.875, .54)]]),
    "sleeping-cat": Drawing("cats", (.535, .365, .765, .495), 900, [(.577, .402), (.580, .382), (.590, .388), (.604, .386), (.612, .388), (.625, .379), (.65, .373), (.69, .372), (.72, .377), (.742, .397), (.746, .425), (.735, .455), (.71, .474), (.67, .486), (.62, .482), (.575, .462), (.565, .451), (.545, .452), (.537, .445), (.555, .435), (.565, .425)], FUR, follow=0.014, stroke=0.36, floor=0.05, softness=0.004, outside=0.8, sides=0.05, white=0.4, erased=[[(.535, .365), (.573, .365), (.573, .41), (.535, .41)], [(.72, .47), (.765, .47), (.765, .50), (.65, .50)]]),
    "sitting-cat": Drawing("cats", (.655, .695, .88, .865), 900, [(.75, .727), (.752, .72), (.768, .717), (.773, .702), (.785, .71), (.80, .712), (.818, .722), (.835, .745), (.843, .775), (.852, .79), (.845, .797), (.832, .80), (.832, .812), (.815, .826), (.795, .834), (.765, .84), (.73, .848), (.69, .838), (.672, .818), (.677, .815), (.695, .83), (.73, .838), (.755, .83), (.735, .81), (.727, .785), (.735, .767), (.755, .755), (.775, .747), (.757, .737)], FUR, follow=0.014, stroke=0.36, floor=0.05, softness=0.004, outside=0.75, sides=0.06, white=0.4),
    "writing": Drawing("note", (.0, .13, .79, .84), 1000, [(.0, .13), (.01, .13), (.01, .14)], EARTH, stroke=0.42, floor=0.16, softness=0.002, sides=0.05, white=0),
}


def read(source: str) -> np.ndarray:
    return np.asarray(Image.open(PIPELINE_FOLDER / "source" / f"leonardo-{source}.jpg").convert("RGB"))


def smooth(start: float, end: float, value: np.ndarray) -> np.ndarray:
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def blur(image: np.ndarray, sigma: float) -> np.ndarray:
    return cv2.GaussianBlur(image.astype(np.float32), (0, 0), max(sigma, 0.3))


def noise(height: int, width: int, sigma: tuple[float, float], seed: int) -> np.ndarray:
    result = ndimage.gaussian_filter(np.random.default_rng(SEED + seed).normal(size=(height, width)), sigma, mode="wrap")
    return (result / result.std()).astype(np.float32)


def hatching(height: int, width: int, spacing: float, seed: int) -> np.ndarray:
    """Short parallel strokes from upper left to lower right, the way of a left-handed man. From 0 to 1."""
    rows, columns = np.mgrid[0:height, 0:width].astype(np.float32)
    wander = noise(height, width, (40, 40), seed) * spacing * 0.35
    across = (rows * 0.80 - columns * 0.60 + wander) / spacing
    along = noise(height, width, (3, 3), seed + 1)
    line = np.floor(across)
    # Each stroke starts and ends at its own place.
    ends = np.sin((rows * 0.60 + columns * 0.80) / (spacing * 5) + np.modf(np.sin(line * 12.9898) * 43758.5453)[0] * 6.28)
    ridge = 1 - np.abs((across - line) * 2 - 1)
    return smooth(0.25, 0.75, ridge) * smooth(-0.5, 0.3, ends) * np.clip(0.75 + 0.3 * along, 0, 1)


def strokes_of(drawing: Drawing, sheet: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Dark and white strokes of a part of a sheet, from 0 to 1."""
    # Red chalk on pale paper shows best in green and blue.
    light = sheet[..., 1].astype(np.float32) * 0.5 + sheet[..., 2].astype(np.float32) * 0.5
    size = max(round(len(light) / 60), 7) | 1
    paper = blur(cv2.morphologyEx(blur(light, 1.2), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))), size * 0.8)
    # A large area full of strokes must stay dark: the paper is also compared to what is farther.
    far = blur(paper, size * 3)
    paper = np.maximum(paper, paper * 0.4 + far * 0.6)
    dark = np.clip(((paper - light) / paper - drawing.floor) / drawing.stroke, 0, 1)
    white = np.zeros_like(dark)
    if drawing.has_white:
        middle = blur(cv2.medianBlur(light.astype(np.uint8), 31), 14)
        white = np.clip(((light - middle) / middle - 0.05) / 0.16, 0, 1)
    return dark, white


def polygon(points: list[Point], box: tuple[float, float, float, float], size: tuple[int, int]) -> np.ndarray:
    height, width = size
    left, top, right, bottom = box
    mask = np.zeros(size, np.uint8)
    cv2.fillPoly(mask, [np.array([[(x - left) / (right - left) * width * 16, (y - top) / (bottom - top) * height * 16] for x, y in points], np.int32)], 255, cv2.LINE_AA, 4)
    return mask.astype(np.float32) / 255


def follow_lines(body: np.ndarray, dark: np.ndarray, reach: int) -> np.ndarray:
    """Outlines are drawn by hand, a little too large. The empty paper between such an outline and the first stroke is taken away."""
    inside = (body > 0.5).astype(np.uint8)
    line = cv2.morphologyEx((blur(dark, 1.0) > 0.11).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    border = cv2.distanceTransform(inside, cv2.DIST_L2, 5)
    empty = ((line == 0) & (border < reach)).astype(np.uint8)
    _, labels = cv2.connectedComponents(empty, connectivity=4)
    open_to_outside = np.unique(labels[(inside == 0) & (empty > 0)])
    kept = inside.astype(bool) & ~(np.isin(labels, open_to_outside[open_to_outside > 0]))
    kept = cv2.morphologyEx(kept.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    return kept.astype(np.float32)


def wash_over(dark: np.ndarray, wash: Wash, scale: float, seed: int) -> np.ndarray:
    """Color that follows the shade of the drawing, uneven like a wash that dried."""
    shade = blur(dark, 9 * scale) * 0.75 + blur(dark, 30 * scale) * 0.55
    shade = np.clip(shade * 1.5 + noise(*dark.shape, (60 * scale, 80 * scale), seed) * 0.05 + noise(*dark.shape, (12 * scale, 16 * scale), seed + 3) * 0.025, 0, 1)
    stops = np.array([wash.light, wash.middle, wash.dark], np.float32) / 255
    return np.stack([np.interp(shade, (0.04, 0.42, 0.95), stops[:, channel]) for channel in range(3)], axis=-1).astype(np.float32)


def build_drawing(name: str) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Strokes around 0.5, body, colors, and reach of the colors."""
    drawing = DRAWINGS[name]
    sheet = read(drawing.source)
    height, width = sheet.shape[:2]
    left, top, right, bottom = drawing.box
    sheet = sheet[round(top * height) : round(bottom * height), round(left * width) : round(right * width)]
    size = (drawing.width, round(drawing.width * sheet.shape[0] / sheet.shape[1]))
    sheet = cv2.resize(sheet, size, interpolation=cv2.INTER_AREA if drawing.width < sheet.shape[1] else cv2.INTER_CUBIC)
    shape = (size[1], size[0])
    scale = drawing.width / 1800
    for erased in drawing.erased:
        hole = (polygon(erased, drawing.box, shape) > 0.5).astype(np.uint8)
        around = cv2.dilate(hole, np.ones((41, 41), np.uint8)) - hole
        if not hole.any():
            continue
        tone = np.median(sheet[around > 0], axis=0)
        sheet = np.where(hole[..., None] > 0, tone + noise(*shape, (1, 1), 5)[..., None] * 2, sheet).clip(0, 255).astype(np.uint8)
    dark, white = strokes_of(drawing, sheet)
    soft = drawing.softness * drawing.width
    outline = polygon(drawing.body, drawing.box, shape)
    if drawing.follow:
        outline = follow_lines(outline, dark, round(drawing.follow * drawing.width))
    body = np.clip(blur(outline, soft) * 1.7 - 0.6, 0, 1)
    rows, columns = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    wander = noise(*shape, (22 * scale, 50 * scale), 11) * 0.05
    fading = np.ones(shape, np.float32)
    if drawing.foot:
        fading *= smooth(1.0, 1 - drawing.foot, rows / shape[0] + wander)
    if drawing.sides:
        across = columns / shape[1] + wander * 0.3
        fading *= smooth(0, drawing.sides, across) * smooth(1, 1 - drawing.sides, across)
    body *= fading
    dark *= fading * (body + (1 - body) * drawing.outside)
    if drawing.white:
        shade = blur(dark, 14 * scale)
        reach = round(20 * scale)
        # Lit where the shade lies behind, to the lower right.
        beyond = np.roll(shade, (-reach, -reach), (0, 1))
        lit = smooth(0.02, 0.22, beyond - shade) * smooth(0.3, 0.05, shade) * cv2.erode(body, np.ones((5, 5), np.uint8))
        white = np.maximum(white, lit * hatching(*shape, 6.5 * scale + 1.5, 17) * drawing.white * 2.2)
    white = np.clip(white, 0, 1) * (1 - dark) * body
    colors = wash_over(dark, drawing.wash, scale, 21)
    for index, (outline, wash) in enumerate(drawing.patches):
        share = blur(polygon(outline, drawing.box, shape), 10 * scale)[..., None]
        colors = colors * (1 - share) + wash_over(dark, wash, scale, 31 + index) * share
    strokes = np.clip(0.5 - 0.5 * dark + 0.5 * white, 0, 1)
    # A wash never stops exactly at the line.
    reach = np.clip(blur(body, 3 * scale), 0, 1)
    parts = (strokes, body, colors, reach)
    if drawing.is_mirrored:
        parts = tuple(part[:, ::-1] for part in parts)
    return parts


@dataclass
class OwnWork:
    """Something drawn here, with our own pen."""

    draw: Callable[[], Pen]
    wash: Wash
    white: float = 0.5
    # Size of the strokes and stains of the wash.
    scale: float = 0.6
    # Below 1, what is behind shines through.
    cover: float = 1


OWN_WORKS: dict[str, OwnWork] = {
    "beam": OwnWork(lambda: machine.beam(1800, 150, 11), WOOD),
    "post": OwnWork(lambda: machine.post(150, 1900, 12), WOOD),
    "toothed-wheel": OwnWork(lambda: machine.toothed_wheel(1000, 13), WOOD),
    "paddle-wheel": OwnWork(lambda: machine.paddle_wheel(1000, 14), WOOD),
    "flume": OwnWork(lambda: machine.flume(1600, 420, 15), WOOD),
    "gate": OwnWork(lambda: machine.gate(420, 560, 16), WOOD),
    "gate-board": OwnWork(lambda: machine.gate_board(260, 420, 17), WOOD),
    "bridge": OwnWork(lambda: machine.bridge(1300, 300, 18), STONE),
    "birds": OwnWork(lambda: machine.birds(220, 20), FEATHER),
    "cage": OwnWork(lambda: machine.cage(420, 560, 19), WICKER, cover=0.62),
}


def build_own_work(name: str) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    work = OWN_WORKS[name]
    dark, body = work.draw().result()
    body = body * np.where(dark > 0.4, 1, work.cover).astype(np.float32)
    shape = dark.shape
    shade = blur(dark, 14 * work.scale)
    reach = round(18 * work.scale)
    beyond = np.roll(shade, (-reach, -reach), (0, 1))
    lit = smooth(0.02, 0.22, beyond - shade) * smooth(0.5, 0.1, shade) * cv2.erode(body, np.ones((5, 5), np.uint8))
    white = lit * hatching(*shape, 5.5, 17) * work.white * 2.2 * (1 - dark)
    strokes = np.clip(0.5 - 0.5 * dark + 0.5 * white, 0, 1)
    return strokes, body, wash_over(dark, work.wash, work.scale, 41), np.clip(blur(body, 1.2), 0, 1)


def build(name: str) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    return build_own_work(name) if name in OWN_WORKS else build_drawing(name)


def with_margin(image: np.ndarray, value: float) -> np.ndarray:
    margin = round(MARGIN * image.shape[1])
    return cv2.copyMakeBorder(image.astype(np.float32), margin, margin, margin, margin, cv2.BORDER_CONSTANT, value=(value,) * 3)


def save_drawing(name: str, strokes: np.ndarray, body: np.ndarray, colors: np.ndarray, reach: np.ndarray) -> None:
    upper = np.repeat(with_margin(strokes, 0.5)[..., None], 3, axis=2)
    lower = cv2.copyMakeBorder(colors.astype(np.float32), *(round(MARGIN * strokes.shape[1]),) * 4, cv2.BORDER_REPLICATE)
    both = np.concatenate([upper, lower])
    alpha = np.concatenate([with_margin(body, 0), with_margin(reach, 0)])
    save_picture(FOLDER / f"{name}.webp", (both * 255).round().astype(np.uint8), (np.clip(alpha, 0, 1) * 255).round().astype(np.uint8))


PAPER_SIZE = 768


def save_paper() -> None:
    """Grain of his own red paper, rubbed with powder by hand. In gray: the game chooses the color. Mirrored copies hide its edges."""
    sheet = read("alps").astype(np.float32).mean(axis=2)
    height, width = sheet.shape
    part = sheet[round(0.63 * height) : round(0.77 * height), round(0.12 * width) : round(0.36 * width)]
    part = cv2.resize(part, None, fx=PAPER_SIZE / part.shape[0] * 0.5, fy=PAPER_SIZE / part.shape[0] * 0.5, interpolation=cv2.INTER_CUBIC)
    part = np.tile(np.concatenate([part, part[::-1]]), (1, 2))[:PAPER_SIZE, :PAPER_SIZE]
    fine = (part - blur(part, 40)) / part.std() * 0.05
    rubbed = noise(PAPER_SIZE, PAPER_SIZE, (2.2, 46), 61) * 0.012 + noise(PAPER_SIZE, PAPER_SIZE, (30, 60), 62) * 0.05 + noise(PAPER_SIZE, PAPER_SIZE, (0.8, 0.8), 63) * 0.05
    gray = np.clip(0.5 + fine * 0.8 + rubbed, 0, 1)
    save_picture(FOLDER / "paper.webp", np.repeat((gray[..., None] * 255).round().astype(np.uint8), 3, axis=2))


if __name__ == "__main__":
    if not sys.argv[1:] or "paper" in sys.argv:
        save_paper()
    for wanted in [name for name in sys.argv[1:] if name != "paper"] if sys.argv[1:] else [*DRAWINGS, *OWN_WORKS]:
        save_drawing(wanted, *build(wanted))
