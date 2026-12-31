# Checking original designs before editing the remake

Follow the repository AGENTS.md, including the graph lookup before source reads.
For historical paths below, use `git show 54735f4:<path>` on the archived revision.
For ports, comparisons and revisions to an existing feature, do this before editing.

1. Locate and **open the files that define the original feature** and their
   remake counterparts. Read the actual records and the functions that use
   them, including transforms, collision and adjacent features. Graph summaries,
   past messages and screenshots can help locate a record but cannot establish
   what it says. Give delegated agents the same source-check instructions.
2. Record the paths, symbols or record IDs checked and the finding in the
   task update or a relevant test. Compare the old and proposed feature count,
   orientation, endpoints and neighbours in the same frame. Check for an
   existing equivalent before adding another object or route.
3. Use photos for appearance. Check placement against the layout and fixed
   landmarks on a plan. If sources disagree, preserve the established layout
   unless the owner requested a change or independent evidence resolves the
   conflict. Identify missing files or uncertain details explicitly.
4. For fixed layout features add a regression check using independent source
   data or documented anchors. Check the rendered result and both directions
   of travel, including after streaming. Keep original implementation code
   out of the remake.

For example, at Braga Parque read `banks` and `voids` in
`src/world/sites/bragaParque.js`, `escalator` in `src/landmarks/bragaInterior.js`,
the mall and lease records in `remake/world/`, and `gallery` in
`remake/sites/mallGeometry.mjs`. An escalator seen through a gallery opening
may cross the far end of that opening.

## Street reconstruction

Use the `braga-streets` skill when available. For a request to fix streets
around a place, cover the whole visible junction unless the owner narrows
the scope. Check elevation and entrances, both rows of façades, continuous
sidewalks, crossings, traffic, planting and street furniture together.
Use follow-up photos to continue the audit and implementation. Compare
the rebuilt views with the references before reporting what remains.
