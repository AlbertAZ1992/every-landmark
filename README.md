<div align="center">

<img src="site/app/tower.webp" height="68" alt="">

# EveryLandmark

**Name a city. Find its landmarks. Build them in 3D.**

An AI skill for building editable 3D landmarks. See who made each model, where the references came from and what you can share.

[Website](https://albertaz1992.github.io/every-landmark/) · [Gallery](https://albertaz1992.github.io/every-landmark/#library) · [Rights](https://albertaz1992.github.io/every-landmark/rights/) · [3D demo](https://albertaz1992.github.io/every-landmark/#view/sample/tower-bridge) · [Install](#install-the-skill) · [Contribute](#contribute)

[![Twelve landmarks turning in 3D, from the Eiffel Tower to the Hall of Prayer](docs/landmarks.webp)](https://albertaz1992.github.io/every-landmark/#library)

**22 featured models** · **16 cities** · **2 levels of detail** · [Rights & review](#check-what-you-can-share)

</div>

The website links will be live after the first GitHub Pages release.
Until then, **[browse the 22 featured models on GitHub](docs/gallery.md)**, [run the gallery locally](docs/development.md#preview-the-site)
or [build a lighthouse offline](#try-it-offline).

On the local homepage, **Get the Skill** gets the tool. **Demo GLBs** gets
the ready-to-open fictional lighthouse and its recipe. In the gallery,
**Downloadable** counts real landmarks with a current download decision.
Select the cube to rotate a model or the down arrow to get its ZIP.
The library toolbar also offers a single archive of every eligible model.

Ask your agent *“Which landmarks in London can I download?”* with a current
publisher index. The Skill can [list available ZIPs and verify your copy](skills/everylandmark/README.md#which-landmarks-can-i-download)
offline.

## Where to start

| I want to… | Start here |
| --- | --- |
| Try it without a network request | [Build the first example](#try-it-offline) |
| Find landmarks in my city | [Give your agent a city](#build-from-a-city) |
| Use a model in a project | [Understand its review](#check-what-you-can-share) |
| Help without modeling | [Suggest a place or correct a credit](CONTRIBUTING.md) |
| Submit work I can distribute | [Prepare one folder](docs/submitting-a-model.md) |

## Install the Skill

Run this in your project with Git and Node.js 22.20 or later.

```sh
npx skills add AlbertAZ1992/every-landmark --skill everylandmark
```

Select your agent, choose **Project**, then open a new session in that folder.
The [skills CLI](https://github.com/vercel-labs/skills) reads the Skill from GitHub.
You need access to this repository. [Install for Codex, Claude Code or Cursor →](docs/install.md)

## Build from a city

Try this in your agent.

> Find five landmarks that make Shanghai recognizable. Choose two with different
> silhouettes. Check the library for existing models first. Build the missing ones
> and show me each from the front and the side.

| Step | What your agent does | What you can check |
| --- | --- | --- |
| [Discover](skills/everylandmark/references/city.md) | Ranks candidates using your references or available search tools. | Which landmarks made the shortlist and why. |
| [Research](skills/everylandmark/references/photos.md) | Compares photos and dimensions for each choice. | Sources, estimated dimensions and missing views. |
| [Build](skills/everylandmark/references/construction.md) | Writes an editable recipe and compiles two GLB files. | The close-up details and the silhouette at a distance. |

You can also ask for one building by name. For example, ask your agent to model
Tower Bridge and compare the towers and upper walkway from both riverbanks.
[Set up optional Wikidata search](skills/everylandmark/README.md#optional-city-search).

## Check what you can share

The project decides which files to offer. The rights holder decides what they
license. For an original model of a historic structure, document the design
history and check every included asset. If a protected element lacks a basis
for reuse, obtain a suitable license, omit it or keep the files on hold.

The first download selection was reviewed locally with AI at the project
owner’s request. That review covers the listed files and their poster. It
does not imply endorsement or permission to use a brand in advertising.

| Status | What it means |
| --- | --- |
| **Download** | Check the license and credits before using the editable files. |
| **Image only** | The library can show an approved still. The mesh stays private. |
| **On hold** | Evidence is missing or the review has expired. Nothing enters the public export. |

A web viewer delivers the 3D file to the browser. When an agreement only allows
a picture, a static poster can show the work without sending the mesh.

**Try a review locally.** After [setup](docs/development.md#preview-the-site),
run `pnpm inspect-model tower-bridge`. Open `.work/review.html` to see both
models from two sides, their hashes, the creator’s declaration and the questions
that still need a person. A reviewed study can remain on hold.

[Review the evidence](https://albertaz1992.github.io/every-landmark/rights/) ·
[Rights guide](skills/everylandmark/references/rights.md) ·
[How decisions work](MAINTAINERS.md#record-a-rights-decision)

## Use a model

Choose **Downloadable** in the local library and open the ZIP. Compare the
close mesh with the lighter version for distant views. Keep `LICENSE` and
`REUSE.txt` with each model. The latter records the source, review basis,
credit and next review date. Check current availability before reuse.

| Landmark | City | Close view | Distant view |
| --- | --- | ---: | ---: |
| [Eiffel Tower](models/eiffel-tower/) | Paris | [10,276 triangles](models/eiffel-tower/near.glb) | [4,964](models/eiffel-tower/far.glb) |
| [Hall of Prayer](models/hall-of-prayer/) | Beijing | [17,632 triangles](models/hall-of-prayer/near.glb) | [4,180](models/hall-of-prayer/far.glb) |
| [Tower Bridge](models/tower-bridge/) | London | [9,740 triangles](models/tower-bridge/near.glb) | [2,492](models/tower-bridge/far.glb) |

**[Browse the 22 featured landmarks →](docs/gallery.md)**

Both meshes use metres, share an origin and point up along Y. The first collection
consists of unplaced architectural studies. Check position and orientation before
putting one on a map.

The [local gallery](docs/development.md#preview-the-site) includes private review
files. Use [the approved export](MAINTAINERS.md#prepare-only-the-cleared-subset)
for distribution. Check logos and promotional use separately.

## Try it offline

From a clone of this repository, run the fictional lighthouse demo with **Node.js 22+**.
It works without installing packages, calling an AI service or using an API key.

```sh
node skills/everylandmark/scripts/demo.mjs lighthouse
```

Open `lighthouse/front.png` and `lighthouse/back.png` to compare the two meshes.
The Skill ZIP includes the tools and this original exercise. The model library is
separate. Check the review for each real landmark before downloading it.

### Inside a real landmark

The Eiffel Tower study illustrates a more complex structure.

[![Eiffel Tower sections, distant mesh and close mesh](docs/structure.webp)](docs/README.md)

The frame on the left shows the shape before the beams go in. The middle is the
distant mesh. The one on the right adds the finer lattice and railings.
[See how the tower is built →](docs/README.md)

## Make it yours

[![Eiffel Tower with its original bronze, jade and indigo steelwork](examples/palette.webp)](examples/README.md)

Change a single material slot and rebuild both meshes into a new folder.

```sh
node examples/recolor.mjs eiffel-tower iron '#218575' jade
node examples/recolor.mjs eiffel-tower iron '#3856AD' indigo
```

[Run the examples](examples/README.md) · [Read the package format](skills/everylandmark/references/package.md) · [Build an importer](docs/development.md#read-the-catalog)

## Contribute

| What you have | Where to start | What to send |
| --- | --- | --- |
| A landmark you want to see | [Request a landmark](https://github.com/AlbertAZ1992/every-landmark/issues/new?template=landmark.md) | Name, city and one reference link. |
| A mistake you spotted | [Report a correction](https://github.com/AlbertAZ1992/every-landmark/issues/new?template=correction.md) | The model, the view and what needs fixing. |
| A 3D model you made | [Submit a model](docs/submitting-a-model.md) | One folder in a GitHub pull request. |
| A change to the Skill or site | [Improve code or docs](CONTRIBUTING.md#improve-code-or-docs) | A focused change and how you tested it. |

### From your model to the gallery

1. **Check for a match.** Search the [library](docs/gallery.md), [issues](https://github.com/AlbertAZ1992/every-landmark/issues)
   and [open pull requests](https://github.com/AlbertAZ1992/every-landmark/pulls). For a revision, keep the ID and earlier credits.
2. **Prepare one folder.** Include the detailed GLB, a lighter GLB, dimensions,
   sources, your credit, a license and `rights.json`. [See a complete example](models/tower-bridge/).
   Run `node tools/submission.mjs` before your first commit. A public fork already shares files.
3. **Open a pull request.** Follow the [submission walkthrough](docs/submitting-a-model.md).
   Automated checks catch broken files and duplicates. A maintainer checks both views,
   sources and permissions. Only approved uses appear in an export.

[Contribution guide](CONTRIBUTING.md) · [Choose a PR template](CONTRIBUTING.md#choose-a-pull-request-template) · [Review checklist](MAINTAINERS.md#review-a-contribution) · [Community](https://albertaz1992.github.io/every-landmark/community/)

If you can’t share the files, [send a public reference](.github/ISSUE_TEMPLATE/correction.md)
instead. Read our [community guidelines](CODE_OF_CONDUCT.md) to report a sensitive concern privately.

## Roadmap

- **Model history** so you can compare revisions and retrieve the exact model used in a project.
- **A possible Hugging Face dataset** with versioned snapshots, metadata, credits and checksums.

## License

The [MIT license](skills/everylandmark/LICENSE) covers the Skill, its original teaching materials,
review tools and tests. Each model includes its own `LICENSE` and credits. Check those
terms before use. Reference photos, building designs and trademarks have separate
rights. The website and brand are outside the MIT grant.
