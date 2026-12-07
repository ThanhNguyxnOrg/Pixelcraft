# Fixed-stage HTML presentation decks

Use when building zero-dependency, browser-run HTML slide decks (talks, pitch decks, technical reviews, or converted PPTX decks) that must hold exact visual composition on projectors, laptops, and phones.

## 1. Fixed 16:9 stage invariants (non-negotiable)

Slides are fixed-aspect visual frames, not scrolling web pages:

- **Author every slide on a fixed `1920×1080` canvas** inside a full-viewport wrapper (`100vw × 100dvh`, `overflow: hidden`).
- **Scale the stage uniformly** (`transform: scale(min(vw/1920, vh/1080))` or CSS container-scale equivalent) so the deck letterboxes/pillarboxes cleanly on ultrawide monitors and phones. **Never use responsive media queries to reflow slide content into a vertical mobile stack.**
- **Zero scrolling inside a slide.** If content overflows the `1920×1080` stage, split it into a second slide rather than shrinking typography below comfortable reading size (`>= 24px` body on `1920×1080` / `>= 18pt` projector floor).
- **Use `clamp()` only for outer chrome** (presenter bar, progress indicator, keyboard help), never for internal slide layout geometry that already scales with the stage.

## 2. CSS & slide-switching pitfalls

| Trap | Why it breaks | Required pattern |
| --- | --- | --- |
| Switching slides with `display: none` / `display: block` | Later layout rules (e.g., `.slide-content { display: flex; }`) override `display: none` and stack every slide visibly at once | Control visibility with `.slide { opacity: 0; visibility: hidden; pointer-events: none; }` and `.slide.active { opacity: 1; visibility: visible; pointer-events: auto; }` |
| Negating CSS math functions directly (`-clamp(...)`, `-min(...)`, `-max(...)`) | Silently ignored by CSS parsers | Always wrap in `calc(-1 * clamp(...))`, `calc(-1 * min(...))`, or `calc(-1 * max(...))` |
| Unbounded transitions or missing reduced-motion fallback | Disorienting on large projectors and fails accessibility | Respect `@media (prefers-reduced-motion: reduce)` with instant or opacity-only crossfades |
| Scroll-hijacking without keyboard/touch parity | Presenter remotes send `ArrowRight`/`ArrowLeft`/`PageDown`/`Space` | Support `ArrowRight`, `ArrowLeft`, `Space`, `PageDown`, `PageUp`, `Home`, `End`, URL hash sync (`#slide-3`), and horizontal touch swipe |

## 3. Content density modes

Lock the deck's density mode before laying out slides:

| Density mode | Best for | Layout & copy budget |
| --- | --- | --- |
| **Low density / speaker-led** | Keynotes, conference talks, live pitches | **1 idea per slide**, oversized headline/metric or full-bleed visual, generous negative space, **1–3 short bullets max**; add more slides instead of crowding |
| **High density / reading-first** | Async executive reviews, architecture memos, handouts | Self-contained slides, structured 2-column grids, annotated diagrams, or compact tables; **4–8 bullets or 4–6 structured blocks max** with deliberate hierarchy |

Alternate slide silhouettes (statement → full-bleed visual/diagram → split comparison → structured data table → metric callout) — never repeat "title + 3 identical rounded cards" across consecutive slides.

## 4. Safe modification rules (enhancing an existing deck)

When editing an existing HTML deck:

1. **Count elements before adding**: check current bullet/card count against the active density mode before inserting copy or imagery.
2. **Adding an image to a full slide**: move the image to a dedicated slide or trim adjacent text first — never crush existing blocks to make room.
3. **Proactive splitting**: if an addition causes overflow or drops body copy below readable scale, split into continuation slides automatically and inform the user.
4. **Verify at two viewports**: capture and inspect the deck at `1280×720` (16:9 laptop/projector) **and** one narrow phone viewport (e.g., `390×844`) to confirm uniform 16:9 letterboxing, zero clipping, and zero overlapping panels (`rendered`), alongside `node scripts/check-deck-diagram.mjs <deck.html> --mode deck` (`static`).
