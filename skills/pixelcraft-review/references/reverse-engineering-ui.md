# Reverse-engineering an interface

Read when asked to explain how an existing page, component, interaction, or screenshot achieves its look or feel, or to extract its underlying design system before rebuilding or critiquing it.

## Core rule: separate measured facts from inference

Never present visual guesswork as measured CSS or runtime truth. Tag every claim with Pixelcraft's evidence labels:

| Source available | Allowed label | What you can claim |
| --- | --- | --- |
| Live DOM / computed styles / DevTools / Playwright | `rendered` | Exact computed font sizes, spacing, `z-index`, `transform`, `transition`, `backdrop-filter`, bounding boxes, and scroll/pointer listeners |
| Local source code / stylesheets / tokens | `static` | Declared tokens, component hierarchy, media queries, animation keyframes, and conditional states |
| Screenshot or video only (no DOM/source) | `model-judgment` | Visual hierarchy, estimated proportions, apparent lighting/material cues, and *hypothesized* CSS/JS mechanisms (explicitly labeled as estimates) |

## Four investigation modes

### 1. Find the exact effect (live browser or source)

When isolating a specific interaction or visual trick (glass refraction, sticky reveal, magnetic button, shared-element morph, scroll-linked parallax):

1. **Locate the painted layer**: identify which element actually moves, clips, blurs, or paints (`overflow: clip`, `clip-path`, `mask-image`, `backdrop-filter`, `mix-blend-mode`, `::before`/`::after` pseudo-elements, or `<canvas>`/`<svg>`).
2. **Trace the trigger**: determine whether the effect is driven by CSS state (`:hover`, `:focus-visible`, `:has()`, `@starting-style`), scroll (`animation-timeline: view()` / `IntersectionObserver` / scroll listener), pointer coordinates (`--x`/`--y` CSS variables), or a JS physics loop (`requestAnimationFrame` / spring library).
3. **Capture the parameters**: record exact easing curves (`cubic-bezier(...)` or spring `stiffness`/`damping`/`mass` / `duration`+`bounce`), `transform-origin`, stagger offsets, and layer promotion (`will-change`, `contain`).
4. **Check the fallback**: inspect `prefers-reduced-motion: reduce`, narrow viewports, touch input (`@media (hover: none)`), and dark/light theme overrides.

### 2. Read the design system

Extract the structural grammar before looking at surface decoration:

| Dimension | What to extract |
| --- | --- |
| **Grid & container** | Max content width, column count, gutter, outer margin ramp across breakpoints, alignment anchors |
| **Type scale** | Font families (loaded vs fallback), size/line-height/tracking pairs per role (`display`, `h1–h3`, `body`, `caption`, `mono`), `tabular-nums` usage |
| **Surface & depth grammar** | Background → elevated surface contrast steps, border strategy (`1px` hairline vs shadow-only vs tonal step), corner radius scale (and concentric nesting) |
| **Color roles** | Neutral ink ramp, primary accent frequency (area % of viewport), semantic status colors, dark-mode surface inversion rules |
| **Motion signature** | Dominant duration band (e.g., `150–220ms` crisp vs `300–450ms` editorial), easing family, what animates vs what snaps instantaneously |

### 3. Deconstruct from an image or video only

When only a screenshot or recording is provided:
- **Anchor on ratios, not invented pixels**: describe type hierarchy as ratios (e.g., display ~2.5× body), section rhythm as relative multiples, and alignment edges explicitly.
- **Name the structural skeleton first**: layout topology (split, editorial stack, dense rail+canvas), containment mode (borderless, hairline, tonal, elevated), and negative-space distribution.
- **State uncertainty openly**: mark exact font names (unless unmistakable), hex codes (unless sampled from pixels), and animation curves as `model-judgment` estimates.
- **Scrub video frame by frame**: when analyzing a screen recording, note which elements start moving first, whether opacity and transform finish together, and whether exit is faster than entry.

### 4. Browser-free fallback

When no live browser or Playwright runtime is available:
1. Inspect stylesheets, token files, layout wrappers, and component templates directly (`static`).
2. Trace class composition and CSS cascade order (including utility overrides and media queries).
3. Explicitly list what cannot be verified without rendering (actual webfont metrics, computed wrapping, subpixel clipping, GPU compositing, and real frame pacing) as `not-checked`.

## Output template

Keep reverse-engineering notes actionable so an engineer can reproduce or critique the pattern immediately:

```markdown
### Mechanism summary
- **Surface / target**: <URL, file:line, or screenshot>
- **Evidence**: `rendered` | `static` | `model-judgment`

### How it works
1. **Structure**: <DOM/layer hierarchy>
2. **Visual treatment**: <exact or estimated CSS/tokens>
3. **Trigger & timing**: <event/scroll/state + curve/duration>
4. **Edge cases & accessibility**: <reduced motion, keyboard, touch, narrow width>

### Trade-offs & reproduction notes
- <What breaks if copied naively; what to adapt for the target system>
```
