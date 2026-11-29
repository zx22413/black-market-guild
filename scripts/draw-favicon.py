"""Draws the game's web icon: a flat, text-free mark (reads the same in Chinese and English), full colour, bold enough for a 16 px tab.
Writes public/favicon.png (64px), public/favicon-32.png (32px) and public/apple-touch-icon.png (180px, full square).
Usage:
  python3 -I scripts/draw-favicon.py public [icon]     # icon: tide-layers | moonrise | moon-ship | moon-layers
  python3 -I scripts/draw-favicon.py --sheet out.png [icon ...]   # design sheet: every icon at 180/64/32/16 px on dark and light
Needs Pillow only; no fonts."""
import math
import sys
from PIL import Image, ImageDraw

N = 800  # master canvas, drawn once and downsampled
RED, RED_HI = (181, 48, 42), (214, 66, 52)
GOLD, GOLD_HI, GOLD_LO = (224, 166, 60), (251, 231, 168), (168, 113, 31)
TEAL_HI, TEAL, TEAL_LO = (30, 68, 80), (15, 46, 54), (10, 28, 34)
CREAM = (241, 234, 216)


def grad(top, bottom):
    """Vertical gradient, N x N."""
    g = Image.linear_gradient('L').resize((N, N))
    return Image.composite(Image.new('RGB', (N, N), bottom), Image.new('RGB', (N, N), top), g)


def tile(bg):
    """A rounded-square tile with the given RGB background; returns (image, clip mask)."""
    clip = Image.new('L', (N, N), 0)
    ImageDraw.Draw(clip).rounded_rectangle((16, 16, N - 16, N - 16), radius=170, fill=255)
    img = bg.convert('RGBA')
    img.putalpha(clip)
    return img, clip


def finish(img, clip):
    out = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    out.paste(img, (0, 0), clip)
    return out


def stroke(d, pts, w, fill):
    d.line(pts, fill=fill, width=int(w), joint='curve')
    r = w / 2
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def arc_pts(cx, cy, r, a0, a1, steps=80):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / steps)),
             cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / steps))) for i in range(steps + 1)]


def paint(base, mask, fill_img):
    base.paste(fill_img, (0, 0), mask)


def flat_tile(color):
    clip = Image.new('L', (N, N), 0)
    ImageDraw.Draw(clip).rounded_rectangle((16, 16, N - 16, N - 16), radius=170, fill=255)
    img = Image.new('RGBA', (N, N), color + (255,))
    return img, clip


def bez(p0, p1, p2, steps=40):
    """Quadratic bezier points."""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / steps for i in range(steps + 1))]


def wave_pts(y, amp, cycles, x0=0, x1=N, step=8):
    return [(x, y + amp * math.sin((x - x0) / (x1 - x0) * 2 * math.pi * cycles)) for x in range(x0, x1 + 1, step)]


INK = (7, 18, 24)


def rrect(d, box, r, fill):
    d.rounded_rectangle(box, radius=r, fill=fill)


def pip(d, x, y, r, fill):
    d.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def icon_tricorn_die():
    """A die wearing a pirate's tricorn hat, with a gold hat band."""
    img, clip = flat_tile(RED)
    d = ImageDraw.Draw(img)
    rrect(d, (225, 300, 575, 650), 60, CREAM)
    for x, y in ((300, 375), (500, 375), (400, 475), (300, 575), (500, 575)):
        pip(d, x, y, 36, INK)
    hat = [(95, 345)] + bez((95, 345), (180, 250), (290, 215)) + bez((290, 215), (400, 120), (510, 215)) \
        + bez((510, 215), (620, 250), (705, 345)) + bez((705, 345), (560, 395), (400, 380)) + bez((400, 380), (240, 395), (95, 345))
    d.polygon(hat, fill=INK)
    stroke(d, bez((190, 330), (400, 372), (610, 330)), 20, GOLD)
    return finish(img, clip)


def icon_die_crossbones():
    """A red die in front of crossed bones, on deep teal."""
    img, clip = flat_tile(TEAL_LO)
    d = ImageDraw.Draw(img)
    for (x0, y0), (x1, y1) in (((150, 150), (650, 650)), ((650, 150), (150, 650))):
        stroke(d, [(x0, y0), (x1, y1)], 56, CREAM)
        for (ex, ey), sx in (((x0, y0), 1), ((x1, y1), -1)):
            dx, dy = (-1 if x1 < x0 else 1) * 0, 0
            for off in (-34, 34):
                ox, oy = (off * 0.7, -off * 0.7) if (x1 - x0) * (y1 - y0) > 0 else (off * 0.7, off * 0.7)
                pip(d, ex + ox, ey + oy, 44, CREAM)
    rrect(d, (235, 235, 565, 565), 56, RED)
    for x, y in ((310, 310), (490, 310), (400, 400), (310, 490), (490, 490)):
        pip(d, x, y, 32, CREAM)
    return finish(img, clip)


def icon_skull_die():
    """A skull whose cranium is a die: pip eyes, nose and teeth."""
    img, clip = flat_tile(RED)
    d = ImageDraw.Draw(img)
    rrect(d, (170, 130, 630, 560), 120, CREAM)
    rrect(d, (270, 520, 530, 690), 40, CREAM)
    pip(d, 300, 340, 78, INK)
    pip(d, 500, 340, 78, INK)
    d.polygon([(400, 430), (362, 500), (438, 500)], fill=INK)
    for x in (340, 400, 460):
        d.rectangle((x - 9, 585, x + 9, 690), fill=INK)
    return finish(img, clip)


def icon_eyepatch_die():
    """A die with an eyepatch: the top-left pip is covered, the strap runs across the face."""
    img, clip = flat_tile(TEAL)
    d = ImageDraw.Draw(img)
    rrect(d, (130, 130, 670, 670), 120, CREAM)
    for x, y in ((510, 280), (400, 400), (290, 520), (510, 520)):
        pip(d, x, y, 50, RED)
    stroke(d, [(130, 215), (670, 345)], 36, INK)
    d.ellipse((290 - 95, 280 - 80, 290 + 95, 280 + 80), fill=INK)
    return finish(img, clip)


def icon_helm_die():
    """A ship's wheel with a die for its hub."""
    img, clip = flat_tile(TEAL)
    d = ImageDraw.Draw(img)
    for k in range(8):
        a = math.radians(k * 45)
        stroke(d, [(400, 400), (400 + 340 * math.cos(a), 400 + 340 * math.sin(a))], 44, GOLD)
        pip(d, 400 + 340 * math.cos(a), 400 + 340 * math.sin(a), 38, GOLD)
    d.ellipse((400 - 270, 400 - 270, 400 + 270, 400 + 270), fill=GOLD)
    d.ellipse((400 - 205, 400 - 205, 400 + 205, 400 + 205), fill=TEAL)
    for k in range(8):
        a = math.radians(k * 45)
        stroke(d, [(400, 400), (400 + 215 * math.cos(a), 400 + 215 * math.sin(a))], 44, GOLD)
    rrect(d, (255, 255, 545, 545), 56, CREAM)
    for x, y in ((315, 315), (485, 315), (400, 400), (315, 485), (485, 485)):
        pip(d, x, y, 30, RED)
    return finish(img, clip)


def icon_anchor_die():
    """An anchor whose ring is a die."""
    img, clip = flat_tile(RED)
    d = ImageDraw.Draw(img)
    stroke(d, [(400, 270), (400, 640)], 60, CREAM)
    stroke(d, [(300, 360), (500, 360)], 46, CREAM)
    stroke(d, arc_pts(400, 470, 205, 22, 158), 58, CREAM)
    for sx in (-1, 1):
        ex, ey = 400 + sx * 205 * math.cos(math.radians(22)), 470 + 205 * math.sin(math.radians(22))
        d.polygon([(ex + sx * 66, ey - 98), (ex - sx * 52, ey - 42), (ex + sx * 56, ey + 56)], fill=CREAM)
    rrect(d, (290, 100, 510, 320), 46, INK)
    for x, y in ((345, 155), (455, 155), (400, 210), (345, 265), (455, 265)):
        pip(d, x, y, 19, CREAM)
    return finish(img, clip)


def icon_die_sail():
    """A ship whose sail is a die."""
    img, clip = flat_tile(TEAL)
    d = ImageDraw.Draw(img)
    d.rectangle((388, 70, 412, 560), fill=CREAM)
    rrect(d, (225, 110, 575, 460), 50, CREAM)
    for x, y in ((300, 185), (500, 185), (400, 285), (300, 385), (500, 385)):
        pip(d, x, y, 34, RED)
    d.polygon([(105, 530)] + bez((105, 530), (140, 680), (270, 695)) + [(540, 695)] + bez((540, 695), (665, 680), (700, 530)), fill=GOLD)
    stroke(d, wave_pts(735, 14, 3)[8:-8], 22, CREAM)
    return finish(img, clip)


def icon_buoy_die():
    """A lifebuoy ring with a die in its hole."""
    img, clip = flat_tile(TEAL)
    d = ImageDraw.Draw(img)
    d.ellipse((400 - 340, 400 - 340, 400 + 340, 400 + 340), fill=CREAM)
    for k in range(4):
        c = 90 * k
        d.pieslice((400 - 340, 400 - 340, 400 + 340, 400 + 340), c - 22, c + 22, fill=RED)
    d.ellipse((400 - 180, 400 - 180, 400 + 180, 400 + 180), fill=TEAL)
    rrect(d, (290, 290, 510, 510), 44, CREAM)
    for x, y in ((345, 345), (455, 345), (400, 400), (345, 455), (455, 455)):
        pip(d, x, y, 19, INK)
    return finish(img, clip)


def thick_arc(d, cx, cy, r, a0, a1, w, fill):
    """A clean thick arc (PIL's arc, not a dotted polyline) with round caps."""
    d.arc((cx - r, cy - r, cx + r, cy + r), a0, a1, fill=fill, width=int(w))
    for a in (a0, a1):
        pip(d, cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)), w / 2, fill)


def anchor(d, fg, ring=True, top=120):
    stroke(d, [(400, top + 140), (400, 650)], 62, fg)
    stroke(d, [(295, top + 230), (505, top + 230)], 48, fg)
    thick_arc(d, 400, 480, 215, 22, 158, 60, fg)
    for sx in (-1, 1):
        ex, ey = 400 + sx * 215 * math.cos(math.radians(22)), 480 + 215 * math.sin(math.radians(22))
        d.polygon([(ex + sx * 68, ey - 100), (ex - sx * 54, ey - 44), (ex + sx * 58, ey + 58)], fill=fg)
    if ring:
        d.ellipse((400 - 62, top - 62 + 70, 400 + 62, top + 62 + 70), outline=fg, width=36)


def icon_anchor():
    """A plain cream anchor on cinnabar."""
    img, clip = flat_tile(RED)
    d = ImageDraw.Draw(img)
    anchor(d, CREAM)
    return finish(img, clip)


def icon_compass():
    """A compass star (north point cinnabar) inside a gold ring, on deep teal."""
    img, clip = flat_tile(TEAL)
    d = ImageDraw.Draw(img)
    d.ellipse((400 - 345, 400 - 345, 400 + 345, 400 + 345), outline=GOLD, width=34)
    def star(points, col):
        d.polygon(points, fill=col)
    cx = cy = 400
    for k in range(8):
        a = math.radians(-90 + 45 * k)
        r = 290 if k % 2 == 0 else 175
        b = math.radians(-90 + 45 * k + 22.5)
        c = math.radians(-90 + 45 * k - 22.5)
        col = RED_HI if k == 0 else GOLD
        star([(cx + r * math.cos(a), cy + r * math.sin(a)), (cx + 62 * math.cos(b), cy + 62 * math.sin(b)), (cx, cy), (cx + 62 * math.cos(c), cy + 62 * math.sin(c))], col)
    d.ellipse((cx - 48, cy - 48, cx + 48, cy + 48), fill=CREAM)
    return finish(img, clip)


def icon_skull_bones():
    """A skull over crossed bones: cream on deep teal."""
    img, clip = flat_tile(TEAL_LO)
    d = ImageDraw.Draw(img)
    for (x0, y0), (x1, y1) in (((140, 430), (660, 730)), ((660, 430), (140, 730))):
        stroke(d, [(x0, y0), (x1, y1)], 52, CREAM)
        for ex, ey, up in ((x0, y0, 1), (x1, y1, -1)):
            for off in (-36, 36):
                pip(d, ex + off * 0.5, ey + off * (0.9 if (x1 - x0) * (y1 - y0) > 0 else -0.9) * -1 + 0, 42, CREAM)
    d.ellipse((400 - 215, 345 - 215, 400 + 215, 345 + 215), fill=CREAM)
    rrect(d, (290, 440, 510, 620), 36, CREAM)
    pip(d, 320, 345, 58, TEAL_LO)
    pip(d, 480, 345, 58, TEAL_LO)
    d.polygon([(400, 410), (368, 470), (432, 470)], fill=TEAL_LO)
    for x in (350, 400, 450):
        d.rectangle((x - 8, 545, x + 8, 620), fill=TEAL_LO)
    return finish(img, clip)


def icon_helm():
    """A plain gold ship's wheel on deep teal, with a cinnabar hub."""
    img, clip = flat_tile(TEAL)
    d = ImageDraw.Draw(img)
    for k in range(8):
        a = math.radians(k * 45)
        stroke(d, [(400, 400), (400 + 340 * math.cos(a), 400 + 340 * math.sin(a))], 50, GOLD)
        pip(d, 400 + 340 * math.cos(a), 400 + 340 * math.sin(a), 42, GOLD)
    d.ellipse((400 - 265, 400 - 265, 400 + 265, 400 + 265), fill=GOLD)
    d.ellipse((400 - 190, 400 - 190, 400 + 190, 400 + 190), fill=TEAL)
    for k in range(8):
        a = math.radians(k * 45)
        stroke(d, [(400, 400), (400 + 200 * math.cos(a), 400 + 200 * math.sin(a))], 50, GOLD)
    pip(d, 400, 400, 95, GOLD)
    pip(d, 400, 400, 52, RED_HI)
    return finish(img, clip)


def ship(d, fg, scale=1.0, dx=0, dy=0):
    """A two-sail ship as one flat silhouette (billowed sails, mast, pennant, hull) on the 800 canvas."""
    def T(pts):
        return [(400 + (x - 400) * scale + dx, 400 + (y - 400) * scale + dy) for x, y in pts]
    d.polygon(T(bez((418, 105), (650, 300), (632, 520)) + [(418, 520)]), fill=fg)
    d.polygon(T(bez((388, 190), (225, 340), (178, 520)) + [(388, 520)]), fill=fg)
    d.polygon(T([(398, 70), (426, 70), (426, 575), (398, 575)]), fill=fg)
    d.polygon(T([(426, 70), (500, 92), (426, 116)]), fill=fg)
    d.polygon(T([(105, 552)] + bez((105, 552), (140, 700), (270, 715)) + [(540, 715)] + bez((540, 715), (665, 700), (700, 552))), fill=fg)


SEA1, SEA2, SEA3 = (46, 120, 130), (26, 80, 92), (16, 52, 62)


def layers(d, ys, cols, amps=(22, 26, 30), cycles=(2, 2.5, 3), phase=0):
    for y, col, a, c in zip(ys, cols, amps, cycles):
        pts = [(x, y + a * math.sin(x / N * 2 * math.pi * c + phase)) for x in range(0, N + 1, 8)]
        d.polygon(pts + [(N, N), (0, N)], fill=col)


def icon_tide_layers():
    """Three layers of tide, each darker than the last: the dark current under a calm surface. Cream crest line on top."""
    img, clip = flat_tile(INK)
    d = ImageDraw.Draw(img)
    layers(d, (330, 470, 610), (SEA1, SEA2, SEA3))
    stroke(d, [(x, 330 + 22 * math.sin(x / N * 2 * math.pi * 2)) for x in range(40, N - 39, 8)], 24, CREAM)
    return finish(img, clip)


def icon_moonrise():
    """A big cream moon (it pulls the tide) rising over layered dark swells."""
    img, clip = flat_tile(INK)
    d = ImageDraw.Draw(img)
    pip(d, 400, 330, 250, CREAM)
    layers(d, (470, 590, 700), (SEA1, SEA2, SEA3), amps=(24, 26, 28), cycles=(2, 2.5, 3))
    return finish(img, clip)


def icon_moon_ship():
    """A dark ship crossing a big cream moon, over layered swells: night, tide and the voyage."""
    img, clip = flat_tile(INK)
    d = ImageDraw.Draw(img)
    pip(d, 400, 340, 255, CREAM)
    ship(d, INK, scale=0.62, dx=0, dy=-70)
    layers(d, (520, 620, 715), (SEA1, SEA2, SEA3), amps=(22, 24, 26), cycles=(2, 2.5, 3))
    return finish(img, clip)


def icon_moon_layers():
    """A gold crescent moon over three layers of tide."""
    img, clip = flat_tile(INK)
    d = ImageDraw.Draw(img)
    pip(d, 320, 270, 170, GOLD)
    pip(d, 395, 225, 150, INK)
    layers(d, (470, 590, 700), (SEA1, SEA2, SEA3), amps=(24, 26, 28), cycles=(2, 2.5, 3))
    return finish(img, clip)


ICONS = {'tide-layers': icon_tide_layers, 'moonrise': icon_moonrise, 'moon-ship': icon_moon_ship, 'moon-layers': icon_moon_layers}
DEFAULT_ICON = 'moon-ship'


def sheet(path, names=None):
    names = names or list(ICONS)
    sizes = (180, 64, 32, 16)
    W, H = 60 + 180 + 120 + 80 + 60 + 280, 40 + len(names) * 220
    out = Image.new('RGB', (W, H), (16, 36, 43))
    for r, name in enumerate(names):
        img = ICONS[name]()
        y, x = 20 + r * 220, 30
        for size in sizes:
            small = img.resize((size, size), Image.LANCZOS)
            out.paste(small, (x, y), small)
            x += {180: 210, 64: 100, 32: 60, 16: 40}[size]
        paper = Image.new('RGB', (230, 110), (239, 227, 200))
        s16, s32 = img.resize((16, 16), Image.LANCZOS), img.resize((32, 32), Image.LANCZOS)
        paper.paste(s32, (20, 39), s32)
        paper.paste(s16, (75, 47), s16)
        big = s16.resize((80, 80), Image.NEAREST)
        paper.paste(big, (125, 15), big)
        out.paste(paper, (x + 10, y))
    out.save(path)


if __name__ == '__main__':
    if sys.argv[1] == '--sheet':
        sheet(sys.argv[2], sys.argv[3:] or None)
    else:
        img = ICONS[sys.argv[2] if len(sys.argv) > 2 else DEFAULT_ICON]()
        for size, name in ((64, 'favicon.png'), (32, 'favicon-32.png')):
            img.resize((size, size), Image.LANCZOS).save(f'{sys.argv[1]}/{name}', optimize=True)
        # iOS rounds the home-screen icon itself, so the touch icon is a full square (corners filled with the tile colour)
        square = Image.new('RGBA', (N, N), img.getpixel((N // 2, 40)))
        square.alpha_composite(img)
        square.resize((180, 180), Image.LANCZOS).convert('RGB').save(f'{sys.argv[1]}/apple-touch-icon.png', optimize=True)
