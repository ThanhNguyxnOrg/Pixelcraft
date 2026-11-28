# Cross-Stack 7-Stage Image-to-Code Engine

Use this reference inside `pixelcraft-handoff` whenever a primary visual specification includes a **raster image**—an approved AI UI mockup (from the Mockup-First track), product screenshot, static PNG/JPEG/WebP export, hybrid multimodal export (`Figma`/`Stitch` PNG + metadata/`DESIGN.md`), or hand wireframe—across **any of Pixelcraft's 14 surfaces and 21 languages**.

Single-pass "paste image → emit code" fails across stacks for four predictable reasons: (1) models flatten nested flow layouts into fragile absolute pixel coordinates, (2) prompt-only transfer breaks compilation and layout rules on strict frameworks, (3) visual similarity masks missing cross-route state, copy/icon hallucinations, and broken accessibility, and (4) unstructured multi-issue visual self-repair triggers non-local layout regressions. Follow this **7-stage cross-stack pipeline** instead.

---

## Stage 0 — Provenance Triage, Artifact Stripping & Brownfield Recovery

Before authoring any layout tree or code, classify every visual input and inspect the repository's existing implementation:

| Visual input source | Default authority | Mandatory preprocessing & guardrails |
|---|---|---|
| **Approved AI UI mockup (Mockup-First)** | Specification for Containment Mode, layout hierarchy, palette posture, type scale, and visual rhythm | Strip raster artifacts: garbled micro-text, mismatched AI-drawn icon strokes, melted `1px` hairlines, hallucinated KPIs/charts, decorative haze, and fake OS/device chrome. |
| **Hybrid multimodal export (Figma MCP / Penpot / Stitch `PNG + DESIGN.md`)** | High-fidelity visual + semantic metadata specification | **Hybrid Anti-Rigidity Guard:** extract semantic tokens, exact copy, vector assets, and Auto Layout / flow intent from metadata—**never** transcribe raw `x/y/width/height` bounding boxes into absolute-positioned flow layout. |
| **Existing app screenshot (rebuild / port)** | Behavioral & visual evidence of current state | Preserve real workflows and data contracts; fix legacy contrast, focus, scaling, and narrow-viewport bugs instead of cloning them. |
| **Hand sketch / low-fi wireframe** | Information architecture and region grouping only | Treat visual styling as undecided; apply `.pixelcraft/direction.md` and semantic tokens (`pixelcraft-tokens`) rather than monochrome boxes. |

### Brownfield Implemented Design-System Recovery
In any existing repository, inspect actual source tokens, theme files, component libraries, and rendered screens **before** defining new UI blocks. Build a concise **Repo Recovery Table** of:
1. Existing **UI component families and variants** (`Button`, `DataTable`, `Sheet`, `NavRail`, etc.);
2. Existing **shared style scales** (semantic colors, spacing steps, type roles, radii).

Tag every visual block discovered in Stage 1–2 with a lifecycle status: **`Reused`** (bind directly to an existing component), **`Variant`** (extend an existing component cleanly without breaking callers), or **`New`** (justify why no existing family fits).

Record provenance, represented viewport/aspect/density/mode, stripped artifacts, and missing dimensions in `.pixelcraft/plan.md`.

---

## Stage 1 — Persistent Stack-Agnostic Shared Visual State (`S = (H, A, L)`)

Do not keep visual structure only in transient prose or HTML-flavored snippets. Externalize the target visual understanding into a **persistent, implementation-independent JSON file** at **`.pixelcraft/visual-state.json`** (or inline in the plan if unwritable), and keep `Target` **immutable** across all build and repair rounds so intent never drifts.

**Stack-agnostic rule:** Use pure visual-structural primitives (`flow-row`, `flow-col`, `grid`, `split-horizontal`, `split-vertical`, `overlay`, `scroll-area`, `landmark`, `control`, `media`, `data-region`)—never HTML tags, DOM selectors, or CSS properties—so the exact same visual state compiles idiomatically to Web, SwiftUI, Jetpack Compose, Flutter, Avalonia/WinUI/Qt/Slint Desktop, Godot/Unity Game UI, Typst/LaTeX Documents, or MJML Email.

```json
{
  "schemaVersion": "1.0",
  "source": {
    "artifactPath": ".pixelcraft/mockups/option-b-field-ledger.png",
    "sourceType": "approved-ai-mockup",
    "surface": "desktop | web | mobile | game-ui | data-apps | document | email | spatial | extensions | chat-ui | constrained | media",
    "targetStack": "swiftui | compose | flutter | tauri-svelte | qt-qml | avalonia | slint | godot | unity-uitoolkit | react-next | typst | mjml",
    "referenceViewport": { "width": 1440, "height": 900, "aspect": "16:10", "density": "2x" },
    "containmentMode": "Mode 2 — Typographic Hairlines & Index Rules",
    "strippedArtifacts": ["fake-window-shadow", "garbled-footer-timestamp"]
  },
  "H_hierarchy": {
    "id": "root",
    "role": "app-shell",
    "layout": { "kind": "split-horizontal", "tracks": ["fixed:240", "fill:1fr"], "gap": 0 },
    "children": [
      {
        "id": "left-rail",
        "role": "navigation-rail",
        "layout": { "kind": "flow-col", "gap": "space.3", "padding": "space.4" },
        "lifecycle": "Reused",
        "children": [
          { "id": "brand-header", "role": "brand-mark", "text": "CoreLedger" },
          { "id": "nav-list", "role": "nav-group", "motifGroup": "NavRow", "count": 5 }
        ]
      },
      {
        "id": "main-stage",
        "role": "primary-workspace",
        "layout": { "kind": "flow-col", "gap": "space.5", "scroll": "vertical" },
        "children": [
          { "id": "top-bar", "role": "header-bar", "layout": { "kind": "flow-row", "justify": "space-between", "align": "center" } },
          { "id": "specimen-ledger", "role": "data-table", "motifGroup": "LedgerRow", "count": 8 }
        ]
      }
    ]
  },
  "A_attributes": {
    "top-bar": { "surfaceToken": "surface.canvas", "borderBottom": "border.hairline" },
    "specimen-ledger": { "numeralStyle": "tabular", "typeRole": "body-compact" }
  },
  "L_relations": [
    { "type": "left-of", "a": "left-rail", "b": "main-stage", "divider": "border.hairline" },
    { "type": "above-fold-visible", "nodes": ["top-bar", "specimen-ledger"] },
    { "type": "aligned-baseline", "nodes": ["page-title", "primary-cta"] }
  ],
  "M_motifs": [
    { "groupId": "NavRow", "instances": 5, "props": ["icon", "label", "badgeCount?", "active"] },
    { "groupId": "LedgerRow", "instances": 8, "props": ["sampleId", "depthMeters", "phValue", "status"] }
  ],
  "I_interactions": {
    "routes": ["ledger-index", "sample-detail-sheet", "new-sample-modal"],
    "edges": [
      { "triggerNode": "primary-cta", "action": "open-overlay", "target": "new-sample-modal" },
      { "triggerNode": "LedgerRow", "action": "select-item", "target": "sample-detail-sheet", "persistedState": ["selectedSampleId", "activeFilters"] }
    ]
  },
  "sourceBindings": {}
}
```

- **`sourceBindings`:** During Stage 5 synthesis, map each major `H_hierarchy` node ID to its exact source path and symbol (`"specimen-ledger": "src/views/LedgerTable.swift#LedgerTableView"`). `pixelcraft verify` (`verify-loop.mjs`) validates that declared bindings resolve to real files on disk, and Stage 6 uses them for localized patching.

---

## Stage 2 — Motif Deduplication & Cross-Stack Semantic Token Extraction

1. **Intra- & Cross-Screen Motif Merge (`M_motifs`):**
   - Across all screens in scope, merge visually and structurally recurring blocks (nav rows, list rows, KPI cells, filter chips, toolbar groups, dialog headers) into parameterized reusable components driven by typed data. Never copy-paste 4–8 near-identical static blocks.
   - Check each motif against the Stage 0 Repo Recovery Table first (`Reused` / `Variant` before `New`).
2. **Semantic Token Quantization (`pixelcraft-tokens`):**
   - Extract semantic roles (`surface.canvas`, `surface.raised`, `surface.sunken`, `border.subtle`, `border.strong`, `ink.primary`, `ink.secondary`, `ink.muted`, `accent.primary`, `accent.on-primary`, `status.*`).
   - Snap noisy raster spacing (`15`, `17`, `23`) onto a clean base rhythm (`4`/`8` scale) and consistent radius steps while preserving optical hierarchy (tighter internal padding than external gaps).
   - Store tokens in DTCG 2025.10 `.pixelcraft/tokens.json` and export to the target stack's native format (`export-tokens.mjs` supports 19 targets: CSS, Tailwind, Swift, Kotlin, Dart, XAML, Qt/QML, Slint, GTK4, Godot, Unity USS, Typst, Go Lipgloss, Rust, etc.).
3. **Mandatory Contrast Floor Override:**
   - Run `check-contrast.mjs` on every extracted text/control/surface token pair (`>= 4.5:1` body text, `>= 3:1` large text and UI boundaries).
   - **If a mockup contains washed-out muted ink or low-contrast ghost buttons, adjust the semantic ink/border token until it passes WCAG/APCA** and log the intentional floor override. Never copy accessibility failures verbatim.

---

## Stage 3 — Asset, Icon, Chart & Copy De-Hallucination

| Observed in raster image | Forbidden literal translation | Required cross-stack production translation |
|---|---|---|
| **Garbled/misspelled AI copy or `Lorem ipsum`** | Copying `"Dashb0ard"`, `"Lorem ipsum"`, or fabricated `+24.5%` KPIs/testimonials | Replace with verified brief/repo copy (or visible `[Copy needed: ...]` / empty state); preserve `Unicode NFC` diacritics across all locales. |
| **Inconsistent AI-drawn icons** | Tracing blurry raster icons as uneven paths or dropping emojis (`🚀`, `✨`) | Map every icon to **one** stack-native vector icon family with uniform optical weight: SF Symbols (Apple), Material Symbols (Android/Flutter), Lucide/Phosphor (Web/Desktop/RN), Fluent Icons (WinUI/Avalonia), crisp vector atlases (Game UI). |
| **Rasterized charts, sparklines & maps** | Embedding a cropped fake chart PNG or hand-coding static fake SVG curves | Implement with a real typed visualization library (`pixelcraft-dataviz`) backed by structured data or explicit empty state. |
| **Photography, illustrations & hero media** | Drawing fake illustrations out of box primitives OR cropping blurry UI-contaminated fragments from the mockup | Restore via priority order: (1) licensed real project asset, (2) dedicated clean asset generation (`pixelcraft-media` at native ratio with zero baked UI chrome), (3) explicit labeled media placeholder with fixed aspect ratio and alt text. |
| **Baked text shadows or fake OS/device bezels** | Exporting headings as PNGs or rendering fake macOS traffic-light dots / iPhone frames inside app UI | Render live selectable, scalable, accessible native typography; strip all presentation chrome so the real OS/browser supplies window framing. |

---

## Stage 4 — Interaction Inference, Cross-Route State Graph & Non-Visual Engineering

A single static image shows one viewport, one data snapshot, and zero runtime behavior. Complete all four non-visual contracts before synthesizing code (logging non-obvious choices as `assumption` in `.pixelcraft/plan.md`):

1. **Interaction & Cross-Route State Graph (`I_interactions`):**
   - Map every visible interactive control (tabs, nav links, search/filter inputs, sortable headers, row selections, drawers, dialogs, destructive actions) to its trigger, state mutation, and target route/overlay.
   - Explicitly declare **persisted cross-route state keys** (`selectedId`, `activeFilters`, `sortOrder`, `cartItems`, `draftForm`, `authSession`) in a real shared store/navigation parameter model so state survives screen transitions instead of resetting to static defaults.
   - **Static Navigation Consistency Check:** verify every declared edge in `I_interactions` maps to an implemented route/screen/dialog/sheet with a real back/dismiss path—zero dead buttons or no-op callbacks.
2. **Cross-Surface Adaptation Contract (native to the active surface, never web-only):**
   - **Web:** Desktop ↔ Mobile (`390×844` / `320px` reflow) sidebar-to-drawer/tabs, table reflow, zero horizontal overflow, `>= 16px` mobile inputs, `bfcache`-safe lifecycle.
   - **Mobile (SwiftUI / UIKit / Compose / Flutter / RN):** Dynamic Island / gesture-bar safe-area insets, `Compact` ↔ `Regular` adaptive splits (`NavigationSplitView` / `WindowSizeClass` / `LayoutBuilder`), Dynamic Type / `fontScale` scaling up to `200%`, `>= 44pt` / `48dp` touch targets, back gesture & keyboard avoidance.
   - **Desktop (Tauri / Qt / Avalonia / WinUI / SwiftUI / Slint / GTK):** Min/max window bounds, resizable split panes, OS menu bar & native keyboard shortcuts (`Cmd/Ctrl+K`, `Esc`), `100–200%` HiDPI scaling, platform accessibility tree (UIA / NSAccessibility / AccessKit / AT-SPI).
   - **Game UI (Godot / Unity / Unreal / Bevy):** `1080p` / `4K` / `21:9` / Steam Deck `1280×800` scaling, `5–10%` title-safe margins, full gamepad focus-neighbor graph + mouse/keyboard switching, HUD/subtitle scaling.
   - **Data Apps / Documents / Email / Extensions / Spatial / Constrained:** Apply the active platform skill's native layout, viewport/page, and input adaptation contract.
3. **Complete State Matrix & Localization/IME Safety:**
   - Implement interactive states (`hover`/`pressed`, visible focus / gamepad focus, `active`, `selected`, `disabled`), async/edge states (`loading` with `> 300ms` delay, `empty`, `error` preserving dirty input, `offline`, `long/unbroken strings`, `+50–100%` short-label expansion, `RTL` mirroring, `IME` composition `Enter`-safety, `prefers-reduced-motion`, and dark/high-contrast parity).
4. **Native Accessibility Semantics:**
   - Every interactive region compiles to the stack's native semantic control (HTML `<button>`/`<a href>`/`<dialog>`, SwiftUI `Button`/`NavigationLink` + `.accessibilityLabel`, Compose `Modifier.semantics`, Flutter `Semantics`, Qt `QAccessible`, XAML `AutomationProperties`, Godot focus neighbors)—never unlabelled clickable generic boxes.

---

## Stage 5 — Framework-Conditioned Synthesis (`Contract K` + `FILE` Mode + `FastGate`)

Never rely on prompt-only translation across strict frameworks. Derive the target stack's **Framework Contract `K = (K_policy, K_perm, K_bind)`** from the repository and active platform skill before emitting code:

- **`K_policy` (Layout & Structure Policy):** idiomatic flow/grid containers permitted in this stack (hard-banning absolute pixel-coordinate flow soup such as bulk `position: absolute` / `.offset(x:, y:)` / `Positioned(left:, top:)`).
- **`K_perm` (Permitted Imports & Dependencies):** only packages and APIs verified in the repo lockfile/manifest (zero hallucinated imports, zero rejected lazy defaults).
- **`K_bind` (Token, State & Source Bindings):** native semantic-token syntax, reactive state/store bindings, tabular numeral settings, localization keys, and `sourceBindings` updates in `.pixelcraft/visual-state.json`.

### Stack-Agnostic `Shared Visual State` → Native Primitive Translation Table

| `Shared VS` primitive | Web (CSS / Frameworks) | SwiftUI (iOS / macOS) | Jetpack Compose / KMP | Flutter (Dart) | Desktop (Avalonia/WinUI · Qt QML · Slint) | Game UI (Godot · Unity UIToolkit) | Document · Email (Typst · MJML) |
|---|---|---|---|---|---|---|---|
| `flow-row` / `flow-col` | `display: flex` + `gap` | `HStack` / `VStack(spacing:)` | `Row` / `Column(Arrangement.spacedBy)` | `Row` / `Column` + `spacing`/`SizedBox` | `StackPanel` · `RowLayout`/`ColumnLayout` · `HorizontalBox`/`VerticalBox` | `HBoxContainer`/`VBoxContainer` · USS `flex` | `#stack` · `<mj-section><mj-column>` |
| `grid` / `split` | `display: grid` (`fr`, `minmax`) | `Grid` / `LazyVGrid` / `NavigationSplitView` | `LazyVerticalGrid` / `ListDetailPaneScaffold` | `GridView` / `LayoutBuilder` | `Grid` (`*`/`Auto`) · `GridLayout` · `GridBox` | `GridContainer` · USS flex-wrap | `#grid(columns: ...)` · multi-column `<mj-section>` |
| `tabular` numerals | `font-variant-numeric: tabular-nums` | `.monospacedDigit()` | `fontFeatureSettings = "tnum"` | `FontFeature.tabularFigures()` | `Typography.NumeralAlignment` · OpenType `tnum` | Monospace/tabular font feature | `#set text(number-width: "tabular")` · CSS fallback |
| `semantic tokens` | CSS Custom Properties (`--surface-*`) | `Color` / `ShapeStyle` / `@Environment` | `CompositionLocal` / `MaterialTheme` | `ThemeExtension<T>` | `ResourceDictionary` · QML Singleton · `global Palette` | Godot `Theme` · Unity USS `--var` | `#let tokens = (...)` · `<mj-attributes>` |
| `FastGate` static check | `tsc`/`svelte-check`/`vue-tsc`/lint | `swift build` / `xcodebuild` | `gradlew compileDebugKotlin` / `ktlint` | `dart analyze` / `flutter analyze` | `dotnet build` · `qmllint` · `cargo check` | Godot parse · `dotnet build` · `cargo check` | `typst compile` · `mjml --validate` + `check-email.mjs` |

### `FILE` Mode Synthesis Sequence
1. **Structure-First Shell:** emit outer landmarks, adaptive layout containers, and `I_interactions` routes/navigation graph first (matching `H_hierarchy` and `L_relations`).
2. **Reusable Motif Components:** implement each `M_motifs` component once (or wire `Reused` brownfield families) with typed props and full interactive states.
3. **Token, Copy & Data Backfill:** connect semantic tokens, verified real copy, typed fixtures/empty/loading/error states, and real media/chart libraries; populate `sourceBindings` in `.pixelcraft/visual-state.json`.
4. **Run `FastGate` Before Rendering:** execute the stack's fast compile/type/import check, static route-graph consistency check, and `slop-scan.mjs --fail-on p2`. Fix compile or contract defects before launching rendered captures.

---

## Stage 6 — Regression-Safe Visual Refinement (`PATCH` Mode + `pixelcraft verify`)

Visual edits frequently cause **visual repair coupling** (fixing spacing in one component silently breaks alignment or overflow in another). Never dump a list of 10 visual nitpicks into one broad rewrite. Run a disciplined closed loop via `pixelcraft-visual-qa`:

1. **Render & Recover `Current` Visual State (`rendered` evidence):**
   - Capture the running UI at the **exact viewport size, density, and mode** of `Target` (Web: `shoot.mjs` + `style-inventory.mjs`; Mobile: Simulator/Emulator + view hierarchy; Desktop: native window capture; Document: rendered PDF PNGs; Email: client/HTML preview; Game: frame capture).
   - Inspect both **full frame and high-resolution region crops** for every suspect area.
   - Compare `Current` against immutable `Target` in `.pixelcraft/visual-state.json` using region tolerances from `references/fidelity-tolerance.md` (preserving all intentional accessibility/floor overrides!).
2. **Single-Rubric Focus Loop (Max 3 Rendered Rounds):**
   - Classify mismatches strictly into **5 typed visual aspects** in priority order:
     1. `completeness` (missing control, broken route/interaction, missing state, clipped essential content — **always fix first**),
     2. `layout_geometry` (macro split ratios, wrapping, overflow, safe-area collision, above-the-fold balance),
     3. `spacing_density` (section pacing, internal vs external spacing hierarchy, rhythm),
     4. `typography_text` (scale hierarchy, weight contrast, measure, tabular numerals, truncation),
     5. `styling_visual` (surface tones, hairlines, elevation, icon optical alignment).
   - **Select ONE high-leverage relational rubric per round** phrased in perceptual/structural terms (e.g., *"Align `page-title` and `primary-cta` on one horizontal baseline inside `top-bar` while keeping `left-rail` fixed at `240`"*—never fragile magic-number offsets like *"add `margin-top: -7px`"*).
   - **Localized `PATCH` Edit:** locate the exact file/symbol via `sourceBindings` and modify **only** the implicated branch while preserving all passing sibling regions and routes.
   - **Append-Only Avoid List & Pairwise Monotonic Accept:** re-render and compare `Current(t)` against `Current(t-1)` relative to `Target`. Retain the patch **only** if `Current(t)` is strictly closer to `Target` with **zero** collateral regressions and **zero** new `pixelcraft verify` violations; otherwise **revert immediately** and record the failed approach in the round avoid list so it is not retried.
   - **Scrap-and-Restart Escape Hatch:** if structural layout fixation or box-soup persists after `>= 2` rendered rounds, rebuild the broken region cleanly from `.pixelcraft/visual-state.json` instead of layering fragile margin/offset tweaks.
3. **Final `pixelcraft verify` Gate & Failure Memory:**
   - Run full **`pixelcraft verify --target <target> --visual-state .pixelcraft/visual-state.json`** (validating `Shared Visual State` bindings, `.pixelcraft/direction.md` & token conformance, `slop-scan.mjs --fail-on p2`, platform `check-*` CLIs, compiler/tests, and `check-acceptance.mjs .pixelcraft/acceptance.json`).
   - Append any resolved recurring defect to **`.pixelcraft/lessons.md`** using a compact two-layer entry (`"Failure (root cause) -> Positive Rule (structural fix + avoid)"`).

---

## Do / Don't Quick Reference

| Don't (Monolithic Pixel Copying) | Do (Cross-Stack 7-Stage Image-to-Code) |
|---|---|
| Emit one pass of absolute-positioned pixel coordinates (`position: absolute` / `.offset` / `Positioned`) from a screenshot or Figma metadata. | Persist stack-agnostic `Shared Visual State S=(H,A,L)` (`.pixelcraft/visual-state.json`) and compile via the target stack's native flow/grid primitives (`Contract K`). |
| Copy garbled AI copy, `Lorem ipsum`, fake `+24.5%` KPIs, fake macOS traffic-light dots, or failing `2.4:1` contrast verbatim. | De-hallucinate copy/icons/charts/media, strip fake bezels, and override failing contrast at the semantic token layer (`check-contrast.mjs`). |
| Copy-paste 6 identical cards/rows or ignore existing repository components. | Inventory brownfield families (`Reused / Variant / New`) and merge recurring intra-/cross-screen motifs (`M_motifs`) into typed reusable components. |
| Build one static visual screen with dead controls and lost state across routes. | Specify `I_interactions` (routes + persisted cross-route state) and verify every navigation edge statically + adapt across target platform geometry/states/a11y/i18n. |
| Dump 10 visual critiques into one broad rewrite or claim fidelity from reading source (`static`). | Render and compare `Current` vs immutable `Target`, fix **1 typed relational rubric per round** in `PATCH` mode with monotonic rollback, and pass `pixelcraft verify`. |

## Verification checklist

- [ ] Stage 0: Input provenance, source type, stripped artifacts, hybrid anti-rigidity guard, and brownfield Repo Recovery Table (`Reused / Variant / New`) recorded in `.pixelcraft/plan.md`.
- [ ] Stage 1–2: Stack-agnostic `.pixelcraft/visual-state.json` (`H`, `A`, `L`, `M_motifs`, `I_interactions`, `sourceBindings`) written; recurring motifs deduplicated; semantic tokens quantized/exported (`pixelcraft-tokens`) and contrast-verified via `check-contrast.mjs`.
- [ ] Stage 3–4: Zero garbled text, `Lorem ipsum`, fake OS/device bezels, mixed raster icons, or rasterized charts; `I_interactions` routes & cross-route state wired; platform-native adaptation, full state matrix, i18n/`IME`/`NFC`, and accessibility semantics implemented.
- [ ] Stage 5: Framework Contract `K` applied in `FILE` mode with native flow/grid primitives (zero absolute-layout soup) and passing `FastGate` static/compile checks.
- [ ] Stage 6: Rendered comparison completed via `pixelcraft-visual-qa` (max 3 single-rubric `PATCH` rounds with monotonic accept), **`pixelcraft verify --visual-state .pixelcraft/visual-state.json`** clean (`exit 0` or honest `exit 2`), and reusable lessons recorded in `.pixelcraft/lessons.md`.
