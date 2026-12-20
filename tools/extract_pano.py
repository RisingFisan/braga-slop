"""Cut rectilinear views out of a Mapillary equirectangular panorama.

The pano image is 360 x 180 degrees. --heading is the compass angle of the
panorama centre (from candidates.json / Mapillary compass_angle); --bearing is
the compass direction to look towards. Requires numpy and Pillow.

Examples:
  python tools/extract_pano.py pano.jpg --heading 230 --bearing 45 --out view.jpg
  python tools/extract_pano.py pano.jpg --heading 230 --bearings 0,45,90,135,180,225,270,315 --out-prefix view
"""
import argparse
import math
import pathlib
import numpy as np
from PIL import Image


def extract(path, heading, bearing, hfov=75.0, pitch=2.0, w=1400, h=800):
    """Rectilinear view looking along `bearing` (compass degrees)."""
    pano = Image.open(path).convert("RGB")
    W, H = pano.size
    src = np.asarray(pano, dtype=np.float32)

    xs = np.arange(w, dtype=np.float32) - w / 2 + 0.5
    ys = h / 2 - np.arange(h, dtype=np.float32) + 0.5
    X, Y = np.meshgrid(xs, ys)
    f = (w / 2) / math.tan(math.radians(hfov) / 2)

    yaw = np.arctan2(X, f)
    elev = np.arctan2(Y, np.sqrt(X * X + f * f))

    lon = np.radians(bearing - heading) + yaw
    lat = elev + math.radians(pitch)

    u = ((lon / (2 * math.pi) + 0.5) % 1.0) * W - 0.5
    v = (0.5 - lat / math.pi) * H - 0.5

    # Bilinear sample with the seam wrapped in u and the poles clamped in v.
    x0 = np.floor(u).astype(np.int32) % W
    x1 = (x0 + 1) % W
    y0 = np.clip(np.floor(v).astype(np.int32), 0, H - 1)
    y1 = np.clip(y0 + 1, 0, H - 1)
    fx = (u - np.floor(u))[..., None]
    fy = (v - np.floor(v))[..., None]
    top = src[y0, x0] * (1 - fx) + src[y0, x1] * fx
    bot = src[y1, x0] * (1 - fx) + src[y1, x1] * fx
    out = np.clip(top * (1 - fy) + bot * fy, 0, 255).astype(np.uint8)
    return Image.fromarray(out)


def bearing_between(a, b):
    """Compass bearing from a=(lat,lon) to b=(lat,lon)."""
    dx = (b[1] - a[1]) * math.cos(math.radians(a[0]))
    dy = b[0] - a[0]
    return (math.degrees(math.atan2(dx, dy)) + 360) % 360


def parse_numbers(text, label):
    try:
        return [float(part.strip()) for part in str(text).split(",") if part.strip()]
    except ValueError as error:
        raise argparse.ArgumentTypeError(f"{label} must be comma-separated numbers.") from error


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", help="Equirectangular panorama image.")
    parser.add_argument("--heading", type=float, required=True, help="Compass angle of the panorama centre (degrees).")
    parser.add_argument("--bearing", type=float, help="Compass direction to look towards (degrees).")
    parser.add_argument("--bearings", type=str, help="Comma-separated bearings for multiple views.")
    parser.add_argument("--out", type=str, help="Output image for a single --bearing view.")
    parser.add_argument("--out-prefix", type=str, help="Output prefix for --bearings views (writes <prefix>-<bearing>.jpg).")
    parser.add_argument("--fov", type=float, default=75.0, help="Horizontal field of view in degrees (default 75).")
    parser.add_argument("--pitch", type=float, default=2.0, help="Camera pitch in degrees (default 2).")
    parser.add_argument("--width", type=int, default=1400, help="Output width in pixels (default 1400).")
    parser.add_argument("--height", type=int, default=800, help="Output height in pixels (default 800).")
    args = parser.parse_args()

    if args.bearings is not None:
        if not args.out_prefix:
            parser.error("--bearings requires --out-prefix.")
        bearings = parse_numbers(args.bearings, "--bearings")
        if not bearings:
            parser.error("--bearings cannot be empty.")
        prefix = pathlib.Path(args.out_prefix)
        prefix.parent.mkdir(parents=True, exist_ok=True)
        for bearing in bearings:
            label = f"{int(round(bearing)):03d}"
            out = prefix.parent / f"{prefix.name}-{label}.jpg"
            extract(args.image, args.heading, bearing, args.fov, args.pitch, args.width, args.height).save(out, quality=90)
            print(out)
        return
    if args.bearing is None or not args.out:
        parser.error("Provide --bearing and --out, or --bearings and --out-prefix.")
    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    extract(args.image, args.heading, args.bearing, args.fov, args.pitch, args.width, args.height).save(out, quality=90)
    print(out)


if __name__ == "__main__":
    main()
