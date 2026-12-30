---
name: everylandmark
description: Build low-poly 3D landmarks from a city, building or sketch. Export near and far GLBs. Screen reuse rights and record evidence.
---

# EveryLandmark

Produce a model that someone can recognize from the skyline. Work in the user's language.
Use the host's normal research and file tools. Resolve bundled paths from this file.
Set SKILL to the absolute path of this folder and work in a separate writable directory.

## Find an existing download

When asked what is available, get the publisher's current local catalog or cleared
index. Run this offline, omitting the city filter for the full list.

```sh
node "$SKILL/scripts/library.mjs" index.json --city "London"
```

Lead with the count and names in `downloads`. Give the revision, ZIP location,
credit and license. Summarize holds, stills, expired and unknown entries separately.
If the index is unavailable, say so. Never infer access from a review priority or
an internal file. Verify a local copy with `--verify ID PATH.zip` using the same
trusted index. A matching checksum identifies bytes. Check current permission,
the package notice and the intended use separately.

## Design

For a city name alone, discover landmarks and build the strongest verified structures.
Use [the city workflow](references/city.md) for resolution, offline input and duplicate
review. With public lookup allowed and EVERYLANDMARK_CONTACT set, use the city's English
article title. Otherwise use available research tools or supplied facts to make the
offline input for survey.mjs. Never invent a contact URL or expose a private account.

```sh
node "$SKILL/scripts/city.mjs" "Bangkok" survey-01
```

If a local library catalog or cleared index is available, add `--inventory PATH`.
Read review.json. Inspect matches before modeling. A shared ID is a strong lead.
For an unplaced match by city and name alone, verify identity before skipping it.
Report the matched revision and listed access. Check the current publisher record
and license before reuse. An existing model on hold is not available for download.
Check what the shortlist missed. Compare it with a local-language civic or tourism source
when available. Check the historic center, newer skyline and distinctive crossings.
When a district is missing, verify its center and survey it separately. Reuse the
saved facts for reranking. Supply sources for additions and record reasons for exclusions.
Check whether a museum, station or university entry identifies a visible structure.
Verify a distinctive profile before adding a signature. Never equate popularity with shape.
A shortlist is an intermediate result. Complete at least one supported model when
evidence permits. Keep a reason for each selection or deferral. For a single named
landmark, skip city discovery and go straight to its evidence.
For a fictional brief, use its proportions and label the design as fictional.

For real landmarks, [collect multiple photo angles](references/photos.md) before drafting.
Use photos.mjs on selected public sites when lookup is allowed. Inspect the actual frames,
reject wrong subjects, reserve a separate angle for verification and record evidence gaps.

Write one sentence describing the feature that must survive at thumbnail size. Break the
building into load-bearing masses, openings and skyline accents. Derive dimensions from
the best available evidence. Distinguish observed dimensions from estimates in the recipe.
Give every structure its own recipe. Keep geographic placement separate from local geometry.
Use references to establish facts. Record attribution and any reuse restrictions.
Keep private links, access tokens and confidential locations out of shared files.

Read [the construction guide](references/construction.md) to author the JSON. Start with
the silhouette in both levels, then add close-view parts. See the [fictional lighthouse](scripts/demo.mjs)
for stacked profiles, radial railings and details that change with distance.
Use it only for the offline demo. Give real subjects their own measured profiles.

## Check the rights for every real subject

Read [the rights guide](references/rights.md). For each confirmed entity, use
scripts/rights-lookup.mjs with verified Q IDs if contact and network access allow.
Independently confirm the people and dates. Search for official terms in the local
language, distinguish imported assets from references and note contradictions.
Record sources, intended use, date and unresolved questions. Evaluate stills,
GLB delivery, editable redistribution and branding separately. Never infer permission
from age, popularity, a file license or the absence of a restriction online.
If evidence is incomplete, keep the work private and label it on hold.
Prepare rights.json for community submissions. Never approve your own work.

## Build and inspect

Use Node.js 22 or later with the bundled files. No package installation or credentials
are needed. Use a fresh output directory per revision. The first command is an optional
smoke test. The second builds your own design.

```sh
node "$SKILL/scripts/demo.mjs" lighthouse-review
node "$SKILL/scripts/build.mjs" design.json revision-01
```

Inspect both PNGs. Each pairs the near model on the left with the far model on the right
at the same scale. Check the signature, open spaces, unsupported parts, roofline and base.
If a feature vanishes, change the recipe, rebuild and compare. For a map, also check
the target scene at two distances and record which placement tests actually ran.

Deliver the editable recipe, both GLBs, previews and manifest. Report measured sizes,
simplifications, uncertain dimensions and unresolved checks. If the host cannot run
commands, provide complete recipe JSON and the build command. Label it unbuilt.

For a reusable package, follow the [draft exchange format](references/package.md).
Check authorship and permission before adding entry.json and LICENSE. Never assign an
example license to new work automatically. Run the checker on the unpacked package.
For a real community submission, keep only package files in a folder named after its ID.
For a revision, copy the source files into a separate folder. Keep REUSE.txt with
the original download and omit it from the revision. Preserve all authors and license
notices. Increase the revision number and update the declaration for your changes.
Run the offline preflight below. Report the requested use separately from approval.
The local check cannot see duplicates in the library or authorize a release.

```sh
node "$SKILL/scripts/check.mjs" /path/to/package
node "$SKILL/scripts/submission.mjs" /path/to/model-id
```
