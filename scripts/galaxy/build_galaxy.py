"""Bakes the last warp's backdrop: "Galaxy Collision 1 - Milky Way x Andromeda" by ADITYA 3D (CC BY 4.0).

The source .glb is a point cloud whose n-body collision is stored as morph targets.
This keeps every other star and every other frame, quantizes positions to one byte
per axis and gzips the lot. Star colours are the author's, unchanged.

    python3 scripts/galaxy/build_galaxy.py path/to/MW_Andromeda_Instant_Merger_20s.glb

Output: public/models/galaxy.bin.gz, read by src/features/game/world/galaxy.ts.

Format (little endian), before gzip:
    'GLXY'  u32 stars  u32 frames  f32 seconds  f32 min[3]  f32 size[3]
    u8 rgb[stars * 3]
    u8 xyz[frames * stars * 3]   each axis is min + value / 255 * size
"""

import array
import gzip
import json
import struct
import sys
from pathlib import Path

STAR_STRIDE = 2
FRAME_STRIDE = 2

OUT = Path(__file__).resolve().parents[2] / "public" / "models" / "galaxy.bin.gz"


def read_glb(path):
    data = Path(path).read_bytes()
    json_length = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + json_length])
    bin_start = 20 + json_length + 8

    def accessor(index, fmt, width):
        acc = gltf["accessors"][index]
        view = gltf["bufferViews"][acc["bufferView"]]
        start = bin_start + view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        return array.array(fmt, data[start : start + acc["count"] * width * array.array(fmt).itemsize])

    primitive = gltf["meshes"][0]["primitives"][0]
    base = accessor(primitive["attributes"]["POSITION"], "f", 3)
    colors = accessor(primitive["attributes"]["COLOR_0"], "B", 4)
    # Target k is the offset for keyframe k + 1, played one after another at an even pace.
    frames = [base] + [
        array.array("f", (b + d for b, d in zip(base, accessor(t["POSITION"], "f", 3))))
        for t in primitive["targets"]
    ]
    times = accessor(gltf["animations"][0]["samplers"][0]["input"], "f", 1)
    return frames, colors, times[-1]


def main(source):
    frames, colors, seconds = read_glb(source)
    frames = frames[::FRAME_STRIDE]
    count = len(frames[0]) // 3
    stars = range(0, count, STAR_STRIDE)

    lows = [min(min(f[axis::3]) for f in frames) for axis in range(3)]
    sizes = [max(max(f[axis::3]) for f in frames) - lows[axis] for axis in range(3)]

    out = bytearray(b"GLXY")
    out += struct.pack("<IIf3f3f", len(stars), len(frames), seconds, *lows, *sizes)
    for i in stars:
        out += bytes(colors[i * 4 : i * 4 + 3])
    for frame in frames:
        for i in stars:
            for axis in range(3):
                out.append(round((frame[i * 3 + axis] - lows[axis]) / sizes[axis] * 255))

    OUT.write_bytes(gzip.compress(bytes(out), 9))
    print(f"{len(stars)} stars x {len(frames)} frames, {seconds:.1f}s -> {OUT} ({OUT.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main(sys.argv[1])
