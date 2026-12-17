# Braga Open City

Never present the stylised reconstruction as suitable for navigation, cadastral use or survey measurement.

When a bug is fixed, a test and / or invariant must be added to ensure that bug is permanently gone, from every component.

When adding something to the map, the final validation must include the verification of a high resolution in-game capture.

## Building text

Only add text to a building when its real-life counterpart has that text. Do not
invent signs, lettering, numbers, or other text. When text is present, reproduce
it as closely as possible to the real counterpart, including its wording,
placement, style, and scale, using the available reference imagery.

## Reference imagery

Street-level references are kept in `.cache/av-refs/` and are gitignored on
purpose: no photograph ships with the game.

- `solnascente/` — full-resolution KartaView frames (June 2021, August 2024)
  with `manifest.json`.
- `houses/` — one crop per modelled house, `houses/mapillary/<osm id>.jpg`
  (September 2025 view), `houses/frames/` (whole KartaView frame, footprint
  boxed) and `README.md` with the per-house index.
- `solnascente/user/` — owner-supplied Street View and aerial shots of house
  33. Google imagery: study only, never publish or commit it.

**Mapillary token.** A read-only Mapillary client token is stored at
`.cache/mapillary/token` (`MLY|...`). Read it inside commands; never print it,
paste it into a transcript, or commit it. The file is gitignored. If it is
missing, ask the owner for a client token from
`https://www.mapillary.com/dashboard/developers` (Register Application, read
scope, copy from the token column).

**Pulling street imagery.** Only Mapillary's 29 September 2025 panorama pass
covers the whole street; every other sequence is sparse or stops at the Rua da
Corredoura junction. Query the panoramas, then cut rectilinear views out of
them:

1. `node .cache/mapillary/tight.mjs .cache/mapillary/token` — images in the
   street bounding box with `is_pano`, heading and timestamp.
2. `node .cache/mapillary/filter.mjs` — keeps those within 17 m of the
   centreline as `near2.json`.
3. `node .cache/mapillary/panos.mjs` — downloads the 2025 panoramas.
4. `python .cache/mapillary/houseviews.py` — writes one 1600×1000 view per
   modelled house to `.cache/av-refs/houses/mapillary/` plus a contact sheet.
   `extract.py` holds the equirectangular-to-pinhole projection and the bearing
   helper.

KartaView's API is `https://api.kartaview.org/2.0/photo/` (`?sequenceId=`, or
`?lat=&lng=&radius=`); `api.openstreetcam.org` no longer resolves. Its coverage
here is sparse, so use it for the 2021 state, not for completeness. The centre
line of the street is OSM way 159144315.
