# Avenida 31 de Janeiro in the browser remake

Active check, 22 December 2026. Road 6926 runs from Rua André Soares and Rua Doutor Francisco Duarte (867.2,242.1) to Avenida João XXI (802,116.9). This is a stylised March 2024 reconstruction. It is unsuitable for navigation, cadastral use or survey measurement.

## Evidence and limits

The owner supplied a March 2024 Google Street View looking towards João XXI from the Rua André Soares junction. Local study copy only in `.cache/refs/refs-831-180-r80/user/march-2024.png`. The yellow board shows a lane facing back towards the viewer, a lane continuing ahead and a bus lane on the right. The image shows a hatched taper, yellow lines, lamps and rows of trees. Recreated the pictograms without lettering. Sign dimensions, placement, foliage and the extent of the temporary paint are inferred.

Reproduce the reverse views with `npm run refs -- --at 831,180 --radius 80 --kind any --limit 8` from the root. Mapillary frames 787786013255877 and 1349469975767568, 4 March 2024, look south at 151.6° and 153.3°. They show opposing cars and yellow markings along the former parking side. The compiler omits the original parallel parking row here and uses the centre lane for northbound general traffic. The opposite lane carries southbound cars. The right lane is reserved in ambient routing. No scheduled bus, player enforcement or signal phasing yet.

The historical arrangement conflicts with the original snapshot's one-way road and parking. Today's layout is unknown. Adjacent roads 10216, 5416, 18298, 2098, 5281 and 38 keep their own routing. The two paths 14574 and 18300, side links, kerbs, gates and façades still need separate inspection. The building models are generic. No change to the original playable city or any street approvals.

## Repeat the views

Run `npm --prefix remake run visual` at the root, then these commands in PowerShell in `remake`. Captures use 1280×720. The comparison files have a `-before` suffix. The André Soares baseline already includes the shared scenery, prior to correcting this block.

```powershell
$env:ACTIVITY='off'
$env:CAMERA_HEIGHT='2.55'
npm run capture -- --at 867.2,242.1 --heading 332 --pitch -5 --out ../.cache/remake/andre.png
npm run capture -- --at 858,221 --aerial 78 --out ../.cache/remake/andre-above.png
$env:CAMERA_HEIGHT='1.75'
npm run capture -- --at 833,180 --heading 332 --pitch -5 --out ../.cache/remake/avenue.png
npm run capture -- --at 814,143 --heading 152 --pitch -5 --out ../.cache/remake/reverse.png
npm run capture -- --at 831,180 --aerial 78 --out ../.cache/remake/above.png
$env:ACTIVITY='busy'
npm run capture -- --at 814,142 --heading 332 --pitch -8 --out ../.cache/remake/zebra.png
Remove-Item Env:CAMERA_HEIGHT
$env:DRIVE='5'
npm run capture -- --at 862.97,234 --hud --out ../.cache/remake/avenue-drive.png
$env:SUNSET='1'
npm run capture -- --at 862.97,234 --hud --out ../.cache/remake/avenue-sunset.png
Remove-Item Env:DRIVE,Env:SUNSET,Env:ACTIVITY
```

The views show a clear opposing lane, the board facing approaching drivers and yellow lines ending before the crossing. Trees and lamp posts cast shadows on both sides. The worker shares static footprints with players and ambient actors. The ground colour map represents pavement and planting, with no raised kerb collision.

## Checks and next action

The remake tests cover placement ownership, lane offsets, the bus restriction, protected driving starts and paint across streaming boundaries. The offline district test visits all five starts and switches lighting at start 5. The remake has activity settings and a single graphics configuration. No separate low or high graphics preset is available for this build.

Next, start at 804.6,122 on 6926 facing north. Check the opposing turn from João XXI (5281), the crossing, queues, and the change to 5416. Confirm newer street conditions before extending the 2024 treatment.
