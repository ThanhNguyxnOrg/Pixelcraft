# `DESIGN.md` interoperability (read, honor, and export)

`DESIGN.md` at a repository root is the portable plain-Markdown companion to `AGENTS.md` read by coding and design agents (Claude Code, Codex, Cursor, Google Stitch, and others).

## Authority rule (reading an existing `DESIGN.md`)

When a repository already contains a root `DESIGN.md`:

1. **Treat it as Authority Level 2** (existing project design system), outranking Pixelcraft defaults and model taste—only explicit user instructions and the mandatory accessibility/legal floor outrank it.
2. **Do not re-diverge** into a new palette, typeface, or layout grammar unless the user explicitly asks for a redesign. On a redesign, treat the incumbent `DESIGN.md` as anti-reference and replace it once the new direction is approved.
3. **Verify against live code:** a `DESIGN.md` can drift from shipped CSS/components. Cross-check token names and values against actual stylesheets/theme files and flag material mismatches rather than silently inventing a third palette.

## Canonical 8-section `DESIGN.md` structure

When extracting `DESIGN.md` from an existing codebase or exporting from Pixelcraft (`pixelcraft-tokens` `scripts/export-design-md.mjs`), keep these sections scannable and concrete:

| Section | Required content |
|---|---|
| **Overview** | One-sentence visual thesis, product mode (`Operate` / `Persuade` / `Read` / `Experience`), and core aesthetic posture |
| **Colors** | Named semantic roles (canvas, surface, ink, muted ink, primary accent, state colors) with exact values and light/dark mode rules |
| **Typography** | Font families, scale/weights, line-height/measure rules, tabular numerals, and fallback metrics |
| **Layout & Spacing** | Spacing base, container width/grid, whitespace rhythm, containment mode, and responsive restructuring |
| **Elevation & Depth** | Shadow/ring layers, surface separation mechanism, and translucency/reduced-transparency rules |
| **Shapes & Radius** | Border-radius scale by component hierarchy and media crop/aspect conventions |
| **Components** | Primary/secondary buttons, nav chrome, inputs/forms, tables/lists, badges, and interactive state rules |
| **Do's and Don'ts** | Positive-paired project taboos (`"Do X instead of Y"`) preventing regression into generic AI slop |

## Generating `DESIGN.md` from Pixelcraft artifacts

Run `node scripts/export-design-md.mjs --tokens .pixelcraft/tokens.json --direction .pixelcraft/direction.md --out DESIGN.md` inside `pixelcraft-tokens` to publish a root `DESIGN.md` so every other agent in the repository inherits the exact committed visual system.

## Session-end taste harvesting (`learn-taste` → `DESIGN.md`)

When a user makes repeated visual or interaction corrections during a session, harvest those corrections into durable rules so the next agent never repeats the mistake:

1. **Collect all 5 user-taste signals** (skip one-off functional bugs or single-screen copy edits):
   - *Explicit correction* ("use a subtle ring shadow, not a solid border")
   - *Silent edit* (user manually modified a value/token in a file the agent wrote—inspect `git diff`)
   - *Repeated nudge* ("smaller" → "still too big" → "ok": record the final value, not the steps)
   - *Revert / rejection* ("undo that", picking Variant B over A)
   - *Confirmed non-obvious choice* (a decision a fresh agent would plausibly get wrong)
2. **Filter by scope level:** choose the **Class** level ("Raised surfaces use `--shadow-raised`, never a solid border")—avoid *Instance* (too narrow, only one card) and *Universal* (too broad, breaks inputs/tables).
3. **Never invent taste or reasons:** every candidate rule must trace to something the user actually said, edited, or confirmed. If the user gave no `why`, mark your proposed reason `*inferred*` for confirmation.
4. **Propose before writing — prefer checks over prose:** present the candidate list and wait for user approval before editing `DESIGN.md`. Whenever a violation is mechanically matchable (banned color, raw hex, forbidden property), propose a lint/token rule alongside the one-line `DESIGN.md` entry, written clearly for a fresh agent who was not in this conversation.

