# Development

For a small documentation fix, edit the corresponding Markdown file and explain
the change in your pull request. You can run the [Skill examples](../README.md#try-it-offline)
with Node.js 22 alone.

## Preview the site

Use Node.js 22.20 or later, pnpm 10.26, `zip` and `unzip`. From the repository root, run
the following commands.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm preview
```

Open `http://127.0.0.1:3198/`. The static export lives in `site/out/`.
Leave the preview running while you work. After `pnpm build` finishes, reload the page
to pick up the new styles, fonts and scripts.
Keep generated files out of commits.

The build reads the Markdown pages listed in `tools/documents.mjs` and generates
HTML under `site/out/docs/`. Edit the source files in the table below. To add a
page, register it in the same list and use relative Markdown links. The link test
checks the exported pages, assets and section headings.

## Rehearse a release offline

Use a fresh directory for each rehearsal version. Run these commands in a subshell.
They stage files locally and require no publishing credentials.

```sh
(
  set -eu
  export RELEASE_TAG=v0.1.0 SITE_BASE_PATH=/every-landmark SITE_ISSUES=1
  export SITE_URL=https://albertaz1992.github.io/every-landmark/
  pnpm build
  pnpm test
  pnpm stage-release
)
```

Inspect `.work/release/v0.1.0/pages/` and `.work/release/v0.1.0/downloads/`.
The former serves the gallery. The latter contains versioned release assets
and checksums. Download links point to GitHub and only work after publication.
Run `pnpm build` again without these variables to restore offline downloads.

## Index the gallery

A release sets `SITE_URL` to the public HTTPS address, including the base path and
a trailing slash. Every landmark gets a static page with sources, downloads,
credits and a link to its interactive view. Share that page for a model preview.
The sitemap includes the library, models, community and guides. Templates and
local previews use `noindex`. The export includes `llms.txt` with links to readable
guides and the catalog.

After deployment, verify the live canonical URLs and submit `sitemap.xml` in
Search Console. For a project site under a subdirectory, only the domain owner
can manage the root `robots.txt`. A root-domain build generates its own file.

## Read the catalog

The static export has no database requirement. Study entries may have no download.
Resolve only approved links relative to `catalog.json`. Store the catalog URL, ID and
revision together. Use the ZIP’s `sha256` for integrity and each GLB’s own hash
for mesh updates. Update credits and placement even when the geometry stays the same.

```js
const catalog = new URL("catalog.json", "http://127.0.0.1:3198/");
const models = await (await fetch(catalog)).json();
const today = new Date().toISOString().slice(0, 10);
const approved = models.filter((m) =>
  m.rights?.access === "download" && m.rights.expires > today && m.download
);
if (!approved.length) console.log("No current downloads.");
for (const m of approved) {
  console.log(m.id, m.revision, m.license, m.rights.credit, new URL(m.download, catalog).href);
}
```

The local catalog includes review material. For a mixed collection distribute only
the [cleared subset](../MAINTAINERS.md#prepare-only-the-cleared-subset). In its
`index.json`, require `access === "download"`, an unexpired `expires` date and a
`file` before fetching a ZIP. A display record contains no mesh. Preserve `credit`,
verify `sha256` and check the enclosed license.

The local preview keeps both meshes for inspection. Only downloadable models
get an individual ZIP and its checksum. Rebuilding removes a previous ZIP
when its approval lapses. Each single ZIP opens directly to its files. The bulk archive
`models.zip` includes one folder per downloadable ID. The isolated export puts
it under `all/models.zip` alongside the individual ZIPs in the library. The
archive is absent if no downloads qualify. Each folder includes `LICENSE`
and `REUSE.txt`. A model may omit its recipe. Check
`hasRecipe` and read the package license before use. A study has no map anchor.

## Refresh a featured image

The GitHub gallery uses the exact approved poster for each featured model.
If a reviewed update changes a poster, build the site and copy
`site/out/examples/<id>/poster.webp` to `docs/collection/<id>.webp` in the same
maintainer change as the new review decision. Keep additions to the featured
set separate from model submissions. A test checks each image against the
recorded review.

## Test a change

Build first. The tests inspect the exported pages, example packages and archives.

```sh
pnpm review
pnpm test
pnpm lint
pnpm typecheck
```

For a bug fix, add a small test that shows what went wrong. Include the checks you
ran in the pull request. Keep changes to the format compatible with existing packages
or explain the migration with an example.

## Where to edit

| Area | Source |
| --- | --- |
| Project overview | `README.md` |
| Contribution steps | `CONTRIBUTING.md` and `docs/` |
| Issue and pull request templates | `.github/` |
| Accepted models | `models/<id>/` |
| Review procedure | [Maintainer guide](../MAINTAINERS.md) |
| Standalone Skill | `skills/everylandmark/` |
| Package review and export | `tools/` |
| Site and model viewer | `site/app/` |

The Skill download uses an explicit file list in `tools/skill-files.txt`.
If you add a file to the Skill, check the contents of the built ZIP.
See the [contribution guide](../CONTRIBUTING.md) for model submissions.

## Exercise the review flow

Run `pnpm exec vitest run tests/review.test.mjs` after a build. The test creates
an isolated contributor repository, submits one model without a recipe, checks its
review images and confirms that pending files have no ZIP. It then changes credits and checks
the new report, revision and unchanged mesh hashes. No GitHub account is required.

Model-only pull requests use the trusted base revision to review proposed data.
The default-branch job runs the full build after merge. See the
[review checklist](../MAINTAINERS.md#review-a-contribution) for human decisions.
