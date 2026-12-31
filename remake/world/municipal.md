# Praça Municipal · Paços do Concelho and Fonte do Pelicano

Remake exterior study, 2026-12-29. Both landmarks are solid. No interior, interaction,
lettering or street approval is implied. Measurements below are game coordinates in
metres on the current snapshot. The reconstruction is unsuitable for navigation or survey.

## Placement and ownership

`municipal(site,y)` and `municipalFountain(site,y)` in `../sites/municipal.mjs` take
`{x,z,angle}` from the manifest and `y = grade(grid,x,z)` at each independent origin.
Both return `{positions,colors,indices,blocks}` in world space. Each block contains a
flat x,z ring inside `rings`. Angles are radians, with local +Z facing out.

* **Town hall** — `municipal` replaces only `building/108390206`. The original
  civic registration also removes the unrelated Raio way. Keep that separate.
  The east wall runs from `(-278.1,-92)` to `(-283.9,-130)`. Its midpoint
  `(-281,-111)` is the portal axis, with `angle = atan2(-38,-5.8) = -1.722258946886474`
  and ground `2.1113`. The other corners are `(-300.2,-127.5)` and `(-294.4,-89.5)`.
  The 38.44 × 16.49 shell extends along local −Z. Its plinth descends with the ground
  to the rear. Collision includes the sills and entrance step. Use snapshot row 87
  only for deduplication across cells `-4,-2`, `-4,-1`, `-3,-2` and `-3,-1`.
* **Fountain** — `municipalFountain` belongs to furniture cell `-3,-2` at
  `(-236.6,-122.1)`, angle `0`, ground `2.35`. The unnamed kind 9 basin polygon
  spans `[-242.5,-230.7] × [-128,-116.2]`. It supplies no stable way ID in this
  import. Keep its ground and the off-centre pedestrian ring. No second building
  replacement is needed. The rim follows a 4.54 radius circle with four 1.38 radius
  projections centred 4.63 from the origin, starting at −0.189 radians from +X toward
  +Z. At the widest course all 45 source points fall within 0.11 m of this fitted
  polygon. The outer step and its single solid ring share a 7.21 radius.

The adaptation reuses the original batch, roof and statue helpers. Inferred details
include heights (eaves +12.46, ridge +15.91, fountain +4.67), profiles, colours,
individual glazing, stone relief, figures, pole lengths and the precise jets. Water
is static. The carved shields have no legible detail at this reference scale.

## Evidence

Mapillary frames were studied locally via root `npm run refs` under
`.cache/refs/accuracy-municipal/`. Numbers in parentheses are local thumbnail
numbers. The long numbers are frame IDs. No photographic material ships.

| Date and view | Frames | Observations used |
| --- | --- | --- |
| 2024-03-30 · centre, facing the hall | (00) 1146342716381737, (01) 1661573340916420, (14) 281244131586509, (15) 1098902104706431 | White walls, granite piers, barred lower openings, eight iron balconies grouped 3+1 on either side of the green portal, raised centre and niche. |
| 2024-03-30 · centre, close to the basin | (16) 356137044073764, (17) 1107454450515911, (20) 947000753536644 | Rolled lip, wet stone, urns, sculpted groups, bent bird and the silhouette against the hall. |
| 2024-03-30 · centre, wider views | (22) 795104298720616, (26) 252701817833973, (28) 1941909426226034 | Two circular steps, four lobes, one taller fluted cup and four lower bowls. |
| 2019-06-30 · north and south returns | centre (39) 501523607754191, south (17) 383911376254814 | Four openings per storey, upper hoods and the rising base. |
| 2025-08-30 · west, eastward across Rua Dom Frei Caetano Brandão | (16) 1828668884718076, (19) 756878797146885, (22) 1304650544501069, (29) 2144779986008723 | The northern two basement bays appear pale. Four others have green closures. Trees obscure the upper centre. |
| 2025-09-29 · west panoramas | (02) 1106723974941439, (04) 1540406366950552, (11) 1476146533666852, (12) 1425742111847015 | Confirm rear divisions, low windows and end balconies from both corners. |
| 2023-11-26 · rear, looking south | (09) 1557152604688617, (11) 1788953664861866, (17) 160458667130964 | Paired curved heads on intermediate windows, dark low openings and two condensers flanking the last southern window. |

The [national heritage record](https://imovel.patrimoniocultural.gov.pt/detalhes.php?code=156306)
describes the paired entrance volutes. The [architectural inventory](https://www.municipiosefreguesias.pt/ponto-de-interesse/11131/camara-municipal-de-braga)
supports the triple cornice, hipped roof, lateral bay counts and two tall rear stair
windows between the balcony pairs. [Braga's classification notice](https://www.cm-braga.pt/pt/0201/home/noticias/item/item-1-11787)
confirms the five bowls and stepped base. The [municipal fountain guide, entry 2](https://www.cm-braga.pt/archive/doc/Roteiro_fontes_jornadas_2023.pdf#page=2)
identifies the three shields, armillary sphere, pelican and four seated figures with
two bird spouts and two mouth spouts.

## Local checks and next view

Road IDs and fingerprints below identify this snapshot only. The import exposes
no way ID for these roads. No road or pavement override is part of this study.

| Approach | Road ID and fingerprint |
| --- | --- |
| Praça Municipal, south and front | 474 `c7c7e4d227aa4957`, 475 `32e703fbc9dd2106` |
| Praça Municipal, north and east | 19590 `ff01fb5808a1075c`, 19591 `119355e2618b9b7b` |
| Rua Dom Frei Caetano Brandão | 326 `d74c01bdbc815b98`, 9973 `51341121d44ff38e` |
| Fountain ring and west path | 14393 `864e22f09bbd2e98`, 14399 `94bec4347f4ed5d7` |
| East paths | 14392 `5745fe90e65f9a46`, 14397 `fc0d2b82c79c78bf` |
| North paths | 14394 `d16fd3994dd5490c`, 14398 `cc63306b17b550d7` |
| South paths | 14395 `0e86a8aa3dfb557d`, 14396 `d34c381a45f01841` |

`node --test remake/test/municipal.test.mjs` checks the four owner cells, undo,
eviction and reload, a closed portal, rear openings, basin shape and sole owner,
both pickup approaches and the Ria loop. The local network produced 93 pedestrian
and 22 traffic segments checked against the two solids. On 19590 the usual inner
pavement offset intersects the original north-west corner. With these walls the
network keeps the opposite pavement clear and omits the obstructed lane.

Inspected offline at 1600 × 900 in `.cache/remake/municipal-<view>-after.png`.
`front`, `square` and `aerial` also have `-before.png` counterparts. The baseline
had a generic yellow building and an empty centre. The new views show the closed
green portal, raised niche, roof, four-lobed basin and continuous path around it.

| View | Position x,z | Heading / pitch in degrees or aerial span |
| --- | --- | --- |
| front / square | −249,−116 / −219,−119 | 261 / +9 and 263 / +5 |
| aerial / pelican | −261,−114 / −222,−128 | 80 m and 256 / +5 |
| corner / pickup-final | −277,−138 / −301,−86 | 220 / +18 and 54 / +17 |
| rear / rear-final | −313,−106 / −321,−105 | 81 / +17 and 81 / −8 at 11 m |
| basement | −306.5,−119 | 82 / +15 |
| portal (WebGL 2) | −271,−112.6 | 261 / +22 |

The final integrated build shows the paired stair windows above the trees in
`rear-final`. This camera is airborne. Both walking checks, `basement` and
`pickup-final`, start clear and show the two pale northern bays and the two
southern condensers respectively.

For a clearer real reference, look east from the tree-lined parking area on Rua Dom Frei Caetano
Brandão, straight at the central stair windows and basement. The street panoramas
leave the glazing, infill and carved profiles uncertain. Continue the street audit
from `(-311.2,-125.1)` toward `(-271.6,-139.2)` on 19590 to verify the narrow kerb.
The paved forecourt, angled parking and multi-lantern standard by the hall also
remain for that audit. Keep original approvals separate.
