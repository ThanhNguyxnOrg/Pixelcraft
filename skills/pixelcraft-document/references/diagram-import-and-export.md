# Diagram import, upgrade & static visibility guard

Use when converting existing Mermaid, Draw.io (`.drawio`), Excalidraw (`.excalidraw`), or PlantUML diagrams into branded, publication-grade HTML/SVG diagrams — or when exporting diagrams to standalone SVG/PNG/PDF.

## 1. Source import → editorial SVG workflow

Do not blindly dump raw Mermaid/Draw.io auto-rendered SVG into a polished document or product UI. Preserve the **semantic topology** while upgrading clarity and visual craft:

| Source format | What to preserve | What to upgrade |
| --- | --- | --- |
| **Mermaid (`flowchart`, `sequenceDiagram`, `stateDiagram`, `erDiagram`)** | Exact node IDs, edge directions, edge labels, subgraph/zone membership, decision branches | Replace cramped default boxes and jagged bends with branded tokens (`.pixelcraft/tokens.json`), consistent grid alignment, clear label gaps, and `<= 9` nodes per view |
| **Draw.io (`.drawio` / mxGraph XML)** | Logical groups, container boundaries, connectors, and domain labels | Strip redundant decorative styles, normalize inconsistent box sizes/fonts, align to a clean reading axis, and remove overlapping waypoints |
| **Excalidraw (`.excalidraw` JSON)** | Conceptual grouping, arrows, and informal annotations | Promote rough sketch boxes into intentional hierarchy (1–2 focal nodes max, explicit legend, crisp typography `>= 11px`) unless a hand-drawn aesthetic is explicitly requested |
| **PlantUML** | Actors, lifelines, activation bars, alt/opt frames, package boundaries | Simplify cluttered UML stereotypes when not required by the audience; ensure message labels never collide with lifelines |

### Import rules
1. **Inventory first**: count semantic nodes and edges before drawing. If the imported diagram has **> 9 nodes**, propose splitting into an overview diagram + subsystem detail diagram rather than shrinking text.
2. **Apply the Brand Style-Guide Gate**: map surface, ink, muted border, and primary accent from the active project's tokens (never leave default gray/coral/blue defaults inside a branded codebase).
3. **Preserve truth**: never invent missing services, queues, or security boundaries during cleanup; flag ambiguous edges or unlabeled arrows to the author.

## 2. Static SVG visibility & standalone export guard

Diagrams are frequently viewed as static images (GitHub READMEs, PDFs, Slack previews, email, or `<img>` tags) where JavaScript does not run and CSS animations may not start:

- **Zero trapped `opacity: 0` elements**: never ship an animated SVG whose default static DOM state sets nodes, edges, or labels to `opacity: 0` or `visibility: hidden` waiting for a JS/CSS reveal. Default to fully visible (`opacity: 1`), and enhance motion progressively only when scripts/keyframes run.
- **Zero overlapping coordinates**: verify no two sibling `<rect>` or `<text>` elements share identical `(x, y)` origins that hide labels behind boxes.
- **Self-contained standalone SVG**: include `xmlns="http://www.w3.org/2000/svg"`, explicit `viewBox`, embedded `<style>` (no broken external CSS URLs), fallback system font stack alongside web fonts, `role="img"`, and `<title>`.
- **Automated check**: run `node scripts/check-deck-diagram.mjs <diagram.svg|html> --mode diagram` (`static`) to verify `viewBox`, accessibility name, node/focal budgets, `>= 10px` text floor, static hidden-opacity traps, and duplicate-origin overlaps, then inspect the rasterized output (`rendered`).
