# Engine API

`engine/figures.js` is one ES module with no dependencies. It renders each `<div data-figure="NAME">` with the figure registered under that name. Figure modules take everything from `globalThis.FX` (do not import the engine; that keeps one shared instance and lets `build.mjs` inline the page into one file).

```js
const {register, figure, camera, tex, f2, pad, P, poly, pline, seg, lab, dot, op, lerp, slider, choice, reduce, again} = globalThis.FX;
register('NAME', host => figure(host, {...config}));
```

## `figure(host, config)`

| Key | Type | Meaning |
|---|---|---|
| `title` | string | Figure heading. Say what it shows ("Same answer, smaller detour"), not a label like "Visualization". |
| `desc` | string | Paragraph under the figure: scope, caveats, what is illustrative. |
| `W`, `H` | numbers | SVG view box size. 600 to 640 wide reads well; pick the height the content needs. |
| `init` | object | Initial state. Every key any step or control sets must be here. Numbers ease, strings switch at once. |
| `steps` | array | `{caption, to, hold?, push?}`. Each step is `init` plus every `to` from step 1 to this one, so any step can be reached directly. `hold` is seconds to stay after motion settles (default 3.4). `push: true` (or a scale like 1.08) leans the camera in on the step that answers the question; set `pushAt: [x, y]` in the config to aim it. |
| `tau` | object | Easing time constant per numeric key, seconds (default 0.35). Use `0` for discrete values (an index, a count) so they never pass through wrong in-between labels. |
| `render(s, id)` | function | Returns the SVG body for the current eased state `s`. `id` is unique per figure (use it for the fade mask `url(#${id}m)` and any defs). Pure: draw from `s` only. |
| `readout(s)` | function | Monospace live values, newline separated. Compute from the model, not from the drawing. |
| `equation(k, t)` | function | TeX for the equation under the figure; `k` is the step index, `t` the target state. Colour terms with `\htmlClass{fx-a}{..}` and `\htmlClass{fx-b}{..}`. |
| `controls` | string | HTML from `slider()` and `choice()`. Omit for no controls. |
| `format(name, value)` | function | Text shown next to a control's label. |
| `onInput(t, name, value)` | function | Adjust other targets when the reader changes a control. |
| `groupBy` | string or false | The select whose value is the category. Default: the first select whose value the steps change. Play, prev, next and dots stay inside the selected category. |
| `rotate` | `[azMin, azMax, elMin, elMax]` | Enable drag to turn a 3D figure; state must contain `az` and `el`. |
| `readoutAt` | `'below'`, `'top'`, `'bottom'` | Readout under the drawing (default) or overlaid in a corner. Overlay only where that corner is empty in every step. |
| `num` | number | Figure number; defaults to the figure's order on the page. |

Behaviour you get for free: auto-play that starts when the figure scrolls into view, pause when offscreen or the tab is hidden, drawing only when state changes, keyboard (left and right arrows step, space plays), reduced motion (steps land instantly), step dots, category grouping, and reader-chosen secondary selects that stay fixed while stepping.

## Helpers

| Helper | Returns |
|---|---|
| `seg(a, b, cls, extra)` | `<line>` from point `a` to `b` |
| `pline(points, cls, extra)` | Open path through points |
| `poly(points, cls, extra)` | Closed path |
| `lab(p, text, cls = 'fx-lab', dx, dy, extra)` | `<text>`; `extra` can add `text-anchor="middle"` |
| `dot(p, cls)` | Point with halo, in the accent unless `cls` changes it |
| `op(o)` | ` opacity="o"` clamped to 0..1, for fading groups: `` `<g${op(s.show)}>...</g>` `` |
| `lerp(a, b, t)` | Linear interpolation |
| `camera(az, el, scale, cx, cy)` | Orthographic projector: `cam([x, y, z])` gives `[sx, sy, depth]`; larger depth is farther. `cam.view` points from the scene to the viewer. |
| `surface(cam, f, {x, y, n, fog, cls})` | A height surface z = f(x, y) with depth: quads sorted far to near, lit by slope, fading into fog toward the back. Use it for every 3D surface. |
| `hidden(cam, f, p, {x, y})` | True when point `p` is behind the surface `f` from the current view. |
| `path3(cam, f, points, cls, {x, y})` | A 3D polyline drawn solid where visible and faint where the surface hides it (paths on or above a surface). |
| `spread(labels, {size})` | Nudges labels `[{p, t, anchor}]` apart so none overlap; use for 3D point labels, especially on phones. |
| `tex(s, display)` | KaTeX HTML (plain text fallback without KaTeX) |
| `f2(x, n = 2)` | Fixed decimals without "-0.00" |
| `pad(s, n)` | Pad for aligned readouts |
| `slider(name, title, min, max, step, value)` | Range control bound to state key `name` |
| `choice(name, title, [[value, label], ...])` | Select bound to state key `name` |
| `again()` | Call inside `render` while a time-based effect of your own is unfinished, to get another frame. Prefer eased state keys instead. |
| `reduce` | The reduced-motion media query |
| `compact(host)` | True when the figure is narrower than 520 px (a phone). Choose a narrower view box and larger spacing; the engine remounts the figure if the reader rotates or resizes across the breakpoint. |

## CSS classes for SVG

| Class | Look |
|---|---|
| `fx-grid` | Faint grid line (wrap grids in the fade mask) |
| `fx-axis` | Axis line |
| `fx-lab`, `fx-tick`, `fx-op` | Italic serif label, small number, operator sign; add `fx-a` or `fx-b` to colour a label |
| `fx-curve` | Main curve, accent, 2 px |
| `fx-ref` | Dashed reference line |
| `fx-vec-b`, `fx-head-b`, `fx-line-b` | Secondary-colour vector, arrow head, thin line |
| `fx-mesh` | Group of wireframe surface polygons |
| `fx-plane`, `fx-plane-b` | Translucent plane, neutral or secondary |
| `fx-samples` | Group of sample circles |
| `fx-bars` | Group of outlined accent bars |
| `fx-frame`, `fx-cell` | Matrix or box outline and its inner grid lines |
| `fx-fill`, `fx-fill-y` | Group of filled cells, accent or secondary |
| `fx-thin`, `fx-rug` | Groups of thin accent lines |

Add figure-specific classes in a `<style>` the module injects once, scoped under `.fx`, using the `--mmc-*` tokens.

## Placement

Standalone page: `templates/page.html` already loads the engine and `./figures.js`. Existing site: include `figures.css` and `figures.js` once, add `<div data-figure="NAME" data-module="fig-FILE"></div>`; the engine imports `fig-FILE.js` from the engine's folder when the figure comes near the viewport. Map the site's palette onto the `--mmc-*` tokens.
