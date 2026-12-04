---
name: make-me-click
description: Turn a hard technical concept into a step-by-step animated explanation that makes it click, shown where the reader already is - drawn inline in the chat message in apps that render HTML visuals (Claude, ChatGPT), in a live study notebook beside a coding agent (one page per folder that keeps growing), or as one self-contained HTML page or figures for a site. Use when someone asks to explain, visualize, animate, or "make me understand" a concept, algorithm, formula, protocol, data structure, system behaviour, paper section, or piece of code, or wants an explanatory figure for a blog post, docs, lecture notes, or a README. Also use when an existing explanation or diagram is not landing and needs to show how something works rather than what it looks like.
---

# MakeMeClick

The goal is not a picture of the concept. The goal is the moment the reader says "oh, that's why". Every decision below serves that moment: find where understanding breaks, then build an animation that walks across that gap one visible change at a time.

What you deliver: an explanation that opens with the question the reader is stuck on, answers it in one sentence, then shows one animated figure per point of confusion. Each figure plays by itself, can be paused and stepped, and lets the reader change the one parameter that matters. Every number on screen comes from the same calculation that draws it.

## Workflow

Work in this order. Most of the quality is decided before you draw anything.

### 1. Find the confusion, not the topic

A topic ("hash tables") is not a brief. A confusion ("why is lookup O(1) if keys can collide?") is. Before building, write down 1 to 4 confusions, each as a question a smart reader would actually ask. Rank them and say where each came from:

- **The reader's own words.** If there is a conversation, the follow-up questions ("wait, why...") are the strongest evidence. Use them first.
- **Where the source skips steps.** "It is easy to see", "note that", a derivation that jumps, a shape that changes (L × D to L × L), an order of operations that changes, a result that runs against intuition (more work but faster).
- **What people ask about it.** Issues, Q&A threads, review comments, the parts other explanations spend the most space on.
- **Your own two-leap test.** Ask "why?" of each claim. If answering takes two or more leaps of reasoning, readers will stall there.

If the user is present and the request is broad, show the ranked list in one message and let them pick; otherwise build the top ones and state which evidence chose them. See `references/finding-the-confusion.md`.

### 2. Get the truth first

Collect the real numbers and behaviour: sizes, counts, thresholds, formulas, edge cases. Write the model as small pure functions at the top of the figure module (or in a separate pure file for an existing site) and drive everything from it: geometry, motion, readout, equation, captions. Check the model by hand on one example before drawing. A beautiful figure with a wrong number destroys trust in the whole page.

### 3. Choose the form by counting dimensions, and reach for 3D when it is real

Count the dimensions of the thing being explained, not of the most impressive way to draw it.

- **3D is the signature move. Look for it first.** Many hard ideas have a true third dimension hiding in them: a loss over two weights is a landscape, a network's output over two inputs is a folded surface, a probability over tokens and temperature is a terrain, vectors in a three-dimensional space are points you can orbit. When the object has three real dimensions, draw it in 3D: a fine wireframe surface, a floor grid, a camera the reader can turn, and a step that turns to the view that makes the point (from above to read contours, from the side to read a slice). A good 3D figure is the most memorable thing on the page.
- **Never fake it.** Data that lives in a plane, a one-dimensional result, a flow or a protocol stays 2D. Lifting them into space adds a fake axis, hides the points and costs trust.
- **2D** for anything flat: matrices and shapes, flows and sequences, a function of one variable, data in a plane, a timeline, a protocol exchange.
- **Static** (no steps) only when nothing happens in order. If the order of events is the point, animate it.

See `references/choosing-the-form.md`.

### 4. Design the steps before the drawing

Write the step list first: each step is one visible change plus a one-line caption that says what changed or what to notice. Typical arc: show the setup, introduce the complication, build the key structure in order, reach the moment that answers the question, then show a consequence or an edge case.

- One change per step. Build structures in sequence (cells fill, vectors add tip to tail, layers wrap one by one) instead of revealing the finished result.
- Show alternatives by morphing one into the other, so the difference is the motion itself.
- When a select chooses a category (an algorithm, an order, a mode), each category gets its own short sequence. Play, prev, next and the step dots stay inside the selected category; the engine enforces this.
- Give the reader one control per real parameter (learning rate, load factor, temperature). Never add a control that does not change the lesson.

See `references/step-design.md`.

### 5. Build with the engine

Scaffold a draft, then write the figure module:

```
node scripts/new.mjs make-me-click/drafts/hash-table "Why is a hash table O(1), and when does it stop being?"
```

This creates `index.html` (from `templates/page.html`) and `figures.js` (from `templates/figure.js`). Fill in the gist, the prose, and one `<div data-figure="NAME"></div>` per figure. Each figure is one `register('NAME', host => figure(host, {...}))` call using the shared engine in `engine/figures.js`: state, steps, `render(state)` returning SVG, a readout, an equation, controls. The engine handles easing, auto-play, stepping, categories, keyboard, reduced motion, offscreen pausing and redraw-only-on-change. API: `references/engine-api.md`. Visual language: `references/visual-rules.md`.

### 6. Verify like a reviewer, then read the screenshots

```
node scripts/build.mjs make-me-click/drafts/hash-table/index.html -o /tmp/hash-table.html
node scripts/check.mjs /tmp/hash-table.html --out /tmp/checks-hash-table
```

`check.mjs` steps through every figure in light and dark, at desktop and phone width, and fails on console errors, NaN or undefined values, overlapping or clipped labels, overflow, and over-long captions. Fix every failure. Then open the screenshots and judge them as a first-time reader:

- Does step 1 make sense with no prior context?
- Does each caption match what just moved?
- Is the moment that answers the question unmistakable?
- Are the numbers right? Recompute one by hand.

See `references/verification.md`. Do not report a figure as done until the check passes and you have looked at its screenshots.

### 7. Deliver it where the reader already is

Show the explanation as close to the conversation as the host allows. Pick the first that applies:

1. **The chat can draw inside the conversation (Claude's custom visuals, ChatGPT Visualize or Intelligent UI, or any chat with an inline HTML or visual tool).** Put the explanation in the message itself, right in the flow of the conversation. Never use a side-panel artifact or canvas when an inline visual tool exists. Build the compact inline version from the draft, `node scripts/build.mjs draft/index.html -o inline.html --artifact`, and pass that file's full HTML to the inline tool. Keep the MakeMeClick engine and look exactly as built: do not rebuild the figure in the host's default chart style, and do not swap the engine for the host's components. The build is transparent, fluid and follows the chat's theme variables. If the inline tool limits size, keep one figure per message and continue with the next figure in the next message. Without Node, fill `templates/artifact.html` by hand (engine CSS, engine JS, your figure module).

   Only if the chat has no inline tool but can open artifacts (an HTML artifact or canvas panel), deliver the same file there.

   Equations: some viewers block KaTeX's stylesheet; the engine detects this and renders native MathML, so nothing extra is needed. Without Chrome, or inside an agent sandbox that blocks launching a browser (Codex's default sandbox does), `check.mjs` cannot run. Ask for permission to run it outside the sandbox if you can; otherwise verify the math by hand and review each step against `references/verification.md`.
2. **A coding agent in a terminal or an editor (Claude Code, Codex, Cursor, VS Code).** Terminals cannot render HTML, so use the study notebook: one live page per folder that keeps growing, open beside the chat. Do not open a new page for every question.

   ```
   node scripts/notebook.mjs add make-me-click/drafts/hash-table --chapter "Hash tables"   # first explanation in this conversation
   node scripts/notebook.mjs add make-me-click/drafts/load-factor                           # later ones join the same chapter
   node scripts/notebook.mjs serve &                                                        # once: serves and opens it; later adds refresh it live
   ```

   - Where: `./make-me-click/` in the folder you are working in. If you are not in a project folder (for example the home directory), pass `--home` to use `~/make-me-click/`.
   - Start a new chapter (`--chapter "Topic"`) for the first explanation of each conversation; later explanations join it.
   - Start the server once per session if it is not already running (`serve` says so if it is). Each `add` refreshes the open tab and scrolls to the new section.
   - In an editor (Cursor, VS Code: the environment variable `TERM_PROGRAM` is `vscode`), mention once that the notebook can sit beside the chat: Command Palette, "Simple Browser: Show", then paste the URL the script printed.
   - Inside a git repository the notebook is kept out of commits (`.git/info/exclude`) unless the user wants it committed.
   - In chat, stay brief: the one-sentence answer, then "added to your notebook" with the section link the script prints. The figure does the explaining.
3. **For sharing** (a blog post, docs, a README, one link): build a standalone file with `node scripts/build.mjs draft/index.html -o page.html`, or place the figures in the user's site (see `references/engine-api.md`). To post a figure on social media or in a README, record it: `node scripts/record.mjs page.html --figure NAME --frame --out clip.gif` (or `.mp4`; needs ffmpeg).

## Rules that are easy to break

- Teach, do not decorate. If a figure would be just as clear without motion, it should not move. Use 3D whenever the object truly has three dimensions, and never when it does not.
- Design for a phone too. Read `compact(host)` and lay out a narrower view box when it is true; custom text classes scale with `calc(13px * var(--fx-ts, 1))`. The checker fails labels under 9 px.
- One accent colour for the thing to watch, one secondary for a contrasting quantity, gray for structure. A colour keeps its meaning in the drawing, the caption and the equation.
- Hairline strokes, grids that fade at the edges, italic serif labels in the drawing, small monospace live values in a corner. No shadows, glow, gradients or 3D bevels.
- Short words in the drawing. Captions carry the narrative, one line each. Caveats go in the description under the figure.
- Light and dark are equal citizens; check both. Respect reduced motion. It must work at 390 px wide.
- Never invent results. Illustrative numbers are labelled illustrative; measured numbers cite their source.

## Files

| Path | Use |
|---|---|
| `engine/figures.js`, `engine/figures.css` | The shared figure engine and styles. Theme with `--mmc-*` tokens. |
| `templates/page.html` | Standalone explainer page: question, gist, prose, figures, theme toggle. |
| `templates/artifact.html` | Compact inline version for chats that render HTML (`build.mjs --artifact` fills it). |
| `templates/figure.js` | A complete small figure to copy from. |
| `scripts/new.mjs` | Scaffold an explainer draft. |
| `scripts/notebook.mjs` | The study notebook: add explanations to one live page per folder; serve, open. |
| `scripts/build.mjs` | Inline everything into one shareable HTML file; `--artifact` for the inline chat version. |
| `scripts/check.mjs` | Headless review in both themes and at phone width, with screenshots. |
| `scripts/record.mjs` | Record a figure playing as GIF, MP4 or WebM (smooth 30 fps; `--frame` for a clean card; needs ffmpeg). |
| `scripts/chrome.mjs` | Headless Chrome helper used by the two scripts above. |
| `references/` | Finding the confusion, choosing the form, step design, visual rules, engine API, verification. |
| `../../examples/` | Finished explainers to learn from. |
