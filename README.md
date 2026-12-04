<div align="center">

# MakeMeClick

**Any hard concept, animated until it clicks.**

Ask Claude to explain something hard, and the answer plays right in the chat: a step-by-step animated explanation you can play, pause and poke at. It finds where people get stuck, gets the math right, and shows why, in 3D when the idea is really three-dimensional. Also works in Claude Code, Codex and Cursor.

[**Add to Claude**](#install) · `npx skills add ShinyJay2/make-me-click`

[한국어](README.ko.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/claude-demo.gif" alt="A real Claude.ai session: asked why a too-big learning rate blows up training, Claude uses the skill and the explanation plays as an interactive figure right inside the chat message" width="880">

<sub>A real Claude.ai session (the answer took a few minutes; this shows the result). Claude picked up the skill, built and checked the figures, and the explanation plays inside the chat message itself: no side panel, no new tab.</sub>

</div>

## Use it while you learn

You are reading a paper, debugging, or studying with your agent, and something does not make sense. Ask:

```
make me click: why does softmax stop us from reordering attention?
make me click on this function. what does the event loop do with it?
explain consistent hashing with make-me-click
```

The agent works out what exactly is confusing, checks the math, and builds the explanation: the question as a title, the answer in one sentence, then animations that show why. Each animation plays by itself, one change at a time, with a caption for every step. Pause it, step through it, or change the one parameter that matters and watch everything follow. Every number on screen comes from the same calculation that draws it.

**It plays right where you ask.**

- **Claude (claude.ai, desktop, mobile):** the explanation plays inline, inside the chat message. Install by uploading the skill once (see below).
- **ChatGPT:** plays inline in the chat too. Install: Skills → Add → Upload from computer, then choose `make-me-click.zip`. Name it in the prompt ("use the make me click skill: ...") so ChatGPT picks it; it does not always pick it up on its own yet.

  <details><summary>See it in ChatGPT</summary>

  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/chatgpt-demo.gif" alt="A real ChatGPT session: asked to explain why 0.1 + 0.2 is not 0.3 with the skill, the figure plays inside the chat" width="640">

  </details>
- **Coding agents (Claude Code, Codex, Cursor):** every explanation goes into one study notebook, a single page per project that stays open beside your terminal or editor and refreshes as you ask.
- **Sharing:** one self-contained HTML file, figures for your own site, or a GIF or MP4 of any figure.

## What the explanations look like

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-dark.gif">
  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-light.gif" alt="Four MakeMeClick explainers playing: a neural network folding a surface, gradient descent leaving a loss bowl, word vectors in 3D, and the LLM temperature terrain" width="880">
</picture>

## Gallery

Every explainer below was made with the skill. Open one.

<details>
<summary><b>How does an LLM pick the next word?</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

It doesn’t pick it outright. The model scores every word it knows, turns the scores into probabilities, optionally trims the unlikely tail, and then rolls a weighted die. Temperature and top-p change the die, not the model.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/llm-sampling.gif" alt="How does an LLM pick the next word?" width="640">

[Source](examples/llm-sampling) · Open `examples/llm-sampling/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>Why does a learning rate that's too big make training blow up?</b> &nbsp;<sub>Machine learning · 3D</sub></summary>
<br>

Each gradient step multiplies your distance from the minimum by a fixed factor, 1 − η × curvature. Push the learning rate η past 2 / curvature and that factor drops below −1: every step overshoots by more than it corrects, and the error grows instead of shrinking.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/learning-rate.gif" alt="Why does a learning rate that's too big make training blow up?" width="640">

[Source](examples/learning-rate) · Open `examples/learning-rate/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>Why is king − man + woman close to queen?</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

Because an embedding turns how a word is used into a position, and the step from man to woman is nearly the same arrow as the step from king to queen. Start at king, follow that arrow, and the closest word to where you land is queen.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/embeddings.gif" alt="Why is king − man + woman close to queen?" width="640">

[Source](examples/embeddings) · Open `examples/embeddings/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>How does a neural network bend a straight line into a curve?</b> &nbsp;<sub>Machine learning · 3D</sub></summary>
<br>

Each hidden unit is a flat plane folded along one line. Adding folded planes gives a surface with creases, and the decision boundary, where that surface crosses zero, bends at every crease. More units, more bends.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/neural-boundary.gif" alt="How does a neural network bend a straight line into a curve?" width="640">

[Source](examples/neural-boundary) · Open `examples/neural-boundary/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>Why is 0.1 + 0.2 not 0.3?</b> &nbsp;<sub>Numbers</sub></summary>
<br>

Neither 0.1 nor 0.2 can be stored exactly in binary, so both are saved slightly too large. Their tiny errors add up to land exactly halfway between two storable numbers, and the tie rounds up to 0.30000000000000004.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/floating-point.gif" alt="Why is 0.1 + 0.2 not 0.3?" width="640">

[Source](examples/floating-point) · Open `examples/floating-point/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>How does JavaScript run async code on one thread?</b> &nbsp;<sub>JavaScript</sub></summary>
<br>

It does not run async code in parallel. It runs one thing at a time, hands the waiting to the browser, and when the stack is empty an event loop feeds it queued callbacks: every promise callback first, then the next timer or event.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/event-loop.gif" alt="How does JavaScript run async code on one thread?" width="640">

[Source](examples/event-loop) · Open `examples/event-loop/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>Why is a hash table O(1), and when does it stop being?</b> &nbsp;<sub>Data structures</sub></summary>
<br>

A hash function turns the key into the bucket number, so a lookup jumps straight to one bucket instead of searching. It stays O(1) only while buckets hold a few keys each, which is why tables grow as they fill.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hash-table.gif" alt="Why is a hash table O(1), and when does it stop being?" width="640">

[Source](examples/hash-table) · Open `examples/hash-table/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>How do two strangers agree on a secret while everyone is listening?</b> &nbsp;<sub>Security</sub></summary>
<br>

They never send the secret. Each one mixes a private number into a public one and they swap only the mixtures; adding your own secret to the other’s mixture gives both of them the same key, and undoing a mixture is practically impossible.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/diffie-hellman.gif" alt="How do two strangers agree on a secret while everyone is listening?" width="640">

[Source](examples/diffie-hellman) · Open `examples/diffie-hellman/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>What is a Git branch, really?</b> &nbsp;<sub>Git</sub></summary>
<br>

A branch is a name that points at one commit. Committing moves that name forward, creating a branch writes a new name, and nothing is ever copied. HEAD just says which name you are on.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/git-branches.gif" alt="What is a Git branch, really?" width="640">

[Source](examples/git-branches) · Open `examples/git-branches/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>Why is looping over rows faster than columns?</b> &nbsp;<sub>Systems</sub></summary>
<br>

Memory reaches the CPU in 64-byte lines, not one number at a time. Walking along a row uses every number in each line it loads; walking down a column uses one number per line and throws the rest away.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/cpu-cache.gif" alt="Why is looping over rows faster than columns?" width="640">

[Source](examples/cpu-cache) · Open `examples/cpu-cache/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>What does backpropagation actually send backward?</b> &nbsp;<sub>Machine learning</sub></summary>
<br>

One number per connection: how much the loss would change if that value changed a little. It starts as 1 at the loss, and at every operation on the way back it is multiplied by that operation's own local slope. That is the chain rule, done once per edge instead of once per weight.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/backprop.gif" alt="What does backpropagation actually send backward?" width="640">

[Source](examples/backprop) · Open `examples/backprop/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>Why does consistent hashing move so few keys when a server joins?</b> &nbsp;<sub>Distributed systems</sub></summary>
<br>

With hash mod N, every key’s server depends on N, so adding a server changes the answer for almost every key. On a hash ring, a key only depends on the nearest server clockwise, so a new server can only take the keys in the one arc it lands in, about 1/(N + 1) of them.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/consistent-hashing.gif" alt="Why does consistent hashing move so few keys when a server joins?" width="640">

[Source](examples/consistent-hashing) · Open `examples/consistent-hashing/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>How does a database index find one row among millions so fast?</b> &nbsp;<sub>Databases</sub></summary>
<br>

Because it never looks at most of the table. A B-tree index keeps the keys sorted in pages that each hold hundreds of keys, so a lookup reads one page per level, and even a billion rows need only about four levels.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/btree-index.gif" alt="How does a database index find one row among millions so fast?" width="640">

[Source](examples/btree-index) · Open `examples/btree-index/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>How can a Bloom filter say “definitely not” but only “maybe yes”?</b> &nbsp;<sub>Data structures</sub></summary>
<br>

Because a Bloom filter stores only bits, not the items. Each item turns on a few bits. A bit that is still 0 proves nothing ever hashed there, so “no” is certain. A bit that is 1 might have been turned on by some other item, so “yes” can be wrong.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/bloom-filter.gif" alt="How can a Bloom filter say “definitely not” but only “maybe yes”?" width="640">

[Source](examples/bloom-filter) · Open `examples/bloom-filter/explainer.html` in a browser to play it yourself.

</details>

<details>
<summary><b>Why does binary search need only log₂ n steps?</b> &nbsp;<sub>Algorithms</sub></summary>
<br>

Because the array is sorted, comparing the target with the middle element rules out half of the candidates at once. Halving a million items reaches one item after only 20 halvings, so the number of steps grows with the number of digits of n, not with n.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/binary-search.gif" alt="Why does binary search need only log₂ n steps?" width="640">

[Source](examples/binary-search) · Open `examples/binary-search/explainer.html` in a browser to play it yourself.

</details>

## Install

**Claude (claude.ai, desktop, mobile):** download [`make-me-click.zip`](https://github.com/ShinyJay2/make-me-click/releases/latest/download/make-me-click.zip), then in Claude open **Plugins → Add → Upload plugin** and choose the file. Code execution must be on (Settings → Capabilities → "Create and edit files").

**Coding agents:**

```
npx skills add ShinyJay2/make-me-click
```

The [skills CLI](https://github.com/vercel-labs/skills) installs into Claude Code, Codex, Cursor, OpenCode and other agents that read Agent Skills. Add `-g` to install for your user instead of the current project.

<details>
<summary>Install by hand</summary>
<br>

Copy `skills/make-me-click` into your agent's skills folder:

| Agent | Folder |
|---|---|
| Claude Code | `~/.claude/skills/make-me-click` |
| Codex CLI | `~/.agents/skills/make-me-click` |
| Cursor, OpenCode and others | their skills folder |

```
git clone --depth 1 https://github.com/ShinyJay2/make-me-click
cp -R make-me-click/skills/make-me-click ~/.claude/skills/
```

</details>

Needs Node.js 22 or newer, and Chrome or Chromium for the visual check. What it makes needs nothing: open it from disk or host it anywhere.

## How it works

Most AI visuals impress. These teach. The skill makes the agent follow a workflow:

1. **Find the confusion, not the topic.** "Hash tables" is a topic. "Why is lookup O(1) if keys can collide?" is a confusion, and a figure built around it has a clear moment of payoff. Your follow-up questions are the best evidence; places where a source skips steps are the next best.
2. **Get the truth first.** The model behind the figure is written as small functions and checked by hand. Geometry, motion, captions and live numbers all come from it.
3. **Reach for 3D when it is real.** A loss over two weights is a landscape, a network's output over two inputs is a folded surface, word vectors are points in space. Those get a 3D figure you can turn, with camera moves to the view that answers the question. Flat things stay flat.
4. **One change per step.** Structures build up in order, alternatives morph into each other, and the step that answers the question is unmistakable.
5. **Verify like a reviewer.** A headless check steps through every figure in light and dark, on desktop and phone, and fails on wrong values, overlapping or clipped labels, unreadable text and errors. Then the agent looks at the screenshots as a first-time reader would.

The result is one HTML file, usually 25 to 60 KB, with light and dark themes, keyboard control and reduced-motion support. It works on a phone. To share a figure, the skill can record it as a GIF or MP4.

## Put figures in your own site

The figures are plain ES modules on a small engine (`engine/figures.js`, about 14 KB). Include the engine and styles once, then place figures anywhere:

```html
<link rel="stylesheet" href="figures.css">
<script type="module" src="figures.js"></script>

<div data-figure="hash-collisions" data-module="fig-hash"></div>
```

Map your site's colours onto the `--mmc-*` tokens and the figures follow your theme. They load only when scrolled near and draw only when something changes.

## Repository

```
skills/make-me-click/    the skill: SKILL.md, engine, templates, scripts, references
examples/                every gallery explainer: source and a ready-to-open explainer.html
```

## Contributing

New explainers are welcome. Make one with the skill, run `check.mjs` until it is clean, and open a pull request with the folder under `examples/`. Good explainers answer a question people actually ask, in plain words, with exact numbers.

## License

MIT
