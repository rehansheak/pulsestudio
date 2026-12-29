"""Draw the app icon and launch screen. Run: python3 scripts/make_icons.py (needs Pillow).

Ti, half a step under home, straining to reach do. It's the first thing the course teaches.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SKY, DO, TI, WHITE, DARK = "#bfe4f2", "#e2412e", "#ef6ba6", "#ffffff", "#14162e"


def icon(size: int) -> Image.Image:
    u = size * 4 / 100
    img = Image.new("RGB", (size * 4, size * 4), SKY)
    draw = ImageDraw.Draw(img)

    def shape(points, fill):
        draw.polygon([(x * u, y * u) for x, y in points], fill=fill)

    def dot(x, y, r, fill):
        draw.ellipse([(x - r) * u, (y - r) * u, (x + r) * u, (y + r) * u], fill=fill)

    # Ti leans right, and the top of its head stretches toward the roof next door.
    top = []
    for i in range(41):
        t = i / 40
        x = (1 - t) ** 2 * 11 + 2 * (1 - t) * t * 40 + t * t * 49.5
        y = (1 - t) ** 2 * 43 + 2 * (1 - t) * t * 41 + t * t * 22
        top.append((x, y))
    shape(top + [(48, 100), (7, 100)], TI)
    shape([(50.5, 34), (72, 14), (93.5, 34), (93.5, 100), (50.5, 100)], DO)

    for cx, cy, r, look in ((29, 58, 7.8, (2.6, -2.4)), (72, 50, 7, (-2.4, 1.2))):
        for side in (-1, 1):
            x = cx + side * (r + 0.7)
            dot(x, cy, r, WHITE)
            dot(x + look[0], cy + look[1], r * 0.5, DARK)
    dot(29.5, 75, 4.2, DARK)
    draw.rounded_rectangle([66 * u, 63.5 * u, 78 * u, 66 * u], radius=1.2 * u, fill=DARK)
    return img.resize((size, size), Image.LANCZOS)


assets = ROOT / "ios/App/App/Assets.xcassets"
icon(1024).save(assets / "AppIcon.appiconset/AppIcon-512@2x.png", optimize=True)
for name, size in {"icon-192": 192, "icon-512": 512, "apple-touch-icon": 180}.items():
    icon(size).save(ROOT / f"public/{name}.png", optimize=True)
# The launch screen is the morning sky the course opens on, so opening the app looks like nothing loaded at all.
for suffix in ("", "-1", "-2"):
    Image.new("RGB", (2732, 2732), SKY).save(assets / f"Splash.imageset/splash-2732x2732{suffix}.png", optimize=True)
