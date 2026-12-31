# In-game HUD style guide

Use the shared variables in the opening style block of [index.html](index.html). The pause menu, full-screen map and city inspector have their own layouts.

## Type

Use system-ui with tabular numbers and 1.35 line height. Use weight 600 for ordinary text and 700 for emphasis. Keep place names and instructions in sentence case. Reserve uppercase and 0.08em tracking for the task heading.

| Role | CSS variable | Size | Examples |
| --- | --- | --- | --- |
| Primary | --hud-text | 14–16 px | Objective, place, arrival, café status, prompt, GPS distance and turn |
| Detail | --hud-detail | 12–14 px | Day, balance, task heading, street, GPS destination, control hints |
| Time | --hud-time | 18–21 px | Clock only |

The compass is a map symbol. Use a 10–12 px N in a 1.6em circle on Default. Use the primary size in a 1.75em circle on Large.

## Colour and spacing

Use white on the shared charcoal panel (--hud-panel). Keep all text above the minimap white, including the place name, street and arrival notice. Use amber (--accent) for the balance and task heading. Use lavender (--route) for the direction arrow. Keep the minimap borderless. Use --hud-gap for vertical padding and spacing between related panels. Leave 15 px above the map for the north marker.

## Placement

- Align the clock and default minimap widths. At 1280 × 720 both are 216 px. Large expands only the map and its location panel.
- Put the active task below the clock. Show its title above the objective. Hide it in free roam.
- Keep the street and location together above the minimap. A temporary notice replaces the place name.
- Centre GPS guidance on the bottom edge with a 5% inset. Keep the arrow beside the instruction and the destination below it. Stack prompts above GPS. When GPS is hidden, the prompt takes its place on wide screens.
- On narrow screens place GPS below the clock, active objective and any café status, matching their width. Keep the prompt above the map and the touch joystick clear of both. Allow long names to wrap.
