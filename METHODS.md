# Second Grain · From photographs to design decisions

[System diagram](https://yixumochi.github.io/second-grain-timber/showcase/#overview) · [Study data](showcase/assets/research57/) · [Case ledgers](showcase/assets/built/)

## 1. Identify the timber

The source is a snapshot of Earthwise Salvage listings. Check identity, quantity, reused photos and the presence of usable views before measuring. Of 762 records, 269 boards entered the evaluated stock. The [listing index](sources.csv) records the original URLs. The [stock records](showcase/assets/material-stock/stock.js) contain estimated cuts and seller sizes in millimetres. A retained record does not guarantee current availability.

## 2. Estimate the geometry

Pretrained [SAM 2](https://github.com/facebookresearch/sam2) isolates the board and [VGGT](https://github.com/facebookresearch/vggt) predicts depth. The project contribution starts with selecting a view and testing how predictions change across input orders.

For three photos, compare the six permutations. Align observations at matching image coordinates. Model confidence and distance from the median determine the base weight. The first image contributes a heuristic multiplier of 2 for the main view, 1 for a neutral view, or 0.25 for another view. Preserve the base weight within five pixels of a suspected mark and use the full multiplier at ten pixels. These weights describe a heuristic, not calibrated probabilities.

[Inspect the six-order examples](https://yixumochi.github.io/second-grain-timber/showcase/#depth-study). Maple 111530 has 100,111 observations in the multi-view check. The cutting surface uses 14,744 from view 03. Testing a single rectangle across six orders and testing additional perturbations give different yield spreads.

## 3. Route failures

- **A · 85 boards.** Check multiple views. Limits include 30% aspect ratio error, 25 percentage points of yield spread, 95% minimum coverage, 5% length error and 10% median width error.
- **B · 15 boards.** Retest one complete view at three scales with and without a flip. Fir 120452 exceeds the A aspect threshold at 33.99%. Maple 111269 exceeds the spread threshold at 25.29 points and reaches 13.54 points on the fallback.
- **C · 169 boards.** Use the outline with an assumed 88% of nominal thickness when depth is unreliable. Hold records without sufficient outline evidence.

These grades express geometric evidence. No route establishes a structural strength grade.

## 4. Recalculate the paired comparison

[records.json](showcase/assets/research57/records.json) contains 54 pairs, 48 A and 6 B. The same outline and listed width were used to estimate withheld length and thickness. In each L or T array the positions are listed size, raw 2D, raw fused, corrected 2D and corrected fused. [comparison60.json](showcase/assets/research57/comparison60.json) supplies raw and corrected single predictions keyed by ID and dimension.

For each channel, compute `100 × abs(predicted / listed − 1)` per board and take the median. Count a fusion win only when the fused error is strictly smaller than the 2D error. The exploratory correction estimates bias using other batches photographed with the same phone model. The corrected 2D baseline slightly leads on length and more clearly on thickness. The sample was screened using seller dimensions and excludes C. These checks cannot establish physical cut yield or crack depth.

Run `node --test tests/stock.test.cjs` to reproduce the summary from saved estimates. The site does not rerun inference or calibration.

## 5. Convert evidence into stock

The project maps outlines and protected regions into constraints for [PackingSolver](https://github.com/fontanf/packingsolver). Limit cuts to three rectangular segments with a 3 mm kerf. Require at least two percentage points of additional yield for the third segment. Flag uncertainty when marks or missing edges could change the cut. The resulting 749 segments include [35 on hold](showcase/assets/built/hold.csv) pending product and bond review.

## 6. Read a role count

[Role records](showcase/assets/material-stock/roles.js) contain whole-section roles, matching blank templates and actual assignments. The [filter](showcase/stock-roles.js) excludes held products from all roles. Each role counts unique segments. Roles can overlap.

| Basis | Primary | Secondary | Post | Rafter | Brace |
| --- | ---: | ---: | ---: | ---: | ---: |
| Whole section | 229 | 229 | 43 | 0 | 440 |
| Case blanks | 12 | 120 | 13 | 25 | 79 |
| Combined union | 232 | 256 | 45 | 25 | 456 |

The whole-section filter describes section eligibility. The case-blank filter checks whether one example blank can fit. The combined count includes either route once. Allocation checks the actual number, dimensions and placement of parts.

## 7. Replay the search

The designer fixes the passage and 2,300 mm eaves. A post limit of 2,138 mm prompts a two-tier decision. A separate capacity check at 1,500 mm finds 17 of 19 required strips. Saved search records start at 1,467 mm. Each row in `comparison60.json → scan` gives bay, lower post, belt, upper post and fit. Test the four recorded stacks at each bay, reducing the bay by 3 mm to preserve equal truss spacing. The first fit occurs at 1,443 mm with 1,040 + 85 + 1,175 mm. Three other combinations at this bay remain untested.

The [browser replay](showcase/evidence60.js) draws these saved trials. The dialogue paraphrases constraints and designer approvals. It does not document autonomous tool calls. The [allocation checks](tests/stock.test.cjs) verify case totals, excluded stock, shared segments, the traced fir and search order.

## 8. Read structural feedback

[Karamba3D results](showcase/assets/built/karamba3.json) describe the final Pavilion model. Peak horizontal movement is 4.68 mm under the recorded study assumptions. The earlier 1,500 mm bracing comparison used other sections. Those movements cannot isolate the effect of the shorter bay. Thirteen of nineteen primary members use C evidence. Measure the sections and reassess the frame before relying on them. Connections, anchors, material properties and local loading remain open.

The public release supports replay and arithmetic verification. It includes saved results and client code, without the full photo archive, model weights, solver environment or a construction approval.
