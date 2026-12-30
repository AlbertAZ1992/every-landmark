# Submit a model

For a revision, keep the downloaded credit notice with your original copy.
Leave `REUSE.txt` out of the submission. Preserve the authors in `entry.json`.
The publisher generates a new notice only after the revision is approved.

A **request** is an idea or a reference link. A **model submission** is a set of
files you have the right to share. Submit one building at a time through GitHub.
The website helps prepare your pull request. It never uploads files for you.

[Only have a reference? Request a landmark →](../CONTRIBUTING.md#suggest-a-landmark)

Only push files you can distribute. For an image-only proposal or unclear
permissions, start with a reference link in an issue. Keep the model private.

## Check for existing work

Search the [gallery](gallery.md), issues and open pull requests. Try the local name,
city and any known Wikidata or OpenStreetMap ID. For an existing building,
edit its folder and keep the original credits.

For example, search for `Q83125` or `tower-bridge` to find
[the Tower Bridge folder](../models/tower-bridge/). Its declaration and two GLBs
show the expected layout. Reuse the format, write your own evidence.

## Prepare the files

Fork the repository, clone your fork and create a branch. This example uses the
Gateway Arch in St. Louis. Replace `gateway-arch` with your own lowercase ID.

```sh
git switch -c model/gateway-arch
mkdir -p models/gateway-arch
```

### Starting with a name

[Install the Skill](install.md) in your clone. Try this prompt in your agent.

> Model the Gateway Arch in St. Louis. Check its height and width against park
> references. Keep the opening clear in both views. Save an editable recipe in
> `.work/arch.json` and list any dimensions you had to estimate.

Review the [recipe](../skills/everylandmark/references/construction.md). From the
repository root, use Node.js 22 or later to build both versions and copy the outputs.

```sh
node skills/everylandmark/scripts/build.mjs .work/arch.json .work/arch
cp .work/arch/near.glb .work/arch/far.glb models/gateway-arch/
cp .work/arch/manifest.json .work/arch/recipe.json models/gateway-arch/
```

Keep the preview images for the pull request. Add your credit and license below.

### Starting with an existing model

Export two versions from your 3D editor. Save them as `near.glb` and `far.glb`
in the folder above. Use metres, Y up and the same ground origin. Reduce fine
detail in the distant version and check that its outline still matches.

Write `manifest.json` using the [package format](../skills/everylandmark/references/package.md).
Record your own sources, height, bounds, triangle counts, byte sizes and SHA-256
hashes. The [Eiffel Tower folder](../models/eiffel-tower/) shows the layout.
A recipe is optional for an existing mesh.

### Finished folder

```text
models/gateway-arch/
  rights.json      Origin, reuse, evidence and requested use
  entry.json       Who made it and which revision this is
  manifest.json    Dimensions, sources, estimates and file hashes
  near.glb         Detailed model
  far.glb          Lighter model with the same scale and origin
  LICENSE          Full license text and required credits
  recipe.json      Optional editable source
```

## Describe your contribution

Add [a rights declaration](../skills/everylandmark/references/rights.md#record-what-you-used).
Use your own evidence and request a scope. The automated review checks this file.
A maintainer reviews the scope in a separate change.

Create `entry.json` and add the full license text in `LICENSE`.
This example assumes an unplaced study and permission to use MIT. Replace
the ID, credit and license with your own values. Only choose terms you can grant.

```json
{
  "schema": "everylandmark-package/0.1",
  "id": "gateway-arch",
  "revision": 1,
  "kind": "study",
  "city": "St. Louis",
  "country": "United States",
  "authors": ["Your public credit"],
  "license": "MIT"
}
```

Supply city and country for the library. Use static triangle meshes with solid colors.
Keep resources embedded. Remove textures, animations, skins, glTF extensions and
unrelated files. Each GLB can be up to 8 MiB. An optional recipe can be up to 10 MiB.

Use `study` with `site: null` until you verify the position, heading and ground
contact. For a placed model or verified subject IDs, see the
[package format](../skills/everylandmark/references/package.md).
For updates, keep the ID, earlier authors, subject keys and license. Increase
the revision by one. Ask a maintainer about any change of terms.

Include sources and estimates in the manifest. For photos, record the creator,
original link and license when available. A photo credit alone does not grant
permission to distribute the model. Only submit work you can share.
Do not include map extractions, restricted photographs or third-party collections.
If rights are unclear, contribute reference links instead.

## Check your model

```sh
node skills/everylandmark/scripts/check.mjs models/gateway-arch
node tools/review.mjs
node tools/submission.mjs
```

The first command checks one unpacked folder. The second checks all community
folders and looks for duplicates. If it reports zero packages, check your path.
If it flags a name or a nearby building, explain the difference in your pull request.
For a matching ID or identical geometry, look for the existing package first.

Run the third command **before your first commit** from a clean branch.
It checks the working tree, including new files, against HEAD. It verifies that only
one model folder changed, checks the declaration, and compares the revision, credit
and identifiers. Given a recipe, it recompiles both GLBs. Without a recipe,
describe how to inspect the source manually.

After committing, use `node tools/submission.mjs origin/community` with a current
base reference, or name the exact base commit you branched from. The hosted check
uses the proposed merge. Never publish files just to see whether a check passes.

Open both GLBs from the front and at an angle. Check that the base stays on
the ground and that the roofline still reads clearly at a distance.

Install the [development dependencies](development.md#preview-the-site) if you want
to see the same camera angles as a reviewer, then run the following.

```sh
pnpm inspect-model gateway-arch
```

Open `.work/review.html`. Confirm that the recorded credits and references are
accurate. Check both sides and compare the shape at both detail levels.

## Open a pull request

Commit only your model folder and push the branch to your fork. Check that
`origin` is your fork before pushing.

```sh
git add -- models/gateway-arch
git diff --cached --stat
git commit -m "Add Gateway Arch in St. Louis"
git push -u origin model/gateway-arch
```

[Choose a template](../CONTRIBUTING.md#choose-a-pull-request-template) for a
[new landmark](../.github/PULL_REQUEST_TEMPLATE/new-model.md) or a
[revision](../.github/PULL_REQUEST_TEMPLATE/update-model.md). Include references,
estimates and AI assistance. Attach your own preview images to the discussion.
If GitHub shows the [default checklist](../.github/pull_request_template.md),
you can edit it directly. Leave code, scripts and site edits out of this change.

The review job generates an offline comparison. Respond to requests for changes
on the same branch. A new submission stays at revision 1 until accepted.
After merge, public distribution still requires a rights decision.
Read [how maintainers review models](../MAINTAINERS.md#review-a-contribution).
