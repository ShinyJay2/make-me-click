# Choosing the form

Count the dimensions of what is being explained. Then choose the simplest form that shows them all.

| The thing is | Form | Examples |
|---|---|---|
| A value changing with one input | 2D plot | loss vs learning rate, latency vs load, a probability vs temperature |
| Data in a plane, points, vectors | 2D plane | embeddings, decision boundaries seen from above, k-means |
| A matrix, table, memory, array | 2D grid of cells | cache lines, hash buckets, attention scores, a B-tree page |
| Things exchanged over time between parties | sequence lanes | TCP, TLS, Diffie-Hellman, an event loop |
| Structure: nodes and links | graph | Git commits, a computation graph, a network, a tree index |
| A function of two inputs, as a height | 3D surface | a loss landscape, a neural network's output over its two inputs |
| Something that is spatial in 3D | 3D scene | stacked layers, a field in space |

Rules:

- **Look for the honest third dimension first; it is the signature.** Ask: is there a quantity that depends on two others? (loss over two weights, output over two inputs, probability over token and temperature, error over two hyperparameters). Are the objects genuinely spatial? (vectors in 3D, stacked physical layers). If yes, make it 3D: wireframe surface with a light translucent fill, floor grid, axes with italic labels, `rotate` enabled within legible limits, and steps that move the camera to the view that answers the question (top view for contours and boundaries, side view for a slice).
- **Never fake it.** Data in a plane and one-dimensional results stay 2D, even if a 3D staging looks richer. A fake axis hides points and adds nothing.
- **3D craft.** Draw surfaces with `surface()` (slope lighting and depth fog), paths on them with `path3()` (hidden parts faint), and point labels through `spread()`. Otherwise paint quads far to near (sort by `camera` depth). Keep 16 to 24 subdivisions per side. Put the point being tracked on the surface with a drop line to the floor so its position reads. Animate the camera with eased `az` and `el` state keys, never by snapping.
- **Animate only when order matters.** A handshake, a request passing through layers, a value converging, a structure being built: animate. A fixed layout with nothing happening in sequence: a static figure with a highlight control is clearer.
- **One figure per confusion.** If a figure needs two unrelated "aha" moments, split it.
- **Prefer real structure over metaphor.** Draw the actual buckets, the actual bits, the actual commit graph. Use a metaphor only when the real structure is invisible (secret mixing as paint colours), and say it is a metaphor.
- **Use the real numbers at a readable scale.** Eight tokens, sixteen buckets, 52 mantissa bits shown in groups. State when the scale is reduced for drawing.
