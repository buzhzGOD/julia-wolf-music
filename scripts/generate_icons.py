"""Generate the two PNG sizes required by Chromium installability."""

import math
import struct
import zlib
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PURPLE = (115, 98, 216, 255)
LIME = (215, 238, 100, 255)
WHITE = (247, 247, 242, 255)


def png(size):
    pixels = bytearray(PURPLE * (size * size))

    def set_pixel(x, y, color):
        if 0 <= x < size and 0 <= y < size:
            offset = (y * size + x) * 4
            pixels[offset:offset + 4] = bytes(color)

    def circle(cx, cy, radius, width, color):
        inner, outer = (radius - width / 2) ** 2, (radius + width / 2) ** 2
        for y in range(max(0, int(cy - radius - width)), min(size, int(cy + radius + width + 1))):
            for x in range(max(0, int(cx - radius - width)), min(size, int(cx + radius + width + 1))):
                distance = (x - cx) ** 2 + (y - cy) ** 2
                if inner <= distance <= outer:
                    set_pixel(x, y, color)

    def line(x1, y1, x2, y2, width, color):
        radius = width / 2
        dx, dy = x2 - x1, y2 - y1
        length_sq = dx * dx + dy * dy
        for y in range(max(0, int(min(y1, y2) - radius - 1)), min(size, int(max(y1, y2) + radius + 2))):
            for x in range(max(0, int(min(x1, x2) - radius - 1)), min(size, int(max(x1, x2) + radius + 2))):
                t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / length_sq))
                if math.hypot(x - x1 - t * dx, y - y1 - t * dy) <= radius:
                    set_pixel(x, y, color)

    scale = size / 512
    circle(256 * scale, 256 * scale, 194 * scale, 3 * scale, LIME)
    # Geometric J mark.
    line(166 * scale, 166 * scale, 324 * scale, 166 * scale, 42 * scale, LIME)
    line(303 * scale, 166 * scale, 303 * scale, 280 * scale, 42 * scale, LIME)
    line(303 * scale, 280 * scale, 276 * scale, 322 * scale, 42 * scale, LIME)
    line(276 * scale, 322 * scale, 224 * scale, 322 * scale, 42 * scale, LIME)
    line(224 * scale, 322 * scale, 197 * scale, 294 * scale, 42 * scale, LIME)
    # Compact W mark, in the lower counter of the J.
    for (x1, y1), (x2, y2) in zip([(211, 348), (232, 390), (256, 360), (280, 390)], [(232, 390), (256, 360), (280, 390), (301, 348)]):
        line(x1 * scale, y1 * scale, x2 * scale, y2 * scale, 13 * scale, WHITE)
    circle(372 * scale, 140 * scale, 23 * scale, 46 * scale, LIME)

    rows = b"".join(b"\0" + pixels[y * size * 4:(y + 1) * size * 4] for y in range(size))

    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xffffffff)

    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B", size, size, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")


for dimension, filename in ((180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")):
    (ROOT / "icons" / filename).write_bytes(png(dimension))

image = png(256)
header = struct.pack("<HHH", 0, 1, 1)
entry = struct.pack("<BBBBHHII", 0, 0, 0, 0, 1, 32, len(image), 22)
(ROOT / "icons" / "icon.ico").write_bytes(header + entry + image)
