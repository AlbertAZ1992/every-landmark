# Working with the models

Start with a city, pick a model and change its materials. These examples use the
files in this repository. Run them from the root of a **full clone** with Node.js 22
or later. You don’t need to install packages or connect to a service.

## Find models by city

```sh
node examples/city.mjs London
```

You’ll get a JSON array with Tower Bridge, Elizabeth Tower and the White Tower. Each record has the
paths and sizes of both meshes, the revision, the authors and the license.
Try `"New York"` next. An empty array means this collection has no match.

Use [the city search guide](../skills/everylandmark/references/city.md) to look
for buildings beyond this collection.

## Recolor Eiffel Tower

![Eiffel Tower in its original bronze, jade and indigo](palette.webp)

The tower on the left is the [original](../models/eiffel-tower/).
The other two use the same recipe with a single material changed. Run both
commands to make the jade and indigo versions.

```sh
node examples/recolor.mjs eiffel-tower iron '#218575' jade
node examples/recolor.mjs eiffel-tower iron '#3856AD' indigo
```

Open `jade/front.png`, then `jade/back.png`. The trusses change color.
The trim and glass stay the same. Drag `jade/near.glb`
into a glTF viewer to turn it around.

The script reads `models/eiffel-tower/recipe.json`, changes the `iron` slot in
memory and writes a new build. Use a fresh output folder for each run.
Choose a slot from the recipe’s `colors` object to try a different material.

```sh
node examples/recolor.mjs eiffel-tower iron '#28675F' patina
```

For another kind of edit, ask your agent to simplify the lattice on the
distant mesh while preserving the outline. Compare the triangle counts and
bounding boxes in both manifests. See [construction techniques](../skills/everylandmark/references/construction.md).

## Pick the right mesh

| In your scene | Start with | What to check |
| --- | --- | --- |
| A building fills the screen | `near.glb` | Openings, roof and structure |
| A skyline fills the screen | `far.glb` | Silhouette at your actual display size |
| A camera moves between them | Both | Switch visibility at the same position and scale |

Both files use metres and a vertical Y axis. Keep the same transform when you
switch meshes. Pick a threshold by looking at the building’s size on screen.
A pagoda and a stadium can need different thresholds at the same distance.

## Check an existing package

```sh
node skills/everylandmark/scripts/check.mjs models/eiffel-tower
```

A valid package prints its ID, revision and kind. A fresh color study is a build,
so it still needs an entry and permission to distribute the files before submission.

For an improvement to an existing landmark, preserve earlier credits and explain
the change. Keep personal color variations in your own project.
See [how to submit a model](../docs/submitting-a-model.md).
