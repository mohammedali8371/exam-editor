#!/usr/bin/env python3
"""Original Android app icon: stylized eagle inspired by the Yemeni bird.

Original geometric drawing (not a copy of any official emblem):
open gold wings, white head in profile, chest shield in red/white/black,
open book at the base (exam-editor app), dark background with a gold ring.
The same shape list drives both the SVG and the PNG renders (PIL).
"""
import math
import os

from PIL import Image, ImageDraw

OUT = os.path.dirname(os.path.abspath(__file__))
C = 1024  # design canvas

# Palette
BG = "#0E1015"
BG2 = "#1B1F2A"
GOLD = "#C9A227"
GOLD_DARK = "#6E4F08"
RED = "#CE1126"
RED_DARK = "#8E1F2F"
WHITE = "#F5F1E6"
BLACK = "#151515"
GREY = "#D9DDE3"


def feather(base, tip, width):
    """Elongated feather polygon from base to tip."""
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    length = math.hypot(dx, dy)
    px, py = -dy / length, dx / length  # perpendicular
    pts = []
    for t, w in [(0.0, 0.42), (0.18, 0.58), (0.45, 0.62), (0.75, 0.40)]:
        cx, cy = bx + dx * t, by + dy * t
        pts.append((cx + px * width * w, cy + py * width * w))
    pts.append((tx, ty))
    for t, w in [(0.75, 0.40), (0.45, 0.62), (0.18, 0.58), (0.0, 0.42)]:
        cx, cy = bx + dx * t, by + dy * t
        pts.append((cx - px * width * w, cy - py * width * w))
    return pts


def mirror(pts):
    return [(C - x, y) for x, y in pts]


def wing_shapes():
    """Left wing: raised smooth blade with rounded feather lobes,
    layered gold/gold/red by scaling the outline toward the shoulder."""
    outline = [(480, 370), (425, 290), (355, 232), (280, 200),
               (210, 190), (168, 210), (195, 262), (220, 318),
               (238, 378), (282, 432), (322, 492), (380, 552),
               (440, 592), (480, 575)]
    center = (490, 490)

    def scaled(f):
        return [(center[0] + (x - center[0]) * f,
                 center[1] + (y - center[1]) * f) for x, y in outline]

    shapes = [
        ("poly", outline, "#B8860B", GOLD_DARK, 7),
        ("poly", scaled(0.76), "#E3B341", GOLD_DARK, 6),
        ("poly", scaled(0.52), "#B91C2E", RED_DARK, 6),
    ]
    return shapes


def eagle_shapes():
    shapes = []
    left = wing_shapes()
    shapes += left
    for kind, pts, fill, outline, w in left:  # mirrored right wing
        shapes.append((kind, mirror(pts), fill, outline, w))

    # neck ruff behind head/shield
    shapes.append(("poly",
                   [(424, 318), (600, 318), (632, 388), (392, 388)],
                   "#B8860B", GOLD_DARK, 5))

    # chest shield (special-cased: flag bands clipped inside)
    shapes.append(("chest", None, None, None, None))

    # head in profile facing left (white, jagged feathered neck)
    shapes.append(("poly",
                   [(450, 238), (470, 205), (512, 188), (552, 200),
                    (578, 238), (580, 290), (560, 338), (540, 362),
                    (520, 345), (505, 368), (488, 348), (470, 366),
                    (455, 340), (442, 300)],
                   WHITE, "#9AA0A8", 5))
    # head shading
    shapes.append(("poly",
                   [(552, 200), (578, 238), (580, 290), (560, 338),
                    (540, 362), (524, 290), (528, 222)],
                   GREY, None, 0))
    # beak (orange-gold, hooked)
    shapes.append(("poly", [(455, 230), (352, 278), (448, 314)],
                   "#E86A10", "#7C3A06", 7))
    shapes.append(("poly", [(352, 278), (392, 288), (368, 336), (360, 306)],
                   "#C2510A", "#7C3A06", 5))
    shapes.append(("poly", [(448, 314), (390, 326), (452, 348)],
                   "#A84308", "#7C3A06", 5))
    # brow + eye
    shapes.append(("line", [(458, 238), (520, 248)], "#1A1A1A", None, 13))
    shapes.append(("circle", (490, 264, 13), "#141414", None, 0))
    shapes.append(("circle", (495, 259, 4), "#FFFFFF", None, 0))

    for cx, cy in [(238, 648), (786, 648)]:
        shapes.append(("poly",
                       [(cx, cy - 30), (cx + 9, cy - 9), (cx + 30, cy),
                        (cx + 9, cy + 9), (cx, cy + 30), (cx - 9, cy + 9),
                        (cx - 30, cy), (cx - 9, cy - 9)],
                       GOLD, GOLD_DARK, 3))

    # open book at the base
    shapes.append(("poly",
                   [(512, 748), (252, 700), (252, 838), (512, 884),
                    (772, 838), (772, 700)],
                   RED, RED_DARK, 6))
    shapes.append(("poly",
                   [(512, 764), (286, 722), (286, 812), (512, 850),
                    (738, 812), (738, 722)],
                   WHITE, "#C9C2B2", 4))
    shapes.append(("line", [(512, 764), (512, 850)], GOLD, None, 7))
    for pts in [[(316, 756), (478, 780)], [(316, 782), (478, 804)],
                [(546, 780), (708, 756)], [(546, 804), (708, 782)]]:
        shapes.append(("line", pts, "#8A8F98", None, 8))
    return shapes


SHIELD_OUTER = [(378, 352), (646, 352), (646, 520), (512, 742), (378, 520)]
SHIELD_INNER = [(398, 372), (626, 372), (626, 512), (512, 712), (398, 512)]
BANDS = [(RED, 372, 468), (WHITE, 468, 558), (BLACK, 558, 712)]


# ---------------------------------------------------------------- PIL render
def draw_chest_pil(img, tf):
    d = ImageDraw.Draw(img)
    d.polygon([tf(p) for p in SHIELD_OUTER], fill=GOLD)
    mask = Image.new("L", img.size, 0)
    md = ImageDraw.Draw(mask)
    md.polygon([tf(p) for p in SHIELD_INNER], fill=255)
    bands = Image.new("RGB", img.size, BLACK)
    bd = ImageDraw.Draw(bands)
    x0, _ = tf((378, 0))
    x1, _ = tf((646, 0))
    for col, y0, y1 in BANDS:
        _, ty0 = tf((0, y0))
        _, ty1 = tf((0, y1))
        bd.rectangle([x0, ty0, x1, ty1], fill=col)
    img.paste(bands, (0, 0), mask)
    d = ImageDraw.Draw(img)
    d.line([tf(p) for p in SHIELD_INNER + [SHIELD_INNER[0]]],
           fill=GOLD_DARK, width=max(2, int(5 * tf.scale)), joint="curve")


def render(size, mode):
    """mode: 'square' | 'round' | 'foreground' (transparent, safe-zone scaled)"""
    SS = 2048
    k = SS / C
    if mode == "foreground":
        img = Image.new("RGBA", (SS, SS), (0, 0, 0, 0))
        s = 0.70  # keep wingtips inside the adaptive-icon safe zone

        def tf(p):
            return ((C / 2 + (p[0] - C / 2) * s) * k,
                    (C / 2 + (p[1] - C / 2) * s) * k)
        tf.scale = k * s
    else:
        img = Image.new("RGBA", (SS, SS), BG)
        # soft radial glow behind the eagle
        glow = Image.new("RGBA", (SS, SS), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        for r, alpha in [(470, 13), (380, 13), (290, 13)]:
            gd.ellipse([(512 - r) * k, (512 - r) * k,
                        (512 + r) * k, (512 + r) * k],
                       fill=(201, 162, 39, alpha))
        img.alpha_composite(glow)

        def tf(p):
            return (p[0] * k, p[1] * k)
        tf.scale = k

    d = ImageDraw.Draw(img)
    if mode != "foreground":
        d.ellipse([(512 - 458) * k, (512 - 458) * k,
                   (512 + 458) * k, (512 + 458) * k],
                  outline=GOLD, width=int(12 * k))
        d.ellipse([(512 - 434) * k, (512 - 434) * k,
                   (512 + 434) * k, (512 + 434) * k],
                  outline=RED_DARK, width=int(5 * k))

    for kind, pts, fill, outline, w in eagle_shapes():
        if kind == "chest":
            draw_chest_pil(img, tf)
            d = ImageDraw.Draw(img)
        elif kind == "poly":
            d.polygon([tf(p) for p in pts], fill=fill)
            if outline:
                d.line([tf(p) for p in pts + [pts[0]]], fill=outline,
                       width=max(2, int(w * tf.scale)), joint="curve")
        elif kind == "circle":
            cx, cy, r = pts
            x, y = tf((cx, cy))
            rr = r * tf.scale
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=fill)
        elif kind == "line":
            d.line([tf(p) for p in pts], fill=fill,
                   width=max(2, int(w * tf.scale)), joint="curve")

    img = img.resize((size, size), Image.LANCZOS)
    if mode == "round":
        mask = Image.new("L", (size * 4, size * 4), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, size * 4, size * 4], fill=255)
        mask = mask.resize((size, size), Image.LANCZOS)
        img.putalpha(mask)
    return img


# ---------------------------------------------------------------- SVG output
def svg():
    def pts_str(pts):
        return " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {C} {C}" '
        f'width="{C}" height="{C}">',
        "<defs>",
        '<radialGradient id="bg" cx="50%" cy="46%" r="72%">',
        f'<stop offset="0%" stop-color="{BG2}"/>',
        f'<stop offset="100%" stop-color="{BG}"/>',
        "</radialGradient>",
        f'<clipPath id="chest"><polygon points="{pts_str(SHIELD_INNER)}"/></clipPath>',
        "</defs>",
        f'<rect width="{C}" height="{C}" fill="url(#bg)"/>',
        f'<circle cx="512" cy="512" r="458" fill="none" stroke="{GOLD}" stroke-width="12"/>',
        f'<circle cx="512" cy="512" r="434" fill="none" stroke="{RED_DARK}" stroke-width="5"/>',
    ]
    for kind, pts, fill, outline, w in eagle_shapes():
        if kind == "chest":
            parts.append(f'<polygon points="{pts_str(SHIELD_OUTER)}" fill="{GOLD}"/>')
            parts.append('<g clip-path="url(#chest)">')
            for col, y0, y1 in BANDS:
                parts.append(f'<rect x="378" y="{y0}" width="268" '
                             f'height="{y1 - y0}" fill="{col}"/>')
            parts.append("</g>")
            parts.append(f'<polygon points="{pts_str(SHIELD_INNER)}" fill="none" '
                         f'stroke="{GOLD_DARK}" stroke-width="5" stroke-linejoin="round"/>')
        elif kind == "poly":
            stroke = (f' stroke="{outline}" stroke-width="{w}" '
                      f'stroke-linejoin="round"') if outline else ""
            parts.append(f'<polygon points="{pts_str(pts)}" fill="{fill}"{stroke}/>')
        elif kind == "circle":
            cx, cy, r = pts
            parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"/>')
        elif kind == "line":
            parts.append(f'<polyline points="{pts_str(pts)}" fill="none" '
                         f'stroke="{fill}" stroke-width="{w}" stroke-linecap="round"/>')
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def main():
    with open(os.path.join(OUT, "icon.svg"), "w", encoding="utf-8") as f:
        f.write(svg())

    render(1024, "square").save(os.path.join(OUT, "preview.png"))
    render(432, "foreground").save(
        os.path.join(OUT, "ic_launcher_foreground.png"))

    densities = [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96),
                 ("xxhdpi", 144), ("xxxhdpi", 192)]
    for name, size in densities:
        folder = os.path.join(OUT, f"mipmap-{name}")
        os.makedirs(folder, exist_ok=True)
        render(size, "square").save(os.path.join(folder, "ic_launcher.png"))
        render(size, "round").save(
            os.path.join(folder, "ic_launcher_round.png"))
    print("done")


if __name__ == "__main__":
    main()
