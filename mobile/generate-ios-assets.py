#!/usr/bin/env python3
"""Generate iOS AppIcon and SplashScreen assets from the ShopNip web icons."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ICON_SRC = ROOT / "icon-512.png"
ASSETS = ROOT / "ios" / "App" / "App" / "Assets.xcassets"
TEAL = (11, 95, 88, 255)  # #0b5f58
ICON_BG = (15, 118, 110, 255)  # existing icon teal #0f766e
AT = chr(64)


def icon_file(size_label, scale):
    return "Icon-App-" + size_label + AT + scale + ".png"


ICON_SIZES = [
    (icon_file("20x20", "2x"), 40),
    (icon_file("20x20", "3x"), 60),
    (icon_file("29x29", "2x"), 58),
    (icon_file("29x29", "3x"), 87),
    (icon_file("40x40", "2x"), 80),
    (icon_file("40x40", "3x"), 120),
    (icon_file("60x60", "2x"), 120),
    (icon_file("60x60", "3x"), 180),
    (icon_file("20x20", "1x"), 20),
    (icon_file("29x29", "1x"), 29),
    (icon_file("40x40", "1x"), 40),
    (icon_file("76x76", "1x"), 76),
    (icon_file("76x76", "2x"), 152),
    (icon_file("83.5x83.5", "2x"), 167),
    ("Icon-App-1024" + AT + "1x.png", 1024),
]


def flatten(im: Image.Image, bg) -> Image.Image:
    rgba = im.convert("RGBA")
    canvas = Image.new("RGBA", rgba.size, bg)
    canvas.alpha_composite(rgba)
    return canvas.convert("RGB")


def write_icons():
    src = flatten(Image.open(ICON_SRC), ICON_BG)
    out = ASSETS / "AppIcon.appiconset"
    if out.exists():
        for old in out.iterdir():
            if old.name != "Contents.json":
                old.unlink()
    out.mkdir(parents=True, exist_ok=True)
    for name, size in ICON_SIZES:
        src.resize((size, size), Image.Resampling.LANCZOS).save(out / name, "PNG")
    src.resize((1024, 1024), Image.Resampling.LANCZOS).save(out / ("AppIcon-512" + AT + "2x.png"), "PNG")
    contents = """{
  "images": [
    {"filename": "%s", "idiom": "iphone", "scale": "2x", "size": "20x20"},
    {"filename": "%s", "idiom": "iphone", "scale": "3x", "size": "20x20"},
    {"filename": "%s", "idiom": "iphone", "scale": "2x", "size": "29x29"},
    {"filename": "%s", "idiom": "iphone", "scale": "3x", "size": "29x29"},
    {"filename": "%s", "idiom": "iphone", "scale": "2x", "size": "40x40"},
    {"filename": "%s", "idiom": "iphone", "scale": "3x", "size": "40x40"},
    {"filename": "%s", "idiom": "iphone", "scale": "2x", "size": "60x60"},
    {"filename": "%s", "idiom": "iphone", "scale": "3x", "size": "60x60"},
    {"filename": "%s", "idiom": "ipad", "scale": "1x", "size": "20x20"},
    {"filename": "%s", "idiom": "ipad", "scale": "2x", "size": "20x20"},
    {"filename": "%s", "idiom": "ipad", "scale": "1x", "size": "29x29"},
    {"filename": "%s", "idiom": "ipad", "scale": "2x", "size": "29x29"},
    {"filename": "%s", "idiom": "ipad", "scale": "1x", "size": "40x40"},
    {"filename": "%s", "idiom": "ipad", "scale": "2x", "size": "40x40"},
    {"filename": "%s", "idiom": "ipad", "scale": "1x", "size": "76x76"},
    {"filename": "%s", "idiom": "ipad", "scale": "2x", "size": "76x76"},
    {"filename": "%s", "idiom": "ipad", "scale": "2x", "size": "83.5x83.5"},
    {"filename": "%s", "idiom": "ios-marketing", "scale": "1x", "size": "1024x1024"}
  ],
  "info": {"author": "xcode", "version": 1}
}
""" % tuple(name for name, _ in [
        (icon_file("20x20", "2x"), 40),
        (icon_file("20x20", "3x"), 60),
        (icon_file("29x29", "2x"), 58),
        (icon_file("29x29", "3x"), 87),
        (icon_file("40x40", "2x"), 80),
        (icon_file("40x40", "3x"), 120),
        (icon_file("60x60", "2x"), 120),
        (icon_file("60x60", "3x"), 180),
        (icon_file("20x20", "1x"), 20),
        (icon_file("20x20", "2x"), 40),
        (icon_file("29x29", "1x"), 29),
        (icon_file("29x29", "2x"), 58),
        (icon_file("40x40", "1x"), 40),
        (icon_file("40x40", "2x"), 80),
        (icon_file("76x76", "1x"), 76),
        (icon_file("76x76", "2x"), 152),
        (icon_file("83.5x83.5", "2x"), 167),
        ("Icon-App-1024" + AT + "1x.png", 1024),
    ])
    (out / "Contents.json").write_text(contents, encoding="utf-8")


def write_splash():
    src = flatten(Image.open(ICON_SRC), ICON_BG)
    splash_dir = ASSETS / "Splash.imageset"
    splash_dir.mkdir(parents=True, exist_ok=True)
    canvas_size = 2732
    canvas = Image.new("RGB", (canvas_size, canvas_size), TEAL[:3])
    mark = src.resize((820, 820), Image.Resampling.LANCZOS)
    xy = ((canvas_size - 820) // 2, (canvas_size - 820) // 2)
    canvas.paste(mark, xy)
    for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
        canvas.save(splash_dir / name, "PNG")
    (splash_dir / "Contents.json").write_text(
        """{
  "images": [
    {"filename": "splash-2732x2732-2.png", "idiom": "universal", "scale": "1x"},
    {"filename": "splash-2732x2732-1.png", "idiom": "universal", "scale": "2x"},
    {"filename": "splash-2732x2732.png", "idiom": "universal", "scale": "3x"}
  ],
  "info": {"author": "xcode", "version": 1}
}
""",
        encoding="utf-8",
    )


if __name__ == "__main__":
    if not ASSETS.exists():
        raise SystemExit("Missing Assets.xcassets. Run npx cap add ios first.")
    write_icons()
    write_splash()
    print("Wrote AppIcon and SplashScreen assets")
