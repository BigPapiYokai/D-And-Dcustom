"""Generate DnDCustom app icon: shield + vertical sword, bold at small sizes.

Drawn with Pillow at each target size (crisper than downscaling one render).
Outputs build/icon-{16,32,48,64,128,256}.png and build/icon.ico (with 256).
Run: python make-icon.py
"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build")
os.makedirs(OUT, exist_ok=True)

GOLD = (201, 162, 39)
GOLD_DARK = (150, 118, 26)
STEEL_LIGHT = (232, 238, 244)
STEEL = (154, 167, 180)
STEEL_DARK = (110, 124, 138)
BROWN = (90, 58, 34)
RED = (176, 30, 36)
BG_TOP = (46, 32, 24)
BG_BOTTOM = (22, 15, 12)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def draw_icon(size):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = size

    def P(x, y):
        return (x * s, y * s)

    # --- background: rounded square with vertical gradient ---
    mask = Image.new("L", (size, size), 0)
    md = ImageDraw.Draw(mask)
    r = int(s * 0.22)
    md.rounded_rectangle([0, 0, s - 1, s - 1], radius=r, fill=255)
    grad = Image.new("RGBA", (size, size))
    gd = ImageDraw.Draw(grad)
    for y in range(size):
        gd.line([(0, y), (s, y)], fill=lerp(BG_TOP, BG_BOTTOM, y / max(1, size - 1)) + (255,))
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)

    # --- gold inner border ---
    inset = max(1, int(s * 0.055))
    bw = max(1, int(s * 0.014))
    d.rounded_rectangle([inset, inset, s - inset, s - inset], radius=max(1, int(s * 0.16)),
                        outline=GOLD + (255,), width=bw)

    # --- shield (gold outline slightly larger behind, steel face) ---
    shield = [P(0.24, 0.21), P(0.38, 0.26), P(0.50, 0.28), P(0.62, 0.26), P(0.76, 0.21),
              P(0.76, 0.48), P(0.70, 0.66), P(0.50, 0.83), P(0.30, 0.66), P(0.24, 0.48)]
    # gold backing
    cx, cy = 0.50 * s, 0.52 * s
    gold_shield = [(cx + (x - cx) * 1.09, cy + (y - cy) * 1.09) for (x, y) in shield]
    d.polygon(gold_shield, fill=GOLD + (255,))
    # steel face + darker right half for depth
    d.polygon(shield, fill=STEEL + (255,))
    right_half = [P(0.50, 0.28), P(0.62, 0.26), P(0.76, 0.21), P(0.76, 0.48), P(0.70, 0.66), P(0.50, 0.83)]
    d.polygon(right_half, fill=STEEL_DARK + (255,))

    # --- sword (vertical, over the shield, tip poking above it) ---
    # blade
    d.polygon([P(0.50, 0.09), P(0.546, 0.42), P(0.454, 0.42)], fill=STEEL_LIGHT + (255,))
    # blade right shade + center ridge
    d.polygon([P(0.50, 0.09), P(0.50, 0.42), P(0.546, 0.42)], fill=(200, 210, 220, 255))
    lw = max(1, int(s * 0.008))
    d.line([P(0.50, 0.12), P(0.50, 0.41)], fill=STEEL_DARK + (255,), width=lw)
    # crossguard (gold bar with rounded ends)
    gy0, gy1 = 0.415 * s, 0.475 * s
    d.rounded_rectangle([0.295 * s, gy0, 0.705 * s, gy1], radius=int((gy1 - gy0) / 2), fill=GOLD + (255,))
    # gem on crossguard
    gr = max(1.5, s * 0.032)
    d.ellipse([0.50 * s - gr, (gy0 + gy1) / 2 - gr, 0.50 * s + gr, (gy0 + gy1) / 2 + gr], fill=RED + (255,))
    # grip
    d.rounded_rectangle([0.468 * s, 0.475 * s, 0.532 * s, 0.625 * s], radius=int(s * 0.012), fill=BROWN + (255,))
    # pommel
    pr = max(2.0, s * 0.047)
    d.ellipse([0.50 * s - pr, 0.672 * s - pr, 0.50 * s + pr, 0.672 * s + pr], fill=GOLD + (255,))
    d.ellipse([0.50 * s - pr, 0.672 * s - pr, 0.50 * s + pr, 0.672 * s + pr], outline=GOLD_DARK + (255,), width=max(1, int(s * 0.008)))

    return img


sizes = [16, 32, 48, 64, 128, 256]
images = {}
for size in sizes:
    im = draw_icon(size)
    images[size] = im
    im.save(os.path.join(OUT, f"icon-{size}.png"))
    print(f"icon-{size}.png")

# Windows .ico (256 first / included for electron-builder, per-size renders embedded)
base = images[256]
base.save(os.path.join(OUT, "icon.ico"), format="ICO",
          sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
          append_images=[images[s] for s in (16, 32, 48, 64, 128)])
print("icon.ico written")
