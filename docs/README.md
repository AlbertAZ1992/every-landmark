# Inside a landmark

The Eiffel Tower is a useful test for a low-poly model. Take away the arches
and the lower half looks unfinished. Take away a few railings and you might
only notice when the camera gets close.

![The Eiffel Tower as a frame, a distant mesh and a detailed mesh](structure.webp)

| Frame | Distant view | Close view |
| :--- | :--- | :--- |
| 1,684 triangles | 4,964 triangles | 10,276 triangles |
| Main sections without beams | Arches and outer bracing | Inner lattice and railings |

The first view isolates the tower’s cross sections for this explanation.
The other two are the actual GLBs in the [Eiffel Tower package](../models/eiffel-tower/).

## Start with the outline

The recipe describes the shape at different heights. Here is the stone base
of one foot, taken from the [tower recipe](../models/eiffel-tower/recipe.json).

```json
{
  "slot": "stone",
  "repeat": 4,
  "turn": 90,
  "sections": [
    [0, 18, 18, 53.5, 53.5],
    [5, 17, 17, 51, 51]
  ]
}
```

Each row gives elevation, width, depth, east offset and north offset in metres.
The foot narrows by one metre over the first five metres of height. Its center
also moves toward the middle of the tower. Repeat that shape at quarter turns
and you have all four feet.

At ground level each foot reaches 53.5 + 9 = 62.5 metres from the center on
each axis. The opposite foot brings the total width to 125 metres. That’s a
quick check on the scale before you spend time on the lattice.

## Decide what survives at a distance

The recipe contains 202 parts before repetition. A beam marked `nearOnly`
appears only in the detailed mesh. The large arches stay visible in both.

Build the pair in a new directory from the repository root with Node.js 22 or later.

```sh
node skills/everylandmark/scripts/build.mjs models/eiffel-tower/recipe.json tower
```

Open `tower/front.png`. Look between the first and second platforms, then
inspect the railings along the decks. Switch to `tower/back.png` and check
the open spaces between the feet. You should see the same profile at both levels.

## Check your own work

- **Scale.** Compare the height and footprint with the references in `manifest.json`.
- **Silhouette.** Zoom out until the model is the size of a map symbol. Which
  details still help you name it?
- **Alignment.** Swap the two meshes without changing the transform. The base
  and the highest point should stay fixed.
- **Evidence.** Mark inferred measurements as estimates. Keep the model unplaced
  until its position and heading have been checked.

## Explore the project

| Task | Read or run |
| --- | --- |
| Find candidates in a city | [Discovery and ranking](../skills/everylandmark/references/city.md) |
| Compare real viewpoints | [Photo review](../skills/everylandmark/references/photos.md) |
| Design another shape | [Sections, beams and arches](../skills/everylandmark/references/construction.md) |
| Look up a model or recolor it | [Runnable examples](../examples/README.md) |
| Build an importer | [Package specification](../skills/everylandmark/references/package.md) · [Catalog](development.md#read-the-catalog) |
| Share a model | [Submission guide](submitting-a-model.md) · [Contribution guide](../CONTRIBUTING.md) |
| Evaluate a submission | [Maintainer handbook](../MAINTAINERS.md) |
| Work on the website | [Local development](development.md) |
