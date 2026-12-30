# Install EveryLandmark

The Skill lives in `skills/everylandmark/`. Install it once in the project where
you want to create models. On the home page, **Get the Skill** gets the tool.
**Demo GLBs** gets a ready-to-open fictional lighthouse with two models, images
and an editable recipe. No installation is needed to view those files.

For real buildings, [browse the library](gallery.md) and choose **Downloadable**.
A pending review means the model is unavailable, even if the project can render it.

## Choose your agent

Use Git and Node.js 22.20 or later with the [skills CLI](https://github.com/vercel-labs/skills).
In your project directory, choose **one** command. Check the repository and
the installation destination when prompted. Choose **Project** for this folder.

**Codex**

```sh
npx skills add AlbertAZ1992/every-landmark -s everylandmark -a codex --project
```

**Claude Code**

```sh
npx skills add AlbertAZ1992/every-landmark -s everylandmark -a claude-code --project
```

**Cursor**

```sh
npx skills add AlbertAZ1992/every-landmark -s everylandmark -a cursor --project
```

For another agent, omit `-a` and choose it from the list. The CLI runs through
npm and retrieves the Skill from GitHub. No EveryLandmark npm package is needed.
The website, model collection and its dependencies stay out of the installation.

## Install from a local copy

If Git can’t read the repository, use a copy you have permission to access.
With an existing checkout, replace the source in the command with its path.

```sh
npx skills add /path/to/every-landmark --skill everylandmark --project
```

We tested project installs with the skills CLI 1.13.1. In that version, the
Codex and Cursor project copies live under `.agents/skills/everylandmark/`.
Claude Code uses `.claude/skills/everylandmark/`. For a self-contained copy,
add `--copy`. Check the destination printed by your CLI.

For manual installation, copy the whole `skills/everylandmark` folder into
your agent’s skills directory. A release ZIP contains the same folder.
Keep `SKILL.md`, `scripts/`, `assets/` and `references/` together. In a tool
without a skill directory, open the folder and ask it to read `SKILL.md`.

## Check the installation

Open a new session in your project. Try this prompt.

> Use EveryLandmark to find three landmarks in Bangkok. Explain your choices,
> show the sources and ask me to choose one before you build it.

For an offline check, run the following **from the project’s installed Skill folder**.
With Node.js 22+, choose a new output folder. This example assumes a project
installation inside `.agents/skills/` or `.claude/skills/`.

```sh
node scripts/demo.mjs ../../../lighthouse-demo
```

Look for `front.png`, `back.png`, `near.glb`, `far.glb`, `manifest.json` and
`recipe.json`. The demo builds a fictional lighthouse. Discovering a new city
uses your agent's research tools or [your own references](../skills/everylandmark/references/city.md).

## Keep your work

Keep edited recipes and exported models in your project. For CLI-managed installs,
run `npx skills check everylandmark` first, review any changes, then use
`npx skills update everylandmark --project`. For manual installs, replace the Skill folder
with a reviewed copy. Existing models keep their geometry until you rebuild them.

[Try the examples](../examples/README.md) · [Build the website](development.md#preview-the-site)
