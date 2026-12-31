"""Rebuild the offline DGT reference from a local 50 cm bare-earth GeoTIFF.

See terrain.md for the source, attribution, coordinate frame and edition.
This optional data preparation step is independent of normal game builds.
"""
import argparse
import gzip
import json
from pathlib import Path
import struct

import numpy as np
from pyproj import Transformer
import rasterio
from rasterio.windows import Window
from scipy.ndimage import map_coordinates


ROOT = Path(__file__).parent
STEP = 3
# One ring of streamed detail and four of distant scenery (skyline.mjs).
RINGS = 5


def prepare(path, output):
    world = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    district, cell = world["district"], world["cellSize"]
    west, north = ((district[k] - RINGS) * cell for k in ("west", "north"))
    east, south = ((district[k] + RINGS) * cell for k in ("east", "south"))
    xs, zs = np.arange(west, east + 1, STEP), np.arange(north, south + 1, STEP)
    if xs[-1] != east or zs[-1] != south:
        raise ValueError("Unaligned district")
    project = Transformer.from_crs(4326, 3763, always_xy=True)
    grid = np.empty((len(zs), len(xs)), dtype=np.float32)
    with rasterio.open(path) as src:
        if (src.transform.a != .5 or src.transform.e != -.5 or src.transform.b or src.transform.d
                or not src.crs or "3763" not in src.crs.to_wkt() or "5780" not in src.crs.to_wkt()):
            raise ValueError("Expected north-up PT-TM06 + Cascais height at 50 cm")
        for j in range(0, len(zs), 64):
            x, z = np.meshgrid(xs, zs[j:j+64])
            # Invert the snapshot projection, then sample at pixel centres.
            e, n = project.transform(-8.425 + x / 83427.9, 41.55 - z / 111062.1)
            col, row = (~src.transform) * (e, n)
            left, top = int(col.min()) - 4, int(row.min()) - 4
            width, height = int(col.max()) - left + 5, int(row.max()) - top + 5
            if left < 0 or top < 0 or left + width > src.width or top + height > src.height:
                raise ValueError("Missing coverage of the district or its scenery ring")
            data = src.read(1, window=Window(left, top, width, height), masked=True)
            if np.ma.is_masked(data) or not np.isfinite(data).all():
                raise ValueError("Missing DGT heights")
            col, row = col - left - .5, row - top - .5
            # A single bad return can otherwise raise a vertex by a storey.
            # The median over a one-metre disc retains a plane's centre height.
            samples = [map_coordinates(data, [row + dz, col + dx], order=1, prefilter=False)
                       for dz in range(-2, 3) for dx in range(-2, 3) if dx*dx + dz*dz <= 4]
            grid[j:j+64] = np.median(samples, axis=0)

    cm = np.rint(grid.astype(np.float64) * 100)
    if not (cm.min() > 0 and cm.max() < 65535):
        raise ValueError("Heights outside the Braga encoding range")
    # Unsigned centimetres above Cascais, first differences modulo 65536 per row.
    delta = np.diff(cm.astype("<u2"), axis=1, prepend=np.zeros((len(zs), 1), dtype="<u2"))
    header = struct.pack("<4siiIII", b"MDT1", west, north, STEP, len(xs), len(zs))
    output.write_bytes(gzip.compress(header + delta.astype("<u2").tobytes(), mtime=0))
    print(output, grid.shape, float(grid.min()), float(grid.max()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raster", help="DGT MDT-50cm mosaic or a pixel-aligned clip")
    parser.add_argument("--out", type=Path, default=ROOT / "braga-mdt.bin.gz")
    args = parser.parse_args()
    prepare(args.raster, args.out)
