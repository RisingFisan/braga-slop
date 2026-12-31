# Shared building walls

The [import pass](../compiler/party-walls.mjs) marks exterior edges that meet a
neighbour for their entire length. A party wall still has its full solid
panel, including any blank gable above a lower adjoining building. The
[building baker](../src/buildings.ts) skips decorative doors, glazing,
shopfronts, balconies, trim and base courses on that edge. Roof geometry,
footprint collision and entrance routing stay independent of these tags.

The importer compares the snapshot's exact decimetre coordinates. It
groups collinear edges by integer direction and offset, then checks that
the buildings' interiors lie on opposite sides, regardless of polygon
winding. Adjoining pieces may cover an edge together. A gap of even one
decimetre keeps the original treatment on the longer edge. The shorter
edges can still be fully covered. This is an inference from the footprint,
not a survey of which walls share construction.

Both envelopes must overlap by at least 2.4 m above the higher of the
two maximum ground samples. The importer sets the building base at the
midpoint of its terrain range, so the high bound is twice the base minus
the low bound. This conservative test can leave decorations on steep sites.
It uses imported heights. Height edits do not turn a shared boundary into
an open street. The blank panel always follows the edited eave.

The comparison excludes landmark and venue hosts and does not process
courtyard rings. An authored split frontage takes priority at bake time.
Approximate joins, off-grid footprints and partially exposed walls retain
their details. A visible sliver at the end of a shared wall can therefore
leave a full set of decorative features on the original longer span.

Line buckets live for a single cell. The importer puts the same building
into every cell touched by its bounds. A coverage decision follows the
snapshot row into all its copies, including those loaded after eviction.
The sorted edge indices are internal build data. They are never keys for
reviewed edits or player saves.

## Measurement on 29 December 2026

The [optional measurement](../test/party-walls.test.mjs) reads the offline
cell package and its own reviewed edits. It bakes one unique building row
at a time with and without the edge tags and compares positions, normals,
colours and indices. The reviewed rows and the nine cells around Sé are
overlapping subsets of the playable district.

| Scope | Rows | Rows tagged | Edges | Original triangles | Removed | Array bytes saved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Playable district | 5,555 | 2,898 | 5,334 | 4,159,255 | 738,618 (17.8%) | 62,043,912 |
| Reviewed façades | 125 | 105 | 218 | 575,454 | 199,804 (34.7%) | 16,783,536 |
| Sé window | 311 | 245 | 526 | 452,890 | 106,548 (23.5%) | 8,950,032 |

The tags accounted for 80,388 bytes of unescaped JSON across all cell
copies. The district totals sum geometry over the entire playable area.
Only nearby detail is resident during play. These figures do not measure
frame rate, driver allocations or total process memory.

After building the offline world, run from the repository root in PowerShell.

```powershell
$env:PARTY_WALL_STATS='1'
node --max-old-space-size=128 --test remake/test/party-walls.test.mjs
Remove-Item Env:PARTY_WALL_STATS
```
