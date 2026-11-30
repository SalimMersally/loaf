"""Loaf's cat, drawn from parameters so every frame stays consistent.

Front view (sitting), side view (walk, stretch) and the side loaf (sleep).
32 wide, 40 tall, the cat stands on the bottom row. Run export.py to write
the strips and sprites.json into assets/sprites/.

Colours: the slot colours (KEY) are placeholders that each skin replaces in
the app; the FIXED colours are the same in every skin.
"""
import math

from PIL import Image

W, H = 32, 40
GROUND = H - 1

FIXED = {
    '.': (0, 0, 0, 0),
    'o': (34, 28, 32, 255),     # outline
    'k': (34, 28, 32, 255),     # closed eyes, mouth
    'b': (247, 168, 182, 255),  # blush
    'p': (242, 160, 172, 255),  # inner ears, nose, paw pads
    't': (226, 104, 120, 255),  # tongue, inside of the mouth
    'h': (226, 70, 94, 255),    # heart
    'z': (159, 180, 220, 255),  # sleep "z"
}

# The skin slots: one distinct key colour each, replaced by every skin's own.
SLOTS = {
    'w': ('base', (242, 240, 236)),     # most of the fur
    'c': ('patches', (200, 132, 74)),   # cap, cheeks, back, hips
    'q': ('points', (156, 96, 56)),     # ears, tail
    'm': ('mask', (230, 210, 188)),     # muzzle / face mask
    'l': ('chest', (255, 253, 248)),    # chest, front legs
    'y': ('eyes', (42, 42, 72)),        # open eyes
}
PALETTE = {**FIXED, **{c: (*rgb, 255) for c, (_, rgb) in SLOTS.items()}}


# --- shapes ------------------------------------------------------------------

def ellipse(cx, cy, rx, ry, angle=0.0):
    """Pixels inside an ellipse, optionally rotated by `angle` degrees."""
    a = math.radians(angle)
    ca, sa = math.cos(a), math.sin(a)
    out = set()
    for x in range(W):
        for y in range(H):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            u, v = dx * ca + dy * sa, -dx * sa + dy * ca
            if (u / rx) ** 2 + (v / ry) ** 2 <= 1:
                out.add((x, y))
    return out


def triangle(a, b, c):
    def side(p, q, r):
        return (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1])
    out = set()
    for x in range(W):
        for y in range(H):
            p = (x + 0.5, y + 0.5)
            d1, d2, d3 = side(p, a, b), side(p, b, c), side(p, c, a)
            if not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0)):
                out.add((x, y))
    return out


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(round(x0), round(x1) + 1) for y in range(round(y0), round(y1) + 1)}


def stroke(points, r):
    """A thick line through `points`: the tail, the legs."""
    out = set()
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        steps = max(2, int(math.hypot(x1 - x0, y1 - y0) * 2))
        for i in range(steps + 1):
            t = i / steps
            out |= ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r)
    return out


def curve(p0, p1, p2, n=12):
    """Points along a quadratic curve."""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
            for t in (i / (n - 1) for i in range(n))]


def outline_of(mask):
    return {(x, y) for x, y in mask
            if any((x + dx, y + dy) not in mask for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}


class Sprite:
    def __init__(self):
        self.g = [['.'] * W for _ in range(H)]

    def fill(self, pixels, c):
        for x, y in pixels:
            if 0 <= x < W and 0 <= y < H:
                self.g[y][x] = c

    def shape(self, mask, c='w'):
        self.fill(mask, c)
        self.fill(outline_of(mask), 'o')

    def where(self, mask, test, c):
        self.fill({(x, y) for x, y in mask if 0 <= x < W and 0 <= y < H
                   and test(x, y) and self.g[y][x] != 'o'}, c)

    def dots(self, pixels, c):
        self.fill({(round(x), round(y)) for x, y in pixels}, c)

    def flipped(self):
        s = Sprite()
        s.g = [row[::-1] for row in self.g]
        return s

    def image(self):
        palette = PALETTE
        img = Image.new('RGBA', (W, H))
        img.putdata([palette[c] for row in self.g for c in row])
        return img


HEART = ['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...']
ZED = ['zzzz', '..z.', '.z..', 'zzzz']


def stamp(s, pattern, x, y):
    for i, row in enumerate(pattern):
        for j, c in enumerate(row):
            if c != '.':
                s.fill({(x + j, y + i)}, c)


# --- the face, shared by every pose --------------------------------------------

def face(s, head, cx, cy, eyes='open', mouth='smile', look=0):
    """Eyes, blush, nose and mouth on a head centred at (cx, cy)."""
    fx = cx + look
    s.where(head, lambda x, y: (x - fx) ** 2 / 9 + (y - (cy + 2.5)) ** 2 / 4 <= 1, 'm')
    ex = [round(fx - 5.5), round(fx + 4.5)]
    ey = round(cy - 1)
    for x in ex:
        if eyes == 'open':
            s.dots({(x, ey), (x + 1, ey), (x, ey + 1), (x + 1, ey + 1)}, 'y')
        elif eyes == 'half':
            s.dots({(x, ey + 1), (x + 1, ey + 1)}, 'k')
        elif eyes == 'closed':
            s.dots({(x - 1, ey + 1), (x, ey + 1), (x + 1, ey + 1), (x + 2, ey + 1)}, 'k')
        elif eyes == 'happy':  # ^ ^
            s.dots({(x - 1, ey + 1), (x, ey), (x + 1, ey), (x + 2, ey + 1)}, 'k')
        elif eyes == 'squeezed':  # > <
            s.dots({(x, ey), (x + 1, ey + 1), (x, ey + 2)} if x < fx else {(x + 1, ey), (x, ey + 1), (x + 1, ey + 2)}, 'k')
    s.dots({(ex[0] - 2, ey + 3), (ex[0] - 1, ey + 3), (ex[1] + 2, ey + 3), (ex[1] + 3, ey + 3)}, 'b')
    nx = round(fx - 0.5)
    s.dots({(nx, ey + 2), (nx + 1, ey + 2)}, 'p')
    if mouth == 'smile':
        s.dots({(nx - 1, ey + 3), (nx, ey + 4), (nx + 1, ey + 4), (nx + 2, ey + 3)}, 'k')
    elif mouth == 'open':  # yawn
        s.dots({(nx - 1, ey + 3), (nx + 2, ey + 3), (nx - 1, ey + 4), (nx + 2, ey + 4), (nx, ey + 5), (nx + 1, ey + 5)}, 'k')
        s.dots({(nx, ey + 3), (nx + 1, ey + 3), (nx, ey + 4), (nx + 1, ey + 4)}, 't')
    elif mouth == 'tongue':  # grooming
        s.dots({(nx - 1, ey + 3), (nx + 2, ey + 3)}, 'k')
        s.dots({(nx, ey + 3), (nx + 1, ey + 3), (nx, ey + 4)}, 't')


def ears(s, cx, top, twitch=False):
    left = triangle((cx - 10.5, top - 1 + (2 if twitch else 0)), (cx - 11.5, top + 8), (cx - 3.5, top + 4))
    right = triangle((cx + 10.5, top - 1), (cx + 11.5, top + 8), (cx + 3.5, top + 4))
    s.shape(left, 'q')
    s.shape(right, 'q')
    s.where(left, lambda x, y: x >= cx - 10 and x <= cx - 7 and top + 1 <= y <= top + 4, 'p')
    s.where(right, lambda x, y: x <= cx + 9 and x >= cx + 6 and top + 1 <= y <= top + 4, 'p')


def head_shape(s, cx, cy):
    head = ellipse(cx, cy, 11, 8)
    s.shape(head)
    s.where(head, lambda x, y: y < cy - 4 or (y < cy - 1 and abs(x + 0.5 - cx) < 2), 'c')  # cap
    s.where(head, lambda x, y: (x < cx - 7.5 or x > cx + 7.5) and cy - 4 <= y < cy + 2, 'c')  # cheeks
    s.dots({(cx - 1.5, cy - 6), (cx - 0.5, cy - 6), (cx + 0.5, cy - 6), (cx - 0.5, cy - 5)}, 'q')
    return head


# --- front view: sitting -------------------------------------------------------

def sitting(lift=0, crouch=0, breathe=0, eyes='open', mouth='smile', look=0,
            twitch=False, tail='up', paw=None, heart=None):
    """The sitting cat. `lift` raises everything (a hop), `crouch` squashes it
    down, `breathe` raises head and chest 1 px, `paw` raises a front paw."""
    s = Sprite()
    base = GROUND - lift          # bottom row of the cat
    top = base - 29 + crouch      # where the ears start
    cx = 15.5
    hy = top + 11 - breathe       # head centre

    if tail == 'up':
        pts = curve((23, base - 1), (29, base - 6), (27, base - 14))
    elif tail == 'flick':
        pts = curve((23, base - 1), (30, base - 8), (30, base - 16))
    else:  # 'curl': around the front paws
        pts = curve((22, base - 1), (25, base + 0.5), (12, base))
    s.shape(stroke(pts, 1.5), 'q')

    body = ellipse(16, base - 5 + crouch / 2, 7.5, 7 - crouch / 2 + breathe / 2) | rect(9, base - 5 + crouch, 22, base)
    s.shape(body)
    s.where(body, lambda x, y: (x - 9.5) ** 2 / 9 + (y - (base - 3)) ** 2 / 16 <= 1, 'c')
    s.where(body, lambda x, y: (x - 22.5) ** 2 / 9 + (y - (base - 3)) ** 2 / 16 <= 1, 'c')
    s.where(body, lambda x, y: 12 <= x <= 19 and y >= base - 10 + crouch, 'l')
    s.dots({(15, y) for y in range(base - 3, base + 1)} | {(16, y) for y in range(base - 2, base + 1)}, 'o')
    if tail == 'curl':
        s.shape(stroke(curve((22, base - 1), (24, base + 1), (11, base - 0.5)), 1.2), 'q')

    ears(s, cx, top, twitch)
    head = head_shape(s, cx, hy)
    face(s, head, cx, hy, eyes, mouth, look)
    if paw:  # one front paw raised: beside the cheek, then up at the mouth
        px, py = (9.5, hy + 6) if paw == 'raised' else (12.5, hy + 4.5)
        s.shape(stroke([(12, base - 3), (px + 0.5, py + 3), (px, py)], 1.7), 'l')
        pad = ellipse(px, py, 2.3, 2)
        s.shape(pad, 'l')
        s.dots({(px - 0.5, py), (px + 0.5, py)}, 'p')
    if heart is not None:
        stamp(s, HEART, 12, heart)
    return s


# --- side view: walking and the big stretch (facing left) ----------------------
# Built from key points so poses stay in proportion with the chubby front view:
# the body is a thick capsule between the chest and the hips.

def side_head(s, cx, cy, eyes='open'):
    """A three-quarter head facing left: both ears, eyes towards the front."""
    far = triangle((cx + 3.5, cy - 10.5), (cx + 7, cy - 2), (cx, cy - 4.5))
    near = triangle((cx - 4.5, cy - 11), (cx - 7.5, cy - 2.5), (cx + 1, cy - 4.5))
    s.shape(far, 'q')
    s.shape(near, 'q')
    s.where(near, lambda x, y: cx - 6 <= x <= cx - 4 and cy - 8 <= y <= cy - 5, 'p')
    head = ellipse(cx, cy, 7.5, 6.5)
    s.shape(head)
    s.where(head, lambda x, y: y < cy - 3 or x > cx + 4, 'c')
    s.where(head, lambda x, y: (x - (cx - 3.5)) ** 2 / 8 + (y - (cy + 2.5)) ** 2 / 4 <= 1, 'm')
    ex = [round(cx - 6), round(cx - 1.5)]
    ey = round(cy - 1)
    for x in ex:
        if eyes == 'open':
            s.dots({(x, ey), (x + 1, ey), (x, ey + 1), (x + 1, ey + 1)}, 'y')
        else:
            s.dots({(x - 1, ey + 1), (x, ey + 1), (x + 1, ey + 1)}, 'k')
    s.dots({(cx - 7, ey + 3), (cx + 1, ey + 3), (cx + 2, ey + 3)}, 'b')
    s.dots({(cx - 4.5, ey + 2), (cx - 3.5, ey + 2)}, 'p')
    s.dots({(cx - 5.5, ey + 3), (cx - 4.5, ey + 4), (cx - 3.5, ey + 4), (cx - 2.5, ey + 3)}, 'k')
    return head


def leg(s, top, foot, c='l'):
    s.shape(stroke([top, foot], 1.9), c)


def capsule_body(s, chest, hips, thick):
    body = stroke([chest, hips], thick)
    s.shape(body)
    # a patch on the back, light chest and belly
    s.where(body, lambda x, y: x > chest[0] + 4 and y < (chest[1] + hips[1]) / 2 - 1, 'c')
    s.where(body, lambda x, y: x < chest[0] + 3 and y > chest[1] - 1, 'l')
    return body


def walking(step=0):
    """One frame of the walk: `step` 0-3 moves the legs; frames 1 and 3 bob up."""
    s = Sprite()
    base = GROUND
    bob = 1 if step % 2 else 0
    swing = [-3, 0, 3, 0][step]
    y = base - 10 - bob
    chest, hips = (11, y), (22, y)
    s.shape(stroke(curve((hips[0] + 3, y - 1), (31, y - 7), (28, y - 16)), 1.7), 'q')
    # far legs first, so the body covers their tops
    leg(s, (chest[0] + 2, y + 2), (chest[0] + 2 - swing, base - 1), 'c')
    leg(s, (hips[0] - 1, y + 2), (hips[0] - 1 + swing, base - 1), 'c')
    capsule_body(s, chest, hips, 5.5)
    leg(s, (chest[0], y + 2), (chest[0] + swing, base - 1))
    leg(s, (hips[0] + 1, y + 2), (hips[0] + 1 - swing, base - 1))
    side_head(s, 8, y - 6)
    return s


def stretching(amount=1.0, eyes='closed'):
    """The big stretch: front legs reach forward along the ground, chest low,
    hips high on straight hind legs, tail up and hooked over.
    `amount` 0 is standing, 1 is the full stretch."""
    s = Sprite()
    base = GROUND
    a = amount
    chest = (11 - a, base - 10 + 4 * a)
    hips = (22, base - 10 - 9 * a)
    # the tail rises from the hips and hooks over towards the front
    t0 = (hips[0] + 3, hips[1] - 1)
    tail = curve(t0, (31, hips[1] - 9), (27, hips[1] - 15 - 2 * a)) + \
        curve((27, hips[1] - 15 - 2 * a), (24, hips[1] - 18 - 2 * a), (21, hips[1] - 15 - 2 * a), 5)
    s.shape(stroke(tail, 1.6), 'q')
    # far legs first
    leg(s, (hips[0] - 1, hips[1] + 3), (21, base - 1), 'c')
    reach = 9 * a
    leg(s, (chest[0] + 2, chest[1] + 2), (chest[0] + 1 - reach, base - 1), 'c')
    capsule_body(s, chest, hips, 5.5 - a)
    leg(s, (hips[0] + 1, hips[1] + 3), (24, base - 1))
    leg(s, (chest[0], chest[1] + 2), (chest[0] - 1 - reach, base - 1))
    side_head(s, 8 - 2 * a, chest[1] - 6 + a, eyes)
    return s


# --- the animations: frames and speed -----------------------------------------

def animations():
    """name -> (frames, fps, loop)."""
    sit, up = sitting(), sitting(breathe=1)
    happy_eyes = dict(eyes='happy')
    return {
        'idle': ([sit, sit, up, up, up, sit, sit, sitting(tail='flick'), sitting(tail='flick'),
                  sitting(twitch=True), sit, sit], 3, True),
        'blink': ([sitting(eyes='half'), sitting(eyes='closed'), sitting(eyes='half')], 12, False),
        'look': ([sit, sitting(look=-2), sitting(look=-2), sitting(look=-2), sit,
                  sitting(look=2), sitting(look=2), sitting(look=2), sit], 4, False),
        'groom': ([sitting(paw='raised', eyes='closed'),
                   sitting(paw='lick', eyes='closed', mouth='tongue'),
                   sitting(paw='lick', eyes='closed'),
                   sitting(paw='lick', eyes='closed', mouth='tongue'),
                   sitting(paw='lick', eyes='closed'),
                   sitting(paw='lick', eyes='closed', mouth='tongue'),
                   sitting(paw='raised', eyes='closed'), sit], 6, False),
        'yawn': ([sitting(eyes='half'), sitting(eyes='squeezed', mouth='open'),
                  sitting(eyes='squeezed', mouth='open'), sitting(eyes='squeezed', mouth='open'),
                  sitting(eyes='closed'), sit], 5, False),
        'stretch': ([stretching(0, 'open'), stretching(0.5), stretching(1.0), stretching(1.0),
                     stretching(1.0), stretching(0.5), stretching(0, 'open')], 6, False),
        'sleep': ([side_loaf(0, zed=18), side_loaf(0, zed=17), side_loaf(1, zed=16), side_loaf(1, zed=15),
                   side_loaf(0, zed=14), side_loaf(0, zed=13), side_loaf(1), side_loaf(1)], 2, True),
        'happy': ([sitting(lift=2, **happy_eyes), sitting(lift=3, **happy_eyes, heart=1),
                   sitting(lift=3, **happy_eyes, heart=0), sitting(lift=2, **happy_eyes, heart=0),
                   sitting(**happy_eyes, heart=0), sitting(**happy_eyes, heart=0),
                   sitting(**happy_eyes), sit], 10, False),
        'jump': ([sitting(crouch=2), sitting(lift=2, breathe=1), sitting(lift=3), sitting(lift=1),
                  sitting(crouch=1), sit], 12, False),
        'walk': ([walking(0), walking(1), walking(2), walking(3)], 8, True),
    }


# --- side loaf: lying down, head at the front, long body behind -----------------

def side_loaf(breathe=0, eyes='closed', zed=None):
    """The loaf seen from the side, like take 3: head facing you at the front
    (left), a long low rounded body behind it, paws tucked, tail curled along
    the bottom."""
    s = Sprite()
    base = GROUND
    # the body: a long rounded loaf resting on the ground
    body = stroke([(15, base - 6 - breathe * 0.5), (24, base - 6 - breathe * 0.5)], 6.5 + breathe * 0.5) \
        | rect(9, base - 5, 28, base)
    # cut flat at the front, where the head and paws hide it
    body &= rect(13, 0, W - 1, base)
    s.shape(body)
    top = base - 12 - breathe
    s.where(body, lambda x, y: y < top + 4 and x > 16, 'c')  # patch along the back
    s.where(body, lambda x, y: x > 26 and top + 4 <= y < base - 2, 'c')  # the haunch
    # the tail, curled forward along the bottom of the body
    s.shape(stroke(curve((30, base - 2), (27, base - 0.5), (15, base - 1.5)), 1.2), 'q')
    # the head, in front of the body
    cx, cy = 8.5, base - 9 - breathe
    left = triangle((cx - 7, cy - 9), (cx - 8, cy - 1), (cx - 1.5, cy - 4.5))
    right = triangle((cx + 7, cy - 9), (cx + 8, cy - 1), (cx + 1.5, cy - 4.5))
    s.shape(left, 'q')
    s.shape(right, 'q')
    s.where(left, lambda x, y: cx - 7 <= x <= cx - 5 and cy - 7 <= y <= cy - 4, 'p')
    s.where(right, lambda x, y: cx + 4 <= x <= cx + 6 and cy - 7 <= y <= cy - 4, 'p')
    head = ellipse(cx, cy, 8, 6.5)
    s.shape(head)
    s.where(head, lambda x, y: y < cy - 3 or (y < cy - 1 and abs(x + 0.5 - cx) < 1.5), 'c')
    s.where(head, lambda x, y: (x < cx - 5.5 or x > cx + 5.5) and cy - 3 <= y < cy + 1, 'c')
    s.where(head, lambda x, y: (x - cx) ** 2 / 6 + (y - (cy + 2.5)) ** 2 / 3 <= 1, 'm')
    ey = round(cy)
    for x in (round(cx - 4.5), round(cx + 2.5)):
        if eyes == 'open':
            s.dots({(x, ey - 1), (x + 1, ey - 1), (x, ey), (x + 1, ey)}, 'y')
        else:
            s.dots({(x - 1, ey), (x, ey), (x + 1, ey), (x + 2, ey)}, 'k')
    s.dots({(cx - 6.5, ey + 2), (cx - 5.5, ey + 2), (cx + 4.5, ey + 2), (cx + 5.5, ey + 2)}, 'b')
    nx = round(cx - 0.5)
    s.dots({(nx, ey + 1), (nx + 1, ey + 1)}, 'p')
    s.dots({(nx - 1, ey + 2), (nx, ey + 3), (nx + 1, ey + 3), (nx + 2, ey + 2)}, 'k')
    # two front paws tucked under the chin
    for px in (cx - 3, cx + 2):
        s.shape(ellipse(px + 1.5, base - 1.5, 2.2, 1.6))
    if zed is not None:
        stamp(s, ZED, 18, zed)
    return s
