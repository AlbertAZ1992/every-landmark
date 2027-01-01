# Contributing to EveryLandmark

[Request a landmark](https://github.com/AlbertAZ1992/every-landmark/issues/new?template=landmark.md) ·
[Correct a model](https://github.com/AlbertAZ1992/every-landmark/issues/new?template=correction.md) ·
[Report a bug](https://github.com/AlbertAZ1992/every-landmark/issues/new?template=bug.md) ·
[Choose a PR template](#choose-a-pull-request-template)

Know a landmark in your city? A name and a good reference are enough to start.
You can help without writing code or making a 3D model.

**First contribution?** Pick one open question in the [model review list](https://everylandmark.7mlstudio.com/rights/).
A reliable source or a corrected name is enough. Include the model ID, the revision
and one sentence explaining what the link establishes. You never need to send a private file.

[Community guidelines](CODE_OF_CONDUCT.md) · [How rights review works](skills/everylandmark/references/rights.md)

## Suggest a landmark

1. Search **Issues** and **Pull requests** for the building and city. Try its local
   name too. If someone already suggested it, add your reference there.
2. In **Issues → New issue**, choose [Request a landmark](.github/ISSUE_TEMPLATE/landmark.md).
3. Give the name, city, a source and one detail that makes it easy to recognize.

For example, a request could be as short as this.

> **Gateway Arch · St. Louis, United States**
>
> Keep the open space under the arch and the way both legs taper toward the top.
> The [National Park Service](https://www.nps.gov/jeff/) has views of the riverfront.

If you want to build it yourself, say so in the issue so others can join you.

## Report a mistake

Choose [Improve a landmark](.github/ISSUE_TEMPLATE/correction.md) in **Issues → New issue**.
Name the model and tell us what you see, what you expected and how to check it.
For example, if a roof disappears when you zoom out, say which side you were
looking at and whether it happens in `near.glb`, `far.glb` or both.

For missing credit or a rights concern, include the affected file and the original
source. Link to reference photos where they were published. Keep private details
and restricted files out of the issue.

## Submit a model

**Check permissions before uploading anything.** By submitting a pull request, you
confirm that you created the contributed model files (or hold the rights to grant
their stated license), that your `rights.json` declaration is accurate, and that
you are responsible for third-party rights in your submission. A public fork or
pull request already distributes your files. For image-only requests or missing
evidence, send public reference links in an issue. Follow the
[rights guide](skills/everylandmark/references/rights.md) and include
`rights.json` in each new or revised model folder.

EveryLandmark reserves the right to list a merged study as **3D preview only**
(with website downloads disabled), place a model on hold, or remove a listing
upon a rights dispute. Rights holders or contributors can request removal or
correction at any time via [Report a correction](.github/ISSUE_TEMPLATE/correction.md)
or by emailing [albertaz1992@gmail.com](mailto:albertaz1992@gmail.com) with the
model ID, affected files and basis for the request.

**Building from a name?** [Install the Skill](docs/install.md) and ask your agent
to research the building, create a recipe and render both views. Review the shape
and estimates before you share anything.

**Already have a 3D model?** Export detailed and lightweight GLBs from your editor.
You can submit them without installing the Skill. Both paths use the same
[folder layout and checks](docs/submitting-a-model.md#prepare-the-files).

Submit one folder in a GitHub pull request. Include your public name or team in
`entry.json`, a license you can grant and links to the references you used.
For a revision, keep the ID and earlier credits and increase the revision by one.
[Walk through a submission from start to finish →](docs/submitting-a-model.md)

## Choose a pull request template

| What you are changing | Template | What to include |
| --- | --- | --- |
| Add a new building | [New model](.github/PULL_REQUEST_TEMPLATE/new-model.md) | Sources, credits and both views |
| Improve a model | [Model revision](.github/PULL_REQUEST_TEMPLATE/update-model.md) | Same ID, next revision and before/after |
| Change the Skill, docs or website | [Project](.github/PULL_REQUEST_TEMPLATE/project.md) | Expected behavior and test results |

1. Fork this repository and create a branch in your fork. Keep one model per branch.
2. For models, run `node tools/submission.mjs` before committing. Commit and push the branch. On GitHub choose **Pull requests → New pull request**
   and **compare across forks**. Choose `community` as the base and your branch as the head.
3. GitHub fills in a [general checklist](.github/pull_request_template.md).
   Keep the section you need or copy one of the templates above into the description.
4. Review **Files changed**. Remove unrelated files and private data before submitting.

If you use the gallery, open **Docs → Pull request** to choose a template, enter
your fork owner and branch, and preview the draft on GitHub. The form sends
nothing until you follow the GitHub link. Only GitHub can submit the pull request.

For example, a new submission could use the title **Add Gateway Arch, St. Louis**
and describe how you verified the taper of the legs and the open space below the arch.

## Improve code or docs

Found a typo? Edit the Markdown file on GitHub and open a pull request with a
short description. For a code change, follow the [development guide](docs/development.md).
Keep code changes and model submissions in separate pull requests.

## What happens next?

A maintainer checks reports against the supplied references. Model pull requests
also get automatic file and duplicate checks. A reviewer then checks the shape,
sources and permissions. Merging a change alone does not authorize distribution.
The gallery and downloads change when a maintainer publishes that version. See the
[review checklist](MAINTAINERS.md#review-a-contribution).
