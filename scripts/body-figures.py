"""
Cuts the two statues out of Casey's muscle-map artwork (design/body-figures.jpg) and writes the
images the body map draws (src/assets/body): each statue "cold" (unworked, dark bronze) and in the
four heat steps of the weekly-volume ramp (one gold hue, brighter is more; --vol-1..4 in tokens.css). Run from the repository root: python3 scripts/body-figures.py
Needs Pillow and numpy. The muscle outlines in src/ui/body/figure.ts use these images' pixel grid.
"""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
import numpy as np

SRC = Image.open('design/body-figures.jpg').convert('RGB')
# 280 x 708 each; the crop ends just above the pedestal so the gap between the legs stays open.
BOXES = {'front': (178, 300, 458, 1008), 'back': (573, 300, 853, 1008)}
BACKGROUND_BELOW = 62  # luminance; the artwork's background is darker than any part of a statue's edge


def cutout(im: Image.Image) -> Image.Image:
    solid = Image.fromarray(((np.asarray(im.convert('L')) > BACKGROUND_BELOW) * 255).astype(np.uint8))
    solid = solid.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    w, h = solid.size
    canvas = Image.new('L', (w + 2, h + 2), 0)
    canvas.paste(solid, (1, 1))
    ImageDraw.floodfill(canvas, (0, 0), 128)
    for seed in [(141, 560), (141, 640), (141, 690)]:  # between the legs
        if canvas.getpixel(seed) == 0:
            ImageDraw.floodfill(canvas, seed, 128)
    outside = np.asarray(canvas)[1:-1, 1:-1] == 128
    alpha = Image.fromarray((~outside * 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = im.convert('RGBA')
    out.putalpha(alpha)
    return out


def toned(im: Image.Image, saturation: float, brightness: float, contrast: float) -> Image.Image:
    rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(saturation)).enhance(brightness)).enhance(contrast)
    out = rgb.convert('RGBA')
    out.putalpha(im.getchannel('A'))
    return out


# Each heat step's mid-tone; the statue's own shading is kept around it.
HEAT = ['#74501a', '#ab741d', '#e09c20', '#ffd24a']


def heated(im: Image.Image, mid: str, shine: int) -> Image.Image:
    """The statue recoloured around `mid`; `shine` (percent) is how far its highlights lift toward white."""
    grey = np.asarray(ImageOps.autocontrast(im.convert('L'), cutoff=1)).astype(float)
    typical = int(np.median(grey[np.asarray(im.getchannel('A')) > 200]))
    # Halve the statue's own light and shade, so a naturally bright chest does not read as a step above a thigh.
    grey = Image.fromarray(np.clip(typical + (grey - typical) * 0.5, 0, 255).astype(np.uint8))
    r, g, b = (int(mid[i:i + 2], 16) for i in (1, 3, 5))
    dark = (r * 12 // 100, g * 9 // 100, b * 6 // 100)
    light = tuple(min(255, c + (255 - c) * shine // 100) for c in (r, g, b))
    out = ImageOps.colorize(grey, dark, light, mid=(r, g, b), midpoint=typical).convert('RGBA')
    out.putalpha(im.getchannel('A'))
    return out


for name, box in BOXES.items():
    cut = cutout(SRC.crop(box))
    toned(cut, 0.45, 0.42, 0.9).save(f'src/assets/body/{name}-cold.webp', quality=82, method=6)
    for step, mid in enumerate(HEAT, start=1):
        heated(cut, mid, 8 + 12 * step).save(f'src/assets/body/{name}-heat{step}.webp', quality=84, method=6)
