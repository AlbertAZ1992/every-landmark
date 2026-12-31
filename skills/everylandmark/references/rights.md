# Review a landmark before sharing

The person who makes the mesh can describe their work. Someone else might control
a sculpture on the facade, a source photograph or the use of the building as a brand.
Treat the following as different questions.

| Use | What to verify |
| --- | --- |
| Show a still | The exact render, artwork, lighting, credit and where it may appear. |
| Offer an interactive viewer | A browser receives the mesh. Check distribution before serving a GLB. |
| Share an editable package | Both meshes, the recipe, source material, modification and redistribution. |
| Promote a product | Check branding, sponsorship and advertising separately, even for a downloadable model. |

## Who can decide?

The project owner or a delegated reviewer can choose what the library lists.
Record who actually reviewed the package and the scope. An automated check
cannot give the project rights that the creator does not hold.

- For original work, verify the authorship and file license. Trace any imported geometry.
- For a historic building, identify what was modeled, who designed it, later additions,
  the relevant jurisdiction and the applicable term. Check the actual meshes and poster.
- For protected material, check whether the available license or another legal basis
  covers this use. If it does not, remove the element or ask the appropriate rights
  holder. A press photo license alone does not establish a right to share a 3D file.

## Collect evidence

Start with the subject’s local name and confirmed identifier. With network access
and a public HTTPS contact address in `EVERYLANDMARK_CONTACT`, run the following
from the installed Skill. The example looks up two public Wikidata records.

```sh
node scripts/rights-lookup.mjs Q83125 Q183536
```

Treat the results as leads. Missing dates, conflicting names and organizations in
the creator field need human review. Check the architect, construction phases,
restoration, deaths of relevant creators, country and intended markets. Verify
against a reliable history and an applicable source of law or permission.
A construction date alone cannot settle the term of protection.

Search the operator’s site for licensing, image use and brand terms, including in
the local language. Record the page, review date, intended use and unresolved
questions. Operator policies and legal exceptions can differ. Ask for specialist
advice if the basis for your use remains uncertain.

## Record what you used

For every borrowed element, record its creator, source, terms, changes and credits.
Identify photos you studied separately from images or meshes you incorporated.
Keep the original license notices. Omit confidential correspondence and signed links.

For a community submission, place `rights.json` beside `entry.json`. This example
illustrates the format. Replace every value with a truthful description.

```json
{
  "origin": "I built both meshes from my own sketches and measurements.",
  "reuse": "I consulted the linked history. No meshes or images were imported.",
  "subject": "Original stonework only. The modern mural is omitted.",
  "sources": ["https://example.org/monument/history"],
  "requested": "download"
}
```

Use public HTTPS links without query parameters. Keep private documents offline. Request `display` for one
static image or `download` for a redistributable package. A contributor may request
a use. A maintainer evaluates the evidence and records the decision separately.
The declaration contains no approval field. Run the offline check from your installed
Skill before opening a pull request. Give the folder the same name as the model ID.

```sh
node scripts/submission.mjs /path/to/model-id
```

This works without Git, the website or a network connection. It prints the credit,
requested use and replay result. Library duplicate and revision checks run separately.

## What the automation checks

The reviewer checks file sizes, hashes, both meshes, units, author credits and revision
numbers. It compares subject IDs and geometry with the existing collection. A matching
name or nearby location gets a warning. If a recipe is supplied, the trusted compiler
rebuilds both files and compares the bytes and manifest. A matching pair can still
contain borrowed geometry. Say where the work came from.

The optional public lookup checks a Wikidata ID and reports dates and possible authors.
It never follows a contributor's arbitrary links. A reviewer reads the actual sources,
checks the requested scope and decides whether to allow a still or the full package.
Failed lookups leave open questions. A passing build does not approve a release.

## Understand the result

- **On hold** keeps files and images out of public exports. Ask for missing evidence.
- **Image only** permits this project to show a reviewed still with the required credit.
  It grants no independent right to repost the image.
- **3D preview only** requires a separate decision covering the public source and
  interactive viewing. The website serves both meshes and credits without offering
  download packages. A still review alone cannot enable this.
- **Download** allows the project to distribute the approved version. Read its
  license, attribution and third-party terms before reuse.

If a file cannot be publicly distributed, keep it off public forks, pull requests
and issue attachments. Start with a link to the evidence. A new revision needs a
fresh review. An expired decision stops new exports and calls for a check of earlier
releases. It does not revoke rights already granted under an existing license.

## Report a concern

Use the project's correction template for a public source or a missing credit. Include
the landmark ID, revision, affected file, source and what the source establishes.
For a sensitive dispute, use the private contact in the community guidelines.
For a fork, use that project's maintainer contact. Keep personal details and
restricted attachments out of public threads.
