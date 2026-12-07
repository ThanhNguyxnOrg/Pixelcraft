# Multi-page autonomous baton loop (`SITE.md` + `next-prompt.md`)

Use when building or extending a multi-page site or multi-screen application across multiple iterations, sessions, or delegated agents so every page stays aligned on scope, sitemap, navigation, and design tokens.

## 1. Project constitution (`.pixelcraft/SITE.md`)

Create `.pixelcraft/SITE.md` once during planning as the long-term site memory alongside `.pixelcraft/plan.md` and `.pixelcraft/direction.md`:

```markdown
# SITE.md — <Project Name>

## 1. Core identity
- **Mission**: <1–2 sentences on what the product/site does>
- **Audience**: <primary users and what they care about>
- **Voice**: <3 concrete tone adjectives; never "clean and modern">

## 2. Visual language & authority
- **Design system**: `.pixelcraft/direction.md` + `.pixelcraft/tokens.json` (or root `DESIGN.md`)
- **Containment & spacing grammar**: <e.g., hairline borders, 1280px cap, 8px base rhythm>

## 3. Architecture & file ownership
- **Shared shell**: <header, footer, nav, global tokens file paths>
- **Route directory**: <e.g., src/app/ or site/public/>
- **Asset convention**: <staging -> verified path>

## 4. Live sitemap
- [x] `/` — Home (owned by `src/app/page.tsx`)
- [ ] `/pricing` — Pricing & plan comparison
- [ ] `/docs` — Getting started & API reference

## 5. Roadmap backlog
- **High**: Core conversion & primary task routes
- **Medium**: Secondary flows, forms, empty/error/404 states
- **Low**: Optional polish, archive pages, secondary animations

## 6. Guardrails
- Do NOT recreate pages already marked `[x]` unless explicitly tasked to revise them.
- Preserve shared navigation links and active-route indicators across all pages.
```

## 2. The relay baton (`.pixelcraft/next-prompt.md`)

When handing off the next page or slice to another iteration or subagent, write a compact baton file containing only what that iteration needs to execute cleanly without losing system coherence:

```markdown
---
page: pricing
route: /pricing
status: ready
---
Build the `/pricing` page matching the shared shell and sitemap in `.pixelcraft/SITE.md`.

**DESIGN SYSTEM (REQUIRED):**
- Tokens: `.pixelcraft/tokens.json` (do not introduce new palette hues or font families)
- Direction: `.pixelcraft/direction.md`

**Page structure:**
1. Shared header with `/pricing` marked active (`aria-current="page"`)
2. Billing cadence toggle (monthly/annual) + plan comparison table
3. FAQ disclosure list (native `<details>` or accessible accordion)
4. Shared footer

**Done criteria:**
- Real data or visibly labeled fixture slots (zero invented testimonials/metrics)
- Passes `pixelcraft verify` + desktop (`1440×900`) and mobile (`390×844`) rendered check
- Update `.pixelcraft/SITE.md` sitemap `[x]` and write the next baton entry
```

## 3. Execution loop

1. **Read the baton** (`.pixelcraft/next-prompt.md`) and confirm the target route is not already `[x]` in `.pixelcraft/SITE.md`.
2. **Load locked authority**: read `.pixelcraft/direction.md` and `.pixelcraft/tokens.json` (or `DESIGN.md`).
3. **Build & integrate**: implement the route using existing shared shell components and tokens; wire navigation links so there are zero dead routes.
4. **Verify**: run `pixelcraft verify` and inspect desktop + mobile captures (`rendered`).
5. **Pass the baton**: check off the completed route in `.pixelcraft/SITE.md` and overwrite `.pixelcraft/next-prompt.md` with the next highest-priority `[ ]` backlog item (or mark `status: complete` when the sitemap is finished).

## 4. Prompt-enhancement checklist (vague → buildable brief)

When a user prompt is underspecified, translate vague phrases into concrete build specs before writing a baton:

| Vague phrase | Concrete spec to lock |
| --- | --- |
| "Make it look modern / clean" | Name exact containment mode (borderless / hairline / tonal), whitespace ratio, max-width cap, and type scale ratio |
| "Add nice animations" | Specify trigger (load / scroll / hover / state), duration band (`150–250ms`), easing curve, and `prefers-reduced-motion` fallback |
| "Dashboard for analytics" | Name the 1 primary decision, real KPI fields, table/chart library from `stack-selection.md`, and empty/loading/error states |
| "Responsive landing page" | Specify hero fold contract (`1280×800`), mobile (`390×844`) nav pattern, and exact section sequence |
