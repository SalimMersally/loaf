"""Writes Loaf's app icons and its Windows tray icon into assets/icons/.

The app icon is the calico cat's head from cat_art, scaled by whole numbers
so it stays crisp. The 16 px sizes are hand-drawn: the head has too much
detail to shrink that far.

Usage (from the repo root, needs Pillow): python3 tools/art/icons.py
"""
from pathlib import Path

from PIL import Image

import cat_art as art

OUT = Path(__file__).resolve().parents[2] / 'assets' / 'icons'

# The 16 px head, left half; the right half mirrors it. Keys as in cat_art.
SMALL_HEAD = [
    '........',
    '........',
    '.o......',
    '.oo.....',
    '.opo....',
    '.oqqoooo',
    '.occcccc',
    'occccccc',
    'ocweewww',
    'ocwwwwww',
    'owwwwwwp',
    'owwwwwwk',
    '.owwwwww',
    '..owwwww',
    '...ooooo',
    '........',
]


def small_head():
    img = Image.new('RGBA', (16, 16))
    rows = [half + half[::-1] for half in SMALL_HEAD]
    eye = art.PALETTE['y']
    img.putdata([eye if c == 'e' else art.PALETTE[c] for row in rows for c in row])
    return img


def head():
    """The sitting cat's head and ears, cropped to their pixels."""
    s = art.Sprite()
    cx, top = 15.5, 2
    art.ears(s, cx, top)
    shape = art.head_shape(s, cx, top + 11)
    art.face(s, shape, cx, top + 11)
    img = s.image()
    return img.crop(img.getbbox())


def at_size(picture, size, fill=0.9):
    """`picture` scaled by the largest whole number that fits, centred."""
    scale = max(1, int(size * fill) // max(picture.size))
    big = picture.resize((picture.width * scale, picture.height * scale), Image.NEAREST)
    canvas = Image.new('RGBA', (size, size))
    canvas.alpha_composite(big, ((size - big.width) // 2, (size - big.height) // 2))
    return canvas


def icon(size):
    return small_head() if size == 16 else at_size(head(), size)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    largest = icon(1024)
    largest.save(OUT / 'icon.png')

    ico_sizes = [16, 24, 32, 48, 64, 128, 256]
    icon(256).save(OUT / 'icon.ico', sizes=[(n, n) for n in ico_sizes],
                   append_images=[icon(n) for n in ico_sizes])
    icns_sizes = [16, 32, 64, 128, 256, 512]
    largest.save(OUT / 'icon.icns', append_images=[icon(n) for n in icns_sizes])

    # The Windows tray: 16 px, and 32 px for 200% displays.
    small_head().save(OUT / 'tray.png')
    at_size(head(), 32, fill=1).save(OUT / 'tray@2x.png')
    print(f'App and tray icons written to {OUT}')


if __name__ == '__main__':
    main()
