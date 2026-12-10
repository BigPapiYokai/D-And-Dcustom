"""Generate DnDCustom app icon: a big sword in front of a red/gold shield on a
dark tile. Drawn at 1024px and downscaled per-size so it stays readable from
16px taskbar size up to the installer.

Design (readability first, tested against earlier versions):
- Dark brown rounded tile + gold inner border (pops on any wallpaper).
- Large red shield with a thick gold rim fills most of the frame.
- One bold vertical sword over the shield: long two-tone steel blade,
  wide gold crossguard with a red gem, brown grip, gold pommel.
- No tiny text or thin ornament lines (they turn to mush at 32px).

Run: python make-icon.py
Outputs build/icon-{16,32,48,64,128,256,512,1024}.png and build/icon.ico.
"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build")
os.makedirs(OUT, exist_ok=True)

SS = 1024  # supersampling canvas

GOLD = (201, 162, 39, 255)
GOLD_LIGHT = (232, 196, 92, 255)
GOLD_DARK = (120, 92, 20, 255)
STEEL_LIGHT = (233, 240, 246, 255)
STEEL = (152, 165, 178, 255)
STEEL_DARK = (88, 102, 116, 255)
GRIP = (122, 80, 42, 255)
GRIP_DARK = (74, 48, 26, 255)
RED = (156, 36, 36, 255)
RED_DARK = (110, 24, 28, 255)
GEM = (176, 30, 36, 255)
BG_TOP = (54, 37, 27, 255)
BG_BOTTOM = (25, 17, 12, 255)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)


def P(x, y):
    return (x * SS, y * SS)


def draw_icon():
    img = Image.new("RGBA", (SS, SS), (0, 0, 0, 0))

    # --- background tile: rounded square, vertical gradient ---
    mask = Image.new("L", (SS, SS), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, SS - 1, SS - 1], radius=int(SS * 0.19), fill=255)
    grad = Image.new("RGBA", (SS, SS))
    gd = ImageDraw.Draw(grad)
    for y in range(SS):
        gd.line([(0, y), (SS, y)], fill=lerp(BG_TOP[:3], BG_BOTTOM[:3], y / (SS - 1)))
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)

    # --- shield: big red face, thick gold rim ---
    shield = [P(0.19, 0.28), P(0.38, 0.325), P(0.50, 0.335), P(0.62, 0.325), P(0.81, 0.28),
              P(0.81, 0.52), P(0.72, 0.70), P(0.50, 0.875), P(0.28, 0.70), P(0.19, 0.52)]
    cx, cy = 0.50 * SS, 0.56 * SS

    def scaled(pts, f):
        return [(cx + (x - cx) * f, cy + (y - cy) * f) for (x, y) in pts]

    d.polygon(scaled(shield, 1.08), fill=GOLD)                   # gold rim (backing)
    d.polygon(shield, fill=RED)                                  # red face
    right_half = [P(0.50, 0.335), P(0.62, 0.325), P(0.81, 0.28), P(0.81, 0.52), P(0.72, 0.70), P(0.50, 0.875)]
    d.polygon(right_half, fill=RED_DARK)                         # darker right half
    d.polygon(scaled(shield, 0.895), outline=GOLD_LIGHT, width=max(2, int(SS * 0.015)))

    # --- sword in front of the shield ---
    # blade: long, tapering, two facets with a center ridge
    tip = P(0.50, 0.055)
    base_l, base_r, base_c = P(0.415, 0.44), P(0.585, 0.44), P(0.50, 0.44)
    d.polygon([tip, base_c, base_l], fill=STEEL_LIGHT)
    d.polygon([tip, base_r, base_c], fill=STEEL)
    d.line([tip, base_c], fill=STEEL_DARK, width=max(2, int(SS * 0.01)))
    d.line([tip, base_l], fill=STEEL_DARK, width=max(2, int(SS * 0.008)))
    d.line([tip, base_r], fill=STEEL_DARK, width=max(2, int(SS * 0.008)))

    # crossguard: wide gold bar with ball ends and a red gem
    gy0, gy1 = 0.435 * SS, 0.515 * SS
    d.rounded_rectangle([0.265 * SS, gy0, 0.735 * SS, gy1], radius=int((gy1 - gy0) / 2),
                        fill=GOLD, outline=GOLD_DARK, width=max(2, int(SS * 0.01)))
    gr = SS * 0.046
    gcy = (gy0 + gy1) / 2
    d.ellipse([0.50 * SS - gr, gcy - gr, 0.50 * SS + gr, gcy + gr], fill=GEM, outline=GOLD_DARK,
              width=max(2, int(SS * 0.01)))

    # grip with dark bands
    d.rounded_rectangle([0.464 * SS, 0.515 * SS, 0.536 * SS, 0.695 * SS], radius=int(SS * 0.014), fill=GRIP)
    for by in (0.565, 0.625):
        d.line([P(0.468, by), P(0.532, by)], fill=GRIP_DARK, width=max(2, int(SS * 0.012)))

    # pommel: gold disc
    pr = SS * 0.052
    pcy = 0.735 * SS
    d.ellipse([0.50 * SS - pr, pcy - pr, 0.50 * SS + pr, pcy + pr], fill=GOLD_LIGHT, outline=GOLD_DARK,
              width=max(2, int(SS * 0.012)))

    # --- gold inner border on the tile ---
    inset = SS * 0.045
    d.rounded_rectangle([inset, inset, SS - inset, SS - inset], radius=int(SS * 0.15),
                        outline=GOLD, width=max(2, int(SS * 0.018)))

    return img


base = draw_icon()
sizes = [16, 32, 48, 64, 128, 256, 512, 1024]
rendered = {}
for size in sizes:
    im = base if size == SS else base.resize((size, size), Image.LANCZOS)
    rendered[size] = im
    im.save(os.path.join(OUT, f"icon-{size}.png"))
    print(f"icon-{size}.png")

ico_sizes = [16, 32, 48, 64, 128, 256]
rendered[256].save(
    os.path.join(OUT, "icon.ico"), format="ICO",
    sizes=[(s, s) for s in ico_sizes],
    append_images=[rendered[s] for s in ico_sizes if s != 256],
)
print("icon.ico written")
