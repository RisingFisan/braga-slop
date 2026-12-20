# Packed city format

A sketch for replacing `assets/city.json.gz` with a packed binary container. The
Python pipeline keeps producing `city.json`; a Node packer turns it into the
shipped blob. No game logic changes are required for the first phase, only the
loader and the places that index the data by name.

## What the payload costs today

| Section | Entries | Note |
| --- | ---: | --- |
| `buildings` | 58,401 | id, type, floors, height, rings, basement flag |
| `roads` | 21,025 | kind, width, style, flags, name index, points |
| `areas` | 8,656 | kind + rings |
| `water` | 1,998 | header fields + rings |
| `points` | 54,147 | triples of `[kind, x, z]` in decimetres |
| `crosswalks` | 1,521 | quads of integers |
| `forecourts` | 57 | rings |
| `streets` | 13,819 | 6 numbers + 3 strings each, keyed by road index |
| `businesses` / `services` | 866 / 126 | small records with strings |
| `streetscape` | 4,034 | stops, signs, districts, looks, directions, outlets, rows, racks |
| `paving` | 12,631 | already-binary tiles, base64-encoded |
| `names` | 2,889 | street names |
| `meta`, `infill`, `levelEstimates` | — | street metadata, counts, 3-bit floor estimates |

Measured on this machine, `index.html?test`:

- `city.json.gz` is 9.06 MB; the inflated JSON is 17.82 MB and holds 1.70M numbers
  plus 8.84M characters of strings, 8.58M of which are the base64 paving tiles.
- `JSON.parse` takes 38–78 ms, but the 17.8 MB string it comes from is the real
  cost: JS heap is 415–712 MB after boot.
- The container is base64-embedded, so `index.html` carries 12.08 MB of text for
  the map alone.
- The paving payload decodes to 6.57 MB of bytes but is stored as 8.58 MB of
  base64. There is no reason to base64 it inside a binary blob.

A prototype packing pass (all integers as int32, strings as UTF-8, object keys as
numbers) gives 16.32 MB raw / **7.69 MB gzip**, against 17.82 MB raw / 9.06 MB
gzip today. Delta-encoding ring coordinates as zigzag varints brings the same
pass to 10.53 MB raw / **6.76 MB gzip**, about 25% smaller than the current
payload. A real encoder with shared string deduplication should land in the same
range.

## What this does and does not fix

It removes the parse and the 284k intermediate arrays/objects, cuts the file by
roughly 15–30%, and lets the loader hand typed-array views straight to `World`.
It does **not** reduce frame time or the multi-second boot: the CPU profile shows
boot is dominated by `geometry.js` facade building (`finish2`, `vert`, `circle4`)
and world indexing, and frame time by per-object WebGL bind/uniform work. Those
need batching, LOD and deferred generation, not a different data format.

## Road, area and point fields

The unpacked section schema is produced by `tools/city.py`. The fields most
often needed when querying the snapshot are:

- `roads[i]` = `[kind, width_dm, style, flags, nameIndex, points]`.
- `areas[i]` = `[kind, rings]`; kinds: `0` pedestrian/square, `1` water,
  `2` wood, `3` grass/garden, `4` farmland, `5` urban land, `6` parking,
  `7` pitch, `8` flowerbed, `9` fountain.
- `points` triples = `[kind, x_dm, z_dm]` in decimetres; kinds: `0` broadleaf
  tree, `1` needleleaf tree, `2` street lamp, `3` crossing, `4` bus stop,
  `5` traffic signals, `6` stop sign, `7` bench, `8` fountain, `9` drinking
  water.
- Road `kind`: `0` motorway, `1` primary/secondary/trunk, `2` tertiary/
  unclassified, `3` residential/living street, `4` service/raceway, `5` track,
  `6` pedestrian, `7` cycleway, `8` footway/path, `9` steps, `10` waterway,
  `11` railway, `12` runway/taxiway.

### Road `flags` bitfield

| Bit | Value | Meaning |
| ---: | ---: | --- |
| 0 | 1 | One-way (`oneway=yes/1/-1`, motorway or `junction=roundabout`) |
| 1 | 2 | Bridge |
| 2 | 4 | Tunnel (covered passages excluded) |
| 3 | 8 | `junction=roundabout` — circulation way of a roundabout |
| 4 | 16 | Covered passage (`tunnel=building_passage` or `covered=yes`) |
| 5 | 32 | Raceway/track |

`streets[roadIndex]` holds the surveyed lane attributes as
`[lanes, forwardLanes, sidewalkSides, surfaceMaterial, info, maxspeed, ref, turnLanes, backTurnLanes]`.
`sidewalkSides` packs the left side in its low two bits and the right side in
the next two bits (`0` unset, `1` yes/footway, `2` no, `3` separate).
`surfaceMaterial` indexes the material list in `tools/city.py` (`0` unset,
`1` asphalt, `2` sett, `3` paving stones, `4` concrete, etc.).

`info` is a second bitfield:

| Bit | Value | Meaning |
| ---: | ---: | --- |
| 0 | 1 | `lane_markings=yes` |
| 1 | 2 | `lane_markings=no` |
| 2 | 4 | `footway=sidewalk` |
| 3 | 8 | `*_link` road |
| 4 | 16 | `service=parking_aisle` |
| 5 | 32 | `footway=traffic_island` |
| 6 | 64 | `lit=yes` |
| 7 | 128 | `access=private` |
| 8 | 256 | `junction=circular` |

Most original OSM tags are intentionally dropped from the packed snapshot.
When tags such as names, lanes, surface, access or opening hours are needed,
query the cached OSM extract `.cache/data.jsonl` (JSONL rows
`[kind, id, tags, geometry]`, regenerated by `tools/extract.py` from
`.cache/braga.osm.pbf` and consumed by `tools/city.py` and `tools/paving.py`)
or read the generator in `tools/city.py`.

## Container

```
0   char[4]  "BOC1"
4   u16      version
6   u16      section count
8   table[]  { u16 id, u16 align, u32 offset, u32 length, u32 crc32 }
... payload (little-endian, each section 4-byte aligned)
```

Every section is self-describing enough for its accessor. Strings live in one
UTF-8 blob indexed by `u32` offsets, so numbers and text can be decoded
separately, and a section can be skipped without touching its bytes.

## Section encodings

- **rings** (buildings, areas, water, forecourts): `u16 ringCount`, then per ring
  `u32 vertexCount`, then coordinates. Store centimetres as zigzag varints of the
  delta from the previous vertex; the first vertex is an absolute `i32`. This
  keeps random access workable at ring granularity and shrinks the largest text
  section by an order of magnitude before gzip.
- **buildings**: `u32[]` ids, `u8[]` types, `u8[]` floors, `u16[]` heights in
  centimetres, `u8[]` basement flags, `u32[]` ring offsets. Accessor
  `building(i)` returns the same six-field tuple the current loop destructures.
- **roads**: `u8[]` kind, `u16[]` width in decimetres, `u8[]` style, `u8[]` flags,
  `u32[]` name index, ring table for points.
- **points**: `Int32Array` triples, exactly as today.
- **streets / meta / names**: `u32[]` key index, numeric columns, string table.
- **businesses / services**: columnar — numeric columns as `Float64Array`
  (coordinates are fractional), string columns as `u32` indexes into the table.
- **streetscape**: one table per array; `stops` and `outlets` become
  `[x, z, nameIdx, kindIdx, flags]` columns.
- **paving**: keep the existing tile bytes verbatim. Store
  `i32[] tileI`, `i32[] tileJ`, `u32[] offset`, `u32[] length` and one byte blob.
  The decoder reads a `Uint8Array` instead of calling `atob`, which also removes
  the 12 MB base64 wrapper from the HTML.
- **levelEstimates**: 3 bits per building, as the current digits allow 0–5.
- **crosswalks**: `Int32Array` quads.

## Loader

A proposed `src/world/packed.js` exports `openPacked(bytes)` returning `{section(id), string(i)}`,
where numeric sections are typed-array views into the decoded buffer (no copy).

[The offline loader](src/game/unpack.js) currently does:

```js
const city=JSON.parse(strFromU8(readPacked(document.getElementById('city').textContent.trim())));
return new World(city,new Int16Array(...));
```

That becomes:

```js
const packed=openPacked(readPacked(document.getElementById('city').textContent.trim()));
return new World(packed,new Int16Array(...));
```

`World` then reads `packed.buildings.ids[i]`, `packed.rings.ring(...)` and so on.
Start with the decoding loops in [World](src/world/world.js). Keep a thin
adapter during migration for consumers of the old tuple shape, including the
[snapshot validator](verification/snapshot.mjs).

## Build and packaging

1. `tools/pack-city.mjs` reads `assets/city.json.gz`, writes a derived
   `.cache/city.bin` plus a report (section sizes, checksums). The output is
   deterministic and gitignored, so `assets/city.json.gz` stays the single source
   of truth and the release zip does not carry a second 7 MB copy.
2. `tools/build.mjs` runs the packer when the intermediate is missing, then
   embeds it in place of `city.json.gz`, keeping the existing gzip-in-base64 trick.
3. `npm run package` keeps shipping `assets/city.json.gz` as the reproducible
   source; only `index.html` carries the packed blob.

### The database download is a real constraint

**Settings → About → Map database** currently downloads the embedded
`city.json.gz` verbatim ([main.js](src/main.js), `case 'database'`),
and `tests/browser.mjs` asserts the downloaded bytes equal `assets/city.json.gz`.
Two options:

- **Keep the download contract**: serialize the packed sections back to the same
  JSON shape on demand (`CompressionStream('gzip')`), so the user still gets
  `city.json.gz`. Costs a few hundred milliseconds only when clicked.
- **Change the contract**: ship `city.bin.gz` and update the settings text, the
  licence notes and the download test. Simpler, but it changes what users receive
  and needs a wording review for the ODbL attribution.

Pick one before writing the packer; the rest of the migration is independent.

## Migration order

1. Write the packer and a round-trip test that decodes every section and compares
   it with the source JSON (types, counts, values).
2. Add `packed.js` and switch `unpack()` behind a flag.
3. Convert `World` and its spatial index to the typed views.
4. Compare generated geometry against the current build by hashing the first N
   position/normal/uv values of the settled start tile and of three teleports.
   The hash must match exactly; this is the visual regression gate.
5. Update build, download, tests and documentation.

## Verification

- `npm test` and `npm run test:routes` must pass unchanged.
- `npm run test:browser` covers the database download and the offline release.
- A new `tests/packed.test.mjs` round-trips the container and checks section
  boundaries, alignment and CRC.
- Re-run `node tools/profile.mjs` and `--cpu`: `inflt`/`atob`/parse should drop,
  while boot-to-loop and frame p95 stay within noise. If frame time changes,
  something in the loader is copying.
