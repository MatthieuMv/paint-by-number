"""The machine that holds the painting, drawn with our own pen after the spirit of the Codex Madrid: posts, beam, flume, two wheels."""

import numpy as np

from scenes.leonardo_pen import Pen, circle

TEETH = 30
SPOKES = 6
PADDLES = 14


def wheel_ring(pen: Pen, center: tuple[float, float], outer: float, inner: float) -> None:
    pen.body(circle(center, outer))
    hole = circle(center, inner)
    pen.erase(hole)


def ring_shade(pen: Pen, center: tuple[float, float], outer: float, inner: float, start: float, end: float, count: int, strength: float = 0.6) -> None:
    """Short strokes across a ring, close together on the side away from the light."""
    for angle in np.linspace(start, end, count):
        angle += pen.random.normal(0, 0.01)
        lean = angle + 0.10
        near, far = inner + (outer - inner) * pen.random.uniform(0.02, 0.15), inner + (outer - inner) * pen.random.uniform(0.8, 0.98)
        pen.line([(center[0] + np.cos(angle) * near, center[1] + np.sin(angle) * near), (center[0] + np.cos(lean) * far, center[1] + np.sin(lean) * far)], 1.5, strength, 0.3)


def spokes(pen: Pen, center: tuple[float, float], hub: float, rim: float, width: float, count: int) -> None:
    for index in range(count):
        angle = np.pi * 2 * index / count + 0.2
        along, across = np.array([np.cos(angle), np.sin(angle)]), np.array([-np.sin(angle), np.cos(angle)])
        middle = np.array(center)
        shape = [middle + along * hub * 0.7 + across * width / 2, middle + along * rim + across * width / 2, middle + along * rim - across * width / 2, middle + along * hub * 0.7 - across * width / 2]
        pen.body(shape)
        pen.outline([shape[0], shape[1]], 2.0, 0.85, False)
        pen.outline([shape[3], shape[2]], 2.0, 0.85, False)
        # The shaded side of the wood.
        half = [middle + along * hub + across * width * 0.02, middle + along * rim + across * width * 0.02, middle + along * rim + across * width / 2, middle + along * hub + across * width / 2]
        pen.shade(half, 6, 1.3, 0.55, along + across * 0.8)
        for offset in (-0.22, 0.1):
            pen.line([middle + along * (hub * 1.2) + across * width * offset, middle + along * rim * 0.9 + across * width * (offset + 0.05)], 0.9, 0.35)


def hub(pen: Pen, center: tuple[float, float], radius: float) -> None:
    pen.erase(circle(center, radius))
    pen.body(circle(center, radius))
    pen.arc(center, radius, 0, 6.5, 2.4)
    pen.arc(center, radius * 0.72, 0.3, 6.0, 1.3, 0.6)
    pen.shade(circle(center, radius * 0.97, 40, -0.6, 2.5), 4.5, 1.3, 0.7)
    iron = radius * 0.34
    square = [(center[0] + np.cos(angle) * iron, center[1] + np.sin(angle) * iron) for angle in (0.5, 2.07, 3.64, 5.21)]
    pen.erase(square)
    pen.body(square)
    pen.outline(square, 2.2)
    pen.shade(square, 3.2, 1.4, 0.95)


def toothed_wheel(size: int, seed: int) -> Pen:
    pen = Pen(size, size, seed)
    center = (size / 2, size / 2)
    outer, inner = size * 0.415, size * 0.315
    for index in range(TEETH):
        angle = 2 * np.pi * index / TEETH
        half = np.pi / TEETH * 0.50
        tip = size * 0.472
        tooth = [(center[0] + np.cos(angle + turn) * reach, center[1] + np.sin(angle + turn) * reach) for turn, reach in ((-half, outer * 0.97), (-half * 0.66, tip), (half * 0.66, tip), (half, outer * 0.97))]
        pen.body(tooth)
        pen.outline(tooth, 2.1, 0.9, False)
        pen.shade([tooth[2], tooth[3], ((tooth[0][0] + tooth[3][0]) / 2, (tooth[0][1] + tooth[3][1]) / 2), ((tooth[1][0] + tooth[2][0]) / 2, (tooth[1][1] + tooth[2][1]) / 2)], 3.2, 1.2, 0.8)
    body = Pen(size, size, seed + 1)
    wheel_ring(body, center, outer, inner)
    pen.erase(circle(center, outer * 0.985))
    np.maximum(pen._body, body._body, out=pen._body)
    spokes(pen, center, size * 0.07, inner * 1.02, size * 0.052, SPOKES)
    for radius, width in ((outer, 2.4), (outer * 0.965, 1.0), (inner, 2.2), (inner * 1.06, 1.0)):
        pen.arc(center, radius, 0.1, 6.45, width)
    ring_shade(pen, center, outer * 0.95, inner * 1.04, -0.5, 2.3, 90)
    ring_shade(pen, center, outer * 0.95, inner * 1.2, 2.5, 5.6, 46, 0.35)
    for index in range(6):
        # Joints of the rim, each with two pegs.
        angle = 2 * np.pi * index / 6 + 0.72
        pen.line([(center[0] + np.cos(angle) * inner, center[1] + np.sin(angle) * inner), (center[0] + np.cos(angle + 0.07) * outer, center[1] + np.sin(angle + 0.07) * outer)], 1.9, 0.9)
        for turn in (-0.09, 0.16):
            peg = (center[0] + np.cos(angle + turn) * (inner + outer) / 2, center[1] + np.sin(angle + turn) * (inner + outer) / 2)
            pen.arc(peg, size * 0.007, 0, 6.3, 1.5)
    hub(pen, center, size * 0.078)
    return pen


def paddle_wheel(size: int, seed: int) -> Pen:
    pen = Pen(size, size, seed)
    center = (size / 2, size / 2)
    outer, inner = size * 0.39, size * 0.325
    spokes(pen, center, size * 0.07, inner * 1.05, size * 0.046, 8)
    ring = Pen(size, size, seed + 1)
    wheel_ring(ring, center, outer, inner)
    np.maximum(pen._body, ring._body, out=pen._body)
    for index in range(PADDLES):
        angle = 2 * np.pi * index / PADDLES
        along, across = np.array([np.cos(angle), np.sin(angle)]), np.array([-np.sin(angle), np.cos(angle)])
        middle = np.array(center)
        # A board, seen a little from the side.
        near, far, thick, deep = inner * 0.99, size * 0.485, size * 0.013, size * 0.040
        face = [middle + along * near, middle + along * far, middle + along * far + across * deep, middle + along * near + across * deep * 0.9]
        edge = [middle + along * near - across * thick, middle + along * far - across * thick, middle + along * far, middle + along * near]
        for shape in (face, edge):
            pen.erase(shape)
            pen.body(shape)
        pen.outline(face, 2.1, 0.9)
        pen.outline([edge[0], edge[1], edge[2]], 2.1, 0.9, False)
        pen.shade(face, 4.6, 1.25, 0.62, along * 0.5 + across)
    for radius, width in ((outer, 2.2), (inner, 2.1), ((outer + inner) / 2, 0.9)):
        for index in range(PADDLES):
            start = 2 * np.pi * index / PADDLES + 0.125
            pen.arc(center, radius, start, start + 2 * np.pi / PADDLES - 0.16, width)
    ring_shade(pen, center, outer * 0.99, inner * 1.02, -0.4, 2.3, 70, 0.5)
    hub(pen, center, size * 0.072)
    return pen


def grain(pen: Pen, left: float, top: float, right: float, bottom: float, count: int, is_upright: bool = False) -> None:
    """Long fibers of sawn poplar, and a few knots."""
    for _ in range(count):
        if is_upright:
            x, start = pen.random.uniform(left, right), pen.random.uniform(top, bottom)
            pen.line([(x, start), (x + pen.random.normal(0, 1.5), min(start + pen.random.uniform(40, 260), bottom))], 0.9, pen.random.uniform(0.25, 0.5))
        else:
            y, start = pen.random.uniform(top, bottom), pen.random.uniform(left, right)
            pen.line([(start, y), (min(start + pen.random.uniform(60, 420), right), y + pen.random.normal(0, 1.5))], 0.9, pen.random.uniform(0.25, 0.5))


def beam(width: int, height: int, seed: int) -> Pen:
    """The sill under the panel: one long timber with two iron straps, seen slightly from above."""
    pen = Pen(width, height, seed)
    left, right, top, ledge, bottom = width * 0.02, width * 0.98, height * 0.16, height * 0.40, height * 0.86
    pen.body([(left, top), (right, top), (right, bottom), (left, bottom)])
    pen.outline([(left, top), (right, top), (right, bottom), (left, bottom)], 2.6, 0.95)
    pen.line([(left, ledge), (width * 0.4, ledge + 1), (right, ledge)], 2.0, 0.85)
    grain(pen, left + 8, top + 5, right - 8, ledge - 4, 26)
    grain(pen, left + 8, ledge + 6, right - 8, bottom - 5, 60)
    pen.shade([(left, height * 0.60), (right, height * 0.60), (right, bottom), (left, bottom)], 7, 1.4, 0.62)
    pen.shade([(width * 0.55, ledge), (right, ledge), (right, bottom), (width * 0.55, bottom)], 11, 1.2, 0.35)
    for share in (0.14, 0.86):
        x, half = width * share, width * 0.011
        strap = [(x - half, top - 4), (x + half, top - 4), (x + half, bottom + 5), (x - half, bottom + 5)]
        pen.erase(strap)
        pen.body(strap)
        pen.outline(strap, 2.4)
        pen.shade(strap, 4.2, 1.4, 0.8)
        for y in (height * 0.28, height * 0.52, height * 0.74):
            pen.erase(circle((x, y), half * 0.42))
            pen.body(circle((x, y), half * 0.42))
            pen.arc((x, y), half * 0.42, 0, 6.3, 2.0)
    return pen


def post(width: int, height: int, seed: int) -> Pen:
    """An upright with notches, so that the sill can be lifted and held by a peg."""
    pen = Pen(width, height, seed)
    left, right = width * 0.26, width * 0.74
    ridge = width * 0.56
    shape = [(left, height * 0.02), (right, height * 0.02), (right, height * 0.99), (left, height * 0.99)]
    pen.body(shape)
    notches = np.arange(0.06, 0.96, 0.052) * height
    size = width * 0.15
    for y in notches:
        cut = [(left - 2, y - size * 0.15), (left + size, y + size * 0.1), (left - 2, y + size * 0.95)]
        pen.erase(cut)
    edge = [(left, height * 0.02)]
    for y in notches:
        edge += [(left, y - size * 0.15), (left + size, y + size * 0.1), (left, y + size * 0.95)]
    edge.append((left, height * 0.99))
    for start, end in zip(edge, edge[1:]):
        pen.line([start, end], 2.4, 0.95)
    pen.line([(right, height * 0.02), (right + 1, height * 0.5), (right, height * 0.99)], 2.6, 0.95)
    pen.line([(ridge, height * 0.02), (ridge + 1, height * 0.5), (ridge, height * 0.99)], 1.7, 0.8)
    pen.outline([shape[0], shape[1]], 2.4, 0.95, False)
    grain(pen, left + size, height * 0.03, ridge - 4, height * 0.98, 34, True)
    pen.shade([(ridge, height * 0.02), (right, height * 0.02), (right, height * 0.99), (ridge, height * 0.99)], 6.5, 1.4, 0.7)
    return pen


def flume(width: int, height: int, seed: int) -> Pen:
    """The open wooden channel that leads the water to the top of the wheel, on two trestles. The water runs behind its front board."""
    pen = Pen(width, height, seed)
    left, right, top, bottom = width * 0.01, width * 0.985, height * 0.10, height * 0.30
    for share in (0.22, 0.68):
        x = width * share
        for lean in (-1, 1):
            leg = [(x + lean * width * 0.004, bottom - 4), (x + lean * width * 0.004 + width * 0.013, bottom - 4), (x + lean * width * 0.038 + width * 0.013, height * 0.97), (x + lean * width * 0.038, height * 0.97)]
            pen.body(leg)
            pen.outline(leg, 2.2, 0.9)
            pen.shade(leg, 5.5, 1.2, 0.6)
        y = height * 0.66
        pen.line([(x - width * 0.028, y), (x + width * 0.042, y - 3)], 3.2, 0.9)
        pen.line([(x - width * 0.028, y + 9), (x + width * 0.042, y + 6)], 2.0, 0.8)
    board = [(left, top), (right, top), (right, bottom), (left, bottom)]
    pen.erase(board)
    pen.body(board)
    pen.outline(board, 2.5, 0.95)
    grain(pen, left + 5, top + 4, right - 5, bottom - 4, 46)
    pen.shade([(left, height * 0.21), (right, height * 0.21), (right, bottom), (left, bottom)], 7, 1.3, 0.6)
    for share in (0.12, 0.335, 0.56, 0.80, 0.955):
        x = width * share
        batten = [(x, top - 8), (x + width * 0.013, top - 8), (x + width * 0.013, bottom + 7), (x, bottom + 7)]
        pen.erase(batten)
        pen.body(batten)
        pen.outline(batten, 2.1, 0.95)
        pen.shade(batten, 5, 1.2, 0.65)
    return pen


def gate(width: int, height: int, seed: int) -> Pen:
    """The frame of a sluice: two uprights, a lintel with a windlass. The board is another picture, because it goes up."""
    pen = Pen(width, height, seed)
    sides = [(0.12, 0.22), (0.78, 0.88)]
    for start, end in sides:
        shape = [(width * start, height * 0.10), (width * end, height * 0.10), (width * end, height * 0.97), (width * start, height * 0.97)]
        pen.body(shape)
        pen.outline(shape, 2.5)
        pen.shade([(width * (start + end) / 2, height * 0.10), shape[1], shape[2], (width * (start + end) / 2, height * 0.97)], 5.5, 1.3, 0.65)
        grain(pen, width * start + 4, height * 0.12, width * end - 4, height * 0.95, 8, True)
    lintel = [(width * 0.05, height * 0.06), (width * 0.95, height * 0.06), (width * 0.95, height * 0.16), (width * 0.05, height * 0.16)]
    pen.erase(lintel)
    pen.body(lintel)
    pen.outline(lintel, 2.5)
    pen.shade([(width * 0.05, height * 0.11), (width * 0.95, height * 0.11), lintel[2], lintel[3]], 6, 1.3, 0.65)
    roller = [(width * 0.20, height * 0.205), (width * 0.80, height * 0.205), (width * 0.80, height * 0.265), (width * 0.20, height * 0.265)]
    pen.body(roller)
    pen.outline(roller, 2.2)
    for x in np.arange(0.28, 0.74, 0.022):
        # Turns of rope.
        pen.line([(width * x, height * 0.203), (width * (x + 0.012), height * 0.267)], 1.6, 0.7)
    for lean in (-0.12, 0.12):
        pen.line([(width * 0.91, height * (0.235 - lean)), (width * (0.91 + lean * 0.3), height * (0.235 + lean))], 3.6, 0.95)
    return pen


def gate_board(width: int, height: int, seed: int) -> Pen:
    pen = Pen(width, height, seed)
    for rope in (0.32, 0.68):
        pen.line([(width * rope, height * 0.01), (width * rope, height * 0.34)], 2.2, 0.85)
    shape = [(width * 0.04, height * 0.33), (width * 0.96, height * 0.33), (width * 0.96, height * 0.98), (width * 0.04, height * 0.98)]
    pen.body(shape)
    pen.outline(shape, 2.5)
    for share in (0.22, 0.41, 0.6, 0.79):
        pen.line([(width * share, height * 0.33), (width * share + 1, height * 0.98)], 1.7, 0.8)
    grain(pen, width * 0.06, height * 0.36, width * 0.94, height * 0.95, 26, True)
    pen.shade([(width * 0.04, height * 0.33), (width * 0.96, height * 0.33), (width * 0.96, height * 0.50), (width * 0.04, height * 0.50)], 6, 1.3, 0.55)
    for y in (0.43, 0.86):
        bar = [(width * 0.05, height * y), (width * 0.95, height * y), (width * 0.95, height * (y + 0.055)), (width * 0.05, height * (y + 0.055))]
        pen.erase(bar)
        pen.body(bar)
        pen.outline(bar, 2.0)
        pen.shade(bar, 4.6, 1.2, 0.7)
    return pen


def bridge(width: int, height: int, seed: int) -> Pen:
    """The old bridge behind her shoulder: low arches, stone by stone."""
    pen = Pen(width, height, seed)
    count = 5
    deck = lambda x: height * (0.30 - 0.11 * np.sin(np.pi * np.clip(x / width, 0, 1)))
    columns = np.linspace(width * 0.01, width * 0.99, 60)
    top = [(x, deck(x)) for x in columns]
    foot = height * 0.94
    pen.body([*top, (width * 0.99, foot), (width * 0.01, foot)])
    span = width * 0.94 / count
    arches = []
    for index in range(count):
        middle, half = width * 0.03 + span * (index + 0.5), span * (0.36 + 0.03 * np.sin(np.pi * (index + 0.5) / count))
        crown = deck(middle) + height * 0.15
        angles = np.linspace(np.pi, 2 * np.pi, 24)
        spring = height * 0.72
        arch = [(middle + np.cos(angle) * half, spring + np.sin(angle) * (spring - crown)) for angle in angles]
        arches.append((arch, middle, half))
        hole = [(middle - half, foot + 4), *arch, (middle + half, foot + 4)]
        # The vault, in shade, seen inside the arch.
        pen.erase(hole)
        inner = [(x + half * 0.32, y + height * 0.02) for x, y in arch]
        vault = [(middle - half, foot), *arch, *[(x, y) for x, y in reversed(inner) if x < middle + half], (middle - half * 0.68, foot)]
        pen.body(vault)
        pen.shade(vault, 4.2, 1.4, 0.85, np.array([0.35, 1.0]))
        pen.line(arch, 2.3)
        for angle in np.linspace(np.pi * 1.04, np.pi * 1.96, 11):
            # Wedge stones.
            start = (middle + np.cos(angle) * half * 1.02, spring + np.sin(angle) * (spring - crown) * 1.02)
            end = (middle + np.cos(angle) * half * 1.17, spring + np.sin(angle) * (spring - crown) * 1.2)
            pen.line([start, end], 1.3, 0.65)
        pen.line([(middle - half, spring), (middle - half, foot)], 2.2)
        pen.line([(middle + half, spring), (middle + half, foot)], 2.2)
    pen.line(top, 2.4)
    pen.line([(x, y + height * 0.055) for x, y in top], 1.6, 0.8)
    for row in np.arange(0.12, 0.62, 0.075):
        for x in np.arange(width * 0.02, width * 0.97, width * 0.032):
            y = deck(x) + height * row
            inside = any(abs(x - middle) < half * 1.25 and y > deck(middle) + height * 0.12 for _, middle, half in arches)
            if not inside and pen.random.uniform() < 0.6:
                pen.line([(x, y), (x + width * pen.random.uniform(0.012, 0.028), y + pen.random.normal(0, 1))], 1.1, 0.5)
    for _, middle, half in arches:
        pier = [(middle + half, height * 0.45), (middle + half + span * 0.2, height * 0.45), (middle + half + span * 0.2, foot), (middle + half, foot)]
        pen.shade(pier, 5, 1.2, 0.5)
    return pen


def cage(width: int, height: int, seed: int) -> Pen:
    """A cage of wicker with a round top, as sold at the market. Its door, on the right, is another picture."""
    pen = Pen(width, height, seed)
    center, half = width * 0.5, width * 0.36
    spring, foot = height * 0.42, height * 0.90
    dome = lambda share: np.sqrt(max(1 - share * share, 0))
    outline = [(center - half, foot), *[(center + half * np.cos(angle), spring - (spring - height * 0.14) * np.sin(angle)) for angle in np.linspace(np.pi, 0, 30)], (center + half, foot)]
    pen.body(outline)
    pen.arc((center, height * 0.085), height * 0.04, 0, 6.3, 2.6)
    pen.line([(center, height * 0.12), (center, height * 0.15)], 3.2)
    for share in np.linspace(-0.94, 0.94, 15):
        # Bars behind are thinner than bars in front.
        x = center + half * np.sin(share * np.pi / 2)
        top = spring - (spring - height * 0.14) * dome(np.sin(share * np.pi / 2))
        pen.line([(center + (x - center) * 0.15, height * 0.145), (center + (x - center) * 0.8, (top + spring) / 2 - height * 0.02), (x, spring), (x, foot)], 2.0 if abs(share) < 0.7 else 1.5, 0.85)
    pen.line(outline, 2.8)
    for y in (0.42, 0.55, 0.71):
        pen.line([(center - half, height * y), (center, height * (y + 0.018)), (center + half, height * y)], 2.6, 0.9)
        pen.line([(center - half, height * (y + 0.014)), (center, height * (y + 0.032)), (center + half, height * (y + 0.014))], 1.4, 0.7)
    base = [(center - half * 1.1, foot - height * 0.02), (center + half * 1.1, foot - height * 0.02), (center + half * 1.06, foot + height * 0.05), (center - half * 1.06, foot + height * 0.05)]
    pen.erase(base)
    pen.body(base)
    pen.outline(base, 2.4)
    pen.shade(base, 5, 1.4, 0.75)
    pen.line([(center - half * 0.8, height * 0.76), (center + half * 0.8, height * 0.75)], 3.2, 0.9)
    return pen


BIRD_FRAMES = 5


def rounded(points: list[tuple[float, float]], times: int = 2) -> list[tuple[float, float]]:
    """Cuts the corners of a closed shape, twice."""
    for _ in range(times):
        points = [
            (here[0] * keep + there[0] * (1 - keep), here[1] * keep + there[1] * (1 - keep))
            for here, there in zip(points, [*points[1:], points[0]])
            for keep in (0.8, 0.2)
        ]
    return points


def birds(size: int, seed: int) -> Pen:
    """A finch: perched, then four moments of one beat of its wings. Side by side, each in a square."""
    pen = Pen(size * BIRD_FRAMES, size, seed)
    at = lambda frame, points: [((frame + x) * size, y * size) for x, y in (rounded(points) if len(points) > 2 else points)]
    # Perched, seen from the side, looking left.
    body = at(0, [(.30, .30), (.36, .24), (.44, .23), (.51, .28), (.60, .40), (.67, .54), (.72, .64), (.84, .80), (.80, .82), (.66, .72), (.56, .74), (.45, .70), (.38, .60), (.35, .48), (.34, .38), (.24, .345)])
    pen.body(body)
    pen.line([*body, body[0]], 2.4, 0.95)
    wing = at(0, [(.47, .42), (.58, .46), (.68, .60), (.76, .72), (.62, .66), (.51, .58)])
    pen.line([*wing, wing[0]], 1.9, 0.9)
    pen.shade(wing, 4.2, 1.4, 0.75, np.array([1.0, 1.1]))
    pen.shade(at(0, [(.40, .58), (.55, .66), (.56, .74), (.45, .70)]), 4.5, 1.2, 0.6)
    pen.arc(((.40) * size, .295 * size), size * 0.013, 0, 6.3, 3.0, 1.0)
    for x in (.48, .54):
        pen.line(at(0, [(x, .73), (x - .01, .86)]), 1.8, 0.9)
    # In flight to the left: up, level, down, level. Seen a little from behind.
    wings = [
        ([(.46, .50), (.44, .34), (.52, .14), (.64, .05), (.66, .20), (.63, .38), (.58, .50)], [(.42, .49), (.36, .34), (.34, .18), (.40, .10), (.46, .26), (.47, .47)]),
        ([(.45, .51), (.50, .40), (.66, .27), (.86, .25), (.80, .36), (.68, .47), (.57, .54)], [(.42, .49), (.36, .40), (.22, .31), (.12, .32), (.24, .42), (.40, .53)]),
        ([(.45, .53), (.54, .58), (.64, .72), (.66, .90), (.57, .82), (.49, .70), (.44, .60)], [(.42, .52), (.36, .60), (.30, .74), (.31, .86), (.38, .76), (.44, .60)]),
        ([(.45, .52), (.54, .47), (.70, .47), (.86, .53), (.74, .57), (.62, .57), (.54, .56)], [(.42, .50), (.34, .48), (.22, .50), (.13, .55), (.26, .56), (.40, .55)]),
    ]
    for frame, (near, far) in enumerate(wings, 1):
        for outline, strength in ((far, 0.6), (None, 0.9), (near, 0.9)):
            if outline is None:
                outline = [(.26, .475), (.31, .445), (.37, .445), (.48, .475), (.60, .52), (.78, .56), (.79, .60), (.60, .585), (.46, .575), (.36, .545), (.31, .50)]
            shape = at(frame, outline)
            pen.erase(shape)
            pen.body(shape)
            pen.line([*shape, shape[0]], 2.2, 0.95)
            pen.shade(shape, 4.6, 1.3, strength, np.array([1.0, 1.0]))
    return pen
