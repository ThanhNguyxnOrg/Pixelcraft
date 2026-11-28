# Color and accessibility for data visualization

## Palette selection

Color supports decoding; it cannot be the only channel. Choose categorical, sequential, or diverging behavior intentionally—do not interpolate a categorical palette merely because it looks attractive.

### Categorical palettes

Use a palette tested against common color-vision deficiency. Okabe–Ito is a strong default for up to eight categories:

| Name | Hex |
|---|---|
| black | `#000000` |
| orange | `#E69F00` |
| sky blue | `#56B4E9` |
| bluish green | `#009E73` |
| yellow | `#F0E442` |
| blue | `#0072B2` |
| vermillion | `#D55E00` |
| reddish purple | `#CC79A7` |

Tableau 10 is another common tested set: `#4E79A7`, `#F28E2B`, `#E15759`, `#76B7B2`, `#59A14F`, `#EDC948`, `#B07AA1`, `#FF9DA7`, `#9C755F`, `#BAB0AC`.

Do not solve more than ~8–10 categories by inventing more hues. Use grouping, small multiples, direct highlighting, shapes, labels, filtering, or aggregation. Avoid red/green-only semantics even in these palettes; pair with shape/text.

### Sequential palettes

Use monotonic luminance for ordered magnitude. Viridis-family palettes are widely tested and print reasonably; example anchor colors include `#440154`, `#3B528B`, `#21918C`, `#5EC962`, and `#FDE725`. For a single-hue operational dashboard, use a controlled light-to-dark scale rather than rainbow interpolation. Do not use rainbow/jet: uneven luminance creates artificial bands and is difficult for color-vision deficiency.

### Diverging palettes

Use only when there is a meaningful midpoint (zero, target, neutral, parity). Anchor examples:

- blue–orange/red: `#2166AC` → `#F7F7F7` → `#B2182B`;
- purple–green: `#762A83` → `#F7F7F7` → `#1B7837`.

Make the endpoint meaning explicit and keep the center neutral. Positive/negative meaning also needs sign, position, icon, or line direction.

## Contrast, mark separation, and theme

- WCAG non-text contrast requires **`>= 3:1`** for meaningful graphical objects (bars, lines, dots, slices, regions) and focus indicators.
- Normal text requires **`>= 4.5:1`**; large text requires **`>= 3:1`** under WCAG 2.2 AA.
- **Text size floor**: keep every chart label, axis tick, legend item, and annotation at **`>= 12px` on screen** and **`>= 9pt` in print**—never shrink labels to 8–10px to cram dense series.
- **Adjacent mark separation (`>= 1px`)**: separate adjacent **stacked bars, pie/donut slices, and heatmap cells** with at least a **`1px` white-space gap or background-colored stroke** so neighboring fills never blur into one shape under CVD, low vision, or grayscale printing.
- Gridlines should be subordinate but still visible; never sacrifice data/background separation for aesthetic faintness.
- Test light, dark, forced-colors/high-contrast (`prefers-contrast: more` / Windows High Contrast), grayscale/print, and projector conditions. Dark mode is not inverted saturation; re-balance luminance.
- Use patterns/hatching in monochrome print or SVG export where supported.

## Redundant encoding

Every categorical color used for meaning needs a redundant channel where practical:

- direct text label;
- line dash/width;
- point shape;
- icon/marker;
- pattern/texture;
- position/facet;
- annotation.

Redundant encoding is not clutter when sparse and systematic. Do not use random shape variety; map shapes consistently across the product.

## Complete Chartability `POUR+CAF` (All 14 Critical Tests)

Treat Chartability's **14 critical tests** across **P**erceivable, **O**perable, **U**nderstandable, **R**obust / **C**ompromising, **A**ssistive, and **F**lexible (`POUR+CAF`) as hard accessibility gates for every data visualization:

| Pillar | # | Critical test | Concrete pass condition |
|---|---:|---|---|
| **Perceivable (4)** | 1 | **Color & contrast** | `>= 3:1` for data geometries & large text, `>= 4.5:1` for normal text, plus redundant non-color channel & `>= 1px` adjacent mark separation |
| | 2 | **Trends & annotations exposed to SR** | Every trend callout, reference threshold, outlier annotation, and summary insight is exposed in the accessibility tree—never painted only onto `<canvas>` or unlabeled SVG overlays |
| | 3 | **Readable text floor** | Every label, tick, annotation, and legend item stays **`>= 12px` on screen** / **`>= 9pt` in print** |
| | 4 | **Zero seizure / red-flash risk** | Zero luminance or saturated-red flashing `> 3 flashes/sec` on streaming alerts, transitions, or pulse animations |
| **Operable (3)** | 5 | **Multi-modal interaction parity** | Every hover/click/brush/filter action has full **keyboard (`Tab` + `Arrow`)**, **touch**, and **screen-reader** parity |
| | 6 | **Explicit interaction & keyboard cues** | Visible or focus-revealed cue tells users how to enter, navigate (`Arrow` / `Enter` / `Esc`), and switch levels or open the data table |
| | 7 | **Focus-scoped, AT-safe shortcuts** | Custom chart shortcuts activate **only when focus is inside the chart** and **never override native AT / screen-reader keys** (e.g., browse-mode single-letter commands) |
| **Understandable (3)** | 8 | **"Purpose & How to Read" guide** | Mandatory concise guide stating what the chart answers and how visual encodings/axes map to values (never assume unfamiliar encodings are self-explanatory) |
| | 9 | **Title, summary & caption** | Explicit descriptive title, analytical takeaway summary, and explanatory caption/source metadata attached to the figure |
| | 10 | **Plain-language reading level (`<= 9`)** | Chart titles, "Purpose & How to Read" text, annotations, and `Alt` / SR summaries stay at **reading grade level `<= 9`** (concrete, jargon-free wording) |
| **Compromising / Assistive / Flexible (`CAF`, 4)** | 11 | **Human-readable data table alternative** | Accessible HTML `<table>` (semantic `<th scope>` + formatted units) synchronized with active filters/zoom, plus CSV/JSON export where appropriate |
| | 12 | **Appropriate visual & cognitive density** | Aggregate, bin, facet, or split into small multiples instead of shipping overplotted spaghetti charts or 40-slice pies |
| | 13 | **2D Structural `Data Navigator`** | Structured 2D traversal moving **laterally across groups/series** (`Left`/`Right`) and **vertically across categories/dimensions/points** (`Up`/`Down` or `Enter`/`Esc` drill-down) with **interaction-count parity across modalities** (never 500 flat Tab stops) |
| | 14 | **Respect user style overrides** | Survives OS `forced-colors`, `prefers-reduced-motion`, browser `200%` text zoom, and user font/color stylesheets without clipping labels or hiding marks |

## Text alternatives & plain-language guidance

Every chart needs a textual route to the information written at **reading grade level `<= 9`**. Choose depth based on complexity:

1. **Title + "Purpose & How to Read" + concise takeaway summary**: question, encoding guide, main pattern, magnitude/rank, uncertainty/freshness;
2. **Accessible data table** with the underlying rows or aggregated equivalent synchronized to active filters;
3. **2D Structural `Data Navigator`** for interactive point/series/category exploration;
4. **Downloadable CSV/JSON** (formula-injection sanitized) where users need independent analysis.

A bare `role="img"` or `aria-label="chart"` is not access. Describe the message (“Revenue rose 18% after March, driven by…”) and expose every visual trend/annotation programmatically. Do not expose thousands of rows directly to a screen reader without pagination, hierarchy, or aggregation.

## Keyboard, focus, and 2D Structural `Data Navigator`

Interactive visualization must define a **2D Structural `Data Navigator`** model rather than dumping flat Tab stops:

- **Single entry stop + explicit cue**: enter the chart region in one `Tab` stop and display/announce clear keyboard cues (`"Use Left/Right across series, Up/Down across dates, Enter to drill in, Escape to step up"`).
- **2D lateral + vertical traversal with interaction-count parity**: let keyboard and screen-reader users move **laterally across groups/series** and **vertically across categories/points** (or jump via `Home`/`End`/`PageUp`/`PageDown`) so reaching any comparison takes comparable steps to pointer inspection.
- **Focus-scoped shortcuts**: scope every keyboard shortcut to the focused chart container; **never hijack native screen-reader browse keys** or global browser shortcuts.
- **Synchronized state & restoration**: keep visible focus rings (`>= 3:1`), synced tooltips/crosshairs, `Escape` dismissal, keyboard-operable legend/filter controls, and deterministic focus restoration after zoom/filter/data refresh.

**Highcharts' `accessibility` module** and **Data Navigator** (by Frank Elavsky) are reference benchmarks for composite 2D structural navigation, auto-generated screen-reader descriptions, synchronized data tables, and high-contrast pattern fills.

## Screen readers and live data

- Do not announce every streaming tick. Summarize meaningful state changes at a controlled cadence and provide a pause control.
- Use polite live regions only for consequential alerts; assertive announcements are for urgent failures.
- Keep chart summaries and annotations synchronized with filtered/visible data.
- Ensure auto-generated SVG `<title>`/ARIA labels do not contradict custom descriptions.

## Sonification boundary

Sonification can help users perceive trend, rhythm, and outliers, but support varies widely and it is never a WCAG substitute for textual/tabular access. **Highcharts' `sonification` module** illustrates the right boundary: opt-in audio playback, explicit play/pause and speed controls, configurable pitch/instrument mapping, and spoken context cues, always paired with primary visual, keyboard, and tabular equivalents. Never autoplay sound.

## Motion, seizure safety, and cognitive load

- Animate only meaningful object constancy, filtering, zoom context, or incoming data.
- **Zero red-flash / seizure risk**: forbid flashing luminance or saturated-red state transitions exceeding `3 flashes/sec`.
- Respect `prefers-reduced-motion`; replace interpolation with instant/static updates.
- Avoid looping pulses except for genuinely time-critical live state; provide pause/stop.
- Keep transition durations short enough not to block scanning; long animation is not a loading state replacement.

## Verification checklist

- [ ] palette tested with color-vision-deficiency simulation or a tested palette/redundant encoding, with **`>= 1px` adjacent mark separation** on stacked bars, pie/donut slices, and heatmap cells (`rendered`);
- [ ] **`>= 3:1` geometry/large** and **`>= 4.5:1` text** contrast plus **`>= 12px` screen / `>= 9pt` print** text floor measured in actual themes (`rendered`);
- [ ] all **14 critical Chartability `POUR+CAF` tests** verified: trends/annotations exposed to SR, zero red-flash risk, **"Purpose & How to Read"** + title/summary/caption at **grade `<= 9`**, synchronized data table, bounded density, **2D Structural `Data Navigator`** with interaction-count parity, explicit keyboard cues, focus-scoped AT-safe shortcuts, and user style-override survival (`rendered`, or explicitly `not-checked` where AT is unavailable);
- [ ] forced-colors/print/grayscale behavior inspected (`rendered`);
- [ ] sonification, if present, is optional and never the only access path (`static`/`rendered`).
