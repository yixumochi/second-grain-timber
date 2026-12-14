# Second Grain

## 1. Project overview

Second Grain studies how reclaimed timber can shape a design. Three case studies follow two questions. What can incomplete seller photographs tell us about a piece of timber? How can the available stock change a building’s span, surface, or assembly?

[![Still from the Timber Shelter stock-allocation sequence](showcase/assets/narrative/allocation-shelter-cover.webp)](https://yixumochi.github.io/second-grain-timber/showcase/#film-stock-allocation)

### Quick start

[Open the research website](https://yixumochi.github.io/second-grain-timber/showcase/) · [Inspect Material AI](https://yixumochi.github.io/second-grain-timber/showcase/#material-workflow) · [Follow the Design Agent study](https://yixumochi.github.io/second-grain-timber/showcase/#design-workflow) · [Run a public example](#6-reproduction)

The website is an interactive viewer for saved photographs, model outputs, drawings, allocations, and preliminary structural results. The companion repository supplies Python workflows for screening sample photographs and replaying one allocation.

## 2. Cases and evidence

**Quick start.** Pick a case to see what the recorded timber supply changed. Open the detailed records to trace parts back to their source stock. Each case starts independently from the same recorded inventory.

| [Timber Shelter](https://yixumochi.github.io/second-grain-timber/showcase/#case1) | [Contour Bench](https://yixumochi.github.io/second-grain-timber/showcase/#case2) | [Open Pavilion](https://yixumochi.github.io/second-grain-timber/showcase/#case3) |
| :---: | :---: | :---: |
| <a href="https://yixumochi.github.io/second-grain-timber/showcase/#case1"><img src="assets/garden-arrival.webp" width="240" alt="Visualization of the Timber Shelter in a garden"></a> | <a href="https://yixumochi.github.io/second-grain-timber/showcase/#case2"><img src="showcase/assets/narrative/case2-garden-render.webp" width="240" alt="Garden visualization of the Contour Bench, a curved seat made from straight timber strips"></a> | <a href="https://yixumochi.github.io/second-grain-timber/showcase/#case3"><img src="showcase/assets/narrative/case3-garden-render.webp" width="240" alt="Garden visualization of the open gable pavilion"></a> |
| Supply framing and enclosure from a shared stock pool. The saved allocation has **155 parts from 87 source bars**. | Build a curved seat from straight strips. The saved allocation has **716 strips from 120 source bars**. | Set spans and frame rhythm around available lengths. The saved allocation has **98 parts from 52 source bars**. |

[Compare the three inventory scenarios in the evidence archive](https://yixumochi.github.io/second-grain-timber/showcase/technical.html#comparison)

## 3. Research outputs

### Material AI · From photographs to usable stock

**Quick start.** Step through a beam’s source image, segmentation, point cloud, and proposed trim. Then compare the two saved length probes. [Explore beam 115200](https://yixumochi.github.io/second-grain-timber/showcase/#materials) · [Compare the trim probes](https://yixumochi.github.io/second-grain-timber/showcase/#ai-defect)

| Saved mask on cedar slab 99397 | Suspected split on beam 115200 |
| :--- | :--- |
| <a href="https://yixumochi.github.io/second-grain-timber/showcase/#visual-ai-title"><img src="showcase/assets/ai-process/99397_active_mask_overlay_01.jpg" width="340" alt="Saved SAM2 mask overlay on one seller photograph of cedar slab 99397"></a> | <a href="https://yixumochi.github.io/second-grain-timber/showcase/#ai-defect"><img src="showcase/assets/ai-process/115200-automatic-detail.jpg" width="340" alt="Saved detail image marking a crack-like candidate on beam 115200"></a> |

For specimen 99397, the site traces two seller photographs through saved SAM2 masks and VGGT point support. The **15,286 retained points** stay in the saved scene coordinates. The seller’s dimensions and the point cloud have separate evidence bases, and the physical scale is unconfirmed.

For specimen 115200, the **900 mm** demand fit before the proposed trim and failed after it. The **600 mm** demand still fit in the saved probe. A 20 mm buffer and a 3 mm preparation kerf are study assumptions. The marked feature remains a review candidate, and material grade and internal condition remain unresolved.

### Design Agent · From a brief to assembly decisions

**Quick start.** Compare how three saved requests change the constraints, then follow one stock piece from the cutting ledger into the Timber Shelter model. [Compare the recorded requests](https://yixumochi.github.io/second-grain-timber/showcase/#ai-agent-briefs) · [Watch stock become cut parts](https://yixumochi.github.io/second-grain-timber/showcase/#film-stock-allocation)

[![Design Agent diagram showing the recorded brief, stock constraints, allocation, and structural feedback](showcase/assets/diagrams/design-agent-bold.webp)](https://yixumochi.github.io/second-grain-timber/showcase/#design-workflow)

The language model interpreted three actual requests into structured design constraints. Separate saved studies document how available sections changed the Contour Bench geometry and how a backing revision changed the Timber Shelter’s response. Together they motivate a proposed feedback loop between material evidence and design. Each experiment has its own inputs and recorded results.

- The paired Contour Bench versions retain all 716 part IDs and are displayed at the same working scale. The source units remain unconfirmed. The geometry adaptation used zero language-model calls. [Compare the paired Contour Bench geometry](https://yixumochi.github.io/second-grain-timber/showcase/#ai-form-change)
- In the Timber Shelter revision, recorded maximum displacement fell from **56.178 to 11.793 mm** for positive Y wind and rose from **3.065 to 13.682 mm** for dead load. These are preliminary results. Physical joint details and construction approval remain unresolved. [Compare the Timber Shelter revision by load case](https://yixumochi.github.io/second-grain-timber/showcase/#ai-structural-change)

## 4. Reading order

Start with a case that interests you. Follow a part to its source stock, then use Material AI or the Design Agent study to see what evidence supported the decision. Open the evidence archive for the original records and unresolved questions. [Explore the cases](#2-cases-and-evidence) · [Open the evidence archive](https://yixumochi.github.io/second-grain-timber/showcase/technical.html)

## 5. Repository layout

| Location | Contents |
| --- | --- |
| [`showcase/`](showcase/) | Research presentation, chapter navigation, and archived evidence viewers |
| [`index.html`](index.html), [`case2/explore/`](case2/explore/), and [`case3/`](case3/) | Detailed Timber Shelter, Contour Bench, and Open Pavilion viewers |
| [`process.json`](showcase/assets/ai-process/process.json) and [`bench-geometry.json`](showcase/assets/ai-process/bench-geometry.json) | Curated evidence, provenance hashes, and paired bench geometry |
| [`scripts/export-ai-evidence.py`](scripts/export-ai-evidence.py) | Export of display records from explicitly supplied saved inputs |
| [`second-grain-reproduce`](https://github.com/yixumochi/second-grain-reproduce) | Companion code, bundled specimen examples, offline allocation replay, and methods |

## 6. Reproduction

**Quick start.** The companion repository can replay a saved Timber Shelter revision with Python 3.10 or later and the standard library. Run `python baseline/run.py` from that checkout. The verification record covers 15 added members from 10 stock sources, with engineering approval recorded as `UNKNOWN`. [Offline replay instructions](https://github.com/yixumochi/second-grain-reproduce/blob/main/docs/reproduction.md#replay-the-allocation)

The photo screening example uses three bundled listings, CUDA, and separately downloaded SAM2 and VGGT weights. The full seller-photo archive is held separately, and the website showcases different specimens. [Photo screening instructions](https://github.com/yixumochi/second-grain-reproduce/blob/main/docs/reproduction.md#screen-three-specimens)

### Browse this site locally

From the parent directory that will contain the checkout:

```sh
git clone https://github.com/yixumochi/second-grain-timber.git
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local showcase](http://127.0.0.1:8000/second-grain-timber/showcase/). The site uses the `/second-grain-timber/` base path and publishes directly from the root of `main` on GitHub Pages.

### Check the published evidence

The shelter ledger contains 156 cut pieces from 87 source bars. One piece is recorded as surplus. The remaining 155 displayed parts map to 125 parent members. [Follow a part from stock to the model](https://github.com/yixumochi/second-grain-reproduce/blob/main/docs/engineering-validation.md#trace-a-part-to-stock).

Run the checks from this checkout with Node.js.

```sh
node --test tests/ai-evidence.test.cjs tests/navigation.test.cjs
```

The [six evidence tests](tests/ai-evidence.test.cjs) check archived images, geometry and saved design records. The [eight navigation tests](tests/navigation.test.cjs) exercise the cover, chapter links and workflow views in a simulated document. For a separate check against the companion repository, follow the [replay instructions](https://github.com/yixumochi/second-grain-reproduce/blob/main/docs/engineering-validation.md#run-the-checks).

### Credits

Seller photograph records credit Earthwise Salvage. Model sources and notices are listed in the [companion methods and sources](https://github.com/yixumochi/second-grain-reproduce/blob/main/METHODS_AND_SOURCES.md). The site uses [Newsreader](https://github.com/google/fonts/tree/main/ofl/newsreader) and [Public Sans](https://github.com/google/fonts/tree/main/ofl/publicsans). Their licenses are in [`assets/fonts/`](assets/fonts/).
