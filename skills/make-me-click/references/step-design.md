# Step design

Write the steps as a list of captions before you draw. If the captions read as a clear story on their own, the figure will work.

## The arc

1. **Setup.** The pieces, unchanged. The reader should recognise everything on screen.
2. **Complication.** The thing that makes the question hard (a collision, a lost packet, a rounding).
3. **Build.** The mechanism assembles one visible change at a time.
4. **The click.** The single step where the answer becomes visible. Make it unmistakable: the accent colour, the readout and the caption all point at the same thing, and the camera leans in (`push: true`).
5. **Consequence or edge.** What follows, or where it breaks (the load factor climbs, the learning rate is too large).

Four to eight steps is typical. More than ten usually means two figures.

## Rules

- **One change per step.** If a caption needs "and", consider two steps.
- **Captions are one line** (under about 110 characters): what changed, or what to notice. Not a paragraph. Details belong in the description under the figure.
- **Build, do not reveal.** Cells fill in order, vectors add tip to tail, bits appear one group at a time, packets travel. Avoid showing the finished state and then explaining it.
- **Morph alternatives.** To compare two ways (row-major vs column-major, two orders of multiplication), move or re-shape the same elements from one into the other, so the motion is the difference.
- **Categories own their sequences.** When a select picks a category (a method, a mode, a dataset), give each category its own short sequence. The engine keeps play, prev, next and the dots inside the selected category and starts that sequence when the reader switches.
- **Controls are real parameters.** One slider per quantity the lesson depends on (temperature, load factor, learning rate). A control that does not change the lesson is noise.
- **The tour drives the same state as the reader.** Steps set targets for state keys; the reader's controls change the same keys. Do not keep hidden timers or private animation loops.
- **Pacing.** Default hold is about 3.4 seconds after motion settles; use 1.5 to 2 seconds for setup steps and 4 to 5 for the click. Easing time constants of 0.3 to 0.9 seconds read as calm.
- **Reduced motion.** With reduced motion every step lands instantly; the sequence must still make sense as a series of still frames.
