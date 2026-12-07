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

## 5. Production fixed-stage CSS contract

Use this baseline geometry in every fixed-stage HTML deck so viewport scaling, active-slide visibility, print-to-PDF (one 1920×1080 slide per page), and reduced-motion stay deterministic:

```css
html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; background: var(--stage-bg, #000); }
.deck-viewport { position: fixed; inset: 0; overflow: hidden; background: var(--stage-bg, #000); }
.deck-stage {
  position: absolute; left: 0; top: 0; width: 1920px; height: 1080px;
  overflow: hidden; transform-origin: 0 0; background: var(--slide-bg, #fff);
}
.slide {
  position: absolute; inset: 0; width: 1920px; height: 1080px; overflow: hidden;
  display: block; visibility: hidden; opacity: 0; pointer-events: none;
}
.slide.active, .slide.visible { visibility: visible; opacity: 1; pointer-events: auto; z-index: 1; }
img, video, canvas, svg { max-width: 100%; max-height: 100%; }
@media print {
  html, body { width: 1920px; height: auto; overflow: visible; }
  .deck-viewport, .deck-stage { position: static; width: auto; height: auto; transform: none !important; overflow: visible; }
  .slide { position: relative; visibility: visible !important; opacity: 1 !important; pointer-events: auto !important; break-after: page; }
  .deck-controls { display: none !important; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.2s !important; }
}
```

Scale `.deck-stage` on load and `resize` with:
```js
const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
const x = (window.innerWidth - 1920 * s) / 2;
const y = (window.innerHeight - 1080 * s) / 2;
stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
```

## 6. PPTX → HTML conversion pipeline

When converting an existing `.pptx` deck into a fixed-stage HTML deck:
1. **Extract faithfully first**: unpack slide order, headings, body text, tables, speaker notes, and embedded images from the `.pptx` archive (`ppt/slides/slide*.xml`, `ppt/notesSlides/`, `ppt/media/`).
2. **Preserve source truth**: keep every number, chart figure, and image intact; never fabricate bullet points or drop speaker notes.
3. **Refit to the `1920×1080` stage**: upgrade typography and visual rhythm to the committed design direction, splitting overcrowded legacy slides into continuation slides whenever they exceed the active density mode.
4. **Verify parity**: compare key slides side-by-side against the source `.pptx` PDF export at `1280×720` and a narrow phone viewport (`rendered`).

