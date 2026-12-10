from pathlib import Path

from PIL import Image, ImageDraw

BG = (20, 26, 34, 255)
GREEN = (15, 220, 120, 255)
WHITE = (255, 255, 255, 255)
ROOT = Path(__file__).resolve().parent.parent


def render(size, path):
    scale = size / 512
    image = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(
        [12 * scale, 12 * scale, 500 * scale, 500 * scale],
        radius=84 * scale,
        fill=BG
    )
    width = max(1, round(26 * scale))
    cx, cy, radius = 256 * scale, 214 * scale, 46 * scale
    draw.ellipse(
        [cx - radius, cy - radius, cx + radius, cy + radius],
        outline=WHITE,
        width=width
    )
    draw.polygon([
        (242 * scale, 254 * scale),
        (270 * scale, 254 * scale),
        (260 * scale, 344 * scale),
        (252 * scale, 344 * scale)
    ], fill=WHITE)
    draw.line([(180 * scale, 256 * scale), (90 * scale, 256 * scale)], fill=GREEN, width=width)
    draw.line([(124 * scale, 222 * scale), (90 * scale, 256 * scale), (124 * scale, 290 * scale)], fill=GREEN, width=width)
    draw.line([(332 * scale, 256 * scale), (422 * scale, 256 * scale)], fill=GREEN, width=width)
    draw.line([(388 * scale, 222 * scale), (422 * scale, 256 * scale), (388 * scale, 290 * scale)], fill=GREEN, width=width)
    image.save(path)


for icon_size in (48, 128, 256, 512):
    render(icon_size, str(ROOT / 'icons' / f'{icon_size}.png'))
render(512, str(ROOT / 'logo.png'))
