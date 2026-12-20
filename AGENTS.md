# Braga Open City

Never present the stylised reconstruction as suitable for navigation, cadastral use or survey measurement.

When a bug is fixed, a test and / or invariant must be added to ensure that bug is permanently gone, from every component.

When adding something to the map, validate with an in-game capture at 1280×720
or larger using `npm run capture -- --at <x,z> ...` (see
[DEVELOPMENT.md](DEVELOPMENT.md#capturing-the-game)). Use `--aerial` or
`--orbit` when the change needs a top-down or all-angle check.

## City-wide street realism

For street reconstruction, read [STREETS.md](STREETS.md) and run
`node tools/street-progress.mjs` before choosing work. Update the affected
records and the next action before ending the session, then rerun the report.
When reference images are unavailable, ask the user for the missing views.
Keep completed checks in `review` until the user explicitly approves the
street. Follow the approval and reopening rules in [STREETS.md](STREETS.md).

## Lettering and signs

Add text only where the real counterpart shows that text, and reproduce its
visible wording, placement, style and scale from reference imagery. Check
small print from a zoomed reference before authoring it. This applies to
buildings, shop signs, billboards, hoardings, vehicles and flags. If no
reference shows clear copy, model the sign or graphic without text.

## Reference imagery

Street-level references are kept in `.cache/` and are gitignored on purpose:
no photograph ships with the game. Reusable capture and reference helpers live
in `tools/`; legacy scratch scripts in `.cache/mapillary/` are not a source of
truth. See [DEVELOPMENT.md](DEVELOPMENT.md#reference-imagery-and-local-cache)
for the local cache map.

- `.cache/av-refs/solnascente/` — full-resolution KartaView frames (June 2021,
  August 2024) with `manifest.json`.
- `.cache/av-refs/houses/` — one crop per modelled house,
  `houses/mapillary/<osm id>.jpg` (September 2025 view), `houses/frames/`
  (whole KartaView frame, footprint boxed) and `README.md` with the per-house
  index.
- `.cache/av-refs/solnascente/user/` — owner-supplied Street View and aerial
  shots of house 33. Google imagery: study only, never publish or commit it.

**Mapillary token.** A read-only Mapillary client token is stored at
`.cache/mapillary/token` (`MLY|...`). Read it inside commands; never print it,
paste it into a transcript, or commit it. The file is gitignored. If it is
missing, ask the owner for a client token from
`https://www.mapillary.com/dashboard/developers` (Register Application, read
scope, copy from the token column).

**Pulling street imagery anywhere in Braga.** Mapillary's 2025+ panorama and
flat passes cover the wider city; use the committed helpers rather than
highway/street-specific scratch scripts:

1. `npm run refs -- --at <x,z> --radius 80 --kind any` (or
   `node tools/mapillary.mjs ...`) converts game coordinates to latitude and
   longitude, queries nearby panoramas and flat photos, and writes
   `candidates.json` plus thumbnails to `.cache/refs/<slug>/`. The token stays
   inside the script.
2. Inspect thumbnails before extracting views. Skip tunnel, underpass,
   bus-interior or vehicle-mounted frames that do not show the street surface,
   and prefer candidates whose `aim` faces the target.
3. Cut pinhole views from a chosen panorama with
   `python tools/extract_pano.py <pano.jpg> --heading <compass_angle> --bearing <view_bearing> --out <view.jpg>`,
   or `--bearings 0,45,90,135,180,225,270,315 --out-prefix <dir>/view` for a
   set. `--heading` is the panorama centre compass angle from
   `candidates.json`; `--bearing` is the direction to look towards.

For the Rua do Sol Nascente house batch, the cached 29 September 2025 panorama
panos and KartaView frames are `.cache/mapillary/site-panos/`/`views/` and
`.cache/av-refs/houses/`; legacy generators in `.cache/mapillary/` (`tight.mjs`,
`filter.mjs`, `panos.mjs`, `houseviews.py`) remain scratch helpers only.

KartaView's API is `https://api.kartaview.org/2.0/photo/` (`?sequenceId=`, or
`?lat=&lng=&radius=`); `api.openstreetcam.org` no longer resolves. Its coverage
here is sparse, so use it for the 2021 state, not for completeness. The centre
line of the street is OSM way 159144315.
