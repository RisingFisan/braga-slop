# Streaming Braga

The city keeps the current buildings and street in view while it prepares their replacements. Each 96 m tile owns its pavement, water, crossings, road map and nearby buildings. Dense streets split building batches into 16 m or 48 m groups. A single façade can gain detail without rebuilding the whole junction. Static meshes reuse unchanged parts. Map textures have mipmaps and packed vertex colours use one byte per channel.

## Player graphics settings

Open **Esc → Settings → Graphics**. A suggested preset appears after a short sample of ordinary gameplay with the frame limit off. Your saved choices take precedence. Individual changes show **Custom** when they no longer match a preset.

- **Potato** uses the shortest streaming range, sparse trees, a smaller street population and 55% render resolution. Dynamic resolution targets 30 FPS.
- **Low** uses standard world detail, 70% render resolution, a shorter draw distance and no dynamic shadows or reflections.
- **Balanced** keeps high world detail at 85% render resolution, with a cached 1024-pixel shadow map and no lighting effects or dynamic reflections.
- **High** uses high world detail, 100% render resolution, cascaded shadows, reflections, ambient occlusion and FXAA.
- **Ultra** uses 100% render resolution, the longest draw distance, fine shadows, higher resolution reflections, fine ambient occlusion with a short-range diffuse bounce and temporal anti-aliasing. Its long edge is capped at 3840 pixels.
- **Advanced graphics** lets you adjust draw distance, vegetation, shadow quality, reflections, rain, ambient occlusion, anti-aliasing, dynamic resolution, target FPS and frame limit. Shadow quality needs Shadows enabled. Lighting effects enable the post-processing controls.
- **Render resolution** scales the internal scene after the display pixel ratio and preset cap. Temporal mode reconstructs the output from jittered samples and depth history. Moving objects can leave short trails. Choose FXAA if these are distracting.
- **Dynamic resolution** adjusts internal scale between 65% and 100% of the chosen resolution setting. It never raises the frame limit.
- **Street activity** is independent of the presets. **No activity**, **Quiet**, **Standard** and **Busy** scale the ambient vehicle and pedestrian pools; the pool sizes also follow the world detail profile.
- Distant pedestrians switch to shared instanced silhouettes. A 7 m overlap keeps the current representation while a walker is near the switch distance.
- Distant benches, bins and lamps use simpler shapes beyond 28 m on Low and Potato, or 64 m on the other presets, measured from the last scenery update. Seating, lights, collisions and breakage share the same placements in every preset.

Known integrated GPUs and touch devices start on Low when there is no saved choice. Outdoor reflections refresh one face of the environment cube per frame and pause in high flight. Fine ambient occlusion uses nearby depth and colour to approximate indirect light. The sky takes cloud thickness into account when shading sunlight.

Software rendering keeps shadows and lighting effects off. Devices without float render targets also keep lighting effects off, and the panel explains why.

## Loading while moving

The camera chooses the order of work. Movement predicts which cells will be needed over the next 0.91 seconds, up to 54 m ahead. The ground beneath the player stays first in line even during free look. A teleport resets that prediction and finishes the immediate surroundings before presentation. During ordinary movement, paving and building generation yield between batches. The target CPU budget starts at 3.2 ms for compact mode, 3.65 ms for Low and 4.71 ms for higher detail. Flight and late frames shorten that budget. A pending skyline update can wait for a quieter frame, with a limit on how long it may wait. A single building or landmark can exceed the budget.

Detail levels overlap on the way out of a district. This prevents repeated switching near a boundary. When moving, visible replacements share a dither pattern for about a quarter of a second. Each screen pixel takes one of the two models and writes normal opaque depth. The renderer caps the triangle count in these handovers and skips the fade for slow frames, teleports and large replacements. Distant façades retain simplified window patterns. In flight, district maps, tree cover and landmark silhouettes take priority over shop fittings. At street height, software rendering and Low with shadows and reflections off can skip a whole batch hidden behind one solid building wall.

## Indoor visibility

Office and shopping centre cameras share the outdoor scene. The renderer
tests whole object bounds against opaque wall, floor and ceiling panels
from the finished rooms. Windows and doors stay open. Each camera selects
its own furniture instances, including the orthographic room shadow camera.
Outdoor shadow updates retain their casters and reflection captures see the
full scene. Separate hotel and shop scenes use the same furniture selection.

Run `npm run profile -- --critical --target --seconds=6` for the exterior,
reception, kitchen, workspace and lower floor at the High target resolution.
Compare median and 95th-percentile triangle counts separately because the
periodic shadow refreshes add draws to the latter.

## Texture quality

The city surface atlas uses two sRGB texture arrays with 49 and 48 layers.
On a Radeon RX 6900 XT with Windows driver 32.0.21045.35002, repeated uploads
of a single 97-layer mipmapped sRGB array raised integer division and overflow
exceptions in `amdxx64.dll`. Keep both arrays within the tested size.

[The arrays](src/render/surfaceMipmaps.js) share the original pixel buffer.
The GPU generates all ten levels and decodes sRGB before filtering. The split
keeps the peak at ten texture units. Terrain samples only the first array,
and other surface shaders read material properties from packed integer
uniforms. After upload, the renderer releases the procedural colour and
normal pixels (102.25 MiB on hardware). It regenerates them on context
restoration, so recovery includes the cost of drawing the atlas again.
Run `node tests/browser.mjs --context` after rebuilding to check the actual
storage format on startup and restoration.

Run `npm run build` and open `index.html`. Use `npm run check:generated` to verify the build. **Advanced graphics → Texture quality** overrides the preset independently of draw distance and effects.

| Preset | Street materials | Character atlas |
| --- | --- | --- |
| Potato and Low | Procedural | 2K |
| Balanced | Embedded 512 px scans | 2K |
| High | Local 1K scans | 4K |
| Ultra | Local 2K scans | 4K |

Balanced and above also decode the embedded 1K asphalt, grass, plaster and concrete maps. Low releases both material arrays. Keep `hd/streets-1024.js` and `hd/streets-2048.js` alongside the game in the `hd` directory for the highest detail. These contain only texture data. Missing levels fall back to the last available level. Devices without S3TC use the 512 px scans. Software rendering uses procedural surfaces and the 2K atlas.

## Characters and outfits

Open **Character → Dresses** to choose a shift dress, sundress, halter dress, midi dress or tiered dress. Each has a colour palette and optional prints. Choosing a top or bottom restores separates. The previous top and bottom stay selected while a dress is on. **Features** changes the face shape, jaw, nose and mouth. **Face** includes eye colour and expression. **Body** changes shape, build, skin tone and age.

Choose a swatch, open **Custom colour** or enter a six-digit hex value for tops, legwear, dresses, footwear, socks, bags, headwear and glasses frames. **Apply** saves each dye independently. Older colours remain available on saved outfits. **Socks** includes low, knee-high and thigh-high socks, sheer tights, opaque tights and fishnets. Opaque tights fully cover the skin with a matte knit. The knit and mesh patterns follow the legs through each pose.

All presets share fitted meshes. Players retain the detailed rig on every preset. Nearby pedestrians use facial and fabric animation within 8 m, or 3 m on the low detail profiles. Another 2 m of travel away from the character switches back to the reduced skeleton mesh. Farther away, the crowd uses shared silhouettes. These distances refer to the camera.

## Rebuilding the art

Ordinary game builds use the prepared assets in `assets/`, `src/game/motion.json` and `hd/`. Only the following authoring steps need their original sources.

- `npm run pack:people` uses curl, Blender 5.2, Python with NumPy 2 and SciPy, and the Node development dependencies. Set `BLENDER` and `PYTHON` to executable paths if needed. The [packer](tools/pack-people.mjs) verifies [source hashes](tools/people-sources.json), caches the archives in `.cache/people/`, builds [additional garment pieces](tools/tailor.py) and [fits the rig](tools/fit-people.py). It simplifies the meshes, transfers the garment coverage masks and writes `assets/people.bin.gz`, `assets/people.webp` and `hd/people.webp`. Only these prepared assets enter the builds.
- `npm run pack:models` needs Blender 5.2, Python with NumPy and curl. Set `BLENDER` and `PYTHON` to executable paths if needed. The command retrieves missing source files into `.cache/realism/` and checks their digests. It uses [street-models.py](tools/street-models.py) to fit the face and hands, shape five car bodies around their chassis dimensions, bevel the furniture and produce smaller meshes. The [motion extractor](tools/motion.py) removes root travel and reduces joint motion to cyclic tracks. The walking controller retains foot planting, jumps and interaction poses.
- `assets/street.glb` uses metres with Y up. Export one indexed triangle mesh per named part, with applied transforms and vertex normals. Palette colours, surface layers and rig attachments are assigned at runtime. The [reader](src/render/models.js) supports this specific Blender export format. It rejects external buffers, unapplied transforms and unsupported extensions. Gzip compression happens at build time.
- `npm run pack:scans` needs curl and the development dependencies. The [packer](tools/pack-scans.mjs) prepares mip levels in BC3 format from diffuse, roughness and OpenGL normal maps. The additional surfaces are cobbles, granite, terracotta, bark, wood, brick, dirt and weathered metal. See [asset credits](THIRD_PARTY_NOTICES.md) for sources.
- After changing the building footprints or heights, run `npm run bake:light`. The [baker](tools/bake-light.mjs) traces eight horizon directions on a 3 m grid across the central 6.144 km square. The shader uses these sky visibility estimates for ambient shade and a warm bounce approximation. Coverage fades towards rooftops and distant views. Outside this area, the ordinary hemisphere light and shadows still work.

## Checks

Run `npm run test:people` after building to exercise the pickers, save and reload custom outfits, restore separates and capture wardrobe sheets and street portraits in `.cache/wardrobe-check/`. Inspect the shoulders, cuffs, waist, hems and shoe openings. The automated tests also check arm coverage and intersections between moving legs, skirts and coats at both detail levels.

Run `npm run test:poses` to check the animated wardrobe against the real movement, gym, riding and football controllers. It samples 20 outfits on three body shapes at both detail levels, including transitions into and out of activities. It tests the rendered triangles for hands and legs crossing the selected garments and for bottom layers crossing outerwear. The sweep uses the regular frame and flats. Socks, tights and fishnets share the legs' geometry. Check the motion visually as well, especially for gaps, stiff folds and contact with equipment.

Run `npm run test:hd` after building to exercise loading, switching, releasing and reloading the optional maps with network access disabled. The test also captures a portrait and a close view of the player car in `.cache/graphics-folder/`.

Run `npm run profile -- --preset=low --seconds=5 --out=.cache/low` for walking, flying and driving probes. Compare identical viewports, activity and routes. The driving probe starts on Avenida Padre Júlio Fragata. It supersedes the older route that could stop against a building.

Use `npm run profile -- --preset=ultra --target --seconds=6 --out=.cache/targets/ultra` for the preset’s target viewport. The target viewports are 720p at 30 FPS for Potato, 900p at 60 FPS for Low, 1080p at 60 FPS for Balanced, 1440p at 60 FPS for High and 4K at 30–60 FPS for Ultra. These are goals. The internal resolution still follows the chosen settings. The reports include average FPS, the slowest 1% of frames converted to FPS, frame-time percentiles and GPU timings when the browser supports timer queries.

Run `npm run test:graphics` after building. These checks switch all five presets in nine scenes including a tunnel, check for blank frames, test resource transitions, record renderer counters and save 1280×720 screenshots under `.cache/graphics/`. For a single view use `npm run capture -- --at -376,-27 --heading 90 --preset ultra --weather wet`.

Run `node --test tests/streaming.test.mjs tests/aerial.test.mjs tests/paving.test.mjs` for repeatable geometry, handover, visibility and scheduling checks. Performance still varies with hardware, renderer, scene and direction of travel. Measure changes on the target GPU.
