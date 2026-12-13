# Streaming Braga

The city keeps the current buildings and street in view while it prepares their replacements. Each 96 m tile owns its pavement, water, crossings, road map and nearby buildings. Dense streets split building batches into 16 m or 48 m groups. A single façade can gain detail without rebuilding the whole junction. Static meshes reuse unchanged parts. Map textures have mipmaps and packed vertex colours use one byte per channel.

## Player graphics settings

In **Esc → Settings**, the **Graphics** section keeps the quality controls in the pause menu. **Low**, **Balanced** and **High** presets set world detail, render resolution, shadows and lighting effects together. Changing any control individually shows **Custom**.

- **Low** uses standard world detail, 70% render resolution, no shadows and no lighting effects.
- **Balanced** keeps high world detail at 85% render resolution, with shadows but without lighting effects.
- **High** uses high world detail, 100% render resolution, shadows and lighting effects.
- **World detail** controls the existing low-detail profile: streaming ranges, ground texture resolution, shadow-map size, water reflections and the render cap.
- **Render resolution** scales the drawing buffer on top of that cap.
- **Street activity** is independent of the presets. **No activity**, **Quiet**, **Standard** and **Busy** scale the ambient vehicle and pedestrian pools; the pool sizes also follow the world detail profile.
- Distant pedestrians switch to shared instanced silhouettes, so the street stays populated without a skeleton and shadow for every person.

Software rendering keeps shadows and lighting effects off. Devices without float render targets also keep lighting effects off, and the panel explains why.

## Loading while moving

The camera chooses the order of work. Movement predicts which cells will be needed over the next 0.91 seconds, up to 54 m ahead. The ground beneath the player stays first in line even during free look. A teleport resets that prediction and finishes the immediate surroundings before presentation. During ordinary movement, paving and building generation yield between batches. The target CPU budget starts at roughly 4 ms for compact mode and 5 ms otherwise. It grows for vehicles covering more distance per frame. A single building or landmark can exceed the budget.

Detail levels overlap on the way out of a district. This prevents repeated switching near a boundary. When moving, visible replacements share a dither pattern for about a quarter of a second. Each screen pixel takes one of the two models and writes normal opaque depth. The renderer caps the triangle count in these handovers and skips the fade for slow frames, teleports and large replacements. Distant façades retain simplified window patterns. In flight, district maps, tree cover and landmark silhouettes take priority over shop fittings. At street height, the software profile can skip a whole batch hidden behind one solid building wall.

## Checks

Run `node --test tests/streaming.test.mjs tests/aerial.test.mjs tests/paving.test.mjs` for repeatable geometry, handover, visibility and scheduling checks. Performance still varies with hardware, renderer, scene and direction of travel; measure changes on the target GPU rather than treating an old result as a contract.
