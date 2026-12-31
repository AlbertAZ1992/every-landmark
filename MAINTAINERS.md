# Maintaining EveryLandmark

Every accepted landmark lives in one folder under `models/`. The same files
drive the gallery, package downloads and catalog. The editor of an existing
landmark keeps its ID, authors, license and earlier subject identifiers.

## Check the daily summary

Open [Daily review](https://github.com/AlbertAZ1992/every-landmark/actions/workflows/daily.yml)
and select the latest successful run. Check the commit and date before acting.
It runs at 23:17 UTC daily (07:17 in Beijing) and on package, poster or ledger pushes to
`community`. Use **Run workflow** on that branch for a fresh look between checks.

- **Merged** counts folders on the checked commit. **Eligible** counts current public mesh
  decisions with matching package, evidence and poster. Check blocked items first.
- **Open pull requests** shows CI and review status, including stacked changes targeting
  another branch. Only merged files count. Follow each PR link for the latest details.
- **Eligible since** compares new models, revisions and review changes to the latest
  GitHub release. Check removals and permissions due within 30 days separately.

The read-only job never merges or publishes. A green run means the report was generated.
Check the hold count and complete the [release review](#inspect-the-release) before publishing.
The daily artifact includes longer lists. Up to 200 open PRs are sampled per run.

## Review a contribution

Open the pull request and its **Review landmark packages** run. The reviewer comes
from the base revision. It reads the proposed merge as data. Do not install or
run scripts from a contributor’s checkout to review a model.

1. Read the [submission notes](docs/submitting-a-model.md). Confirm that this is one
   real building and that only one model directory changed.
2. Check the **package** job. A bad hash, invalid file, ID collision, repeated
   geometry or invalid revision blocks the check. Similar names and nearby sites
   are flagged for your judgment.
3. Download **model-review** from the run and open `review.html` locally. The
   report works offline. New submissions show four views. Revisions show both
   versions with the same camera and scale.
4. Compare the silhouette, ground contact, dimensions and distinguishing details.
   Check the lighter model from the opposite side. For a placed model, verify the
   anchor and heading against independent evidence.
5. Read sources, estimates, authors and the full license. Confirm the submitter
   can share the geometry. Resolve every duplicate warning and rights concern.
6. Use **Request changes** to explain a specific fix. Approve only when the checks
   pass and the evidence is sufficient. Merge the reviewed revision and link its
   ID back to the original request.

A green check verifies the data it can measure. The decision to accept a model
belongs to a reviewer. A new commit requires another look at the latest report.

## Check what can be shared

Make a decision for each revision. Record the evidence and any unresolved question
in the review. Keep private correspondence and personal addresses off GitHub.

| Check | Evidence to look for |
| --- | --- |
| Geometry and recipe | Who made them, what was imported and which terms allow redistribution. |
| Reference material | Links to each source. For reused material, check the precise license, credit and changes. |
| Subject | A basis for distributing a 3D representation of the building. Check artwork, lighting and branding separately. |
| Package | Public credit, matching license text, both meshes and any required notices in the download. |

A link to a photograph identifies the reference. Permission to use that photograph
alone cannot settle rights in the building. Similarly, the Skill license covers
its own code. It cannot grant rights to someone else’s design. See the
[Commons reuse guide](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia).

If the evidence is incomplete, request clarification before merging. For an
existing model, check the source tree, examples, generated previews and earlier
releases before sharing a build. Removing a gallery card leaves those copies intact.

## Review an owner batch

Contributors still submit one model at a time. For a coordinated addition the repository
owner can submit up to 20 new packages together from a same-repository branch named
`models/batch-*`. The trusted reviewer verifies the PR author and repository in the GitHub
event. Batches cannot change existing models, code, decisions or gallery art.

Open the index in **model-review**. Check every entry's views, sources and rights.
The checks cover all models, including duplicates within the batch. Remove any
questionable package from the proposed batch before merging and check the new run.
Keep decisions in a separate PR against the accepted models. Get independent approval.
For a stack, review the tooling first and target `community` again after each parent lands.

To reproduce this check locally, point a trusted checkout at the batch commit whose
first parent is the base. The local switch has no effect in GitHub Actions.

```sh
REVIEW_LOCAL_BATCH=1 node tools/review.mjs --candidate /path/to/batch
REVIEW_LOCAL_BATCH=1 node tools/report.mjs --candidate /path/to/batch
```

## Fast maintainer workflow

After merging one or more reviewed model pull requests into `community`, you do
not need to edit `rights/*.json`, `docs/collection/*.webp`, `docs/gallery.md` or
`README.md` by hand—or even open a local terminal:

### Option A: Zero-local GitHub Actions (recommended)

1. **Approve one merged PR**: Comment `/approve` (or `/approve <custom rights basis>`) on the merged pull request. The **Approve pending rights** workflow verifies you are the repository owner, reads `models/<id>/rights.json`, computes all SHA-256 hashes, renders posters, updates `rights/*.json`, `docs/gallery.md` and `README.md`, runs the full test suite and pushes to `community`.
2. **Approve a whole batch**: Open **Actions → Approve pending rights → Run workflow** (leave `models` blank to clear all pending merged models at once).
3. **Publish a release**: Open **Actions → Publish the library → Run workflow**, check the review confirmation box, enter the version tag (e.g. `v1.3.0`) and click **Run workflow** (`review_code` is optional; CI always verifies `pnpm review`, `pnpm sync:collection --check`, `pnpm rights --release` and the full test suite).

### Option B: Local CLI shortcuts

```sh
# Generate a minimal draft for all newly merged (held) models
pnpm rights:pending

# Approve from draft, or auto-approve all pending models directly
pnpm rights:approve --from .work/rights/pending-draft.json
pnpm rights:approve --auto

# Regenerate or verify docs/collection/*.webp, docs/gallery.md and README.md
pnpm sync:collection
pnpm sync:collection --check

# Verify release readiness and dispatch via gh CLI
pnpm release v1.3.0 --dry-run
pnpm release v1.3.0
```

## Record a rights decision

A project reviewer decides which revision to list. Contact a rights holder
when a protected element needs permission beyond the rights already available.
If available rights cover the use, document that basis. Never infer a grant
from a contributor declaration, the building's age or a photograph alone.

An owner may delegate a local assessment. Record the actual reviewer,
including AI assistance. Never insert the owner's name as a signature.
Local decisions do not merge a change, publish the repository or replace
the independent review required for the default branch.

Run `pnpm rights` in a trusted checkout to create `.work/rights/report.json` and
`.work/rights/review.md`. The table shows current access, reviewer, expiry and
the reason for each decision. A changed poster puts a model on hold until it
is reviewed again. The JSON report also includes package digests, poster hashes,
review fingerprints and research priorities.
Start with [the rights guide](skills/everylandmark/references/rights.md).
Use `pnpm rights --refresh` with `EVERYLANDMARK_CONTACT` set to your public HTTPS
contact page for fresh Wikidata leads in `.work/rights/research.json`.
For public pull requests the trusted reviewer also checks the proposed model's
Wikidata ID. It fetches only from Wikidata, never from contributor links.
A failed lookup leaves a manual check. Private CI stays offline for this lookup.
Check the original sources and resolve conflicts. Refresh never approves a model.

1. Inspect the contributor's declaration in the offline report. Check imports,
   credited creators, building rights, local law, intended use and distribution.
   If a public submission would expose restricted material, request links only.
2. In a separate maintainer change, add an entry keyed by model ID to
   `rights/evidence.json`. Use the exact package `digest`, ISO date `checked`,
   an HTTPS `source`, a short `note` and a `route`. The optional `qid` must
   match the subject. Include verified facts and extra sources if available.
   Use `download` to prioritize package review, `display` for stills, `replace`
   to flag a promotional example, or `research` for missing information.
   Resolve replacement flags before approval. Re-run `pnpm rights`.
3. Only after documenting the legal basis, enter the following fields under that
   ID in `rights/decisions.json`. Keep it absent when uncertain.

| Field | What the reviewer signs off on |
| --- | --- |
| `fingerprint`, `posterHash` | Copy both exact hashes from the refreshed report after inspecting the still. |
| `use` | Choose `display` for a still, `preview` for public source and a 3D viewer, or `download` for the full package. |
| `reviewer`, `reviewed`, `expires` | Public reviewer name, review date and first invalid day in YYYY-MM-DD, UTC. |
| `basis`, `source`, `credit` | State the basis, public HTTPS reference and exact attribution. Keep confidential records private. |
| `subject`, `geometry`, `references`, `poster` | Confirm each with `true` only after checking it. |
| `redistribution`, `editable` | Required for downloads, including the recipe and downstream reuse under the package terms. |

### Publish a 3D preview without website downloads

For an approved downloadable model, setting `offerDownload` to `false` in its
decision removes it from website downloads. The default for `download` is true.
A more limited decision requires a separate evidence route and use of `preview`,
with `publicSource: true`, `interactive: true` and `offerDownload: false`.
Document the exact public source license, attribution, subject review and
viewer scope. The website sends both GLBs to browsers. A public repository
also exposes the recipe and source files. Use this scope only when both are
appropriate. Record any limits on commercial use or endorsement.

Keep the contributor’s declaration intact. A request for a still or a still
approval by itself cannot authorize an interactive preview. A preview needs
an explicit review in a separate ledger change. Automatic approval cannot
grant this scope. Check that the preview appears in search, detail pages
and both viewer levels, with no download link or entry in any release ZIP.
The author and license must stay with the public source and preview.

Require code owner approval on the default branch for policy, decisions and workflow changes.
CODEOWNERS alone cannot enforce this. A model PR may never edit the ledger.
Recheck the reviewer identity, diff and evidence before merging any ledger update.
A new version, different evidence or expired permission invalidates the prior decision.

## Review candidates side by side

Use a trusted checkout and keep the output private.

```sh
pnpm rights:queue .work/candidates-01
```

Open the generated `index.html` locally. It includes held candidates with evidence
for a poster or download review. Resolve research and replacement flags first.
Inspect the exact poster, reverse view and far mesh. Check each source, declaration
and the actual package. Extra views are for internal inspection only.

All entries start on hold. An independent reviewer can enter a public name,
choose a scope for one item at a time and record the supporting reference, basis,
credit and expiry. A selected ZIP needs two additional confirmations. Save the
draft locally before leaving the page. Only selected entries appear in the draft.

```sh
pnpm rights:draft /path/to/review-draft.json
```

This checks the proposed entries against the current package, evidence, date
and exact poster. Neither command changes an approval. Review the draft as data.
Merge only verified entries into the existing decision map on a separate branch.
Preserve other entries and run the full ledger check described below. Obtain
independent approval before merging. A name typed in the form proves no identity.

## Inspect the release

For a final, independent pass over the **current downloads**, use a trusted
checkout. This differs from the queue for pending submissions.

```sh
pnpm rights:inspect .work/edition-review
```

Open the private `index.html` in that directory. Compare each front, reverse
and far view with the files. Follow the references and check the design,
editable source, file license, exact credit and expiry. Review the project
artwork and license scope at the end. Nothing is preselected or uploaded.

**Hold for changes** keeps the code hidden. Correct the files or withdraw
the affected entry before proceeding. This local checklist never edits the
ledger or removes published files. **Show code** appears after every item
is confirmed. Check the code against a fresh checkout before release.

```sh
pnpm rights:verify <review-code>
```

The code identifies the models, evidence, decisions, reviewed posters,
project illustrations and licenses. It cannot authenticate a reviewer or
grant rights. Keep the independent review on record. If the files change,
regenerate the checklist in a fresh directory. Never publish the checklist.

## Reproduce the checks

| Proposed change | What the trusted reviewer checks | Your decision |
| --- | --- | --- |
| A new package | One folder, revision 1, credits, rights declaration, GLB structure, unique IDs and geometry | Verify the identity, shape and right to upload |
| A revision | Consecutive revision, original credits, license and identity retained | Compare the same two views at both levels |
| A recipe | Both GLBs reproduce byte for byte and the manifest matches | Confirm the actual origin of the geometry |
| Evidence or a decision | Known ID, package digest, review scope, dates and poster hash | Verify the evidence yourself and approve independently |

Look at the job steps and check the proposed commit. A skipped job, an unrelated
change or a failure before the runner starts provides no evidence of a model review.
A failed file check can stop the job before an HTML report exists. Use the
[local commands](#run-a-review-locally) on the same base and candidate if needed.

Keep ledger changes separate from model submissions. From a trusted base checkout
run `node tools/rights-report.mjs --ledger /path/to/candidate` to test a proposed
decision against the base models. A contributor cannot approve a model through
`rights.json`. Check reviewer identity in the pull request, not just a name in JSON.

## Check for upcoming reviews

Run `pnpm rights --check`. The first section of `.work/rights/review.md` lists
overdue reviews and those due in the next 30 days. The weekly check runs only
on the public upstream. It reports the affected IDs in the job summary and fails
when a decision needs attention. Investigate the evidence before renewing. A
static site needs a new deployment to remove old files. Withdraw disputed
artifacts from earlier releases separately.

## Handle a disputed credit

Acknowledge the report privately if it contains sensitive details. Remove the affected
decision, rebuild the cleared subset and check earlier downloads, thumbnails and
announcements. Leave a public note with the model ID, revision and next step.
Avoid sharing private documents. Restore access only after an independent review.
An expired review blocks future exports. It cannot recall copies already downloaded.

## Prepare the Skill by itself

Run `pnpm skill:export .work/skill-01` from a trusted checkout. Verify the ZIP against
`SHA256SUMS` in that folder. The archive and the adjacent installable folder contain
the same allowlisted files, including the fictional lighthouse. Test the extracted
copy with `node scripts/demo.mjs` from inside the Skill. Real studies are separate.
This operation never publishes the project or grants permission to distribute a model.

## Rehearse an isolated download page

From a trusted checkout, use the same machine and tool versions for both steps.

```sh
pnpm public:prepare .work/downloads-01
pnpm public:verify .work/downloads-01
```

Open `index.html` in this fresh folder. These commands perform no upload. The
page includes the Skill ZIP, a separate fictional lighthouse exercise, its
image and license, and only the current cleared subset. Empty is valid. Check
the license, notice, poster and scope for every item. Do not add other files.
Verify again just before distribution. The check rebuilds from current inputs
and compares every file, including checksums. Changes, extra paths, symbolic
links and expired decisions invalidate the candidate.

This package excludes the main website, repository history and private reports.
Its contents still need human review. Verification cannot authenticate an
untrusted checkout, grant rights or recall an old copy.

## Prepare only the cleared subset

```sh
pnpm rights --check
pnpm rights:export .work/cleared-01
```

Choose a fresh directory. Inspect `index.json`, credit and expiry for each item.
An image-only item includes its approved poster, checksum and public credit. A
download adds the ZIP and its hash. The optional `all/models.zip` contains
only downloadable revisions. Each approved model archive includes a
`REUSE.txt` with the credit, source and next review date. Keep that file with
the copy you use. Omit it when preparing a new submission. Each revision needs
a fresh review. No held entry appears. An empty list is valid. The output
directory appears only after every selected item passes validation. Rebuild
after revocation and remove old copies from locations under your control.

Local builds can include review images, meshes and recipes awaiting approval.
Only eligible models receive a ZIP. Do not upload `site/out` or enable public
repository visibility as a shortcut. Review Git history, Skill examples, logo,
cover art, archives, previous releases and video frames separately. Full release
staging stops until every included model qualifies for download. This control
cannot retract old copies or prevent someone from publishing a Git repository.

## Run a review locally

Use [the development setup](docs/development.md#preview-the-site) in a trusted clone.
Inspect an existing model by its folder name.

```sh
pnpm inspect-model tower-bridge
```

Open `.work/review.html`. Each inspection replaces that local report.

To rehearse a pull request, use a trusted checkout at the base revision and a
separate checkout of the proposed merge commit with its first parent. From the
trusted checkout run the following commands.

```sh
pnpm review --candidate /absolute/path/to/proposed-merge
pnpm inspect-model --candidate /absolute/path/to/proposed-merge
```

## Build the library

A push to the default branch runs **Build the model library**. You can also run
it manually. Download **model-rights-summary** for the screening results.
Test the 3D viewer and internal packages locally.
The workflow has read-only repository permissions and does not deploy.

For a local release rehearsal use `pnpm review`, `pnpm build`, `pnpm test`,
`pnpm lint` and `pnpm typecheck`. Check `site/out/` against the approved
folder list. Keep the Skill download limited to `tools/skill-files.txt`.
Use a clean checkout for a release. Keep private archives, credentials and
drafts outside the tracked collection.

Set `SITE_BASE_PATH=/every-landmark` for a subdirectory build and preview, or
leave it unset for a root domain. Enable `SITE_ISSUES=1` only when repository
issues and templates are available to your visitors.

## Open the repository

Before opening the repository, review its history and licenses. Confirm permission
for every distributed file and building representation. Test a real pull request,
enable the review workflow and require human approval for the default branch.
Configure the package check for model changes. Keep unrelated code changes in
separate pull requests. Do not enable automatic merging of model submissions.

Before changing visibility, review both author and committer emails. Check
GitHub’s pull request references and older merge commits too. A branch update
alone may leave the earlier commits accessible. See
[GitHub’s removal guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).

## Before a release

- Rehearse the [versioned export](docs/development.md#rehearse-a-release-offline).
  Check the Skill ZIP against the installable folder and the site credits against
  the licenses shipped by the dependencies. Both checks run in the test suite.
- Run `pnpm audit --registry=https://registry.npmjs.org/`. Review production and
  development dependencies. Resolve advisories, rebuild from the frozen lockfile
  and check Dependabot on the default branch after merging.
- Confirm each approved package has permission to redistribute its model and
  source, with authors, references and estimates intact. Remove disputed items
  from the proposed release until their rights have been resolved.
- Inspect the Git history, public archive and release assets for local paths,
  private data and unexpected files. Confirm the private test build stays local.
  Verify the GitHub checks completed, including a model review rehearsal.

## Publish a version

The **Publish the library** workflow is manual. It only runs for the public
upstream repository on its default branch. An ordinary push builds a preview.
It cannot publish a release or deploy the site.

1. Enable Issues and set the GitHub Pages source to **GitHub Actions**.
   Require the **package** check and a review on the default branch. Test a
   model change, inspect the report and confirm the reviewed merge is present.
2. Open **Actions → Publish the library → Run workflow** on the default branch.
   Choose a fresh version such as `v1.0.0`. Never reuse a version.
   Paste the [review code](#inspect-the-release) for that edition and confirm
   the checkbox only after verifying the independent review.
3. The workflow tests the build, prepares the files and verifies checksums.
   It publishes the GitHub Release first. Pages deploys only after that succeeds.
4. Check the Community links, 3D views, single and bulk downloads and the
   catalog. Match the downloaded bytes against `SHA256SUMS`.
   If Pages fails after the release succeeds, rerun just the failed job
   while the Pages artifact is available. Keep the published files unchanged.

Each release includes the Skill, the collection, a ZIP per landmark, both GLBs,
any recipes and a checksum list. For individual GLB or recipe downloads, keep
the matching entry in `CREDITS.txt`. It includes the review notice and the
original model license. Rebuild after a credit or decision change. The static site keeps the GLBs for the viewer,
plus credits, the catalog, documentation and the public example review. A real
submission report stays with its own workflow run.

## Resolve issues and evolve the format

Keep one issue per missing site. Link duplicates to it. Prioritize rights and
credit concerns, broken files and corrections. Pause distribution of disputed
work while investigating. Use a maintainer change for withdrawal or license
changes, with an explanation and a fresh build.

Discuss format changes in an issue with a small example. Prefer additive fields.
Update the schemas, validator, fixtures and importer guide in the same change.
Test an existing package and a second exporter. Introduce a new schema version
and a migration guide for incompatible changes.
