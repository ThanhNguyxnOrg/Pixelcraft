# Motion recipe library

These recipes describe reusable behavior, not a visual template. Choose only what supports the product/story.

| Recipe | Sequence | Required fallback/test |
|---|---|---|
| Loader | Small brand mark/indicator reveals, then exits promptly after critical content is ready | Never block navigation; timeout/failure path; skip on reduced motion |
| Kinetic headline | Split short headline by line/word, masked reveal, then settle | Semantic unsplit text, selectable content, instant reduced-motion path |
| SVG stroke reveal | Draw a meaningful path as progress or narrative is explained | Static completed path and readable labels |
| Magnetic CTA | Pointer-relative translation capped to a small travel distance, with inner parallax | Ordinary button position on touch/keyboard; hit area remains aligned |
| Pointer parallax | Small transform response to pointer position | No layout shift; stop on touch, keyboard, and reduced motion |
| FLIP card/modal | Capture origin geometry, move one semantic object to destination, then restore focus on close | Focus trap/restore, Escape, scroll lock only while dialog is open |
| Navigation overlay | Open/close panel with clear focus transfer and staggered items | Keyboard, touch, Escape, no hover dependence |
| Pinned chapter | Persistent media/artifact changes as linear chapters enter | Linear reading path, direct links, short-height and reverse-scroll tests |
| Horizontal narrative | Track advances through a deliberate sequence while vertical page access remains obvious | Native sequential list/swipe alternative; keyboard controls if custom |
| Velocity marquee | Continuous track changes speed/direction with scroll velocity | Pause control, reduced-motion static strip, duplicated decorative text hidden from AT |
| Image reveal | Clip/mask or crossfade as image becomes relevant | Stable dimensions, low-motion fade/static image |
| Route transition | Brief continuity transition around route change | History/back, focus announcement, no blocked navigation |
| Elastic footer | One bounded footer mark responds to entering/leaving viewport | No constant loop; avoid bounce on operational pages |
| Progress indicator | Chapter or task progress tracks real completed/current state | Text or numeric equivalent; no false precision |
| Stateful icon | Small icon/shape communicates a real state transition | Semantic label/state remains outside the animation |
| Scroll stack (layered depth) | Consecutive chapters/cards pin and stack with subtle receding scale (`0.96–0.99`) and dim to pace long sequences | Normal stacked flow on short viewports & reduced motion; zero rotation/blur gimmicks |
| Quiet cursor spotlight | Low-opacity radial edge or surface light tracks pointer over a module to highlight focus, tinted strictly from semantic tokens | Plain resting border/surface on touch & keyboard focus; zero neon glow spam |
| Proximity dock magnification | Secondary toolbar/dock items scale subtly with pointer distance for dense compact tool strips | Keep hit-areas predictable so clicks never slip; flat fixed toolbar on touch/reduced motion |

Avoid stacking flashy demo gimmicks (scramble text, click sparks, perpetual typewriters, custom crosshair cursors, heavy blur reveals) onto ordinary product UI—keep rotation, tilt, and blur near zero unless the domain truly calls for it.

## Choreography rules

- One primary signature movement plus at most two supporting movements at the same moment unless the story requires more.
- Put essential content and controls in the DOM and visible before nonessential choreography.
- Use stagger only where order carries meaning; arbitrary delays make interfaces feel slow.
- Do not randomize a motion on every render. Seed or stabilize randomized values for deterministic QA.
- Clamp pointer displacement and velocity; cancel stale tweens on repeated input.
- Use animation for cause/effect and state, not to conceal loading or fake activity.

## Native CSS motion before JS runtimes

Prefer native browser primitives when the effect does not need JS physics or timeline callbacks:

- **CSS Scroll-Driven Animations** (`animation-timeline: view()` / `scroll()`): gate with `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`.
- **View Transitions API + Types + `view-transition-class`**:
  - Use `@view-transition { navigation: auto; }` for cross-document MPA transitions and `document.startViewTransition({ update, types: ['slide-forward'] })` for directional SPA transitions; target transition modes cleanly in CSS with **`:active-view-transition-type(slide-forward)`** instead of toggling temporary classes on `<html>`.
  - Use **`view-transition-class: card-item`** alongside unique `view-transition-name: card-42` values so every card shares one `::view-transition-group(.card-item)` animation rule without generating per-ID CSS.
  - Always feature-detect `document.startViewTransition` and bypass or simplify to instant crossfade/update when `prefers-reduced-motion: reduce` is active.

```css
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .reveal-plate {
      animation: plate-rise linear both;
      animation-timeline: view();
      animation-range: entry 10% cover 35%;
    }
  }
}

@keyframes plate-rise {
  from { opacity: 0; translate: 0 24px; }
  to { opacity: 1; translate: 0 0; }
}

/* View Transition Types + shared view-transition-class */
.product-card { view-transition-class: product-card; }

@media (prefers-reduced-motion: no-preference) {
  ::view-transition-group(.product-card) {
    animation-duration: 240ms;
    animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  }
  html:active-view-transition-type(slide-forward)::view-transition-new(page-body) {
    animation: slide-in-inline 220ms ease-out both;
  }
}
```

```ts
// Feature-detected SPA View Transition with semantic transition type
export function transitionView(update: () => void, direction: 'slide-forward' | 'slide-back') {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    update();
    return;
  }
  document.startViewTransition({ update, types: [direction] });
}
```

## React `<ViewTransition>` & shared-element failure modes

When using React `<ViewTransition>` + `addTransitionType` (or Next.js `transitionTypes`) for native transitions without a JS physics runtime:

| Interaction | Pattern | Duration | Notes |
|---|---|---|---|
| Direct toggle (expand/collapse) | `enter` / `exit` | `100–200ms` | Pair `enter` with `exit` so outgoing content never snaps away |
| Hierarchical route slide | Type-keyed `nav-forward` / `nav-back` | `150–250ms` | Place in each page component, never in a persistent layout |
| Lateral tab switch | Bare cross-fade or `default="none"` | `120–180ms` | Avoid directional slides when there is no spatial depth |
| Suspense reveal (skeleton → content) | `enter` / `exit` | `200–400ms` | Never render the same element in both fallback & content without isolating it above `<Suspense>` or pinning `view-transition-name` |
| Shared element morph (list → detail) | Unique `name={`item-${id}`}` + `share` | `300–500ms` | Only one element with a given `name` may mount at once; avoid `fade-out` exit on pages with shared morphs |
| Background revalidation / refresh | `default="none"` | `0ms` | Silent update; always set `default="none"` on `<ViewTransition>` and type maps so unrelated transitions never fire |

- **Isolate persistent chrome:** assign dedicated `view-transition-name` to sticky headers, navbars, and sidebars so they stay anchored instead of sliding with page snapshots.
- **System dark-mode & anchor hygiene:** set `color-scheme: dark` on `<html>` for dark themes, align `<meta name="theme-color">` with the page surface, style native `<select>` `background-color`/`color` explicitly for Windows dark mode, add `scroll-margin-top` on heading anchors, and honor `env(safe-area-inset-*)` on full-bleed mobile layouts.

## Scroll-Craft choreography contract (Tier 3 / Flagship Persuade & Experience)

When implementing pinned chapters, multi-plane heroes, kinetic headlines, magnetic CTAs, or real-number counters:

| Pattern | Implementation contract | Common failure to prevent |
|---|---|---|
| **Pinned chapter Cue Contract** | Minimum `span >= 1.2` viewport-heights; hero/opening beat **greets at `p = 0`** (`opacity: 1`); overlap consecutive beats by `~15%` with a full-opacity plateau; **only the final act holds** to `p = 1` | Opening screen loads blank until scrolled; middle pinned beat stays lit while un-pinning and bleeds across sticky header |
| **Multi-plane hero depth** | Layer far/mid/subject/foreground planes at small differential scroll rates (`10–30%` apart) with anchored contact pivots; keep **copy locked at `1x`**; art-direct mobile separately | Stacking `transition: transform` on parallaxed planes (causes 1-second lag behind scroll on touch); floating subjects detached from ground |
| **Kinetic line-reveal mask** | Split by line after `document.fonts.ready`; wrap each line in `overflow: hidden` with bottom descender padding (`pb-[0.06em] -mb-[0.06em]`); max 1 kinetic headline per act | Tight line-box mask clipping `g, y, p, j` descenders; character-by-character reveals turning reading into waiting |
| **Magnetic primary CTA** | Spring-interpolated pointer offset (`0.2–0.35`, clamped `<= 10px`), gated to `(hover: hover) and (pointer: fine)` and `!prefersReducedMotion`; **primary CTA only** | Applying magnet to every button on the page; stacking `magnet` + `parallax` + `cue` transforms on the same DOM node |
| **Real-number count-up** | Verified live figures only; hard **cubic ease-out** (`1 - (1 - t)^3`) over `1.2–1.8s` firing once at `>= 50%` visibility with `tabular-nums`; write final value immediately under reduced motion | Linear slot-machine ticking; re-running on scroll-up; animating invented marketing metrics |
| **Horizontal pan rail** | Verify `rail.scrollWidth - window.innerWidth >= 0.5 * window.innerWidth` at desktop widths; fall back to native `overflow-x: auto` or stacked grid under `prefers-reduced-motion` | Rail narrower than desktop viewport causing zero travel (dead scroll) while passing on mobile |
| **Text-over-media scrim** | Use targeted corner, band, or column scrims (or `mask-image` away from copy) mounted on a **sibling element**, never a child/pseudo-element of the text | Full-frame muddy overlay washing out artwork; child `::before` scrim hidden during composited-frame contrast measurement |


