# Technical & architecture diagrams (editorial SVG & layout repair)

Use when creating self-contained HTML/SVG architecture diagrams, system flows, architecture deltas, service blueprints, sequence/state diagrams, timelines, or request waterfalls — or when repairing tangled auto-routed diagrams.

## 1. Deletion-first philosophy & density budget

Before drawing, ask: *Would the reader learn more from this diagram than from a concise paragraph or table?* If not, write prose or a table instead.

- **Target density: `4/10`.** Above **9 semantic nodes**, split into two focused diagrams (overview + zoomed subsystem) rather than shrinking text or packing a wall of boxes.
- **One idea per node.** Two boxes that always move together belong in one node.
- **Every edge carries information.** If containment or adjacency already communicates the relationship, remove the line.
- **Accent is editorial signal, not a flag.** Highlight at most **1–2 focal nodes** per diagram; highlighting 5+ nodes erases hierarchy.
- **No hidden disclosure.** A static diagram must be complete on first glance; do not hide essential architecture facts behind hover-only tooltips or collapsed panels.
- **Brand style-guide gate.** Never ship default-skinned diagrams into a branded project — inherit surface, ink, border, accent, and font tokens from `.pixelcraft/tokens.json` or `DESIGN.md` first.

## 2. Semantic pattern → visual grammar selection

Choose the semantic pattern that matches the behavior being explained, then apply its visual grammar:

| Behavioral trigger | Semantic pattern | Visual grammar |
| --- | --- | --- |
| Components + connections + nested admin vs traffic scopes | **System topology** | **Architecture** (bounded zones + directional flows) |
| Structural change between Before and After systems | **Topology change** | **Architecture delta** (synchronized Before/After + Changes ledger; use a table for attribute-only diffs) |
| Customer-facing steps vs backstage/internal support | **Frontstage / backstage split** | **Service blueprint** (explicit horizontal visibility line) |
| Fan-in, queue depth, finite capacity, bottleneck | **Throughput & backpressure** | **Data flow** (explicit queue/buffer node + capacity annotations) |
| Two rule traces showing pass/fail/skipped & first divergence | **Policy evaluation** | **Paired flowchart** (aligned decision rails) |
| Trust boundaries + permitted/forbidden ingress or deploy paths | **Secure paved road** | **Architecture / Layer stack** (explicit trust boundary + compensating controls) |
| One subject moving through phases, waits, retries, and terminal states | **Lifecycle phase map** | **State machine** (explicit terminal and retry transitions) |
| Timestamped incidents or releases on a proportional clock | **Chronology** | **Timeline** (proportional axis + source lanes) |
| Span durations, overlap, and nesting of one request or agent run | **Latency attribution** | **Waterfall** (shared time axis + nested child bars) |

## 3. Coherent architecture layout repair

When visual inspection reveals tangled arrows, crowded labels, or blocked corridors, do **not** randomly nudge waypoint coordinates one edge at a time. Run one coherent structural repair:

1. **Choose repair scope**: fix an isolated crossing locally; if the main path is blocked, multiple routes tangle, or a local tweak pushes the defect onto another edge, reflow the connected branch in one edit.
2. **Trace the reader's main path first**: write the primary narrative as an ordered edge list (e.g., `Client → API → Dispatcher → Worker`). Place main-path neighbors sequentially in reading order (left-to-right or top-to-bottom), and place secondary branches beside their actual owner.
3. **Position shared state and feedback cycles cleanly**:
   - Place shared storage/state between its readers and writers on an adjacent row so a single writer does not slash across the entire execution lane.
   - Arrange real feedback cycles in actual edge order around an **open rectangle** (forward flow on the upper row, return loop on the lower row with short vertical connectors) rather than overlapping back-edges.
4. **Reset stale manual routes**: after moving nodes, delete old manual waypoint/port overrides so automatic routing can spread ports cleanly across different sides of busy hub nodes.
5. **Respect boundaries and label gaps**:
   - Keep external actors strictly **outside** boundary rectangle padding (simply omitting a node from a group list does not visually exclude it).
   - Keep internal edges and their labels **inside** their shared boundary unless crossing it conveys a real network/trust hop.
   - Preserve clear label gaps beside each edge — never detach a label into distant empty space or shrink body/label font sizes below `10–11px` to squeeze into a tight corridor.

## 4. Accessibility & verification

- Every inline `<svg>` diagram needs an explicit `viewBox`, `role="img"`, and a descriptive `<title>` (or `aria-label`/`aria-labelledby`).
- Run `node scripts/check-deck-diagram.mjs <file.html|file.svg> --mode diagram` (`static`) to catch missing `viewBox`, missing SVG accessibility labels, `> 9` node overload, focal accent overuse (`> 2`), and tiny `< 10px` text, then inspect the rendered desktop capture (`rendered`).
