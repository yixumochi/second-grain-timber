# Second Grain
**From commercial listings to stock-driven architecture**

Yi Xu · Computer vision and computational design · Seattle, Washington

[Open the project](https://yixumochi.github.io/second-grain-timber/showcase/) · [Compare three briefs](https://yixumochi.github.io/second-grain-timber/showcase/#comparison) · [Inspect the 54-board study](https://yixumochi.github.io/second-grain-timber/showcase/#depth-study) · [Watch the films](https://yixumochi.github.io/second-grain-timber/showcase/#films)

What can an architect build from the timber a salvage yard has today? I used ordinary seller photos and listed dimensions to estimate usable timber. When a design runs short, the designer chooses what to preserve and the allocation search tests what can change.

[![Open Pavilion in daylight](showcase/assets/research57/day3.webp)](https://yixumochi.github.io/second-grain-timber/showcase/#pavilion-evidence)

### One inventory, three independent proposals

| [Timber Shelter](https://yixumochi.github.io/second-grain-timber/showcase/#case1) | [Contour Bench](https://yixumochi.github.io/second-grain-timber/showcase/#case2) | [Open Pavilion](https://yixumochi.github.io/second-grain-timber/showcase/#case3) |
| --- | --- | --- |
| ![Shelter with staggered boards](showcase/assets/research57/day1.webp) | ![Bench with curved seat](showcase/assets/research57/day2.webp) | ![Two open bays](showcase/assets/research57/day3.webp) |
| Keep the lengths. Shift joints to keep a 2,440 mm floor. | Keep 80 profiles. Tighten the pitch to 64 mm. | Keep the passage open. Split the posts and shorten both bays to 1,443 mm. |
| [243 segments → 243 parts](showcase/assets/built/case1.csv) | [94 segments → 716 parts](showcase/assets/built/case2.csv) | [63 segments → 126 parts](showcase/assets/built/case3.csv) |
| 100% blank volume share | 43.2% blank volume share | 48.0% blank volume share |

Blank volume share divides rough part volume by selected segment volume, after the initial salvage cuts. The cases draw on 301 distinct segments. Shelter and Bench share 47, Shelter and Pavilion share 34, and Bench and Pavilion share 49. Each pair includes the 31 used by all three. Building together would require new allocations.

[Follow fir 120452](https://yixumochi.github.io/second-grain-timber/showcase/#fir-trace) from an estimated 1,665 mm segment to one whole sill, twelve seat pieces, or a belt and a beam. [Replay the pavilion search](https://yixumochi.github.io/second-grain-timber/showcase/#pavilion-evidence) to see why 32 recorded attempts failed before the first fit.

### Computer vision and design decisions

I used pretrained SAM 2.1 and VGGT for masks and depth. I developed the input-order weighting, view and fallback checks, cutting constraints, and the stock-dependent search for feasible geometry. The agent dialogue summarises decisions. The designer approves changes and the site replays saved results.

[762 listings → 269 retained boards → 749 segments](https://yixumochi.github.io/second-grain-timber/showcase/#material-stock). After holding out 35 segments identified as laminated timber or butcher block, the project considered 714 candidates. A, B and C describe geometric evidence only.

**When does depth help?** Median absolute percentage error against seller labels on the same 54 selected boards, lower is better.

| Withheld dimension | 2D + EXIF | VGGT single | VGGT fused |
| --- | ---: | ---: | ---: |
| Length | 7.44% | 5.53% | **3.34%** |
| Length after phone correction | **3.42%** | 3.81% | 3.56% |
| Thickness | **7.17%** | 12.88% | 13.21% |
| Thickness after phone correction | **6.53%** | 14.85% | 14.01% |

Depth fusion was closer on 42 of 54 raw length estimates and 24 after exploratory phone correction. Earlier screening used seller dimensions. No physical measurements establish the accuracy of cut yields, hidden damage or timber strength. [Read the methods, assumptions and checks](METHODS.md).

### Run the saved study locally

From the directory containing the checkout, run `python -m http.server 8000 --bind 127.0.0.1`. Open [the local showcase](http://127.0.0.1:8000/second-grain-timber/showcase/). GitHub Pages serves the repository root on `main`.

From the repository root, run `node --test tests/ai-evidence.test.cjs tests/navigation.test.cjs tests/stock.test.cjs` with Node.js 20 or newer. The tests use the saved data and Node's built-in modules. See [the companion examples](https://github.com/yixumochi/second-grain-reproduce) for earlier photo screening and allocation workflows. Those examples use different specimens or earlier designs.

### Sources and scope

- [Earthwise Salvage](https://ewsalvage.com/lumber-inventory/) supplied the public listing photos and nominal sizes. The [269-record source index](sources.csv) links each retained ID to its original listing. Availability and links may change. The photos remain the work of their respective rights holders.
- Yi Xu produced the analysis, drawings and visualisations. Daylight renders use photo or point-cloud colours from the assigned timber. Hidden surfaces and end grain are estimates.
- [Model and source notes](https://github.com/yixumochi/second-grain-reproduce/blob/main/METHODS_AND_SOURCES.md) · [Font licences](assets/fonts/) · [Archived evidence](showcase/technical.html)
- Structural studies are preliminary. Timber strength, joints, anchorage, site loads and clearances need independent verification.
