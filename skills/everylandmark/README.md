# EveryLandmark

**Name a city. Build its landmarks.**

An AI skill for making low-poly 3D landmarks. Give your agent a city, a building or a
sketch. Get a detailed GLB, a lighter version for distant views and a recipe you can edit.

The Skill includes an original fictional lighthouse exercise. The community model
library is distributed separately. Downloading the Skill does not grant access to it.

![Tideglass Light — near and far models from the offline demo](assets/lighthouse.png)

## Install with the skills CLI

From your project, use Git and Node.js 22.20+ to run the following command.

```sh
npx skills add AlbertAZ1992/every-landmark --skill everylandmark
```

Choose your agent and **Project**, then start a new session. The command
requires GitHub read access. With a ZIP, copy the complete `everylandmark`
folder into your agent's skills directory instead.

## Try it in one command

Unzip the folder, open a terminal inside it and run this with **Node.js 22 or later**.
The demo runs offline, with no package install, AI account or API key.

```sh
node scripts/demo.mjs
```

Open `demo/front.png` to see both versions. Drag `demo/near.glb` into a 3D viewer to orbit
the lighthouse. Run `node scripts/demo.mjs demo-2` to build in another folder.

| Tideglass Light | Triangles | Bytes |
| --- | ---: | ---: |
| Close view · `near.glb` | 2,804 | 206,172 |
| Distant view · `far.glb` | 1,068 | 80,572 |

Look for the railing, window openings and roof profile. The distant mesh keeps
both red bands and the copper roof. The lighthouse is a fictional 37 m study.
All dimensions are invented. Keep it out of real-world landmark submissions.

## Give your agent a city

For agents that load skills, put the entire `everylandmark` folder in the agent's skills
directory. For any coding agent with file access, open this folder and paste this prompt.

> Read SKILL.md. Find landmarks in Bangkok, Thailand. Pick one with a distinctive
> silhouette, verify its dimensions and build both GLBs in a new output folder.
> Show me the previews and tell me which dimensions you estimated.

If your agent already has the skill loaded, try `$everylandmark Bangkok, Thailand`
in clients that support dollar-prefixed skill names.

Try a narrower brief to improve a model.

> Compare the two towers of Tower Bridge from opposite riverbanks. Check
> the rooflines and walkway height. Show the before and after previews.

The agent researches the structure and writes the geometry recipe. The local scripts
build the mesh, check its dimensions and render both views. An agent without terminal
access can still write the JSON for you to build locally.

## Which landmarks can I download?

Save a current publisher index as `index.json`. The same command reads a local
`catalog.json`. Omit the city filter to see every listed download.

```sh
node scripts/library.mjs index.json --city "London"
```

Only `downloads` includes ZIP locations and credits. Files are relative to the
original index unless the location is an HTTPS URL. The command makes no requests.
Use the exact ID and file you received from the publisher to check a local copy.

```sh
node scripts/library.mjs index.json --verify MODEL_ID LOCAL_FILE.zip
```

This checks the SHA-256 digest against the index you supply. Confirm that the index
is current and trustworthy. Keep the license and REUSE.txt with the model.
A still-only decision covers the listed image. Pending, incomplete and expired
listings have no download. A missing entry tells you nothing about other publishers.

## Change a model

Change the `copper` color in `demo/recipe.json` and rebuild in a fresh directory.

```sh
node scripts/build.mjs demo/recipe.json recolored
```

Each build writes two GLBs, `front.png`, `back.png`, `recipe.json` and `manifest.json`.
The `everylandmark/1` manifest records bounds, triangle counts, sources and estimates.
Each level has a byte count and a SHA-256 digest of the raw GLB. Reuse unchanged files
by digest. Keep a stable site ID in your own catalog. Check placement and credits even
if both file hashes match.
The models use metres, with +Y up, +X east and −Z north. Position them in your own scene.
See the [construction guide](references/construction.md) for sections, beams and arches.

## Optional city search

Your agent can use its own research tools or work from your notes.
For a ranked shortlist from Wikidata, set `EVERYLANDMARK_CONTACT` to your own public
HTTPS contact page in your shell. This identifies the operator to Wikimedia.
Run this from the same folder, choosing a new output directory each time.

```sh
node scripts/city.mjs "Bangkok" survey-01
```

Inspect `survey-01/review.json`. The search checks 67 structure types within 12 km and
shortlists up to 20 for review by default. Use `--radius-km 20 --limit 30` for a wider
pass or `--inventory catalog.json` to compare against your local library. Inspect the
matching revision and its listed access before deciding to reuse it. For offline ranking,
use the [sample city input and duplicate checks](references/city.md).

Try `node scripts/city.mjs "東京都" tokyo --language ja` for a local article title.
The shortlist balances recognition, height, district and building type. A museum and
a bridge can both surface alongside a cluster of towers. Your agent checks the actual
architecture, adds evidence and decides what to build.

Online lookup sends the lookup parameters and contact URL to Wikidata. The resulting
files can include coordinates, source URLs and your own input fields. Check them before
sharing. Wikidata's [structured data][data] is available under CC0.

## Check the shape from multiple angles

With the same contact setting, use a public building name and coordinates from the shortlist.

```sh
node scripts/photos.mjs "Eiffel Tower" tower-views 48.8583 2.2945 --download
```

This requests up to six small Commons images for local inspection. Omit `--download` to
get metadata alone. An agent with vision compares viewpoints, models the visible structure
and checks it against a separate angle. See [photo review](references/photos.md) for
coverage limits and rights. The tool does not reconstruct a scanned mesh.

## Check reuse before sharing

Ask your agent to [review the evidence](references/rights.md) for each model.
A viewer delivers geometry to a browser. If you can only show a picture, serve
the authorized still alone. Check branding and advertising separately.

## Exchange a model

The [draft package format](references/package.md) explains how to attach author, revision
and rights information to the output. Check a trusted, unpacked example from the gallery
with `node scripts/check.mjs /path/to/example`. The lighthouse exercise produces
model files for viewing. It does not include a community submission record.

To contribute a revision, make a working copy named after the model ID. Keep
`REUSE.txt` with the original download and omit it from the working copy.
Preserve the author credits and license. Update the revision and rights declaration,
then
run `node scripts/submission.mjs /path/to/model-id` to check the declaration and
rebuild the recipe. A successful check still requires independent review.

## License

[MIT](LICENSE) covers the code, documentation, example designs and preview media in
this folder to the extent owned by the contributors. Building designs, marks, reference
photos and other third-party rights are separate. Review them for your intended use.

[data]: https://www.wikidata.org/wiki/Wikidata:Licensing
