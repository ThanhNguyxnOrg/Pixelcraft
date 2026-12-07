# `DESIGN.md` interoperability (read, honor, export, and learn taste)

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

---

## Session-end taste harvesting (`learn-taste` → `DESIGN.md`)

Every design correction a user makes during a session is taste the next agent does not yet have. Run this protocol at session end (never edit component code during this pass—its only job is proposing durable rules).

### Hard rules

1. **Only the user's expressed taste:** every candidate rule must trace to a quote, manual edit, or confirmed choice by the user. Never smuggle in generic model best practices.
2. **Never invent a `why`:** use the user's stated reason verbatim; if they gave none, write a concise candidate reason marked `*inferred*` and ask them to confirm or correct it.
3. **Propose, then stop:** present all candidates in one structured table and write **only** the rows the user approves.
4. **A deterministic check beats prose:** if a rule can be enforced mechanically (banned raw hex, forbidden CSS property, token requirement), propose a lint/scanner rule alongside a one-line `DESIGN.md` entry.
5. **Write for a fresh agent:** never write *"like the card earlier"*; name the exact component class, token name, value, and exception.

### Phase 1 — Collect all 5 user-taste signals

Scan the full conversation and `git diff` for all five signals (skip one-off functional bugs and single-screen copy tweaks):

| Signal | Example | What to extract |
|---|---|---|
| **Explicit correction** | "Use `--shadow-raised`, not a 1px solid border" | The rule and usually the `why` |
| **Silent edit** | User changed `duration: 400` → `180` in a file you wrote | Your default was off; their final value is the rule |
| **Repeated nudge** | "Smaller" → "Still too big" → "Ok" | Record the final landed value, not the intermediate steps |
| **Revert / rejection** | "Undo that", picking Variant B over A, deleting a badge | What to forbid (`why` usually needs confirmation) |
| **Confirmed non-obvious choice** | "Yes, keep the icon outside the pill" | Record only if a fresh agent would plausibly do the opposite |

### Phase 2 — Conflict & scope filter tree

```text
Would a fresh agent building a DIFFERENT component in this repo make the same mistake?
├── No (one-off for this single campaign/screen) → Skip
└── Yes
    ├── Already covered in DESIGN.md / AGENTS.md?
    │   ├── Same direction, still failed → Rewrite STRICTER (exact token/number/"never"), don't duplicate
    │   └── Contradicts existing rule → Flag CONFLICT; show both and let user choose
    ├── Mechanically matchable in code? → Check candidate (lint/token rule + 1-line DESIGN.md entry)
    └── Applies across all repos? → Ask where global rules live; otherwise write to project DESIGN.md
```

### Phase 3 — Pick the right generality level & run the fresh-agent self-test

| Level | Example | Verdict |
|---|---|---|
| **Instance** | "Pricing cards use `--shadow-raised`" | Too narrow — misses dialogs, popovers, dropdowns |
| **Class** | "Raised interactive surfaces (cards, menus, popovers) separate with `--shadow-raised`, never a solid border" | **Write this** |
| **Universal** | "Never use borders anywhere" | Too broad — breaks inputs, tables, and hairlines |

**Fresh-Agent Self-Test:** read *only* your proposed rule and its `why`. If a brand-new agent who never saw this conversation could still produce the rejected version, tighten the rule with the exact token, numeric bound, or exception.

### Phase 4 — Proposal format (wait for approval)

Present candidates cleanly before editing `DESIGN.md`:

```markdown
| # | Target section | Proposed rule (Class level) | Why | Action |
|---:|---|---|---|---|
| 1 | Elevation & Depth | Raised overlays use `--shadow-raised` instead of solid `1px` borders | User: "borders look boxy on dark surfaces" | Add to `DESIGN.md` |
| 2 | Motion | UI transitions stay `<= 180ms` ease-out | *inferred* from manual edit `400ms -> 180ms` | Confirm `why` + add |
```

Ensure `AGENTS.md` / `CLAUDE.md` includes a one-line pointer (`Before building or changing UI, read DESIGN.md.`) when `DESIGN.md` is created so future agents actually load it.
