# Mockup-First Visual Concepting & Generation

Use this reference inside `pixelcraft-direction` when `.pixelcraft/plan.md` selects the **Mockup-First** workflow track: generating clean orthographic UI mockup images for the user to inspect, compare, and approve **before** translating the approved visual into native production code via `pixelcraft-handoff` (`image-to-code.md`).

Never skip Wave 4 anti-slop discipline before prompting an image model. Without structural containment and domain grounding first, image generators default straight to Dribbble purple-gradient cards and melted pseudo-text.

---

## 1. Workflow Track Selection & 14-Surface Suitability Matrix

Confirm the workflow track in `pixelcraft-plan` (and re-check here before diverging). Mockup-First accelerates visual alignment on pixel-composed surfaces, while character-cell, schema-locked, or voice surfaces belong on **Code-First**:

| Surface (`pixelcraft-*`) | Default track | When Mockup-First fits | Mandatory orthographic framing & medium guard |
|---|---|---|---|
| **Web (`pixelcraft-web`)** | **Mockup-First** for `Persuade`/`Experience`/flagship greenfield; **Code-First** for brownfield/dense `Operate` | Flagship landing pages, editorial sites, consumer apps, high-stakes redesigns | `16:9` (`1440×900`) desktop and/or `9:16` (`390×844`) mobile flat full-bleed viewport; zero browser chrome, zero fake OS window dots, zero 3D tilt |
| **Mobile (`pixelcraft-mobile`)** | **Mockup-First** for greenfield consumer apps; **Code-First** for brownfield screens | Native iOS/Android/Flutter/RN flows, onboarding, consumer workspaces | `9:16` (`390×844` iOS / `360×800` Android) flat edge-to-edge screen; reserve top status/Dynamic Island and bottom gesture/tab safe zones; zero phone bezels or hands |
| **Desktop (`pixelcraft-desktop`)** | **Hybrid / Mockup-First** for flagship creative/pro apps; **Code-First** for standard dialogs | Creative tools, DAWs, pro workspaces (Tauri, SwiftUI, Qt/QML, Avalonia, WinUI, Slint) | `16:10` / `16:9` flat window interior respecting OS toolbar/sidebar/inspector geometry; zero wallpaper backdrop or fake drop-shadow canvas |
| **Game UI (`pixelcraft-game-ui`)** | **Mockup-First** (high value) | HUD overlays, inventory/crafting screens, title/pause menus, diegetic panels | `16:9` (`1920×1080`) flat screen over a quiet simulated gameplay backdrop; honor `5–10%` TV/Deck title-safe margins and legible controller/key prompts |
| **Data Apps (`pixelcraft-data-apps` + `pixelcraft-dataviz`)** | **Code-First** default; **Mockup-First** for custom executive BI / narrative dashboards | Bespoke analytical workspaces, Observable/Evidence narratives | `16:9` flat analytical grid; treat charts as schematic layout placeholders and always replace them with real typed data-viz libraries in Build |
| **Documents & Slides (`pixelcraft-document`)** | **Mockup-First** for decks/editorial reports; **Code-First** for data-heavy invoices/specs | Pitch decks (`16:9`), editorial spreads (`A4`/`Letter`), covers | Exact page aspect ratio (`16:9` slide or `210×297` `A4` portrait) flat edge-to-edge with visible print margins; zero desk/paper-shadow photography |
| **Media & Social (`pixelcraft-media`)** | **Mockup-First** (high value) | OG cards (`1200×630`), social carousels (`4:5`/`1:1`), banners, title frames | Exact deliverable ratio with platform crop safe zones; keep programmatic text separate from generated artwork when templating |
| **Spatial / XR (`pixelcraft-spatial`)** | **Mockup-First** for panel lookdev; **Code-First** for ergonomic interaction prototypes | visionOS / Android XR / Quest panel hierarchy and ornaments | `16:9` front-facing orthographic panel view over neutral passthrough backdrop; keep focal elements in central `<= 60°` comfort zone with large `>= 60pt` targets |
| **Chat / AI UI (`pixelcraft-chat-ui`)** | **Code-First** default; **Mockup-First** for bespoke standalone AI workspaces | Split-pane agentic canvases, artifact editors, multimodal copilots | `16:9` or `9:16` full-bleed showing realistic streaming/artifact/approval states. Slack Block Kit & Discord embeds are strictly **Code-First** |
| **Extensions (`pixelcraft-extensions`)** | **Code-First** default; **Mockup-First** for consumer popups/side panels | Browser `360×600` popups, IDE/Figma `320px` side panels | Match the exact narrow popup/rail aspect ratio (`3:5` or vertical strip)—never mock a `16:9` desktop screen for an extension popup. Raycast native DSL is **Code-First** |
| **Email (`pixelcraft-email`)** | **Code-First** default; **Mockup-First** only under strict `600px` constraints | Branded editorial newsletters, launch announcements | Narrow vertical `600px` single-column orthographic strip; forbid overlapping layers, sticky headers, glass blur, or complex grids that fail Outlook/Gmail |
| **Constrained (`pixelcraft-constrained`)** | **Hybrid** (`Mockup-First` for TV 10-foot / Watch / embedded LCD; **Code-First ONLY** for Voice / 1-bit E-Ink) | TV focus-grid UI, circular watch faces, automotive/industrial screens | Exact physical display mask (circular bezel safe margin for watch; `16:9` 10-foot high-contrast focus frame for TV). Voice UI is strictly **Code-First** |
| **TUI / CLI (`pixelcraft-tui`)** | **Code-First ONLY** | **Never use raster PNG mockups**—raster pixels lie about monospace cell grids, ANSI palettes, and `80×24` wrapping | Use exact monospace ASCII/Unicode box-drawing prototypes (`80×24` + `120×40`) in `pixelcraft-direction` and go directly to Ratatui / Bubble Tea / Textual / Ink |
| **Brandkit (`pixelcraft-brandkit`)** | **Mockup-First / Image-Native** | Logos, marks, mascots, visual-world moodboards, pixel-art identities | Route through `pixelcraft-brandkit` for silhouette reduction, `16px`/`32px` verification, and brand governance |

---

## 2. Universal Multi-Agent Capability Detection (3 Portable Tiers)

Pixelcraft runs across 14 coding agents with different toolchains. Never assume one host-specific image tool name. Detect session capability before promising Mockup-First:

| Tier | Environment capability | Required execution path |
|---|---|---|
| **Tier 1 — Native or MCP Image-Gen** | Host exposes a built-in image tool or connected image/UI MCP server (native image generator, Stitch MCP, Imagen/GPT-Image/Flux/Recraft MCP) | Generate 2–3 contrasting orthographic mockups into `.pixelcraft/mockups/option-{a,b,c}-<slug>.png` (or host artifact dir), inspect for slop/text defects, present visually, pause at the **Visual Approval `<HARD-GATE>`**, then hand off to `pixelcraft-handoff` (`image-to-code.md`). |
| **Tier 2 — External Image Tool Assisted** | No image-generation tool is connected in this session, yet the user wants visual mockup approval before code | State plainly in one sentence that image generation is unavailable in this environment. Deliver **2–3 ready-to-paste 6-Part Orthographic Prompt Contracts** built from the Verbalized Tail Direction Cards (usable in Stitch, GPT Image, Imagen, Recraft, Figma Make, or Ideogram). Pause until the user attaches the winning mockup image (or hybrid export + `DESIGN.md`), then run `pixelcraft-handoff` (`image-to-code.md`). |
| **Tier 3 — Graceful Code-First** | No image tool and user prefers direct iteration (or surface is TUI/Voice/brownfield) | Run Wave 4 **Code-First** divergence (Verbalized Tail Sampling + Containment Modes 1–5 + ASCII skeletons + real-copy drafts + Pre-Code Approval `<HARD-GATE>`) straight into native code. Never fabricate or pretend to generate images. |

---

## 3. Anti-Slop 6-Part Orthographic Mockup Contract

Before writing a single image prompt, run the **Productive Friction Pause**, **Verbalized Tail Sampling** (reaching into low-probability tail options `p < 0.15`), **Mandatory 5-Mode Containment Strategy** (`references/composition-library.md`), and **3-Point Logo-Swap Proof**. Never generate three variations of boxed cards (`Mode 5` box-soup); force each candidate mockup onto a distinct Containment Mode (for example: Option A = `Mode 2` Typographic Hairlines, Option B = `Mode 4` Asymmetric Sticky Specimen, Option C = `Mode 3` Full-Bleed Tonal Field).

Build each image prompt from its Direction Card + ASCII skeleton using all 6 parts:

1. **Surface, Exact Aspect Ratio & Orthographic Framing:**
   - Pass exact aspect ratio via the image API/tool parameter (never rely on prose alone) matching the 14-Surface Matrix (`16:9`, `9:16`, `16:10`, `4:3`, `3:5`, `A4`, `1:1`).
   - Demand a **flat, front-facing, full-bleed orthographic UI screen capture** filling the frame edge-to-edge.
   - Respect surface safe zones (mobile status/home bar, game 5–10% title-safe margin, watch circular crop, print margin).
   - Explicitly exclude presentation clutter: *no tilted perspective, no 3D floating devices, no hands, no browser address bars, no fake macOS window dots, no backdrop canvas or watermarks.*
2. **Containment Mode & Literal Spatial Geometry:**
   - Translate the ASCII skeleton + Containment Mode into positive spatial instructions (e.g., *"edge-to-edge warm paper `#F5F2EB` canvas separated purely by `1px #D8D2C6` horizontal rules and two aligned typographic columns, zero floating card boxes"*).
   - Name exact structural tracks, anchor positions, sticky/fixed bars, and focal domain specimen placement.
3. **Semantic Palette, Typography & Material Posture:**
   - State exact hex anchors for canvas, secondary/tonal surfaces, hairlines, primary ink, muted ink, and a single disciplined accent.
   - Specify typography voice (editorial serif headline + grotesk body, technical mono numerals, native SF/Roboto/Segoe system posture), corner radius discipline, and elevation posture.
4. **Quoted Real Copy (`"..."`) & Concise Text Budget:**
   - Wrap **every visible headline, nav label, CTA button, section title, and key datum in double quotes `"..."`** using verified brief copy.
   - Keep visible text compact (headline, 1-line subhead, concise labels, 3–5 structured rows) so image models render crisp, readable lettering instead of melting long paragraphs into garbled glyphs.
5. **Positive-Only Prompt Hygiene:**
   - Keep rejected tropes and anti-references strictly inside `.pixelcraft/direction.md` and the Decision Log. Never mention forbidden clichés inside positive prompts where image models often leak negated nouns (write *"matte stone `#F4F1EA` surface with deep slate `#1A1D21` ink and crisp `1px` dividers"* instead of *"no neon purple glass cards"*).
6. **Multi-Screen Reference Style Locking (for multi-screen flows):**
   - Generate and approve the **Anchor Screen** first (e.g., primary workspace, home feed, or flagship hero).
   - For Screen 2..N (detail pane, secondary tab, modal/sheet, companion mobile/desktop viewport), supply the approved Anchor Mockup as an **explicit reference image** and specify: *"Preserve exact surface palette, hairline stroke weight, typography hierarchy, icon stroke style, and containment mode from reference image; replace only the layout content with [Screen B skeleton and exact quoted copy]."*

### Cross-Surface Orthographic Prompt Template

```text
Flat orthographic full-bleed [exact surface from 14-Surface Matrix, e.g., iOS mobile app / native desktop workspace / 16:9 game HUD / editorial A4 report] screen capture filling the entire [aspect ratio] frame edge-to-edge, front-facing, zero device frame, zero browser chrome, zero perspective tilt, zero drop-shadow backdrop.

Domain & screen: [concrete product, user job, and screen name].
Containment & material: [Mode 1–4 or selective Mode 5 description in positive terms], [canvas hex] canvas, [secondary surface hex], [border hex] 1px rules, [primary ink hex] primary ink, [muted ink hex] secondary ink, single accent [accent hex], [corner radius].
Safe geometry: [surface-specific safe area — e.g., clean iOS status/Dynamic Island and home-indicator margins / 8% HUD title-safe inset / 18mm print margins].

Layout geometry:
- [Region 1 with exact position/track proportion]: exact quoted labels "[Label 1]", "[Label 2]", primary action "[Real Verb CTA]" in [accent hex].
- [Region 2]: focal domain specimen/content "[Exact Real Headline]", "[Short Subhead]", structured rows/controls showing "[Row 1]", "[Row 2]", "[Row 3]".

Typography & icons: crisp legible [type posture], uniform thin vector icons, tabular numerals for figures, high-contrast legibility, render only requested labels once each, zero invented statistics or watermarks.
```

---

## 4. Pre-Presentation Critique, Single-Edit Discipline & Approval `<HARD-GATE>`

1. **Generate 2–3 Structurally Divergent Visual Candidates:**
   - Generate one mockup per top contrasting Direction Card (distinct Containment Modes and ambition tiers—never 3 hue swaps).
   - Save mockups deterministically when writable (`.pixelcraft/mockups/option-a-<slug>.png`, `option-b-<slug>.png`, `option-c-<slug>.png`).
2. **Mandatory Pre-Presentation Critique (Discard Slop Before Showing):**
   - Inspect every generated image against 5 pass criteria before presenting to the user:
     - **Required labels:** every quoted string appears legible and non-duplicated;
     - **Containment obeyed:** did NOT collapse back into generic boxed SaaS cards or purple/cyan glow tropes;
     - **Zero invented content:** no fabricated KPI numbers, charts, testimonials, or watermarks;
     - **Clean orthographic framing:** zero fake phone bezels, tilted cards, hands, or browser bars;
     - **Real divergence:** candidates differ in layout structure and visual hierarchy, not just color.
   - Regenerate any candidate that fails before presenting.
3. **Present Visually & Pause at Visual Approval `<HARD-GATE>`:**
   - Show the candidates alongside each option's **ambition tier**, **tail-probability class**, **Containment Mode**, **stack/library impact**, **key trade-offs**, and your **`(Recommended)`** pick.
   - Invite the user to **Approve** one mockup, **Refine** via targeted edits, or **Switch to Code-First**.
   - **Do NOT write implementation code until the user approves the visual mockup** (unless explicitly instructed to decide and build end-to-end).
4. **1-Edit-At-A-Time Preservation Audit (During Mockup Refinement):**
   - Image-editing models are **not** pixel-locked: changing one headline or color can silently shift columns, duplicate labels, or garble nearby navigation links.
   - Save each accepted revision (`option-b-v1.png`, `option-b-v2.png`), pass the previous accepted image as reference, request **one focused change per edit round** while explicitly restating fixed regions, and inspect the **entire frame**—not only the edited area—before showing the updated mockup.

---

## 5. Handoff Contract: Approved Mockup → `pixelcraft-handoff` (`image-to-code.md`)

A mockup image is never a complete engineering specification—it contains zero tokens, zero accessibility tree, zero interaction logic, and only one viewport/state snapshot. Immediately upon user approval:

1. **Record Approval in `.pixelcraft/plan.md`:**
   - Log approved mockup path(s), target surface & aspect ratio, `classification: specification (approved AI mockup)`, and any explicit user overrides (e.g., *"keep layout & hairline rules, swap schematic chart for real ECharts/Swift Charts time series"*).
2. **Commit `.pixelcraft/direction.md` & Check Stack Feedback Loop:**
   - Anchor `.pixelcraft/direction.md` (Containment Mode, Signature Element, 3-point Logo-Swap Proof, Rhythm & Pacing Map, Positive-Paired Taboos) to the approved mockup.
   - If the approved mockup requires a richer renderer or purpose-built library (charts, maps, 3D, Rive, rich editor, native shell), update `.pixelcraft/plan.md` before coding.
3. **Route Directly to `pixelcraft-handoff` (`image-to-code.md`):**
   - Execute the **7-Stage Cross-Stack Image-to-Code Engine**: Brownfield Recovery → Stack-Agnostic `Shared Visual State` (`.pixelcraft/visual-state.json`) → Motif Deduplication & Token Extraction → Asset/Icon/Copy De-Hallucination → Interaction & Cross-Route State Graph → Framework-Conditioned Synthesis (`FILE` mode + `FastGate`) → Single-Rubric Visual Repair Loop + `pixelcraft verify`.

## Pre-handoff checklist (Mockup-First)

- [ ] `.pixelcraft/plan.md` explicitly selects `Mockup-First`, confirms surface suitability from the 14-Surface Matrix (never raster PNGs for TUI/Voice), and records the session's multi-agent capability tier (Tier 1 / 2 / 3).
- [ ] Wave 4 Productive Friction Pause, Verbalized Tail Sampling (`p < 0.15`), distinct Containment Modes (1–5), and Logo-Swap Proof completed before prompting the image model.
- [ ] 2–3 genuinely divergent flat orthographic UI mockups generated (or prompt contracts exported under Tier 2) with exact surface safe areas, quoted real copy, positive-only prompt hygiene, and multi-screen reference style locking where applicable.
- [ ] Every generated/edited mockup audited across the full frame for slop collapse, text legibility, and edit-preservation drift before presenting.
- [ ] User explicitly approved the target mockup(s) at `<HARD-GATE>`, `.pixelcraft/direction.md` and `.pixelcraft/plan.md` updated, and handoff routed to `pixelcraft-handoff` (`image-to-code.md`).
