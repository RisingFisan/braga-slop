# Rua do Souto and the approach from Rua do Cabido

**2026-12-29 · Remake only · Visual audit active**

Start at Rua do Cabido, follow Rua Dom Diogo de Sousa past the church to
Largo do Paço, continue along Rua do Souto and look out towards Praça da
República from A Brasileira. This pass covers the visible façades on that walk.
The source snapshot, the original game's approvals and the behaviour track
are unchanged. Full street review and owner approval remain open.

## Route and limits

Coordinates below are game metres, east along X and south along Z.
Road numbers and fingerprints come from `node tools/street-progress.mjs --inventory`.
The [centre walk](manifest.json) links the following sections.

| Road | Fingerprint | Extent checked for frontages |
| --- | --- | --- |
| 9975 · Rua Dom Diogo de Sousa | `ec9967158bb0ab46` | From Rua do Cabido 11323 at (−222.4, −45.3), past Rua da Misericórdia 1555 at (−173.2, −52.5) and the short 16754 spur to 7542 at (−154, −54.5), to Rua Nossa Senhora do Leite 330 at (−134.3, −57.2). The west continuation 9974 lies outside this pass. |
| 307 · Rua do Souto | `362cbddf1caa6336` | From Leite to the crossing of Rua Doutor Justino Cruz 308 and Rua Francisco Sanches 7203 at (−33.6, −72.3). Includes both sides of the opening at Largo do Paço. |
| 16753 · Rua do Souto | `d3ccfd1c262a03be` | The short north access from (−109.8, −61.2) to (−110.4, −64.5) at the court. |
| 9980 · Rua do Souto | `942e3ae230a6d649` | From Justino Cruz past Rua de Janes 604 at (71.8, −87.3) to (74.1, −88). |
| 8774 · unnamed | `c8fe12d24861d92c` | Western portion in reverse order from (74.1, −88) via Rua do Castelo 1553 at (81.6, −92.2) to (115.8, −98.8) at 8771 and 8772. Only the south row through A Brasileira is covered. |

The sightline into Praça da República continues along unnamed 8772
(`fbb23997f0710e78`) to (168.1, −137.4), then 15190 and the eastern part of
15189 towards (174.3, −155.7). The square, fountain circuit, eastern remainder
of 8774 and cross streets are context only. No audit of those entire roads is implied.

## Frontages in walking order

Each number is the stable suffix of a `building/<id>` key in
[the authored city](authored/city.json). Each row reads west to east on the
given side, including when a source edge runs backwards. Letters identify the
dated Mapillary groups below. The 70 building overrides leave all source
footprints intact. The long white block at Cabido (953084301), the church
(160362963) and the curved colonnade by Castelo (167193932) have separate
detail work and no overrides in this set.

| Road and side | Building IDs in order | Views | What fixes the placement |
| --- | --- | --- | --- |
| 9975 N at Cabido | 446995752, 446995751, 446995750, 446995749 | A–C | White with a long rail, low honey-yellow café, taller olive tile, pale shop at Misericórdia. The first building extends west onto 9974. The end shop has a rail on its return only, omitted on the long wall. |
| 9975 S | 953084302 | A, B | Dressed brown stone beside the church, three levels with separate high railings. The bank of small barred openings is simplified. |
| 9975 N beyond Misericórdia | 167195713, 167195709, 1257535465, 167195710 | B, C, E | Broad white shop, narrow green tile, gold rail and plain white return with barred stone surrounds. The rounded bay at the west end of the white block is simplified. |
| 307 N and 16753 | 20123877 | D–F, I | Largo do Paço. Two tall granite storeys on the court wings with short individual upper rails. Retain the imported 10.03 m. The colonnade, fountain, chains, thresholds and masonry require separate detail. |
| 307 S opposite the court | 1257535581, 1257535575, 1257535574, 1257535573, 1257535572 | E, F | Four-level pale corner at Leite, paired ochre and green, raspberry above the gold pediment, teal and pale diamonds. The dominant rail is on the second upper floor. The dangling shop plaque and imported business point disagree on the boundary between the last two. |
| 307 S past the fountain | 1257535571, 1257535570, 1257535569, 1257535568, 1257535567 | E–H | Light patterned front, two blue diamond fronts with different iron colours, then two narrow worn walls. Lower rails selected on the blue pair. Scaffolding and the temporary chute are omitted. The last two roof heights are inferred. |
| 307 S towards Francisco Sanches | 473728937, 1257535566, 1257535565, 1257535564, 1257535563, 1257535562, 473728936 | G, I, J, V | Broad white wall with long dark rail, cream, dusty pink with planting, pale portal, narrow yellow, buff with high rail and the deep green corner. The portal shape and the exact boundary of the planted shop remain approximate. |
| 307 N east of the stone wing | 167197844, 167197845, 167197841 | H–K, V, W | Blue then ivory over a bracketed rail, mint repair bay, red-brown glazed display and four-level coral corner with white borders. The three-storey repair bay, weathered roof and division between mint and red-brown are inferred. |
| 9980 N at Justino Cruz | 1257535521, 1257535520, 1257535519, 1257535518 | J–L, T | Three-storey yellow with separate green rails, rose with a long white rail, cream with dark iron, pale stone around the cash machine. Upper extent of the latter is unclear. |
| 9980 N middle | 473728954, 473728953, 1257535517, 473595764 | L, U | Pale shop with dark iron, cream with weathered metal, narrow grey wall, then mauve tile above granite-framed glazing. An apparent high rail over the narrow grey shop needs a full elevation before changing its imported height. |
| 9980 N towards Janes | 1257535516, 1257535515, 1257535511, 473595763, 1257535512, 1257535513, 1257535514, 167119670 | L, M, O, S | Pale shop with stacked small balconies, butter yellow, dark narrow bay, broad pale stone, ochre, grey, planted café and pink corner with three short stone balustrades. The narrow dark bay and broader shop have uncertain upper storeys. |
| 9980 S at Francisco Sanches | 1257535541, 1257535542, 473728944, 1257535543, 1257535544, 1257535545, 1257535546, 473595765 | I–L, U | Three-storey mint corner, pale rose with dark rail, butter and pale pink with higher rails, white scrolling iron with planters, two pale window rows and the longer display. The mint treatment extends around a side wall which is partly cream in J. |
| 9980 S middle | 1257535547, 1257535548, 473728945, 473728946, 473728947, 473728948, 473728949 | L, N | Wide light frontage, buff then peach with dark upper iron, green tile with arched openings, light planted rail, grey then carved three-bay stone. Shop boundaries and precise spacings are inferred within the wide frontage. |
| 9980 S to Janes | 1257535551, 1257535552, 1257535553 | N, O | Pale yellow, light ivory tile and ochre corner, all with high rails. The last balcony projects over the pavement. |
| 8774 S at Castelo | 473728952, 947890113, 947890112 | O, P | Pale paired return and white shop with lower iron, then green glazed bank with a higher rail. Include the shallow top window band as a fourth level. |
| 8774 S at the square | 947890111, 947890110, 108252055 | P–R | Two light shopfronts with high railings, then the blue-tiled A Brasileira corner. Three main levels at the café, with a continuous first upper rail. The inferred 12.8 m keeps its cornice near the four-level neighbours. The café parapet is simplified. |

## How to interpret the edits

Three directed edges span more than one visible frontage. Fractions are
estimated from the order and width of window groups, measured from the first
point. Each split keeps one building, one collision outline and one roof.

| Source | Directed edge in game metres | First section | Remaining section | Views |
| --- | --- | --- | --- | --- |
| 1257535575 | (−123.5, −56.1) → (−114.7, −57.9) | 51% ochre, west | Green tile, east | E, F |
| 167197844 | (−58.6, −71.8) → (−76.8, −69.1) | 74.6% ivory with a shared rail, east | Blue tile with separate rails, west | H, I, V |
| 167197845 | (−50.3, −73.4) → (−58.6, −71.8) | 59% red-brown display, east | Narrow mint bay, west | I, V |

The shopfront finish stands for granite-framed dark glazing. The azulejo
finishes approximate tile with coloured bands. Raspberry, ochre, mauve and
diamond patterns use wall colour as a proxy. Broad glass panes, thresholds,
iron scrolls, rail lengths, the spacing of bays and the form of upper windows
remain stylised. There is no new lettering, interior or traversable entrance.

Storeys include the shop floor. The 47 explicit height and storey pairs
follow visible window bands and neighbouring cornices where possible. Metres
are inferred, typically 10–11 m for three levels and 12.5–13.6 m for four.
A cropped or scaffolded roofline gives weaker evidence than a corner panorama.
Untouched heights retain the import. The 24 `balconyStorey` values of 2 place
the main rail two floors above street level. A single modelled tier omits
additional rails visible on some façades, particularly the tiled pair and
the green corners. A treatment can also carry onto a side or rear wall for
which there is no photograph. These dimensions are unsuitable for navigation,
cadastral work or survey measurement.

## Rail and surround colours

The local supplement in `.cache/remake/souto-trims.json` is a plain object
keyed by the same building IDs. It uses `ironTint` for the rail and
`trimTint` for the visible surround.
Merge its properties into the existing façade entries. Replacing an entire
entry with a colour pair would drop the finish, height and balcony layout.
The 38 rail and 23 surround colours cover 47 buildings. Hex values below
describe the intended sRGB palette. The JSON uses packed RGB integers. Values
are estimates from daylight photos, allowing for shadows, white balance and
wear. A dash leaves the current material unchanged. The iron field colours
the visible guard, including the stone substitute on the pink Janes corner.

The ochre and green parts of 1257535575 have pale and black rails respectively.
The ivory and blue parts of 167197844 have dark green and white rails respectively.
Neither receives a single iron override. The red-brown rail on 167197845
applies to the east section only because the mint section has no modelled rail.

| Building | Iron | Surround | Views | Visible cue |
| --- | --- | --- | --- | --- |
| 446995752 | `#244941` | — | A, C | Dark green crossed iron on the white bay just west of the low yellow shop. |
| 446995750 | — | `#E7E4D8` | A, B | Light painted surrounds stand out from olive tile. |
| 953084302 | `#302F2B` | `#938070` | B | Dark individual rails and darker stone mouldings on the granite wing. |
| 167195713 | `#214839` | — | C | Deep green scrolling iron on the long white front. |
| 167195709 | — | `#C8B59F` | C | Warm, light stone frames against green tile. |
| 1257535465 | `#E0CB8B` | `#AE967B` | C | Pale gold scrollwork above the shop and warm stone brackets. |
| 167195710 | — | `#A08B71` | C | Tan stone around barred openings contrasts with white plaster. |
| 1257535581 | `#272727` | — | E, F | Nearly black corner rail. |
| 1257535575 | — | `#C7B397` | E, F | Warm stone borders on both sections. The two rails differ. |
| 1257535574 | `#EBE6DC` | `#C7B397` | E, F | Pale iron against raspberry tile. Warm stone surrounds, with a separate gold pediment below. |
| 1257535573 | `#212C2A` | `#C7B397` | E | Dark scrolling rail and warm stone window surrounds against teal. |
| 1257535572 | `#204738` | `#C7B397` | E | Green iron above the planted windows of the pale diamond front. |
| 1257535571 | `#EEE8DC` | — | G | Pale painted iron separating the patterned fronts from the blue pair. |
| 1257535570 | `#1E2830` | — | G | Almost black lower railing on the western blue front. |
| 1257535569 | `#779E94` | — | G | Weathered blue-green lower railing on the eastern blue front. |
| 1257535568, 1257535567 | `#83563D` | — | G | Small rusty rails on the two worn walls just east of the blue pair. |
| 1257535564 | — | `#AB937A` | I, V | Warm stone jambs and moulded portal against a pale wall. |
| 1257535562 | `#E1DCD1` | — | I | Light iron on the high balcony between yellow and sage. |
| 167197845 | `#754540` | — | I, V | Red-brown iron above the red-brown display. The mint section has no modelled rail. |
| 167197841 | `#F1EEE5` | `#F5F2E9` | J, K, W | White rails, window borders and horizontal trim on the coral corner. |
| 473728936 | `#2B302D` | `#91877C` | J | Black iron and grey stone framing on the deep green corner. |
| 1257535521 | `#175445` | `#A08C75` | J, K | Individual bottle-green rails and darker granite window frames on yellow. |
| 1257535541 | `#205145` | `#9C9285` | I, J, K | Green iron on both levels of the mint chamfer, with grey stone surrounds. |
| 1257535520 | `#E9E3DA` | — | K | White scrolling rail on the rose-tiled shop. |
| 1257535519 | `#1F302A` | `#B49A7F` | K | Very dark curved iron and warm stone on the adjacent cream shop. |
| 473728953 | `#AD8663` | — | L, U | Weathered buff iron with rusty uprights immediately west of the narrow grey-painted front. |
| 473595764 | `#694C43` | `#AD9680` | L | Brown iron and stone mullions on the mauve-tiled shop. |
| 1257535516 | `#284539` | — | L, M, S | Dark green individual rails above the black-framed display. |
| 1257535512 | — | `#F0EEE7` | M, N | White upper borders and a white shop header on the ochre bay beside the grey shop. |
| 1257535514 | `#C4BCB0` | — | M, O | Pale weathered rail behind the line of green planters. |
| 167119670 | `#ACA18E` | `#A89986` | O | Three pale stone balustrades and dressed stone borders. Rail colour stands in for masonry. |
| 473728944 | `#E3D2AE` | — | K | Light cream rail high on the warm yellow shop. |
| 1257535543 | `#AD774D` | — | K, U | Weathered orange-brown rail on the pale wall east of yellow. |
| 1257535544 | `#E7E1D6` | — | L, U | Light scrolling iron and planters. |
| 473595765 | `#CFBFA6` | — | L, U | A long pale diamond grille above the broad stone-framed display. |
| 1257535548, 473728945 | `#285042` | — | N | Dark green upper rails over the buff and peach shopfronts. |
| 473728946 | `#B8B6A4` | — | N | Pale weathered iron against the green tiled wall. |
| 473728947 | `#E1D7BC` | `#EEEAE0` | N | Pale planted rail and light arch surrounds. |
| 473728948 | — | `#E5E3DD` | N | White frames set against a grey wall. |
| 473728949 | — | `#B49B7B` | N | Carved warm stone framing across three window bays. |
| 1257535552 | `#345044` | — | N | Dark green upper rail above the pale tiles before the ochre corner. |
| 473728952, 947890113 | `#284138` | — | O | Dark green diamond-pattern iron over the return at Janes and the next white shop. |
| 947890112 | — | `#C7BDAD` | P | Pale granite framing across the green glazed wall. |
| 108252055 | `#30302C` | `#A49D90` | P, Q | Dark iron on the lower balcony and grey stone around the two blue upper floors. |

## Dated reference log

Mapillary IDs and camera centre headings in degrees identify the evidence.
For panoramas the centre heading can differ from the actual bearing to a wall.
Anchor matches to the street junctions, the colonnade and the order of shop
bays. The same black frame on the north side appears at reported camera
X 28.3 in S and X 35.3 in M. Such differences make nearest-point assignment
unreliable. The 2025 and 2026 views take priority over older paint and tenancies.
Use the photos locally for study only. No imagery forms part of the game.

| Group | Capture date | Mapillary ID and centre heading | Evidence |
| --- | --- | --- | --- |
| A | 2026-03-21 | 2227262774796478 · 260.1°<br>2332515314215907 · 250.4°<br>27978190181847302 · 261.4° | The white frontage at Cabido, lower yellow café and olive tiles. |
| B | 2026-03-21 | 940617495748417 · 254°<br>1720691489193910 · 185.6° | Opposing granite wing and the two corners of Rua da Misericórdia. |
| C | 2025-02-15 | 8912354505553864 · 320°<br>1019926369976853 · 323°<br>523901106884743 · 94°<br>1172696031229186 · 311°<br>1665187474078522 · 317°<br>506069595483779 · 108° | Low yellow shop, iron on the white wall, green tile and gold rail beyond Misericórdia, then a white return. |
| D | 2025-02-15 | 932858855541659 · 295°<br>1152896665966558 · 11°<br>478753131959852 · 101° | Paço west colonnade, fountain, upper openings on the three wings and the east wall returning to Souto. |
| E | 2025-02-15 | 1148734689592016 · 86°<br>483795451476358 · 103°<br>2484408971896590 · 121° | Café corner and the sequence of ochre, green, raspberry, teal and patterned fronts opposite the court. |
| F | 2024-11-16 | 1242629003479147 · 229°<br>859305093075323 · 247°<br>1302332147589308 · 251° | Reverse view of the same colour changes, windows and rail positions. |
| G | 2025-02-15 | 611255388292389 · 88°<br>1774578589775911 · 94°<br>1357953148957070 · 103°<br>994344635880384 · 87°<br>674855914961472 · 112° | Light iron, blue tiles, two worn narrow fronts, broad white rail and the next shorter shops. |
| H | 2024-11-16 | 880220147429342 · 258°<br>599551065734108 · 273° | Blue patterned front, opposite blue infill next to the stone wing, upper white shop bay and rail. |
| I | 2025-02-15 | 980545687350372 · 309°<br>1131073888697671 · 317°<br>1708164103407440 · 289°<br>1328911928308736 · 300°<br>2018799675261700 · 106° | Blue and white flanks, mint infill and red-brown display, yellow and cream pair on the south. |
| J | 2026-03-21 | 1617365486682514 · 315.7°<br>1198694926670366 · 322.8°<br>4591099297840979 · 340° | Four corners of Rua Doutor Justino Cruz and Rua Francisco Sanches. |
| K | 2025-02-15 | 1132732414829730 · 297°<br>2953074774855343 · 295°<br>1177347794060134 · 321°<br>1300844721144801 · 105° | Coral upper storeys, deep yellow with separate rails, rose with a shared rail, mint corner and first pale shops on the south. |
| L | 2025-02-15 | 1616614612301331 · 102°<br>1337109680936548 · 97°<br>2057630414660814 · 86°<br>983509139886133 · 103°<br>1015275743746819 · 91°<br>581834241339734 · 89° | Both sides through the middle shops. Pale stone surrounds, balcony runs, grey and mauve fronts. |
| M | 2025-02-15 | 980411870178048 · 317°<br>1331702004946383 · 319°<br>1172056977665283 · 308°<br>1160288161826707 · 314°<br>615864867753197 · 307°<br>498903526603918 · 323°<br>929728189323464 · 314°<br>968994404843977 · 320° | North-side sequence of large glazed displays, narrow dark shop, cream bays, pale orange, grey and the café balcony just before Janes. |
| N | 2025-02-15 | 963682432390267 · 91°<br>927294152555569 · 104°<br>1353899302699703 · 95°<br>1177143293993507 · 112°<br>431393806652174 · 98°<br>521528357143768 · 90°<br>1311950700139131 · 99°<br>599983809592219 · 100° | South-side sequence from the upper rail above the pink front through green tile, grey and cut stone to the ochre corner at Rua de Janes. |
| O | 2024-05-19 | 325949940558709 · 34.8°<br>493297869797220 · 43.4°<br>1148632726373277 · 57.4° | Pink north corner and its three separate stone rails, cream fronts with shared rail across the lane. |
| P | 2024-05-19 | 1498519407438318 · 69.9°<br>987381936273343 · 81.9°<br>1140022844115785 · 64.3° | Green tile bank, taller cream neighbours with rails on the second upper floor and the curved colonnade opposite. |
| Q | 2024-05-19 | 449244784714888 · 77.1°<br>988084796097650 · 88.8° | Blue tile, dark ground storefront and the continuous rail over the café. |
| R | 2025-02-15 | 1308005600444235 · 84°<br>1156575746127670 · 87° | Opening onto the square and furniture. The frames miss several upper floors. |
| S | 2023-12-03 | 722770779404928 · 11.9° | Earlier straight view of the same black-framed shop as M. |
| T | 2016-03-27 | 4240105732700216 · 272.3°<br>1162769550813538 · 264° | Earlier westbound look at the retail row. The older paler corner paint is superseded by J and K. |
| U | 2025-02-15 | 1561531087878687 · 105°<br>1323979562271244 · 118° | High rusty and white rails near the crossing, pale iron on the north side. |
| V | 2024-11-16 | 575565831526111 · 254°<br>592155589921285 · 240° | Green rail east of the blue infill, rust-red rail above the adjoining window and stone portal opposite. |
| W | 2025-02-15 | 1079786417239782 · 315° | White iron, lintel and window trim on the coral chamfer. |

To repeat a lookup from the repository root, use the row's coordinates,
radius, kind and limit. Use a fresh cache suffix on a second lookup.
Find the IDs above in `candidates.json` if newer uploads change the order.

```sh
npm run refs -- --at -87,-64.7 --radius 70 --kind flat --limit 100 --out .cache/refs/accuracy-souto-paco
```

| Groups | Suffix after `accuracy-souto-` | X,Z | Radius in metres | Kind | Limit |
| --- | --- | --- | --- | --- | --- |
| A | `cabido-pano` | `-210,-47` | 20 | pano | 11 |
| B | `west` | `-180,-51` | 60 | any | 8 |
| C | `west-flat` | `-177,-51` | 43 | flat | 50 |
| D, E, F, G, H, I | `paco` | `-87,-64.7` | 70 | flat | 100 |
| J | `centre` | `-87,-64.7` | 70 | any | 8 |
| K, L, M, N, U | `east-flat` | `22,-80` | 55 | flat | 64 |
| O | `janes-pano` | `80,-92` | 22 | pano | 18 |
| P | `castelo` | `95,-95` | 30 | pano | 24 |
| Q | `brasileira` | `118,-102` | 14 | pano | 14 |
| R | `square` | `118,-100` | 60 | any | 8 |
| S, T | `east-reverse` | `2,-77` | 37 | flat | 76 |
| V, W | `centre-flat` | `-87,-64.7` | 54 | flat | 61 |

## Offline comparison

The original baseline and the façade draft used the existing offline build
at 1440 × 810. The six baseline cameras have matching draft views.
Files are local under `.cache/remake/accuracy-souto/`. Use the following
PowerShell example at the repository root, substituting the table values.
For the baseline omit `--edits` on a build from before this pass. On an
integrated build omit the draft flag to see the reviewed city, including
any later geometry and colour work. The draft files predate the optional
iron and surround tints. Shared geometry and paving were also changing, so
these comparisons establish placement and visibility only.

```powershell
$env:WALK = '1'
$env:FIRST = '1'
$env:ACTIVITY = 'off'
npm --prefix remake run capture -- --at -33.6,-72.3 --heading 262 --pitch 12 --size 1440x810 --backend webgpu --edits ../.cache/remake/souto-edits.json --out ../.cache/remake/accuracy-souto/draft-justino-west.png
```

| PNG suffix | X,Z | Heading and pitch | Coverage |
| --- | --- | --- | --- |
| cabido | −222.4,−45.3 | 82°, 12° | Baseline and draft towards the low yellow and olive fronts |
| leite | −134.3,−57.2 | 82°, 12° | Baseline and draft into the court opening |
| justino-west | −33.6,−72.3 | 262°, 12° | Baseline and draft towards coral and deep green |
| justino-east | −33.6,−72.3 | 82°, 12° | Baseline and draft towards yellow and mint |
| square | 13,−79 | 82°, 12° | Baseline and draft along mid-block Souto towards the square |
| janes | 74.1,−88 | 262°, 12° | Baseline and draft back towards the pink and ochre corners |
| misericordia | −173.2,−52.5 | 262°, 12° | Draft back along the stone wing |
| west | −167,−53.4 | 82°, 14° | Draft towards Leite and the green shop |
| tiles | −99,−66.5 | 251°, 12° | Draft towards the ochre and green split |
| paco-south | −111,−70 | 170°, 23° | Draft across the court to the high rails |
| paco-east | −99.8,−67.3 | 101°, 16° | Draft towards blue tile and the worn pair |
| paco-north | −61,−67.5 | 295°, 30° | Draft looking back to the blue and ivory split |
| paco-mint | −52.2,−67.7 | 322°, 30° | Draft towards mint and red-brown |
| corners | −40.8,−73.2 | 95°, 20° | Draft across Justino Cruz |
| castelo | 81.6,−92.2 | 93°, 12° | Draft past green tile towards the square |
| brasileira | 115.8,−98.8 | 252°, 12° | Draft back towards Castelo |
| bank | 107,−104 | 166°, 20° | Draft showing the higher rails next to the café |
| cafe | 123,−108 | 195°, 24° | Draft towards the blue corner from the square |

The file prefixes are `base-` and `draft-`. Two additional `-gl` draft views
repeat `justino-west` and `paco-south` with `--backend webgl`. WebGPU and
WebGL 2 agree on the corner colours, the split and the high rails. All
listed draft cameras reported a clear walking position. The initial test
point (−61, −65) was inside the south row. Moving it onto the pedestrian
way at (−61, −67.5) gave the valid north-facing view above.

The baseline had repeated domestic doors under the shops, a three-level
palace and a low, pale eastern corner. The draft restores the paired colour
changes, dark displays, two main levels at the palace and a three-level mint
corner. In these captures, the court grade still hides parts of the lower
Paço windows. Opposite the court the short façades read as one window per
floor where E and F show two. The mint corner's short diagonal remains blank.
Recheck those details in the integrated geometry. The coloured bands still
lack the full tiled fields, carved stone, window planters, awnings, café
tables and individual shop fittings visible in the photographs.

Focused checks covered the version 1 decoder and encoder, 70 unique source
identities, all three directed split edges, valid rail levels and the same
overrides in every owning cell for 24 multi-cell buildings. Mesh checks used
the cached grade grid and verified finite vertices, normals and colours and
in-range triangle indices. The 47 supplemental colour keys resolve to
existing façade records. Each value is an integer from 0 to 16777215.
Applying the supplemental properties in memory preserved the assigned
records in every cell. The build used for this comparison discarded both
optional fields during decoding. Repeat the colour and mesh checks after
the supporting renderer and decoder are built, especially at Justino Cruz.
The two reserved landmarks and the separate Sé block are excluded.
No changes to routing, source polygons, paving or walk-in venues belong to
this pass. The visual checks do not certify traversal, eviction and reload,
road behaviour or the complete street.

## Next check and missing views

Start on road 307 at (−109.8, −61.2) and step north along 16753.
Face south towards Rua Nossa Senhora do Leite and compare the ochre,
green, raspberry and teal shops against E and F. Verify the paired windows,
higher rail line and the ground level on both wings of the court after
integration. Then continue east to the repaired mint bay and Justino Cruz.

For the next owner comparison request these full-height views, including
the paving and eaves. No owner decision is recorded for this pass.

- From the fountain side of Largo do Paço, look south across Rua do Souto
  from the corner of Leite through the two blue-tiled shops. Include the
  shop divisions and balcony ends in overlapping views.
- From the south pavement between the east wing of the Paço and Rua Doutor
  Justino Cruz, face north at the repaired mint and red-brown bays. Include
  the cornice above the adjoining white shop.
- Between Rua Francisco Sanches and Rua de Janes, look straight across the
  street in both directions. Prioritise the narrow grey and dark north-side
  bays, the upper windows over the broad glazed shops and the high rails
  opposite. Avoid cropping the eaves or the chamfered corner entrances.
