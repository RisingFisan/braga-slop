# BragaShopping handoff · 30 December 2026

Stopped on owner request. Uncommitted work remains in place. The checkout already contained extensive unrelated work. Do not reset it.

## Goal and source correction

Make BragaShopping on Avenida Central enterable seamlessly. The owner spotted Braga Parque images mislabeled as BragaShopping. Exclude N3Ww-WbXM_k and the other unverified videos in the local reference folder. The 2026 SC Braga guide places the club shop at Braga Parque. The draft SC Braga tenant and paired escalator were removed. Do not use old photos where layouts disagree.

- Original src/landmarks/central.js shopping() defines building 121590171 edge 23 and two door pairs, no interior. Checked the snapshot ring, survey, sight and adjacent frontage. The two public levels and internal routes are inferred, not a reconstruction of every real floor.
- Mapillary 200374496446745 in .cache/refs/central33/15.jpg shows the glass entrance, short handles and round lights. Study only. Directory https://bragashopping.webnode.pt/lojas/ and Pingo Doce listing put the supermarket on Piso 1. Confirmed 2025 counter and checkout photos are in .cache/refs/malls/bragashopping/press/. A bespoke counter/checkout fit-out was NOT implemented. Current market uses the generic kit.
- Read root and remake AGENTS.md. Use graphify before source lookups. Keep images out of the build.

## Draft changes in remake/

- world/manifest.json and world/malls.json add two levels, two stair flights, 34 occupied units and two editable vacancies. world/README.md documents inference.
- sites/commercial.mjs opens the two lanes around the original central column. sites/mallGeometry.mjs creates centralCourt, a gallery opening and an inner perimeter for the front wing. Full footprint remains for terrain and vehicle blocking. src/malls.ts clips the indoor map to the arcade. sites/masonry.mjs and src/galleryFinish.ts reuse limestone with a separate projected lighting frame.
- test/commercial.test.mjs, test/malls.test.mjs and test/browser/mall-browser.mjs cover entry, both doorways, shop edits and stair travel. The browser route uses the left entrance.

## Verification to resume

Stopped the running suite, browser run and rebuild. Do not claim a final pass. An earlier visual build succeeded. A later overlapping build failed with EPERM renaming dist/world/manifest.js, so rebuild serially. Generated dist may be stale. Check/remove only this run's leftover dist/world/manifest.js.67756.tmp if still present.
- Run npm --prefix remake test and npm --prefix remake run visual separately. Then from remake run node test/browser/mall-browser.mjs and repeat with MALL_BACKEND=webgl. Run graphify update . after changes. Check for other processes building concurrently.
- The focused run passed 38 of 39. The vacant shop assertion was ground-only for an upstairs bay. Updated to select the correct floor, pending retest. Both street lanes, tenant approaches, stair heights and terrain cuts passed before final tweaks. Commercial tests passed. Browser run had only confirmed Braga Parque when stopped. Logs .cache/remake/bs-*.log.
- Inspected .cache/remake/mall-bs-front.png, mall-bs-entrance.png, mall-bs-court.png and mall-bs-upper.png at 1280 × 720 before final wall, depth and planter tweaks. Recapture after rebuild. Check the right-side wall near the bend, café circulation, stair exit and rear market. Verify two-way entry after eviction. Photos and captures stay ignored.
