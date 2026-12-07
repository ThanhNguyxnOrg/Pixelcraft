# Direction card contract (`.pixelcraft/direction.md`)

Write the committed direction to **`.pixelcraft/direction.md`** when the workspace is writable (otherwise include every required section inline in the working plan/report). This artifact is the enforceable contract between divergence and implementation: `pixelcraft verify` (`verify-loop.mjs`) checks built code against `.pixelcraft/direction.md` and `.pixelcraft/tokens.json` during Phase 5 to catch design theater (proposing bespoke craft on paper and quietly shipping generic defaults).

```markdown
# Direction: <name>

**Concept:** <one sentence tying subject/material to visual behavior>
**Mode/surface:** <mode, platform, input modality, density>
**Domain-native persona lens:** <ordinary practitioner in the domain, e.g., "precision machinist logging tolerances", not a celebrity designer cliché>
**Ambition tier & tail-probability class:** <Pragmatic High-Craft / Editorial Domain-Object / Bold Experimental; mid-tail / low-probability tail (p < 0.15) / deep tail>

## Containment strategy (mandatory — pick ONE primary Mode 1–5)
- Primary mode: <Mode 1 Open Canvas & Whitespace Proximity | Mode 2 Typographic Hairlines & Index Rules | Mode 3 Full-Bleed Tonal & Material Field Shifts | Mode 4 Asymmetric Split / Sticky Specimen / Object-Led | Mode 5 Selective Bounded Containers>
- What stays unboxed: <explicitly list prose, section headers, KPIs, navigation, and static blocks that carry zero card/box wrappers>
- Bounded container permission (Mode 5 only): <exact clickable/draggable/comparable item class allowed; zero card-in-card nesting>

## Structural skeleton (ASCII)
```text
<compact region wireframe showing focal anchor, navigation shape, signature element placement, and narrow/mobile adaptation note — required so implementation cannot collapse to default hero+3-cards>
```

## Rhythm & pacing map (no two adjacent regions share a container archetype)
| Order | Section / screen region | Container archetype | Density | Separation mechanism |
|---:|---|---|---|---|
| 1 | <opening / primary view> | <e.g., asymmetric split specimen> | <low/med/high> | <e.g., full-bleed field + whitespace> |
| 2 | <next region> | <must differ from row 1, e.g., hairline-ruled spec index> | <low/med/high> | <e.g., 1px horizontal rules> |
| 3 | <next region> | <must differ from row 2, e.g., tonal band or selective interactive strip> | <low/med/high> | <e.g., surface tone shift> |

## Real-copy lead draft
- Primary headline / screen title: <concrete local/domain-language draft — zero AI clichés, zero "Stop X. Start Y." formulas, zero lorem ipsum>
- Supporting lead / summary: <1 concrete factual line grounded in brief material>
- Primary action(s): <exact consequence-naming verb labels, e.g. "Log core sample", "Compare 2025 filings">

## Composition
- Grid/structure: <columns, asymmetry, alignment, measure, spatial logic>
- Density: <compact/comfortable/sparse; where it changes>
- Hierarchy: <primary scan path and first commitment>

## Typography
- Voice: <editorial/instrumental/human/etc.>
- Roles & families: <display/body/UI/data/caption behavior; <= 2 families + 1 mono>
- Script/localization: <coverage, fallback, tabular numerals, line breaking risks>

## Color and material
- Commitment strategy: <Restrained | Committed (30–60% saturated field) | Full Palette (3–4 roles) | Drenched (chromatic ground)>
- Posture: <light/dark/chromatic/neutral; one-sentence physical lighting scene justifying polarity>
- Semantic roles: <surface/ink/accent/state/data roles mapped to `.pixelcraft/tokens.json`>
- Material/texture/depth: <paper/metal/flat/terminal/etc.; single-mechanism framing rule (crisp border OR directional elevation, never ghost-card double-framing)>

## Motion
- Purpose: <orientation, feedback, causality, measurement, play>
- Posture: <frequency-calibrated durations, critically-damped easing, choreography>
- Reduced path: <instant/static/opacity-only alternative>

## Experiential pacing (Persuade / Experience modes only)
- Energy vs. feeling curve: <one line per act/chapter: intended emotion + exact on-screen cause; separate loudness/density from emotional intensity; **no two adjacent acts share the same emotion** (adjacent duplicates signal filler)>
- Single engineered peak ("tell-someone" sentence): <"It's the site where ___" — describe the visitor's experience, never a library or effect name, plus which single act holds it; give that peak the asset budget, a quieter preceding act, and the largest scroll/time span — a page with three competing peaks has none>
- Resolved ending: <how the closing beat arrives and holds — never trailing off or fading into a generic footer>
- Authored silence (optional): <exact act/window of intentional calm or hold (tagged `data-authored-silence` on web) so motion QA distinguishes deliberate stillness from dead scroll>

## Imagery and icons
- Subject-kind discipline: <Tech (live UI / <=1 WebGL/shader) | Place (real photography leads, flat grounds, zero shaders) | Physical Product/Service (whole-product & in-use photos, zero gratuitous shaders)>
- Source/provenance: <real assets, authored plates (zero fake SVG illustrations), diagrammatic, none>
- Rules: <crop, treatment, color, aspect, density>
- Icon system: <metaphor family, stroke/fill, optical size — zero sparkle AI clichés>

## Signature element
<one memorable subject-derived element; where it appears; how it is verified in code/captures; when it must quiet down>

## Logo-swap proof (3 concrete brand-unique invariants)
If the logo and brand name were swapped to a direct competitor, these three observable structural/material invariants would visibly break or contradict the domain:
1. <Invariant 1 — e.g., interactive cross-cut depth rail tied to soil-core stratigraphy units>
2. <Invariant 2 — e.g., hairline-indexed tolerance ledger mirroring ISO 2768 machining sheets>
3. <Invariant 3 — e.g., local-vernacular microcopy, domain units, and tonal pigment derived from actual product specimens>

## Positive-paired project taboos ("Do X instead of Y")
Write every ban as a positive replacement so refusing one cliché never rebounds into neo-slop:
- Do `<domain-derived palette & voice>` instead of `<cream + high-contrast serif + terracotta neo-slop or default indigo-purple AI gradients>`.
- Do `<concrete capability verb + unified system icon>` instead of `<✨ sparkle icons on buttons or headings>`.
- Do `<heading scale, weight, and spacing rhythm>` instead of `<uppercase eyebrow pills above >40% of sections>`.
- Do `<direct factual claims with periods and lists>` instead of `<"Stop X. Start Y." / "Not X. Y." antithesis copy or heavy em-dash chains>`.
- Do `<committed Containment Mode separation>` instead of `<card-in-card nesting, boxed static prose/KPIs, or 1px border + wide soft shadow ghost cards>`.

## Floor risks and validation plan
- Accessibility: <risk + check>
- Localization: <expansion/script/RTL risk + fixture>
- States/performance: <risk + check>
- Platform transfer: <what changes per target stack>

## Decision log
- Chosen because: <evidence>
- Lost directions: <name — criterion-backed reason>
```

Keep `.pixelcraft/direction.md` concrete and verifiable. “Elegant,” “premium,” and “modern” are not specifications, and any claim written here must match the built tokens and code checked by `pixelcraft verify`.
