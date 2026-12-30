# EveryLandmark model package · draft 0.1

A model package is a flat directory or a ZIP of the same files. It describes one design
at two distances. A reader can use it without the Skill, the gallery or an account.
A producer can use any authoring tool. No EveryLandmark generator tag is required.

A downloaded model may include the publisher's `REUSE.txt`. Keep it with the download.
When submitting changes, copy only the source package to a separate working folder.
Keep the original authors and license. The publisher writes a new notice after review.

## Read the package

1. Read `entry.json` for identity and rights, then read the full `LICENSE` before reuse.
2. Read `manifest.json` for dimensions, orientation, evidence and per-file hashes.
3. Choose `near.glb` or `far.glb`. Verify its byte count and SHA-256 over the raw GLB.
4. Import the model without recentering its origin. Place it geographically only if
   `kind` is `placed` and the location has been independently verified.
5. Keep the publisher, ID and revision together. Update cached meshes by hash. Refresh
   placement and credit metadata even when the mesh bytes stay unchanged.

The five files named above are required. An editable `recipe.json` is optional.
Local build output becomes a package only after the author supplies identity and rights.
No permission is inferred from a modeling tool. Keep unlicensed work local.

Community submissions additionally need [rights.json](rights.md#record-what-you-used).
The contributor describes their sources. Review decisions live separately.

## Entry

Use [entry.schema.json](entry.schema.json) and [manifest.schema.json](manifest.schema.json)
for JSON types and required fields. Use the CLI as well for cross-file rules,
placement constraints, hashes and the lower triangle count at distance.

```json
{
  "schema": "everylandmark-package/0.1",
  "id": "eiffel-tower",
  "revision": 1,
  "kind": "study",
  "authors": ["EveryLandmark contributors"],
  "license": "MIT"
}
```

These values describe the example. Choose a stable lowercase ASCII ID made of letters,
digits and single hyphen separators. IDs are scoped to the publisher. Start revision at
one and increase the integer on every content, credit or placement change. Keep old IDs.
List credited creators. Give one [SPDX identifier](https://spdx.org/licenses/) covering
all distributed files and include the actual license and required credit notices.
For mixed rights, postpone distribution until separate terms can be represented.

Use optional `city` and `country` labels for search. The community library requires both.
An optional `view` pair sets the preview camera yaw and elevation in radians. For
example, `[0.5, 0.27]` shows two faces from slightly above. Keep the elevation between
−1.57 and 1.57. These display fields never change geographic placement.

The optional `keys` array lists unique stable subject IDs. Examples are `wikidata:Q243`
and `osm:way/123` (syntax only). Use `node`, `way` or `relation` with a positive ID.
Only include verified identifiers for this structure. Omit unknown keys. Verify usage
conditions separately. A link does not grant permission to redistribute source data.

## Manifest and geometry

Use the existing `everylandmark/1` manifest. Required fields follow the example manifest.

- `name` and `signature` are nonempty strings. `sources` lists at least one reference or
  identifies an original fictional design. `estimates` lists assumptions and may be empty.
- `units` is `m`. GLB axes are `["east", "up", "south"]`. At zero heading +X points east,
  +Y up and −Z north. Keep the same insertion point and scale in both levels.
- `study` means a real subject without a placement. `fictional` means an invented design.
  Both use `site: null`. A `placed` design needs `site.lat` and `site.lon` in WGS84
  decimal degrees and `site.heading` in degrees clockwise from true north, from 0 up to
  but excluding 360. Apply yaw and terrain elevation once in the host application.
- Each of `models.near` and `models.far` includes `bytes`, lowercase hex `sha256`, integer
  `triangles`, and three-component `min` and `max` bounds in model space. The Y range is
  0 to `height` metres, within 1 mm. Far has fewer triangles and retains the silhouette.
- Use self-contained [glTF 2.0](https://www.khronos.org/gltf/) binary files with one
  embedded buffer, triangle primitives and no external resources. Count triangles once
  per mesh primitive using index count or position count divided by three.

## Check and improve

From the Skill folder run `node scripts/check.mjs /path/to/unpacked-folder` with Node 22.
Success prints the ID, revision and kind. A failure prints the first problem and exits
with a nonzero code. No code from the package is executed.

This checks identity, basic GLB structure, triangle counts, sizes and hashes. For a
community submission, name the folder after the model ID, add `rights.json` and run
`node scripts/submission.mjs /path/to/model-id`. Keep previews outside the folder.
This additional check validates the source declaration, file list and sizes. When
there is a recipe it rebuilds both meshes and compares the manifest. An external
model without a recipe is flagged for manual review. The result stays **Unreviewed**.
Compare your model with the existing library before submitting it.

Neither command can
prove legal rights, real-world dimensions, true placement or visual fidelity. Use a full
[glTF validator](https://github.com/KhronosGroup/glTF-Validator) as well. Inspect both models
from several viewpoints, measure the actual bounds and test placement in the target scene.
Report a problem with the package ID, revision, observed issue and supporting evidence.
Preserve earlier authors when contributing corrections. Share only material you may release.
