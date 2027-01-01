<div align="center">

<img src="site/app/tower.webp" height="68" alt="">

# EveryLandmark

**Free low-poly 3D city landmarks (near & far GLBs) + an open-source MIT AI skill for Claude Code, Codex & Cursor.**

*Name a city. Find its landmarks. Build editable 3D models with documented sources and rights review.*

[Website](https://everylandmark.7mlstudio.com/) · [Gallery](https://everylandmark.7mlstudio.com/#library) · [3D demo](https://everylandmark.7mlstudio.com/#view/sample/tower-bridge) · [Install](#install-the-skill) · [86 landmarks](#included-landmarks) · [Community](https://everylandmark.7mlstudio.com/community/) · [Rights](https://everylandmark.7mlstudio.com/rights/)

[![Explore low-poly landmark models from Paris to Beijing](docs/landmarks.webp)](https://everylandmark.7mlstudio.com/#library)

**[86 models](docs/gallery.md)** · **57 cities** · **172 GLBs** · **Zero-dependency Node 22 compiler** · **[MIT Skill](skills/everylandmark/LICENSE)**

[Get the Skill ↓](https://github.com/AlbertAZ1992/every-landmark/releases/latest/download/everylandmark.zip) · [Download 79 models ↓](https://github.com/AlbertAZ1992/every-landmark/releases/latest/download/models.zip)

</div>

Give your AI agent a city and it shortlists recognizable landmarks, checks what already exists, researches proportions and builds editable low-poly 3D models you can drop straight into **Three.js, MapLibre, Cesium, Unity, Blender or WebGL**.

- **Dual-LOD GLBs out of the box** — Every landmark ships with a close-up `near.glb` and lightweight `far.glb` (typically 74%–90% fewer triangles, metres, Y-up, shared origin).
- **Editable procedural recipes** — Recolor materials or tune geometry with a single command via the zero-dependency Node.js 22 compiler—no black-box AI mesh soup.
- **Rights-reviewed open workflow** — No mystery scraped models. Every release passes automated geometry checks, a sandboxed 4-view review report and a public [rights ledger](https://everylandmark.7mlstudio.com/rights/).

**See it in 3D:** [Rotate Tower Bridge](https://everylandmark.7mlstudio.com/#view/sample/tower-bridge) and switch between **Near** and **Far**. The distant mesh keeps both towers and the high walkways at **2,492 triangles**, down from **9,740**.

## Install the Skill

Run this in your project with Git and **Node.js 22.20+**:

```sh
npx skills add AlbertAZ1992/every-landmark --skill everylandmark
```

Choose your agent (**Claude Code**, **Codex** or **Cursor**) and **Project**, then open a fresh session in that folder.

[Codex, Claude Code and Cursor setup](docs/install.md) · [Offline example](#try-it-offline) · [Local gallery](docs/development.md#preview-the-site)

## Inside a real landmark

Every model is compiled from clean, readable geometry sections—never decimated photogrammetry.

[![Eiffel Tower sections, distant mesh and close mesh](docs/structure.webp)](docs/README.md)

Left: structural sections before latticework. Middle: lightweight `far.glb` for city skylines. Right: detailed `near.glb` with finer bracing and railings. [See how the Eiffel Tower is built →](docs/README.md)

## Make it yours

[![Eiffel Tower with its original bronze, jade and indigo steelwork](examples/palette.webp)](examples/README.md)

Swap a single material slot and recompile both LOD meshes in one command:

```sh
node examples/recolor.mjs eiffel-tower iron '#218575' jade
node examples/recolor.mjs eiffel-tower iron '#3856AD' indigo
```

[Run the examples](examples/README.md) · [Read the package format](skills/everylandmark/references/package.md) · [Build an importer](docs/development.md#read-the-catalog)

## Build from a city

Try this prompt in Claude Code, Codex or Cursor:

> Find five landmarks that make Shanghai recognizable. Choose two with different
> silhouettes. Check the library for existing models first. Build the missing ones
> and show me each from the front and the side.

| Step | What your agent does | What you can inspect |
| --- | --- | --- |
| [Discover](skills/everylandmark/references/city.md) | Ranks landmarks using your references or search tools. | Which landmarks made the shortlist and why. |
| [Research](skills/everylandmark/references/photos.md) | Compares reference views and real-world dimensions. | Sources, estimated proportions and missing angles. |
| [Build](skills/everylandmark/references/construction.md) | Writes an editable recipe and compiles `near.glb` + `far.glb`. | Close-up architectural detail and distant silhouette. |

You can also ask for a single building by name (for example, comparing Tower Bridge’s towers and upper walkways from both riverbanks). [Set up optional Wikidata search](skills/everylandmark/README.md#optional-city-search).

## Included landmarks

Compare the close mesh with the lightweight distant mesh—both use metres, share an origin and point up along Y:

| Landmark | City | Close view (`near.glb`) | Distant view (`far.glb`) |
| --- | --- | ---: | ---: |
| [Eiffel Tower](models/eiffel-tower/) | Paris | [10,276 triangles](models/eiffel-tower/near.glb) | [4,964](models/eiffel-tower/far.glb) |
| [Hall of Prayer](models/hall-of-prayer/) | Beijing | [17,632 triangles](models/hall-of-prayer/near.glb) | [4,180](models/hall-of-prayer/far.glb) |
| [Tower Bridge](models/tower-bridge/) | London | [9,740 triangles](models/tower-bridge/near.glb) | [2,492](models/tower-bridge/far.glb) |

### All 86 models across 57 cities

| Region | Landmarks |
| --- | --- |
| **Europe & Türkiye (31)** | **Amesbury:** [Stonehenge](models/stonehenge/) · **Amsterdam:** [Rijksmuseum Main Building](models/rijksmuseum/) · **Athens:** [Parthenon](models/parthenon/) · **Berlin:** [Brandenburg Gate](models/brandenburg-gate/) · **Bisingen:** [Hohenzollern Castle](models/hohenzollern-castle/) · **Bran:** [Bran Castle](models/bran-castle/) · **Cologne:** [Cologne Cathedral](models/cologne-cathedral/) · **Copenhagen:** [Rundetaarn](models/round-tower/) · **Dresden:** [Frauenkirche](models/frauenkirche-dresden/) · **Heidelberg:** [Heidelberg Castle](models/heidelberg-castle/) · **Istanbul:** [Blue Mosque](models/blue-mosque/), [Hagia Sophia](models/hagia-sophia/) · **Le Mont-Saint-Michel:** [Mont-Saint-Michel](models/mont-saint-michel/) · **Lisbon:** [Belém Tower](models/belem-tower/) · **London:** [Buckingham Palace](models/buckingham-palace/), [Elizabeth Tower](models/elizabeth-tower/), [Palace of Westminster](models/palace-of-westminster/), [St Paul’s Cathedral](models/st-pauls/), [Tower Bridge](models/tower-bridge/), [Victoria Memorial](models/victoria-memorial/), [White Tower](models/white-tower/) · **Lübeck:** [Holstentor](models/holstentor/) · **Moscow:** [Saint Basil’s Cathedral](models/st-basils-cathedral/) · **Munich:** [Frauenkirche](models/frauenkirche-munich/) · **Paris:** [Arc de Triomphe](models/arc-de-triomphe/), [Eiffel Tower](models/eiffel-tower/), [Notre-Dame de Paris](models/notre-dame/), [Sacré-Cœur](models/sacre-coeur/) · **Prague:** [Old Town Bridge Tower](models/old-town-bridge-tower/) · **Ulm:** [Ulm Minster](models/ulm-minster/) · **Vienna:** [St. Stephen’s Cathedral](models/st-stephens-cathedral/) |
| **Asia, Middle East & Oceania (37)** | **Agra:** [Taj Mahal](models/taj-mahal/) · **Bangkok:** [Wat Arun](models/wat-arun/) · **Beijing:** [Forbidden City Corner Tower](models/corner-tower/), [Gate of Supreme Harmony](models/gate-of-supreme-harmony/), [Hall of Prayer for Good Harvests](models/hall-of-prayer/), [Hall of Supreme Harmony](models/hall-of-supreme-harmony/), [Meridian Gate](models/meridian-gate/) · **Bukhara:** [Kalan Mosque and Minaret](models/kalan-mosque/) · **Delhi:** [Humayun’s Tomb](models/humayuns-tomb/) · **Dengfeng:** [Songyue Pagoda](models/songyue-pagoda/) · **Hangzhou:** [Liuhe Pagoda](models/liuhe-pagoda/) · **Hatsukaichi:** [Itsukushima Great Torii](models/itsukushima-gate/) · **Himeji:** [Himeji Castle Main Keep](models/himeji-keep/) · **Isfahan:** [Ali Qapu](models/ali-qapu/), [Shah Mosque](models/shah-mosque-isfahan/), [Sheikh Lotfollah Mosque](models/sheikh-lotfollah-mosque/) · **Kuala Lumpur:** [Sultan Abdul Samad Building](models/sultan-abdul-samad/) · **Kyoto:** [Tō-ji Five-Story Pagoda](models/toji-pagoda/) · **Lhasa:** [Potala Palace](models/potala-palace/) · **Nara:** [Tōdai-ji Nandaimon](models/todai-ji-nandaimon/) · **Samarkand:** [Bibi-Khanym Mosque](models/bibi-khanym-mosque/), [Gur-e-Amir](models/gur-e-amir/), [Sher-Dor Madrasa](models/sher-dor-madrasa/), [Tilya-Kori Madrasa](models/tilya-kori-madrasa/) · **Seoul:** [Geunjeongjeon Hall](models/geunjeongjeon/), [Gwanghwamun](models/gwanghwamun/), [Gyeonghoeru](models/gyeonghoeru/) · **Shanghai:** [Longhua Pagoda](models/longhua-pagoda/) · **Siem Reap:** [Angkor Wat](models/angkor-wat/), [Bayon](models/bayon/) · **Sydney:** [Queen Victoria Building](models/queen-victoria-building/), [Sydney Harbour Bridge](models/sydney-harbour-bridge/) · **Thanjavur:** [Brihadisvara Temple](models/brihadisvara-temple/) · **Tokyo:** [Tokyo Station Marunouchi Building](models/tokyo-station/) · **Wadi Musa:** [The Treasury at Petra](models/petra-treasury/) · **Xi’an:** [Bell Tower of Xi’an](models/xian-bell-tower/), [Giant Wild Goose Pagoda](models/giant-wild-goose/) |
| **North America (18)** | **Boston:** [Old State House](models/old-state-house/) · **Buxton:** [Cape Hatteras Lighthouse](models/cape-hatteras-light/) · **New York:** [Brooklyn Bridge](models/brooklyn-bridge/), [Flatiron Building](models/flatiron/), [Statue of Liberty](models/statue-of-liberty/), [Woolworth Building](models/woolworth/) · **Ottawa:** [Peace Tower](models/peace-tower/) · **Philadelphia:** [Independence Hall](models/independence-hall/) · **Québec City:** [Château Frontenac](models/chateau-frontenac/) · **San Diego:** [Old Point Loma Lighthouse](models/old-point-loma/) · **San Francisco:** [Golden Gate Bridge](models/golden-gate/) · **St. Augustine:** [Castillo de San Marcos](models/castillo-san-marcos/) · **St. Louis:** [Gateway Arch](models/gateway-arch/) · **Toronto:** [CN Tower](models/cn-tower/) · **Washington, D.C.:** [White House](models/white-house/) · **Washington, DC:** [Lincoln Memorial](models/lincoln-memorial/), [United States Capitol](models/us-capitol/), [Washington Monument](models/washington-monument/) |

**[Visual gallery with posters & raw GLBs →](docs/gallery.md)** · **[Interactive 3D browser →](https://everylandmark.7mlstudio.com/#library)**

Keep `LICENSE` and `REUSE.txt` with every downloaded ZIP. The first collection consists of unplaced architectural studies—check coordinates and heading before placing one on a map, and distribute only [the approved export](MAINTAINERS.md#prepare-only-the-cleared-subset).

## Rights review and open workflow

Real-world architecture involves historic copyrights, restorations and trademarks. EveryLandmark tracks reuse status per model in a public ledger instead of silently dumping unverified meshes:

| Status | What it means |
| --- | --- |
| **Download** | Cleared for editable GLB downloads. Check each package’s `LICENSE` and `REUSE.txt` before reuse. |
| **3D preview only** | The source stays public on GitHub. The website shows both meshes and credits without offering a download or including the model in a ZIP. |
| **Image only** | An approved static poster can be shown while the mesh stays private. |
| **On hold** | Evidence is incomplete or expired. Excluded from public exports and releases. |

EveryLandmark reviews packages locally in a sandboxed 4-view report before release. After [setup](docs/development.md#preview-the-site), run `pnpm inspect-model tower-bridge` and open `.work/review.html` to inspect both LOD meshes from two angles, SHA-256 hashes, creator declarations and open rights questions.

The initial selection was reviewed locally with AI at the project owner’s request and does not imply endorsement or permission to use a brand in advertising.

[Public rights ledger](https://everylandmark.7mlstudio.com/rights/) · [Rights guide](skills/everylandmark/references/rights.md) · [How decisions work](MAINTAINERS.md#record-a-rights-decision)

## Try it offline

Clone this repository and build the fictional lighthouse exercise with **Node.js 22+**—zero `npm install`, zero AI calls and zero API keys:

```sh
node skills/everylandmark/scripts/demo.mjs lighthouse
```

Open `lighthouse/front.png` and `lighthouse/back.png` to inspect both compiled meshes. The Skill ZIP bundles the compiler tools and this original demo; the real-landmark library is separate.

## Contribute

| What you have | Where to start | What to send |
| --- | --- | --- |
| A landmark you want to see | [Request a landmark](https://github.com/AlbertAZ1992/every-landmark/issues/new?template=landmark.md) | Name, city and one reference link. |
| A mistake you spotted | [Report a correction](https://github.com/AlbertAZ1992/every-landmark/issues/new?template=correction.md) | The model, view and what needs fixing. |
| A 3D model you made | [Submit a model](docs/submitting-a-model.md) | One folder in a GitHub pull request. |
| A change to the Skill or site | [Improve code or docs](CONTRIBUTING.md#improve-code-or-docs) | A focused change and how you tested it. |

### From your model to the gallery

1. **Check for a match.** Search the [library](docs/gallery.md), [issues](https://github.com/AlbertAZ1992/every-landmark/issues) and [open pull requests](https://github.com/AlbertAZ1992/every-landmark/pulls).
2. **Prepare one folder.** Include `near.glb`, `far.glb`, dimensions, sources, credit, `LICENSE` and `rights.json` ([example](models/tower-bridge/)). Run `node tools/submission.mjs` before committing.
3. **Open a pull request.** Follow the [submission walkthrough](docs/submitting-a-model.md). Automated checks verify geometry, schemas and duplicates before a maintainer reviews visuals and rights.

[Contribution guide](CONTRIBUTING.md) · [Choose a PR template](CONTRIBUTING.md#choose-a-pull-request-template) · [Review checklist](MAINTAINERS.md#review-a-contribution) · [Community hub](https://everylandmark.7mlstudio.com/community/)

If you can’t share files, [send a public reference](.github/ISSUE_TEMPLATE/correction.md) instead. See our [community guidelines](CODE_OF_CONDUCT.md) to report sensitive concerns privately.

## Roadmap

- **Model history** to compare revisions and retrieve the exact version used in a project.
- **Versioned dataset releases** (including a possible Hugging Face dataset) with snapshots, credits and checksums.

## License

The [MIT license](skills/everylandmark/LICENSE) covers the Skill, original teaching materials, review tools and tests. Each model ships with its own `LICENSE` and credits—check those terms before reuse. Reference photos, building designs and trademarks carry separate rights. The website and brand mark are outside the MIT grant.
