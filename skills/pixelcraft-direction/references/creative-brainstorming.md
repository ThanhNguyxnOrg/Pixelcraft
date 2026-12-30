# Creative brainstorming & divergence protocol

Use this protocol inside `pixelcraft-direction` whenever visual direction or workspace structure is undecided (greenfield products, new flagship surfaces, major redesigns, or brainstorming sessions). Its goal is to force genuine structural and craft divergence before a single line of UI code is written.

## 0. Productive Friction Pause & Open World Derivation (before sketching or coding)

Before generating wireframes or writing UI code on greenfield or redesign work, stop for a deliberate **Productive Friction Pause** so the session anchors in real subject matter instead of modal templates or canned `e.g.` swaps:

1. **Read `.pixelcraft/lessons.md`** (when present) and carry forward any relevant `"Failure -> Positive Rule"` lessons from earlier builds.
2. **Anchor three concrete domain facts:** (a) the physical/operational material users touch daily (real data, forms, specimens, documents, prices, errors), (b) the **local and cultural copy voice** (exact regional phrasing, units, terminology, formality—never exported Silicon Valley marketing speak), and (c) the **core functional tension** the product resolves (e.g., speed vs auditability, exploration vs precision, glanceability vs depth).
3. **Break single-reference fixation:** never anchor ideation on a single reference screenshot or one "favorite" site. If the user provides one inspiration link, extract only its transferable mechanism (`references/reference-analysis.md`) and pair it with at least two contrasting non-UI domain artifacts before sketching.
4. **Name the Rut (Default + Opposite) & derive 7 systems:** list the category's predictable default and its opposite (both out of bounds), then derive 7 concrete graphic traditions, places, physical artifacts, or cultural rituals from the audience's own world spanning **at least 3 material families** (on `Operate`/`Read`, do not hand back the tool users operate as costume).
5. **Fuse & Raise (not borrow clothes):** when comparing a rolled `deal-direction.mjs` or `direction-seed.mjs` challenger against your top grounded idea, weigh both on **audience identification** and **product clarity**. Even when a challenger loses, adopt one *system discipline* it carried (grid courage, palette commitment, or structural honesty) — never paste its decorative motif onto your design.

## 1. Verbalized Tail Sampling & The 3-Tier Ambition Pitch

Single-shot "pick the best design" prompting collapses to the highest-probability generic layout. Instead, run **Verbalized Tail Sampling**: explicitly verbalize **3–4 genuinely divergent candidates** (up to 5 on open flagship surfaces), assigning each a rough conventional-model probability and **deliberately reaching into low-probability tail directions (`p < 0.15`)** before scoring or committing. Never default to the highest-probability candidate without comparing it against tail alternatives.

Span three ambition tiers AND distinct Containment Modes (`references/composition-library.md`)—never three color/font reskins of the same layout. Every candidate must differ across **Containment Mode**, **IA / interaction structure**, **visual posture**, AND **technical craft ambition**:

| Tier & tail target | Intent | Structural & craft posture | Best fit when |
|---|---|---|---|
| **1. Pragmatic High-Craft** *(mid-tail, `p ≈ 0.20–0.35`)* | Zero-friction operational clarity with sharp subject-specific polish | Familiar platform-idiomatic IA; non-boxy separation (whitespace or hairline rules), disciplined typography, and one restrained signature detail; lightweight CSS/native primitives | High-frequency Operate tools, tight timelines, brownfield extensions where predictability outranks spectacle |
| **2. Domain-Object Signature** *(low-probability tail, `p < 0.15`)* | Memorable identity rooted directly in the real artifact or workflow of the domain | Asymmetric split, tonal field shift, or object-led composition derived from domain material; distinctive typographic hierarchy + purposeful spatial motion | Flagship consumer apps, developer tools, Persuade/Read surfaces, category-defining redesigns |
| **3. Bold Experimental** *(deep tail, `p < 0.08`)* | High-conviction, unmistakable interaction model pushing the surface's craft ceiling | Non-template spatial/canvas/timeline/split-instrument architecture; bespoke interactive signature (e.g., authored state-machine motion, interactive explainer cutaway, shader/WebGPU/3D or playful 2.5D pixel stage) while keeping the accessibility floor intact | Launches, creative studios, Experience/Play surfaces, or users explicitly asking to stand far apart from competitors |

When pitching 4 candidates, include **two distinct low-probability tail candidates** using different Containment Modes (e.g., one Typographic Hairline Index and one Full-Bleed Tonal or Asymmetric Object-Led candidate). Every direction must remain **honestly buildable** and **floor-compliant** (accessibility, localization, states, responsiveness). "Experimental" never excuses broken keyboard navigation, illegible contrast, or fake data.

## 2. Ideation Operators (use at least two before sketching)

Do not brainstorm from generic mood words ("minimal", "sleek", "modern"). Apply concrete operators to the real brief and material:

1. **Ordinary Domain-Native Persona Operator:** frame aesthetic, hierarchy, and density judgments through an **ordinary practitioner working in the domain** (e.g., a precision machinist logging micrometer tolerances with oily hands, an independent bookshop archivist shelving out-of-print editions, a municipal bus dispatcher managing storm delays, a night-shift clinic nurse recording patient handoffs) rather than celebrity designer clichés ("what would a famous minimalist designer do?"). Ask what that practitioner trusts, hates, ignores, and checks first.
2. **Domain-Object Transfer:** inspect the physical or mental artifact practitioners already trust in this domain and translate its *information structure and controls*—not kitschy skeuomorphism—into the interface. Avoid defaulting to "ledger / specimen / blueprint" unless the domain genuinely is accounting, archiving, or drafting.
3. **Constraint Inversion:** identify the #1 annoying convention in this category (e.g., hiding prices behind modals, forcing a 5-step wizard before showing output, burying primary actions in top-right menus) and invert it into the core interaction model.
4. **Anti-Reference Extraction:** name **3 specific tropes** that competitors and default AI outputs fall back on for this prompt (e.g., centered eyebrow+H1+2-CTA hero, 3 tinted-icon feature cards, fake `+24.5%` KPI sparkline banner) and write an explicit `"Do X instead of Y"` structural inversion for each.
5. **Real-Material Anchor:** start from the ugliest or most authentic piece of real data in the brief (a dense table row, a real product photo, a real CLI error output, a real headline/price) and build the first screen around making *that* material unmistakable.

## 1b. Business-kind routing & deterministic dealing (break "10 runs look the same")

LLMs converge to the same 1–2 safe layouts when picking freely from prose. Before sketching candidates:

1. **Classify the business kind**—the kind decides which visual materials are even eligible:
   - **`place`** (cafe, bakery, hotel, restaurant, local shop, studio with doors): **real photographs lead**, flat grounds, visit/hours/location visible early—**no dark SaaS shaders, WebGL effects, or technical ledger chrome**.
   - **`product`** (physical goods): large whole-product photography, distinct views per section, interactive swatch/variant switching—never shrunk inside grey rounded cards.
   - **`service`** (clinic, agency, law firm, consultancy): real people/work/rooms + honest scope and direct booking/inquiry anatomy.
   - **`software` / `gaming` / `hardware`**: the live product UI or real artifact leads at true size; dark mode, shaders, and live diagrams are earned here.
   - **`editorial` / `creative`**: typography, reading measure, or curated visual plates carry structure.
2. **Name the visitor's real job** (`visit`, `buy`, `book`, `try`, `subscribe`, `hire`, `read`, `operate`, `listen`) and build the sections real businesses in that category actually use (*menu, lineup, catalog, pricing, live demo*) instead of a default `hero → 3 features → stats → CTA`.
3. **Deal structurally distinct options via `scripts/deal-direction.mjs`:** run `node scripts/deal-direction.mjs deal --kind <kind> --mode <mode> --n 3` (reading `.pixelcraft/history.json` or `$PIXELCRAFT_HISTORY` across projects). It deals distinct `(grammar, world, containment, heading placement, body composition, divider language, button voice, 2 excluded tropes)` so running the same prompt twice produces two genuinely different structures.
4. **Apply the Mirror Test & First-Viewport Thesis:** ask *"Would a neighboring brief in the same category get this exact combination?"*—if yes, swap one structural axis. Ensure the first viewport is a **thesis, not a header** (someone leaving after one screen can describe a concrete mechanism, object, or offer—not merely a "mood"). Author real-feeling domain assets; never substitute generic gradients, glass, or icon tiles where content belongs.

## 3. Structural Proof Before Code

Vague prose collapses back into hero-plus-3-cards or a rigid hairline ledger the moment coding starts. Every pitched direction MUST include three concrete proofs **before** selection:

1. **Declared Containment Mode (`Mode 1–5`)** (`references/composition-library.md`) + dealt 6-axis fingerprint (`grammar`, `heading`, `body`, `divider`, `button voice`).
2. **Compact ASCII layout skeleton** (desktop + narrow/mobile adaptation note) showing exact region geometry, focal anchor, navigation shape, and where the signature element lives.
3. **Real-copy headline / primary action draft** written in concrete local/domain language (no lorem ipsum, no `"Stop X. Start Y."` clichés, no `"Supercharge your workflow"`, no `"Get Started"` + `"Learn More"` defaults).

Example structural proof fragment (a `place` brief—notice zero SaaS chrome and zero hairline ledger):

```text
Kind: place | Grammar: photo-chapters | Containment: Mode 3 (Full-Bleed Tonal & Photo Field)
+------------------------------------------------------------------+
|  CEDAR ROASTERS                 Menu   Visit   Wholesale         |
+------------------------------------------------------------------+
|                                                                  |
|   [ Full-bleed daylight espresso bar photograph — edge to edge ] |
|                                                                  |
|   Small-batch roasts every Tuesday in Portland, OR.              |
|   [ See today's pour-over menu ]                                 |
+------------------------------------------------------------------+
|  VISIT US — 418 NW Couch St, Portland · Open 7 AM–6 PM daily     |
+------------------------------------------------------------------+
Mobile (<640px): 4:5 portrait bar photo + headline below + sticky [Visit & Hours] bar.
```

## 4. Design Approval `<HARD-GATE>`

```text
<HARD-GATE>
On greenfield products, new multi-screen features, or undecided redesigns:
DO NOT write implementation code until the user approves a direction.
</HARD-GATE>
```

Present the top **2–3 contrasting directions** clearly:

1. Show each direction's ambition tier, tail-probability class, **Containment Mode**, domain-native persona lens, anti-references inverted (`"Do X instead of Y"`), ASCII structural skeleton, real-copy lead draft, signature element, and stack/library impact.
2. When `.pixelcraft/plan.md` selects **`Mockup-First`** on a visual-suitable surface (never raster PNGs for TUI/Voice), also generate **flat orthographic UI mockups** (or export Tier-2 prompt contracts when no image tool is connected) using [mockup-first-generation.md](mockup-first-generation.md) so the user compares visual candidates directly before `pixelcraft-handoff` (`image-to-code.md`).
3. Mark one pick clearly as **(Recommended)** with evidence-backed trade-offs (never "because it looks cleaner").
4. Ask the user to approve one direction/mockup, request a deliberate hybrid (written explicitly into `.pixelcraft/direction.md`), refine via 1-change-at-a-time edits, or switch tracks.

**Only bypass this `<HARD-GATE>` when:**
- the user explicitly instructs you to decide and build directly without pausing, OR
- the task is in **Direct Execution** (narrow fix, copy tweak, behavior-preserving refactor, or already-approved design).

## 5. Quality gates for direction pitches

Before presenting options at the Design Approval `<HARD-GATE>`, pass each pitched direction through three sharp craft checks:

- **The Swap Test (Template Check):** if you swapped the product name and logo for a competitor's, would the headline, layout skeleton, color posture, and signature element still work unchanged? If yes, reject and push harder on subject specificity.
- **Vibe → Measurable Constraint:** never describe a pitch with hollow adjectives (`sleek`, `modern`, `premium`, `minimal`, `clean`). Translate every tone word into concrete constraints (e.g., *editorial calm* = `58–64ch` measure, `>= 1.5` type scale ratio, 1 accent, 0 nested cards; *poster tension* = `-0.04em` display tracking, full-bleed color planes, asymmetric edge).
- **Directional Critique Moves:** when revising a pitch or draft, name the exact move instead of saying "polish it":
  - `bolder` — raise scale contrast, color-plane area, or focal commitment;
  - `quieter` — strip competing effects, glows, or secondary accents;
  - `distill` — delete redundant containers, borders, or wrapper chrome;
  - `sharpen` — tighten alignment, optical balance, and domain-specific copy.

## 6. Feedback Loop to `pixelcraft-plan`

Creative brainstorming is allowed to challenge an overly timid initial stack. If the approved direction genuinely needs a richer renderer, runtime, or purpose-built library (for example: Rive state-machine motion, Three.js/WebGPU interactive specimen, Typst/WeasyPrint publication PDF, Tauri v2 / SwiftUI / PySide6 native shell, or a dedicated charting/editor engine):

1. Reopen `.pixelcraft/plan.md` **before** entering Phase 4 (Build).
2. Update the stack decision and **Sub-Stack Capability → Purpose-Built Library Gate** with version/license/a11y/fallback verification.
3. Preserve the prior plan entry and record why the approved creative direction triggered the upgrade.
