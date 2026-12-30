# Scroll and progression choreography

This reference defines the **surface-independent UX contract** for scroll-coupled and stepped narrative progression. For browser-specific implementation APIs (CSS Scroll-Driven Animations, `IntersectionObserver`, `position: sticky`, or GSAP ScrollTrigger), coordinate with `pixelcraft-web`; for native scroll-offset choreography, coordinate with `pixelcraft-mobile` or `pixelcraft-desktop`.

## Synchronization model matrix

Choose the simplest coupling that communicates the story without fighting user control:

| Coupling model | User-experience role | When to choose | When to avoid |
|---|---|---|---|
| **Normal flow (unpinned)** | Standard continuous reading with inline visuals | Default for articles, docs, and narrow mobile viewports | Only when side-by-side persistent artifact comparison materially aids comprehension |
| **Threshold-activated stages** | Discrete chapter transitions when each section enters reading focus | Step-by-step diagrams, chart filter changes, highlighted callouts | Smooth scrub physics that require frame-by-frame interpolation |
| **Sticky artifact + flowing prose** | One persistent visual stays anchored while explanatory steps scroll alongside | Artifact + annotations, data narratives, product anatomy | Short viewport heights where the pinned visual crowds out readable text |
| **Continuous progress scrub** | Visual transformation tracks user scroll offset proportionally inside a bounded stage | Controlled before/after reveals, bounded timeline/camera progression | Multi-screen forced scrub walls where users lose scroll speed intuition |
| **Explicit stepped controls** | Previous / Next / Chapter selector controls change stage without scroll hijacking | Accessibility fallback, touch carousels, keyboard-first inspection, embedded frames | Never omit as an escape hatch on complex interactive stages |

## Behavioral contract

- **Scroll is read-only input**: Never hijack wheel inertia, touch momentum, scrollbar dragging, PageUp/PageDown, or Back/Forward history.
- **Bounded pinning**: Every pinned visual stage has an unmistakable entry, a bounded duration, and a clean release back into normal flow. Never nest pinned stages inside each other.
- **Anchor-driven state**: Derive chapter state from semantic chapter identifiers/anchors, not brittle raw pixel offsets that break on font load, text zoom, localization expansion, or viewport resize.
- **Bidirectional fidelity**: Scrolling backward, jumping via table-of-contents links, or resizing mid-chapter must settle immediately into the accurate visual state for the visible chapter.
- **Viewport-height budgeting**: Short landscape viewports (e.g., 1280×600 laptops, split-screen tablets) fail pinned layouts faster than narrow widths—test height constraints explicitly and release pinning when the visual plus caption cannot fit comfortably.

## Narrow-viewport and compact fallback

- Prefer linear chapters with inline static or compact interactive visuals on phones and narrow split panes.
- If offering a horizontal step sequence, expose explicit Previous/Next buttons, visible step indicators (`2 of 6`), keyboard arrow controls, and direct chapter links—never scale down a wide desktop pinned canvas into an illegible thumbnail.

## Seamless continuous-world & layered depth rules

When a narrative commits to a **continuous-world** or **layered-depth** stage instead of discrete chapters, prevent the most common visual seams and contrast failures regardless of runtime (GSAP, Motion, CSS Scroll-Driven Animations, or vanilla JS):

- **Single fixed stage + `svh` landing runway**: Mount all legs inside one `position: fixed` stage driven by a single scroll spacer of `(sum(legWeights) + 1)` measured in `svh` (or resolved pixels). The `+ 1` viewport guarantees the final leg has room to settle instead of terminating at scroll-end.
- **One-sided crossfade (no background flash)**: At leg boundaries, fade the incoming leg `0 → 1` on top while holding the outgoing leg at `1.0` underneath; drop the outgoing leg to `0` only after it is completely covered. Never crossfade both simultaneously (which bleeds the page ground through the seam) and never swap `<video src>` mid-flight (which flashes a black frame).
- **Plateau copy windows & bounded drift**: Opening hero copy starts visible at `scrollY = 0` (never fades in over a blank first frame). Mid-track copy uses a **plateau window** (ramp in → flat `opacity: 1` hold → ramp out) so readers never land on half-faded headings. Cap vertical copy drift to `≤ 4vh` across its window so it reads as an overlay rather than a second scrolling page; enable `pointer-events` only when `opacity > 0.5`.
- **Sibling scrims, never child pseudo-elements**: Mount contrast scrims/plates as **siblings** of the text layer, never as `::before`/`::after` on the copy element itself, so composited-frame contrast checks and opacity fades do not hide or double-multiply the scrim.
- **Layered hero depth with static fallback**: Build depth from a clean background plate (with the extracted subject rebuilt behind it so motion never exposes a duplicate or hole), genuine alpha foreground cutouts (inspect alpha + remove matte halos/color spill), shared contact-point pivots (so scaling never makes a grounded subject float), and semantic HTML typography between planes. Load all required scene layers atomically before switching off the complete poster fallback, and keep the layered depth readable in the static composition under `prefers-reduced-motion: reduce`.
- **Natural-flow progress & reset hygiene**: Never divide scroll progress by `elementHeight - viewportHeight` when the two can be equal (causes a 1 px jump on natural-flow heroes); map natural-flow motion across an explicit visible interval. When resetting CSS rotation on mobile breakpoints, use valid angle units (`rotate: 0deg`, not `0`).
- **Stateful visitor agency**: When an experiential or narrative page includes interactive presets, filters, or configurators, carry the visitor's chosen state into downstream examples, exports, or CTA inputs rather than resetting to a generic blank CTA.

## Dimensional hero layer contract (hero-led Persuade / Experience surfaces)

When a marketing or experiential surface commits to a layered hero (never required on operational dashboards, dense tools, or explicit static/editorial directions), lock this plane contract **before** creating or requesting visual assets so planes separate cleanly in any runtime (CSS `position: sticky` + `transform`, GSAP ScrollTrigger, Motion, or Three.js/R3F):

| Plane | Asset & depth role | Independent movement | Contact & occlusion rule |
|---|---|---|---|
| **Far environment** | Clean background plate with extracted subject removed and rebuilt behind it | Smallest displacement | Never expose a duplicate subject or empty hole when foreground shifts |
| **Midground** | Architecture, terrain, or product surface establishing scale | Moderate displacement | Anchors horizon and spatial scale |
| **Focal subject** | Real product, genuine alpha cutout (edges verified on light + dark), or 3D object | Deliberate travel/scale/rotation | Shares a contact-point pivot with its support so grounded objects never float |
| **Near foreground** | Framing detail or translucent/cutout element | Strongest restrained displacement | Frames the subject without obscuring the primary headline or CTA |
| **Atmosphere** | Subtle light, mist, or grain (optional) | Slow independent drift | Adds plane separation without washing out contrast |
| **Typography & controls** | Semantic HTML (or native text nodes) between or above planes | Stable or plateau-staged | Full headline and primary action remain readable at rest, on mobile, and under `prefers-reduced-motion: reduce` |

- **Art-direct narrow viewports separately**: recompose crop, focal anchor, type scale, and travel on `360×640` / `390×844` rather than scaling the desktop composition down uniformly.
- **Additive pointer response only**: fine-pointer parallax is optional enhancement, never a prerequisite for comprehension, and never requests native pointer lock.

## Do/don't pairs

| Do | Don't |
|---|---|
| Keep native scroll physics intact and observe position passively | Intercept wheel/touch events to enforce fake momentum or scroll locks |
| Derive visual state from semantic chapter IDs and deep links | Hardcode magic pixel offsets (`y > 2400`) that drift on text resize |
| Fall back to stacked inline visuals on narrow or short viewports | Pin a 500 px diagram inside a 560 px tall laptop window |
| Provide chapter jumps and a skip-section link | Force readers to scrub through 8 screens to reach the summary |
| Use one-sided crossfades and sibling scrims on continuous stages | Fade both legs through the page ground, swap `video.src`, or nest scrims in `::before` |

## Scroll-driven scene patterns

Use only when spatial progression clarifies the subject (never as mandatory ornament on Operate screens):

- **Frame-film scrubbing:** map normalized scroll progress (`0 → 1`) to pre-decoded image sequence frames or canvas redraws; keep frame `0` legible before scroll begins and provide a static poster + reduced-motion fallback.
- **Multi-layer parallax:** shift background, subject, and callout layers at bounded relative rates using compositor-only `transform` (`translate3d`); cap displacement so text never collides with imagery.
- **Self-drawing SVG paths:** drive `stroke-dashoffset` from chapter progress to trace mechanisms, routes, or timelines; pair with plain-text step captions so meaning does not depend on animation.
- **Horizontal reel scrubbing:** translate a bounded horizontal gallery inside a sticky container only when chronology or side-by-side comparison benefits; expose explicit Prev/Next buttons and deep-linkable anchors.

## Interactive visual explainer pattern

When the brief asks to *explain how a system, machine, or algorithm works*, prefer a playable explainer over a static wall of text:

1. **Choose the smallest honest engine:** 3D cutaway / physical simulation (e.g., Three.js) for spatial mechanisms; 2D interactive instrument / state flow (SVG or Canvas) for algorithms, protocols, and abstract systems.
2. **Expose real controls & telemetry:** bind 2–4 domain sliders/toggles directly to the running model and display live computed readouts (`tabular-nums`) rather than hardcoded examples.
3. **Add step-through + "Now You Try" verification:** pair concise chapters with one concrete challenge prompt where the user adjusts controls to hit a target state verified directly against the live simulation.
4. **Keep fallback accessible:** provide text explanations for every step, optional narration/captions (never audio-only meaning), and a deterministic static frame under `prefers-reduced-motion`.
