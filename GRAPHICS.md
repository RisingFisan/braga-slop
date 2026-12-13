# Streaming Braga

The city keeps the current buildings and street in view while it prepares their replacements. Each 96 m tile owns its pavement, water, crossings, road map and nearby buildings. Dense streets split building batches into 16 m or 48 m groups. A single façade can gain detail without rebuilding the whole junction. Static meshes reuse unchanged parts. Map textures have mipmaps and packed vertex colours use one byte per channel.

## Player graphics settings

In **Esc → Settings**, the **Graphics** section keeps the quality controls in the pause menu. **Low**, **Balanced** and **High** presets set world detail, render resolution, shadows and lighting effects together. Changing any control individually shows **Custom**.

- **Low** uses standard world detail, 70% render resolution, no shadows and no lighting effects.
- **Balanced** keeps high world detail at 85% render resolution, with shadows but without lighting effects.
- **High** uses high world detail, 100% render resolution, shadows and lighting effects.
- **World detail** controls the existing low-detail profile: streaming ranges, ground texture resolution, shadow-map size, water reflections and the render cap.
- **Render resolution** scales the drawing buffer on top of that cap.
- **Street activity** is independent of the presets and controls traffic and pedestrian counts.

Software rendering keeps shadows and lighting effects off. Devices without float render targets also keep lighting effects off, and the panel explains why.

## Loading while moving

The camera chooses the order of work. Movement predicts which cells will be needed over the next 0.91 seconds, up to 54 m ahead. The ground beneath the player stays first in line even during free look. A teleport resets that prediction and finishes the immediate surroundings before presentation. During ordinary movement, paving and building generation yield between batches. The target CPU budget starts at roughly 4 ms for compact mode and 5 ms otherwise. It grows for vehicles covering more distance per frame. A single building or landmark can exceed the budget.

Detail levels overlap on the way out of a district. This prevents repeated switching near a boundary. When moving, visible replacements share a dither pattern for about a quarter of a second. Each screen pixel takes one of the two models and writes normal opaque depth. The renderer caps the triangle count in these handovers and skips the fade for slow frames, teleports and large replacements. Distant façades retain simplified window patterns. In flight, district maps, tree cover and landmark silhouettes take priority over shop fittings. At street height, the software profile can skip a whole batch hidden behind one solid building wall.

## Checks

Run `node --test tests/streaming.test.mjs tests/aerial.test.mjs tests/paving.test.mjs` for repeatable geometry, handover, visibility and scheduling checks.

A separate headless Chrome fixture replayed the same camera paths with the previous and revised streamers, starting from a settled view. The table gives approximate 95th-percentile CPU milliseconds per city update over 50 ms simulation steps. It excludes drawing, traffic and game UI. Compact uses the software quality settings. High uses the full settings.

| Replay | Samples | Compact before → after | High before → after |
| --- | ---: | ---: | ---: |
| On foot near the old centre, 5.8 m/s | 470 | 1.4 → 3.3 | 0.1 → 5.1 |
| Avenue drive, 34.7 m/s | 490 | 23.5 → 6.0 | 20.1 → 7.7 |
| Flight over the centre, 58.1 m/s, 91 m above ground | 475 | 32.4 → 5.3 | 30.7 → 7.5 |

On foot, work now spreads across more updates. The 99th percentile fell from 15.3 to 5.1 ms in compact mode and 18.0 to 7.4 ms on high. A faster stress pass at 42 m/s with 120 ms steps recorded 54 missing paved-cell observations within 105 m before the change and zero afterwards.

For visual checks, a fixed camera watched the streaming centre move past the Arco da Porta Nova and Avenida da Liberdade. In the compact arch view at 544 × 306, the largest fraction of pixels changing more than 16 levels in mean RGB between frames dropped from about 15% to 0.07%. Chrome used ANGLE on a Radeon RX 6900 XT. Separate SwiftShader checks at the same size showed lower median draw times but slightly higher peaks during fades. Results vary with hardware, renderer, scene and the direction of travel.
