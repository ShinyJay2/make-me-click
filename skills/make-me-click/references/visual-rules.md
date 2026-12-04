# Visual rules

The look exists to keep attention on the one thing that changes.

## Colour

Use the tokens, never hard-coded colours:

| Token | Use |
|---|---|
| `--mmc-accent` | The subject: what the reader should watch right now |
| `--mmc-second` | A second quantity that must be told apart from the first |
| `--mmc-text` | Reference objects and constraints |
| `--mmc-muted`, `--mmc-line`, `--mmc-grid` | Axes, grids, inactive structure, secondary labels |
| `--mmc-bg` | The ground |

A colour keeps one meaning across the drawing, the caption and the equation (wrap an equation term with `\htmlClass{fx-a}{...}` for the accent or `fx-b` for the secondary). Two highlight colours at most.

## Lines and shapes

- Hairlines: primary curves and highlighted edges 1.5 to 2 px, structure about 1 px, grids and meshes 0.5 to 0.75 px.
- Rounded caps and joins. No shadows, glow, gradients, bevels or 3D effects on flat things.
- Dashed lines are only for references: a target, a previous state, a bound, the "what if" line.
- Points are small solid dots with a pale halo (`dot()`). Arrows are thin with small heads.
- Grids fade toward the edges (wrap them in the engine's mask: `mask="url(#${id}m)"`).
- Filled regions use the accent at low opacity (0.1 to 0.25) with a hairline outline.

## Text

- In the drawing: short italic serif labels (`fx-lab`), small numbers (`fx-tick`), nothing longer than a few words.
- One-line caption above the drawing (the engine renders it from the step).
- Equation under the drawing in KaTeX, colour-matched.
- Live values in the monospace readout, computed from the same model that draws the figure.
- No labels outside the drawing area, no labels on top of each other. The checker enforces both.

## Layout

- Leave about 6 to 10 percent margin inside the view box; labels near edges get clipped on phones.
- The drawing reads at 390 px wide. Prefer a taller view box over tiny text.
- Light and dark are equal; check both.
