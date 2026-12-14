"""Scenery of The Large Blue Horses: a land that breathes, and the animals asleep in it.

    python -m scenes.large_blue_horses [name ...]

Hills, sky, trunks and the body of the great horse are painted by code with the brush of marc_brush.py.
Animals and plants are cut out of Marc's own paintings. The sources are listed in CREDITS.md.
"""

import sys
from dataclasses import dataclass, field, replace

import cv2
import numpy as np
from PIL import Image

from build_painting import PIPELINE_FOLDER
from scene_files import save_picture, scene_folder
from scenes.marc_brush import Canvas, Fold, Form, Point, Tint, color, gradient, linen, noise, paint_form, smooth_curve, smoothstep

Image.MAX_IMAGE_PIXELS = None
FOLDER = scene_folder("large-blue-horses")
# Empty border around a thing cut out of a painting, as a share of its width: smaller copies of a picture need room.
MARGIN = 0.04
LARGEST_SIDE = 2000
RIM = np.array([0.1, 0.06, 0.2])

BLUES = [(0, "#0d1034"), (0.1, "#182463"), (0.3, "#2a479f"), (0.58, "#4463b8"), (1, "#7a90d2")]

FORMS = {
    # The great horse, before anybody knows that it is one. One drawing for a phone, one for a wide screen.
    "horse-tall": Form(
        crest=[(-7.6, 0.6), (-6.4, 2.7), (-4.5, 3.8), (-2.3, 3.6), (0, 3.3), (2, 3.5), (3.9, 4.1), (5.6, 3.5), (6.9, 1.2), (7.8, -2)],
        foot=-14.5, reach=2.9, stops=BLUES, line_width=0.08, stroke=(1.8, 0.36),
        folds=[
            Fold([(3.4, -0.9), (1.2, -1.6), (0.0, -3.4), (0.2, -5.6), (1.6, -7.3), (3.8, -8.0)], -1, 0.8, 0.85, 0.5),
            Fold([(-2.2, -2.2), (-1.5, -4.2), (-0.7, -5.6), (0.4, -6.9)], 1, 0.6, 0.5),
            Fold([(-4.7, -2.4), (-4.9, -4.6), (-4.0, -6.8), (-2.2, -8.0), (0.2, -8.4)], -1, 0.7, 0.75, 0.4),
            Fold([(6.0, -3.2), (4.9, -4.2), (4.6, -5.6), (5.2, -6.8)], 1, 0.6, 0.5),
            Fold([(-6.5, -9.2), (-3, -9.0), (0, -9.3), (3.5, -8.9), (7.5, -9.4)], 1, 0.9, 0.7, 0.1),
        ],
        tints=[Tint((-2.4, -5.2), (1.6, 1.8), "#8b79c4", 0.6), Tint((4.6, -3.4), (1.5, 0.9), "#9b8fd2", 0.5), Tint((-4.3, 3.0), (1.6, 0.6), "#2d7f7c", 0.45), Tint((2.4, -6.6), (1.4, 1.0), "#5a50b0", 0.5), Tint((5.8, 2.2), (1.2, 0.9), "#6b62c0", 0.5)],
        seed=11,
    ),
    "horse-wide": Form(
        crest=[(-15.6, -6.0), (-14.7, -3.9), (-13.4, -2.0), (-11.6, -0.3), (-9.6, 1.1), (-7.4, 1.75), (-5.4, 1.1), (-3, 0.1), (0, -0.3), (3, 0.1), (5.2, 0.75), (7.1, 1.1), (9.0, 0.35), (10.6, -1.5), (11.9, -3.3), (13.2, -4.9), (14.6, -6.6), (15.6, -8.4)],
        foot=-8.4, reach=2.5, stops=BLUES, line_width=0.08, stroke=(1.7, 0.33),
        folds=[
            Fold([(7.4, 0.4), (5.7, -0.4), (5.1, -2.0), (5.8, -3.7), (7.4, -4.5)], -1, 0.7, 0.85, 0.5),
            Fold([(-5.2, 0.6), (-5.6, -1.2), (-4.6, -3.0), (-2.6, -4.4)], 1, 0.6, 0.5),
            Fold([(-9.9, 0.4), (-10.2, -1.6), (-9.2, -3.6), (-7.2, -4.6)], -1, 0.7, 0.7, 0.4),
            Fold([(9.6, -0.8), (8.8, -1.8), (8.7, -3.0), (9.3, -4.0)], 1, 0.5, 0.5),
            Fold([(-4.2, -3.6), (0, -4.4), (4.4, -3.7)], 1, 0.6, 0.5, 0.2),
            Fold([(-12.5, -5.6), (-6, -5.4), (0, -5.8), (6, -5.4), (12.8, -6)], 1, 0.8, 0.7, 0.1),
        ],
        tints=[Tint((-7.6, -0.6), (1.5, 1.4), "#8b79c4", 0.6), Tint((7.8, -0.8), (1.4, 0.7), "#9b8fd2", 0.5), Tint((6.4, -3.2), (1.1, 0.9), "#5a50b0", 0.5), Tint((-9.6, -2.6), (1.4, 1.4), "#3f7fa8", 0.45), Tint((2, -4.6), (3, 0.8), "#7a6cc4", 0.4)],
        seed=12,
    ),
    # Hills that are backs, haunches and flanks, long before anybody sees an animal.
    "yellow-hill": Form(
        crest=[(-4.4, -0.2), (-3.7, 1.0), (-2.4, 2.05), (-1.0, 2.2), (0.3, 1.75), (1.4, 1.7), (2.7, 1.45), (3.8, 0.7), (4.6, -0.3)], foot=-1.4, reach=1.9,
        stops=[(0, "#4a1f2c"), (0.1, "#99501f"), (0.28, "#cb8d26"), (0.6, "#dcb040"), (1, "#e6cb82")], line="#2a1428", line_width=0.05, stroke=(1.3, 0.2),
        folds=[Fold([(0.6, 1.6), (-0.2, 0.9), (-0.5, -0.1), (-0.2, -1.2)], -1, 0.8, 0.8, 0.4), Fold([(-3.5, -1.0), (-3.2, 0.3), (-2.2, 1.1), (-1.1, 0.9)], -1, 0.6, 0.55), Fold([(2.6, 1.2), (3.0, 0.4), (2.9, -0.6)], 1, 0.5, 0.5)],
        tints=[Tint((-3.2, 0.1), (1.3, 1.2), "#6f9448", 0.75), Tint((2.2, 0.4), (1.2, 0.9), "#d6783a", 0.6), Tint((-1.5, 0.2), (1.0, 0.6), "#ead9ab", 0.5)], seed=3,
    ),
    "red-hill": Form(
        crest=[(-5.4, -0.3), (-4.7, 0.9), (-3.5, 1.65), (-2.2, 1.6), (-1.0, 1.45), (0.5, 1.95), (2.1, 2.55), (3.6, 2.2), (4.7, 1.1), (5.4, -0.4)], foot=-1.4, reach=1.9,
        stops=[(0, "#2a0f26"), (0.1, "#6a1a28"), (0.28, "#a82e2c"), (0.6, "#c8463a"), (1, "#d97f68")], line="#1d0c20", line_width=0.05, stroke=(1.3, 0.2),
        folds=[Fold([(1.6, 2.3), (0.4, 1.4), (0.0, 0.2), (0.4, -1.1)], -1, 0.8, 0.85, 0.45), Fold([(-4.4, -1.0), (-4.2, 0.2), (-3.2, 0.9), (-2.1, 0.7)], -1, 0.55, 0.55), Fold([(3.4, 1.7), (3.9, 0.7), (3.8, -0.5)], 1, 0.55, 0.5)],
        tints=[Tint((-4.0, 0.1), (1.3, 1.0), "#b0487c", 0.65), Tint((3.0, 0.5), (1.4, 0.9), "#d9823c", 0.5), Tint((-1.6, 0.2), (1.2, 0.6), "#e0a690", 0.5), Tint((1.6, 0.8), (0.9, 0.7), "#e08a74", 0.4)], seed=4,
    ),
    "orange-hill": Form(
        crest=[(-3.3, -0.3), (-2.6, 0.7), (-1.3, 1.45), (0.2, 1.6), (1.5, 1.05), (2.5, 0.6), (3.4, -0.3)], foot=-1.2, reach=1.5,
        stops=[(0, "#43182a"), (0.1, "#8a351f"), (0.28, "#c66227"), (0.6, "#d8853c"), (1, "#e2b077")], line="#2a1226", line_width=0.045, stroke=(1.1, 0.18),
        folds=[Fold([(1.0, 1.0), (0.4, 0.3), (0.3, -0.5), (0.6, -1.1)], -1, 0.6, 0.7, 0.4), Fold([(-2.4, -0.8), (-2.2, 0.1), (-1.3, 0.7), (-0.4, 0.5)], -1, 0.45, 0.5)],
        tints=[Tint((1.9, 0.0), (0.9, 0.7), "#d9b24a", 0.65), Tint((-2.3, 0.0), (0.8, 0.7), "#b8464e", 0.55)], seed=5,
    ),
    "rose-hill": Form(
        crest=[(-4.6, -0.4), (-3.6, 0.7), (-2.2, 1.5), (-0.4, 1.95), (1.4, 1.75), (2.6, 1.15), (3.6, 0.9), (4.7, -0.3)], foot=-1.3, reach=1.9,
        stops=[(0, "#34142e"), (0.1, "#6c2a44"), (0.3, "#9d5068"), (0.6, "#bd8292"), (1, "#d8b9b8")], line="#24102a", line_width=0.045, stroke=(1.4, 0.22),
        folds=[Fold([(1.9, 1.3), (1.2, 0.6), (1.0, -0.2), (1.2, -1.1)], -1, 0.7, 0.7, 0.4), Fold([(-3.2, -0.9), (-2.9, 0.2), (-1.8, 1.0), (-0.6, 0.9)], -1, 0.6, 0.6)],
        tints=[Tint((-3.1, 0.0), (1.1, 0.8), "#9c8cc0", 0.6), Tint((2.6, 0.1), (1.2, 0.7), "#d8c48a", 0.45)], seed=9,
    ),
    "violet-mountain": Form(
        crest=[(-7.6, -0.4), (-6.2, 0.9), (-4.4, 1.7), (-2.8, 1.75), (-1.2, 2.3), (0.6, 3.0), (2.4, 2.75), (3.8, 1.9), (5.2, 1.6), (6.5, 0.9), (7.6, -0.4)], foot=-1.6, reach=2.4,
        stops=[(0, "#2a2350"), (0.12, "#493e78"), (0.32, "#6f619c"), (0.62, "#9385b4"), (1, "#bbaac4")], line="#231d46", line_width=0.04, stroke=(1.7, 0.27),
        folds=[Fold([(0.2, 2.6), (-1.1, 1.7), (-1.6, 0.6), (-1.4, -0.8)], -1, 0.9, 0.65, 0.4), Fold([(-5.8, -0.8), (-5.3, 0.5), (-4.0, 1.1), (-2.9, 0.9)], -1, 0.7, 0.5), Fold([(3.4, 1.8), (4.2, 0.8), (4.2, -0.6)], 1, 0.7, 0.5)],
        tints=[Tint((-4.4, 0.2), (1.6, 1.2), "#a97894", 0.6), Tint((4.6, 0.3), (1.4, 0.9), "#75909f", 0.5), Tint((0.8, 0.8), (1.6, 0.9), "#cfb3b4", 0.5)], seed=6,
    ),
    "emerald-hill": Form(
        crest=[(-4.2, -0.8), (-3.4, 0.5), (-2.1, 1.35), (-0.7, 1.45), (0.5, 1.0), (1.7, 0.85), (3.0, 0.3), (4.3, -1.0), (5.2, -2.8), (5.6, -5.8)], foot=-5.8, reach=1.6,
        stops=[(0, "#0b2030"), (0.1, "#123f3c"), (0.28, "#216648"), (0.6, "#448552"), (1, "#8aae6c")], line="#0b182a", line_width=0.05, stroke=(1.1, 0.19),
        folds=[Fold([(0.4, 0.9), (-0.1, 0.1), (-0.1, -0.8), (0.3, -1.6)], -1, 0.6, 0.75, 0.4), Fold([(-3.2, -1.2), (-2.8, 0.0), (-1.8, 0.6), (-0.9, 0.4)], -1, 0.5, 0.55)],
        tints=[Tint((1.9, -0.2), (1.1, 0.7), "#b3a548", 0.55), Tint((-2.8, -0.2), (0.9, 0.8), "#2b7880", 0.6)], seed=7,
    ),
    "plum-hill": Form(
        crest=[(-6.0, -5.8), (-5.6, -2.8), (-4.7, -1.1), (-3.4, -0.1), (-2.0, 0.6), (-0.4, 0.8), (1.0, 0.95), (2.4, 1.5), (3.7, 1.35), (4.9, 0.4), (5.8, -1.0), (6.5, -2.8), (6.9, -5.8)], foot=-5.8, reach=1.5,
        stops=[(0, "#1d0f30"), (0.1, "#3d1d45"), (0.28, "#653058"), (0.6, "#8d4c6c"), (1, "#b98291")], line="#170c28", line_width=0.05, stroke=(1.2, 0.2),
        folds=[Fold([(2.2, 1.3), (1.4, 0.5), (1.1, -0.6), (1.4, -1.8)], -1, 0.7, 0.75, 0.4), Fold([(-3.0, -1.6), (-2.6, -0.6), (-1.6, 0.0), (-0.6, -0.2)], -1, 0.5, 0.5)],
        tints=[Tint((3.5, -0.2), (1.1, 0.8), "#c4764a", 0.55), Tint((-1.8, -0.9), (1.0, 0.7), "#6d6cb0", 0.5)], seed=10,
    ),
    "fir-hill": Form(
        crest=[(-4.4, -0.4), (-3.7, 0.8), (-2.5, 1.5), (-1.3, 1.5), (-0.2, 1.9), (1.2, 2.3), (2.6, 1.8), (3.6, 0.8), (4.4, -0.4)], foot=-1.2, reach=1.9,
        stops=[(0, "#0c1d36"), (0.12, "#143f4b"), (0.32, "#226563"), (0.62, "#44827a"), (1, "#86ab98")], line="#0c1832", line_width=0.045, stroke=(1.3, 0.2),
        folds=[Fold([(0.9, 2.0), (-0.1, 1.2), (-0.5, 0.2), (-0.3, -0.9)], -1, 0.7, 0.75, 0.4), Fold([(-3.4, -0.9), (-3.1, 0.3), (-2.1, 0.9), (-1.3, 0.7)], -1, 0.5, 0.5)],
        tints=[Tint((2.4, 0.4), (1.1, 0.8), "#7f9450", 0.6), Tint((-2.9, 0.0), (0.9, 0.8), "#465a92", 0.5)], seed=8,
    ),
}


@dataclass
class Thing:
    """Something cut out of a painting by Marc. Shapes go from 0 to 1 across its picture."""

    source: str
    shape: list[Point]
    """Width of the picture, in pixels."""
    width: int
    """How far from the drawn shape the border may be, as a share of the width of the thing."""
    search: float = 0.012
    softness: float = 1.2
    brightness: float = 1.0
    saturation: float = 1.0
    """Lifts the blacks toward this color, as the air of a summer morning does."""
    veil: tuple[str, float] | None = None
    holes: list[list[Point]] = field(default_factory=list)
    """Fades out at the foot, as a share of the height: grass and earth cover it."""
    sunk: float = 0.0
    """Keeps the brushwork, and gives it the blue of the other horses."""
    blues: list[tuple[float, str]] | None = None
    rim: float = 0
    """Shadow on the ground, under it."""
    shadow: float = 0.0


# How far each far hill goes on under its ground line, and how much wider it is there. Seldom seen, except on tablets.
SKIRTS = {"yellow-hill": (4.6, 1.6), "red-hill": (4.6, 1.6), "rose-hill": (3.6, 1.4), "fir-hill": (3.6, 1.4), "orange-hill": (2.6, 1.0), "violet-mountain": (4.4, 2.2)}

THINGS = {
    "dog": Thing("dog-in-snow.png", [(.127,.71),(.130,.685),(.138,.64),(.148,.59),(.153,.565),(.149,.535),(.155,.50),(.165,.46),(.180,.42),(.200,.385),(.23,.365),(.27,.35),(.31,.34),(.352,.335),(.37,.325),(.42,.305),(.475,.297),(.50,.305),(.53,.325),(.56,.35),(.59,.375),(.605,.385),(.63,.375),(.655,.355),(.67,.32),(.69,.28),(.71,.25),(.74,.23),(.78,.22),(.82,.222),(.858,.232),(.868,.25),(.88,.30),(.892,.345),(.898,.40),(.908,.45),(.905,.50),(.885,.54),(.865,.585),(.845,.61),(.81,.635),(.78,.655),(.755,.665),(.72,.69),(.70,.71),(.66,.735),(.625,.748),(.58,.74),(.54,.72),(.51,.705),(.49,.71),(.46,.74),(.43,.775),(.415,.78),(.37,.76),(.31,.74),(.25,.71),(.225,.70),(.21,.71),(.185,.735),(.16,.738),(.14,.735)], 900, 0.008, brightness=0.9, saturation=0.82, shadow=0.8, rim=0.75),
    "fox": Thing("three-animals.jpg", [(.375,.235),(.39,.19),(.415,.14),(.45,.10),(.49,.068),(.535,.045),(.585,.037),(.64,.037),(.70,.045),(.75,.06),(.80,.085),(.84,.115),(.865,.145),(.875,.18),(.872,.215),(.862,.255),(.845,.29),(.82,.315),(.79,.335),(.775,.345),(.74,.37),(.70,.385),(.655,.405),(.62,.405),(.585,.375),(.545,.355),(.50,.335),(.45,.305),(.41,.28),(.385,.262)], 640, 0.008, brightness=1.15, saturation=1.2, veil=("#5a1420", 0.12), shadow=0.8, rim=0.75),
    "cow": Thing("world-cow.jpg", [(.135,.20),(.065,.165),(.075,.135),(.11,.12),(.14,.13),(.155,.08),(.20,.065),(.235,.07),(.25,.10),(.28,.08),(.33,.075),(.365,.085),(.35,.13),(.315,.16),(.37,.16),(.41,.13),(.45,.085),(.50,.085),(.56,.10),(.62,.13),(.69,.145),(.74,.11),(.775,.10),(.805,.13),(.825,.20),(.835,.30),(.845,.42),(.848,.52),(.845,.62),(.82,.67),(.74,.685),(.66,.71),(.615,.715),(.60,.68),(.55,.69),(.49,.685),(.44,.70),(.38,.73),(.30,.765),(.24,.775),(.20,.765),(.195,.72),(.15,.69),(.145,.62),(.20,.57),(.21,.52),(.18,.515),(.145,.49),(.14,.40),(.135,.30)], 760, 0.004, brightness=1.02, saturation=0.9, holes=[[(.658,.0),(.628,.17),(.565,.50),(.545,.60),(.52,.74),(.49,.86),(.515,.90),(.555,.74),(.59,.60),(.612,.50),(.665,.19),(.70,.0)]], shadow=0.8, rim=0.75),
    "blue-pair": Thing("two-horses.jpg", [(.11,.685),(.10,.67),(.12,.645),(.145,.625),(.145,.585),(.15,.54),(.175,.50),(.20,.465),(.225,.44),(.26,.42),(.30,.412),(.345,.412),(.40,.415),(.43,.405),(.46,.397),(.475,.405),(.478,.425),(.46,.445),(.43,.465),(.40,.49),(.36,.512),(.36,.518),(.43,.518),(.445,.505),(.48,.465),(.52,.435),(.56,.415),(.60,.397),(.605,.41),(.64,.402),(.655,.42),(.665,.445),(.685,.465),(.685,.53),(.70,.537),(.73,.535),(.78,.532),(.82,.542),(.845,.56),(.89,.563),(.94,.565),(.97,.585),(.977,.61),(.975,.64),(.955,.67),(.935,.655),(.90,.685),(.87,.72),(.83,.74),(.80,.735),(.82,.715),(.84,.69),(.80,.697),(.75,.702),(.70,.69),(.65,.695),(.56,.69),(.59,.70),(.58,.715),(.53,.712),(.47,.70),(.40,.69),(.36,.68),(.30,.68),(.25,.68),(.20,.69),(.14,.70)], 640, 0.004, brightness=1.75, saturation=0.95, veil=("#2c3f9a", 0.3), shadow=0.8, rim=0.75),
    "deer": Thing("red-deer-2.jpg", [(.108,.36),(.12,.345),(.15,.352),(.19,.375),(.225,.395),(.25,.42),(.27,.455),(.30,.468),(.335,.462),(.365,.445),(.385,.40),(.40,.34),(.415,.30),(.44,.27),(.48,.225),(.52,.19),(.57,.172),(.62,.168),(.66,.175),(.70,.20),(.735,.235),(.755,.275),(.745,.30),(.735,.27),(.72,.265),(.708,.30),(.71,.355),(.725,.395),(.735,.41),(.70,.425),(.675,.437),(.645,.42),(.625,.395),(.61,.385),(.58,.42),(.55,.455),(.52,.49),(.50,.51),(.495,.535),(.53,.53),(.57,.545),(.60,.575),(.62,.61),(.635,.67),(.635,.74),(.375,.74),(.37,.66),(.368,.605),(.33,.605),(.29,.59),(.25,.57),(.21,.54),(.175,.50),(.145,.45),(.125,.405)], 820, 0.004, brightness=1.0, saturation=0.85, veil=("#3a1440", 0.14), rim=0.6),
    "fawn": Thing("deer-1.jpg", [(.163,.80),(.166,.775),(.172,.745),(.179,.715),(.19,.685),(.198,.675),(.205,.69),(.21,.70),(.222,.685),(.23,.682),(.24,.70),(.243,.72),(.265,.73),(.285,.75),(.305,.775),(.315,.81),(.325,.84),(.335,.872),(.31,.87),(.28,.858),(.25,.845),(.21,.835),(.18,.828),(.166,.822)], 640, 0.004, brightness=1.1, saturation=0.95, veil=("#3a1c50", 0.12), shadow=0.8, rim=0.75),
    "peaks": Thing("yellow-cow.jpg", [(.265,.165),(.285,.135),(.31,.125),(.325,.09),(.345,.06),(.365,.033),(.38,.03),(.40,.045),(.42,.065),(.435,.045),(.455,.015),(.48,.01),(.50,.02),(.53,.035),(.56,.06),(.59,.085),(.61,.08),(.622,.072),(.64,.085),(.66,.07),(.675,.068),(.70,.085),(.73,.105),(.76,.125),(.78,.14),(.72,.155),(.64,.165),(.585,.19),(.60,.215),(.595,.245),(.52,.235),(.45,.23),(.41,.215),(.36,.21),(.32,.195),(.28,.185)], 760, 0.004, brightness=1.05, saturation=0.9, veil=("#4a4a86", 0.3)),
    "blades": Thing("blue-horse-1.jpg", [(.61,.826),(.628,.815),(.66,.815),(.73,.822),(.72,.80),(.705,.755),(.695,.71),(.693,.66),(.70,.61),(.725,.575),(.755,.553),(.79,.546),(.838,.546),(.81,.556),(.783,.573),(.775,.60),(.775,.65),(.785,.70),(.795,.745),(.805,.775),(.815,.75),(.825,.70),(.835,.66),(.86,.632),(.885,.606),(.905,.603),(.93,.615),(.943,.625),(.95,.66),(.958,.70),(.965,.74),(.963,.78),(.945,.755),(.93,.715),(.915,.685),(.905,.668),(.89,.69),(.875,.74),(.872,.80),(.865,.85),(.85,.865),(.845,.88),(.87,.905),(.883,.925),(.875,.95),(.84,.957),(.79,.953),(.78,.925),(.76,.905),(.72,.895),(.67,.882),(.64,.868),(.625,.845)], 700, 0.004, brightness=1.0, saturation=0.85, rim=0.5),
    "agave": Thing("yellow-cow.jpg", [(.045,.78),(.075,.83),(.10,.855),(.092,.80),(.08,.74),(.078,.70),(.10,.715),(.125,.765),(.142,.795),(.15,.76),(.16,.72),(.163,.675),(.175,.72),(.182,.78),(.19,.83),(.205,.88),(.20,.92),(.19,.955),(.09,.955),(.09,.92),(.075,.88),(.055,.83)], 520, 0.004, brightness=1.5, saturation=0.95, veil=("#103a4a", 0.35), sunk=0.12),
    # The two who come at the end.
    "head-1": Thing("blue-horse-1.jpg", [(.152,.145),(.165,.115),(.19,.08),(.215,.058),(.235,.053),(.228,.042),(.24,.043),(.26,.046),(.27,.035),(.31,.024),(.36,.019),(.41,.025),(.455,.042),(.50,.068),(.545,.10),(.60,.142),(.64,.172),(.662,.192),(.62,.185),(.595,.185),(.62,.205),(.643,.235),(.61,.222),(.625,.27),(.64,.32),(.655,.37),(.662,.40),(.655,.45),(.65,.50),(.645,.56),(.32,.56),(.307,.48),(.292,.42),(.284,.37),(.28,.338),(.27,.32),(.267,.30),(.262,.26),(.25,.225),(.225,.20),(.20,.188),(.197,.17),(.19,.175)], 560, 0.003, blues=[(0, "#0d0f30"), (0.2, "#1b2f78"), (0.42, "#3a59b0"), (0.65, "#6683cf"), (0.95, "#b9c6ea")], sunk=0.16, rim=0.6),
    "head-2": Thing("red-horses.jpg", [(.305,.325),(.305,.30),(.312,.285),(.316,.285),(.316,.265),(.322,.257),(.327,.275),(.33,.262),(.343,.254),(.352,.256),(.356,.253),(.365,.254),(.38,.262),(.39,.272),(.405,.29),(.418,.32),(.428,.35),(.435,.385),(.436,.41),(.437,.45),(.435,.50),(.428,.54),(.425,.58),(.42,.60),(.305,.60),(.302,.54),(.305,.485),(.30,.465),(.298,.44),(.302,.41),(.307,.37),(.303,.35)], 440, 0.003, blues=[(0, "#0d1034"), (0.22, "#182463"), (0.42, "#3f62bb"), (0.6, "#7d98dc"), (0.95, "#dfe3ea")], sunk=0.16, rim=0.6),
    # The head of the great horse.
    "great-head": Thing("little-blue-horses.jpg", [(.655,.39),(.64,.372),(.625,.345),(.605,.315),(.58,.30),(.55,.297),(.51,.305),(.475,.32),(.45,.345),(.43,.375),(.41,.41),(.40,.45),(.392,.50),(.388,.56),(.39,.62),(.395,.68),(.40,.73),(.408,.765),(.42,.80),(.44,.84),(.46,.885),(.478,.90),(.50,.918),(.525,.945),(.545,.965),(.565,.978),(.60,.978),(.615,.96),(.617,.92),(.61,.885),(.595,.86),(.582,.83),(.567,.79),(.555,.755),(.553,.70),(.553,.64),(.56,.57),(.575,.50),(.60,.45),(.64,.42)], 700, 0.0, softness=3, blues=[(0, "#0d0f30"), (0.06, "#141a48"), (0.16, "#22367f"), (0.28, "#3a55ab"), (0.4, "#5a76c8"), (0.75, "#c3cdec")]),
}


def hex_color(code: str) -> np.ndarray:
    return np.array([int(code[start : start + 2], 16) for start in (1, 3, 5)], np.float32) / 255


def polygon(shape: list[Point], size: tuple[int, int]) -> np.ndarray:
    mask = np.zeros(size, np.uint8)
    cv2.fillPoly(mask, [np.round(np.array(shape) * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
    return mask


def spread_colors(colors: np.ndarray, alpha: np.ndarray, sure: float = 0.9) -> np.ndarray:
    """Continues the colors of a thing beyond its border, where a smaller copy of the picture would mix in the old background."""
    solid = (alpha > sure).astype(np.float32)
    result = np.where(solid[..., None] > 0, colors, (colors * solid[..., None]).sum(axis=(0, 1)) / solid.sum())
    known = solid.copy()
    for sigma in (2, 6, 20, 60):
        weight = cv2.GaussianBlur(solid, (0, 0), sigma)
        blurred = cv2.GaussianBlur(colors * solid[..., None], (0, 0), sigma) / np.maximum(weight, 1e-4)[..., None]
        new = (known == 0) & (weight > 0.002)
        result[new], known[new] = blurred[new], 1
    return result


def cut_out(thing: Thing) -> tuple[np.ndarray, np.ndarray]:
    painting = Image.open(PIPELINE_FOLDER / "source" / f"marc-{thing.source}").convert("RGB")
    shape = np.array(thing.shape) * painting.size
    start, end = shape.min(axis=0), shape.max(axis=0)
    margin = MARGIN * (end[0] - start[0])
    box = [round(value) for value in (*(start - margin), *(end + margin))]
    crop = np.asarray(painting.crop(tuple(box)))
    # A crop can go past the edge of the painting.
    scale = thing.width / crop.shape[1]
    size = (thing.width, round(crop.shape[0] * scale))
    small = cv2.resize(crop, size, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    place = lambda points: (np.array(points) * painting.size - box[:2]) * scale  # noqa: E731
    inside = polygon(place(thing.shape), size[::-1])
    for hole in thing.holes:
        mask = cv2.dilate(polygon(place(hole), size[::-1]), np.ones((5, 5), np.uint8))
        small = cv2.inpaint(small, mask, 9, cv2.INPAINT_TELEA)
        # What was filled in has no threads and no hairs: it takes those of its neighbor.
        grain = small.astype(np.float32) - cv2.GaussianBlur(small.astype(np.float32), (0, 0), 3)
        small = np.where(mask[..., None] > 0, small + np.roll(grain, round(0.11 * thing.width), axis=1) * 1.2, small).clip(0, 255).astype(np.uint8)
    reach = round(thing.search * thing.width)
    if reach:
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1,) * 2)
        certain, possible = cv2.erode(inside, kernel), cv2.dilate(inside, kernel)
        guess = np.where(certain, cv2.GC_FGD, np.where(possible, np.where(inside, cv2.GC_PR_FGD, cv2.GC_PR_BGD), cv2.GC_BGD)).astype(np.uint8)
        cv2.grabCut(small, guess, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
        inside = np.isin(guess, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
        inside = cv2.morphologyEx(inside, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        parts, labels, statistics, _ = cv2.connectedComponentsWithStats(inside)
        if parts > 2:
            inside = (labels == 1 + np.argmax(statistics[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    core = cv2.GaussianBlur(cv2.erode(inside, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), thing.softness)
    # The border breaks a little, like paint dragged over the threads.
    alpha = np.clip((core + 0.8 * noise(*size[::-1], 4, 77) * core * (1 - core)) * 1.6 - 0.45, 0, 1)
    light = small.astype(np.float32) / 255 * thing.brightness
    gray = light.mean(axis=-1, keepdims=True)
    light = np.clip(gray + (light - gray) * thing.saturation, 0, 1)
    if thing.blues:
        light = gradient(thing.blues, light @ np.array([0.45, 0.4, 0.15])) / 255
    if thing.veil:
        light = 1 - (1 - light) * (1 - hex_color(thing.veil[0]) * thing.veil[1] * 2)
    if thing.sunk:
        rows = np.linspace(1, 0, size[1], dtype=np.float32)[:, None]
        alpha = alpha * smoothstep(MARGIN, MARGIN + thing.sunk, rows + 0.05 * noise(*size[::-1], 30, 78))
    if thing.rim:
        # The dark line that every body of this land has, melting inward.
        away = cv2.distanceTransform((alpha > 0.5).astype(np.uint8), cv2.DIST_L2, 5) / thing.width
        uneven = 1 + 0.5 * noise(*size[::-1], 40, 79)
        dark = thing.rim * np.exp(-((away / (0.022 * uneven.clip(0.4, 2))) ** 1.3))[..., None]
        light = light * (1 - dark) + RIM * dark
    return spread_colors(light, alpha), alpha


def save(name: str, rgb: np.ndarray, alpha: np.ndarray | None = None) -> None:
    as_bytes = lambda values: (np.clip(values, 0, 1) * 255).round().astype(np.uint8)  # noqa: E731
    # Written beside it first: a game that loads in the meantime never finds half a picture.
    unfinished = FOLDER / f"{name}.unfinished.webp"
    save_picture(unfinished, as_bytes(rgb), None if alpha is None else as_bytes(alpha))
    unfinished.replace(FOLDER / f"{name}.webp")


def build_form(name: str) -> None:
    form = FORMS[name]
    if name in SKIRTS:
        deep, flare = SKIRTS[name]
        (left, low), (right, down) = form.crest[0], form.crest[-1]
        under = lambda x, y, side: [(x + side * 0.55 * flare, (y - deep) / 2), (x + side * flare, -deep)]  # noqa: E731
        form = replace(form, foot=-deep, crest=[*reversed(under(left, low, -1)), *form.crest, *under(right, down, 1)])
    canvas = paint_form(form)
    print(name, "box", canvas.left, canvas.bottom, canvas.right, canvas.top)
    # Painted at full size, then reduced: graphics cards of phones stop at 2048.
    share = min(1.0, LARGEST_SIDE / max(canvas.width, canvas.height))
    size = (round(canvas.width * share), round(canvas.height * share))
    rgb, alpha = (cv2.resize(layer, size, interpolation=cv2.INTER_AREA) for layer in (canvas.rgb, canvas.alpha))
    save(name, rgb.astype(np.float32) / 255, alpha)


def ribbon(name: str, size: tuple[float, float], line: list[Point], widths: tuple[float, float], stops: list[tuple[float, str]], seed: int) -> None:
    """A tree trunk: one long curve, like the white ones of the painting, with its shade on the left."""
    canvas = Canvas(0, 0, *size, seed, 96)
    curve = smooth_curve(line)
    path = canvas.pixels(curve)
    tangent = np.gradient(path, axis=0)
    normal = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1) / np.linalg.norm(tangent, axis=1, keepdims=True)
    half = np.linspace(widths[0], widths[1], len(path))[:, None] * canvas.scale / 2
    half = half * (1 + 0.06 * np.sin(np.linspace(0, 23, len(path)))[:, None])
    inside = polygon_pixels(np.vstack([path + normal * half, (path - normal * half)[::-1]]), (canvas.height, canvas.width))
    row, column = np.mgrid[0 : canvas.height, 0 : canvas.width].astype(np.float32)
    nodes = np.arange(0, len(path), 4)
    nearest = np.zeros((canvas.height, canvas.width), np.int64)
    for start in range(0, canvas.height, 64):
        part = slice(start, start + 64)
        nearest[part] = nodes[np.argmin((column[part][..., None] - path[nodes, 0]) ** 2 + (row[part][..., None] - path[nodes, 1]) ** 2, axis=-1)]
    across = ((column - path[nearest, 0]) * normal[nearest, 0] + (row - path[nearest, 1]) * normal[nearest, 1]) / half[nearest, 0]
    across *= np.sign(normal[nearest, 0])
    shade = (across * 0.5 + 0.5 + 0.12 * noise(canvas.height, canvas.width, 60, seed)).clip(0, 1)
    picture = gradient(stops, shade)
    # The brush always goes down: an angle that jumps by half a turn would cross the trunk.
    down = tangent * np.sign(tangent[:, 1:2])
    angles = np.arctan2(down[nearest, 1], down[nearest, 0]).astype(np.float32)
    canvas.rgb[:] = picture.astype(np.uint8)
    canvas.cover(picture, angles, 1.0, 0.08, 2.5, turn=(0, 0.02), jitter=7, contrast=0.05)
    canvas.rgb = canvas.melt(angles, 0.25, 0.8).astype(np.uint8)
    canvas.cover(picture, angles, 0.9, 0.06, 0.6, turn=(0, 0.03), jitter=11, contrast=0.08, dryness=0.9)
    # Short dark marks across the bark.
    marks = smoothstep(0.45, 0.8, noise(canvas.height, canvas.width, 26, seed + 7))
    canvas.cover(picture * 0.62, angles + 1.5, 0.16, 0.035, 0.5, marks, (0, 0.25), 0.9, 0.05)
    soft = cv2.GaussianBlur(inside.astype(np.float32), (0, 0), 1.3) + 0.2 * linen(canvas.height, canvas.width) * noise(canvas.height, canvas.width, 40, seed + 3)
    save(name, canvas.finish(1.2).astype(np.float32) / 255, smoothstep(0.3, 0.7, soft))


def polygon_pixels(points: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    return polygon([tuple(point) for point in points], size)


# The picture of the sky, in painting units. Its arcs answer the hills: their common middle is below it.
SKY_SIZE = (22.0, 14.0)
SKY_MIDDLE = (11.5, -1.5)


def build_sky(name: str, seed: int) -> None:
    canvas = Canvas(0, 0, *SKY_SIZE, seed, 92)
    height, width = canvas.height, canvas.width
    x, y = canvas.grid()
    away = np.hypot((x - SKY_MIDDLE[0]) * 0.86, y - SKY_MIDDLE[1])
    around = np.arctan2(-(y - SKY_MIDDLE[1]), x - SKY_MIDDLE[0]) + np.pi / 2
    large, middle = noise(height, width, 3.2 * canvas.scale, seed + 1), noise(height, width, 1.1 * canvas.scale, seed + 2)
    if name == "sky-bare":
        # Primed canvas, and a first thin wash of morning.
        ground = np.broadcast_to(color("#cdb595"), (height, width, 3)).astype(np.float32)
        picture = gradient([(0, "#c9a892"), (0.35, "#d6bd9d"), (0.6, "#dccaa8"), (1, "#cfae9f")], (y / SKY_SIZE[1] + 0.22 * large + 0.1 * middle).clip(0, 1))
        canvas.rgb[:] = ground.astype(np.uint8)
        canvas.cover(picture, around + 0.25 * large, 2.6, 0.5, 1.3, jitter=4, contrast=0.04, dryness=0.9)
        wash = canvas.melt(around, 0.5, 2.0)
        taken = smoothstep(-0.5, 0.6, middle + 0.5 * linen(height, width))[..., None]
        canvas.rgb = (ground * (1 - taken) + wash * taken).astype(np.uint8)
        save(name, canvas.finish(1.5, 0).astype(np.float32) / 255)
        return
    bands = [(0, "#d9b98a"), (0.25, "#e0c88f"), (0.4, "#d8cfc4"), (0.5, "#c9bcd0"), (0.6, "#cf93a4"), (0.7, "#c9808f"), (0.78, "#d9a592"), (0.88, "#d8bd92"), (1, "#b9a3bd")]
    place = ((away - 3) / 12 + 0.07 * large + 0.04 * middle).clip(0, 1)
    picture = gradient(bands, place)
    canvas.rgb[:] = picture.astype(np.uint8)
    canvas.cover(picture, around, 2.8, 0.5, 2.0, jitter=6, contrast=0.04)
    canvas.rgb = canvas.melt(around, 0.6, 2.5).astype(np.uint8)
    canvas.cover(gradient(bands, (place + 0.07 * middle).clip(0, 1)), around, 2.4, 0.42, 0.7, jitter=7, contrast=0.05, dryness=0.9)
    canvas.rgb = canvas.melt(around, 0.25, 1.2).astype(np.uint8)
    ground = canvas.rgb.copy()
    canvas.cover(gradient(bands, (place - 0.09).clip(0, 1)), around, 2.2, 0.34, 0.5, smoothstep(-0.1, 0.5, large), jitter=6, contrast=0.07, dryness=1)
    taken = smoothstep(0.3, 0.8, 0.5 + 0.4 * middle + 0.25 * linen(height, width))[..., None] * 0.7
    canvas.rgb = (ground * (1 - taken) + canvas.rgb * taken).astype(np.uint8)
    save(name, canvas.finish(1.2, 0).astype(np.float32) / 255)


def build_rings(name: str, size: tuple[float, float], middle: Point, rings: list[tuple[float, float, str, float]], seed: int, squash: float = 1.0) -> None:
    """Arcs of color laid with a dry brush: the disc of the morning, and the rainbow. Each ring: from, to, color, strength."""
    canvas = Canvas(0, 0, *size, seed, 92)
    x, y = canvas.grid()
    away = np.hypot(x - middle[0], (y - middle[1]) / squash)
    around = np.arctan2(-(y - middle[1]) / squash**2, x - middle[0]) + np.pi / 2
    picture = np.zeros((canvas.height, canvas.width, 3), np.float32) + color(rings[0][2])
    alpha = np.zeros((canvas.height, canvas.width), np.float32)
    uneven = noise(canvas.height, canvas.width, 0.5 * canvas.scale, seed + 1)
    for start, end, code, strength in rings:
        soft = 0.12 * (end - start) + 0.03
        ring = smoothstep(start - soft, start + soft, away + 0.04 * uneven) * (1 - smoothstep(end - soft, end + soft, away + 0.04 * uneven)) if start else 1 - smoothstep(end - soft, end + soft, away + 0.04 * uneven)
        picture = np.where((away > start - soft)[..., None], color(code), picture)
        alpha = np.maximum(alpha, ring * strength)
    canvas.rgb[:] = cv2.GaussianBlur(picture, (0, 0), 3).astype(np.uint8)
    canvas.cover(cv2.GaussianBlur(picture, (0, 0), 5), around, 1.3, 0.14, 2.2, jitter=8, contrast=0.06)
    canvas.rgb = canvas.melt(around, 0.2, 0.8).astype(np.uint8)
    streaks = Canvas(0, 0, *size, seed + 5, 92)
    streaks.cover(np.full_like(picture, 128), around, 1.8, 0.12, 2.0, jitter=1, contrast=0.2)
    dry = (streaks.relief.astype(np.float32) - 110) / 60
    alpha = alpha * (0.82 + 0.25 * dry + 0.3 * uneven + 0.2 * linen(canvas.height, canvas.width)).clip(0, 1)
    edge = np.minimum(np.minimum(x, size[0] - x), size[1] - y)
    save(name, canvas.finish(1.2).astype(np.float32) / 255, alpha * smoothstep(0.02, 0.2, edge))


def build_clouds() -> None:
    """Two clouds lying on each other, modelled like the hills: bodies too, but of light."""
    form = Form(
        crest=[(-3.3, 0.0), (-3.0, 0.42), (-2.2, 0.62), (-1.5, 0.95), (-0.5, 1.2), (0.5, 1.0), (1.2, 0.72), (2.1, 0.78), (3.0, 0.5), (3.4, 0.12), (2.7, -0.18), (1.2, -0.2), (-0.4, -0.12), (-2.0, -0.22), (-3.0, -0.2), (-3.3, 0.0)], foot=-0.4, is_closed=True, reach=0.75,
        stops=[(0, "#a98fc0"), (0.18, "#c6a9c8"), (0.42, "#e6c9c4"), (0.75, "#f1e2cb"), (1, "#f6ecd6")], line="#8d78b4", line_width=0.03, stroke=(0.8, 0.15),
        folds=[Fold([(-1.9, 0.5), (-1.1, 0.35), (-0.2, 0.42), (0.6, 0.75)], -1, 0.35, 0.6, 0.15), Fold([(0.9, 0.7), (1.0, 0.35), (1.6, 0.12), (2.4, 0.1)], 1, 0.3, 0.45, 0.1)],
        tints=[Tint((-2.2, 0.2), (0.8, 0.4), "#8fa6dc", 0.5), Tint((1.9, 0.35), (0.8, 0.3), "#ecc27f", 0.4)], seed=21,
    )
    canvas = paint_form(form)
    # The border of a cloud is laid with a drier brush than the border of a hill.
    soft = cv2.GaussianBlur(canvas.alpha.astype(np.float32), (0, 0), 0.05 * canvas.scale)
    uneven = noise(canvas.height, canvas.width, 0.35 * canvas.scale, 24)
    save("clouds", canvas.rgb.astype(np.float32) / 255, smoothstep(0.35, 0.95, soft + 0.22 * uneven))


def with_shadow(colors: np.ndarray, alpha: np.ndarray, strength: float) -> tuple[np.ndarray, np.ndarray]:
    """The night that stays under a sleeper: a soft violet shadow along its foot."""
    height, width = alpha.shape
    foot = np.nonzero(alpha.max(axis=1) > 0.5)[0].max()
    base = alpha * smoothstep(foot - 0.3 * width, foot - 0.04 * width, np.arange(height, dtype=np.float32)[:, None])
    moved = cv2.warpAffine(base.astype(np.float32), np.float32([[1, 0, 0.012 * width], [0, 1, 0.016 * width]]), (width, height))
    shadow = np.clip(cv2.GaussianBlur(moved, (0, 0), 0.014 * width) * 1.15, 0, 1) * strength
    total = alpha + (1 - alpha) * shadow
    mixed = colors * alpha[..., None] + np.array([0.1, 0.06, 0.2]) * (total - alpha)[..., None]
    return np.where(total[..., None] > 0.02, mixed / np.maximum(total, 0.02)[..., None], np.array([0.1, 0.06, 0.2])), total


def build_thing(name: str) -> None:
    rgb, alpha = cut_out(THINGS[name])
    save(name, *(with_shadow(rgb, alpha, THINGS[name].shadow) if THINGS[name].shadow else (rgb, alpha)))


BARK = [(0, "#5d5278"), (0.22, "#a795ac"), (0.5, "#e6d9c2"), (0.78, "#eee2c8"), (1, "#c49a9c")]
PAINTED = {
    "sky-bare": lambda: build_sky("sky-bare", 31),
    "sky-rose": lambda: build_sky("sky-rose", 32),
    "trunk": lambda: ribbon("trunk", (2.4, 15), [(1.75, 0), (1.25, 2.4), (0.85, 5), (0.75, 7.6), (0.95, 10.4), (1.3, 13), (1.6, 15.2)], (0.56, 0.4), BARK, 41),
    "thin-trunk": lambda: ribbon("thin-trunk", (2.4, 15), [(0.5, 0), (1.0, 2.8), (1.35, 5.4), (1.4, 8.2), (1.15, 11.2), (0.7, 15.2)], (0.36, 0.24), BARK, 42),
    "disc": lambda: build_rings("disc", (5, 5), (2.5, 2.5), [(0, 1.15, "#ecd08a", 0.95), (1.5, 1.95, "#e0a070", 0.5)], 51),
    "rainbow": lambda: build_rings("rainbow", (15, 7.2), (7.5, -0.2), [(5.35, 5.75, "#5c74bd", 0.85), (5.75, 6.2, "#e0bd58", 0.9), (6.2, 6.8, "#c9566a", 0.9)], 52),
    "clouds": build_clouds,
}
BUILDERS = {**PAINTED, **{name: lambda name=name: build_form(name) for name in FORMS}, **{name: lambda name=name: build_thing(name) for name in THINGS}}

if __name__ == "__main__":
    for wanted in sys.argv[1:] or BUILDERS:
        BUILDERS[wanted]()
