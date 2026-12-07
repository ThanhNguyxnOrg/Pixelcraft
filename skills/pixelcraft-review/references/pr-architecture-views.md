# PR change-stack architecture views

Use when visualizing or explaining a pull request, branch diff, or multi-layer architectural change so reviewers can trace blast radius without reading every hunk blind. **Code is always the authority** — diagrams explain *what changed, where, and with what neighbors*; they never grade or approve a PR on their own.

## 1. Slice by dependency propagation (change stacks)

Draw **only** the architectural layers the PR actually touches, ordered from lowest-level state upward to external interaction:

| Layer | When to include | Visual grammar & required delta markers |
| --- | --- | --- |
| **1. Storage & schema shape** | Migrations, tables, columns, indexes, or persisted state schemas change | **ER / Schema diagram** — mark added/removed tables & columns; for retyped columns show `previousType → newType` explicitly |
| **2. Boundaries, state & control flow** | New/retired services, queues, caches, state-machine transitions, or branching workflows change | **Architecture delta** (Before/After + Changes ledger), **Lifecycle state machine**, or **Workflow** — highlight only changed nodes/edges and their immediate 1-hop neighbors |
| **3. Interaction & payloads** | Call order, RPC/HTTP hops, event contracts, or data transformations change | **Sequence** or **Dataflow diagram** — summarize payload shape changes (`before` vs `after`) in an accompanying ledger rather than cramming raw JSON into SVG boxes |

## 2. Hard rules for PR diagrams

1. **Zero `unchanged` padding**: a one-table migration needs one schema view; a new endpoint + downstream call needs one architecture view + one sequence view. Never pad a PR description with views whose content is 100% unchanged.
2. **Explicit delta encoding**: distinguish `added`, `modified`, `removed`, and `unchanged (context)` using both shape/line style (solid, dashed, struck) and text badges — never rely on red/green color alone.
3. **Scope to 1-hop context**: include only the changed components plus their direct callers/callees/stores (`<= 9` nodes per diagram) so reviewers see blast radius without drowning in unrelated subsystems.
4. **Small schema changes still count**: a 10-line migration or auth-middleware change can carry high architectural blast radius even below normal line-count thresholds — visualize it when it alters contracts or invariants.
5. **Pair with diff-scoped UI review**: when the PR also modifies UI components, pair these architectural views with `node scripts/diff-review-scope.mjs` and [references/change-review.md](change-review.md) to verify removed-line accessibility/motion regressions and absent states.
