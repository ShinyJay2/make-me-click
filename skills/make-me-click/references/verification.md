# Verification

A figure is done when the mechanics pass and a first-time reader would get it.

## 1. Math, independently of the drawing

Recompute at least one state by hand or in a tiny separate script: a hash bucket index, a sampled probability, a gradient step, a float's bits. Check edge values (zero, empty, maximum). If the readout and the hand calculation disagree, the figure is wrong, however good it looks.

## 2. Mechanics

```
node scripts/build.mjs path/to/index.html -o page.html
node scripts/check.mjs page.html --out checks
```

Fix every reported problem: console errors, NaN or undefined values, labels outside the drawing, overlapping labels, the readout covering a label, page or figure overflow, captions over one line. Re-run until it prints "No mechanical problems found."

## 3. Read the screenshots

Open the light and dark screenshots at both widths and ask:

- Step 1: would someone who has never seen this understand what is on screen?
- Every step: does the caption describe what just changed?
- The click: is the answer to the question unmistakable at that step?
- Phone: are labels readable, is anything cramped or clipped?
- Dark: is everything visible, is any colour too faint?

Use `--all-steps` when you need every step.

## 4. The page as a whole

- The title is the reader's question; the gist answers it in one or two sentences.
- Each figure sits next to the paragraph it supports.
- Nothing is claimed that the figure or the sources do not show.
- The single-file build opens from disk with no network (KaTeX falls back to plain text if offline).
