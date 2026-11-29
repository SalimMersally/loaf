"""Writes the cat's animation strips and sprites.json into assets/sprites/.

Usage (from the repo root, needs Pillow): python3 tools/art/export.py
"""
import json
from pathlib import Path

from PIL import Image

import cat_art as art

OUT = Path(__file__).resolve().parents[2] / 'assets' / 'sprites'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    animations = {}
    for name, (frames, fps, loop) in art.animations().items():
        strip = Image.new('RGBA', (art.W * len(frames), art.H))
        for i, frame in enumerate(frames):
            strip.paste(frame.image(), (i * art.W, 0))
        strip.save(OUT / f'{name}.png')
        animations[name] = {'file': f'{name}.png', 'frames': len(frames), 'fps': fps, 'loop': loop}

    sprites = {
        'frameWidth': art.W,
        'frameHeight': art.H,
        'pawOverlap': 2,
        'slots': {slot: '#%02x%02x%02x' % rgb for slot, rgb in art.SLOTS.values()},
        'animations': animations,
    }
    (OUT / 'sprites.json').write_text(json.dumps(sprites, indent=2) + '\n')
    print(f'{len(animations)} strips and sprites.json written to {OUT}')


if __name__ == '__main__':
    main()
