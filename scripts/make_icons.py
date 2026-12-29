"""Draw the app icon and launch screen. Run: python3 scripts/make_icons.py (needs Pillow).

The bars are the first seven notes of "Ah vous dirai-je, Maman" (C C G G A A G),
the tune Mozart wrote twelve variations on. The last one is white because in this
app white always marks the thing you changed.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
GROUND, INK, WHITE = "#ff9f8c", "#4b0f26", "#ffffff"
HALF_STEPS = [0, 0, 7, 7, 9, 9, 7]


def icon(size: int) -> Image.Image:
    big = size * 4
    img = Image.new("RGB", (big, big), GROUND)
    draw = ImageDraw.Draw(img)
    gap = big * 0.012
    width = big / len(HALF_STEPS)
    for i, h in enumerate(HALF_STEPS):
        top = big * (0.72 - h * 0.054)
        left = i * width + (gap / 2 if i else 0)
        right = (i + 1) * width - (gap / 2 if i < 6 else 0)
        draw.rectangle([left, top, right, big], fill=WHITE if i == 6 else INK)
    return img.resize((size, size), Image.LANCZOS)


assets = ROOT / "ios/App/App/Assets.xcassets"
icon(1024).save(assets / "AppIcon.appiconset/AppIcon-512@2x.png", optimize=True)
for name, size in {"icon-192": 192, "icon-512": 512, "apple-touch-icon": 180}.items():
    icon(size).save(ROOT / f"public/{name}.png", optimize=True)
# The launch screen is the app's own background, so opening it looks like nothing loaded at all.
for suffix in ("", "-1", "-2"):
    Image.new("RGB", (2732, 2732), GROUND).save(assets / f"Splash.imageset/splash-2732x2732{suffix}.png", optimize=True)
