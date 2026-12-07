# Framer & sticky-scroll scene extraction

Use when cloning, porting, or reverse-engineering Framer-generated pages, Lenis smooth-scroll sites, pinned/sticky scroll chapters, or multi-layer animated web experiences into clean framework code.

## 1. Framer DOM & asset inspection traps

1. **Duplicate breakpoint trees**: Framer frequently renders separate desktop and mobile DOM subtrees and hides the inactive one with CSS breakpoint classes. Always inspect **visible computed styles** at each target viewport — never blindly copy hidden sibling nodes.
2. **Semantic naming over generated hashes**: use `data-framer-name` attributes to identify logical sections and components; ignore generated hash classes (`framer-1abc2de`) — they are compiler output, not component architecture.
3. **Hydration & reveal settlement**: wait for hydration and scroll through the entire page before capturing — full-page screenshots taken at `y = 0` often leave offscreen scroll-reveal blocks stuck at `opacity: 0`.
4. **Actual bytes & MIME verification**: Framer CDN image URLs commonly end in `.png` while serving `image/avif` or `image/webp`. Inspect `currentSrc`, actual response `Content-Type`, intrinsic dimensions, and `object-position` crop before saving locally.
5. **Font weight truth**: verify each loaded font file's actual weight/style before writing `@font-face` — mistaking a static Medium (`500`) file for a variable family makes all body copy look too heavy.
6. **Standalone SVG dependencies**: exported inline SVGs may depend on ancestor CSS classes, shared `<defs>`/`<symbol>` blocks, custom fonts, or external `@keyframes`. Ensure standalone SVG files declare `xmlns="http://www.w3.org/2000/svg"` and verify they render via `<img>` as well as inline.
7. **CMS grids & filters**: visit every supplied CMS filter/category route and exercise interactive filters — capturing only the initial unfiltered list misses dynamic routing and filter state.

## 2. Motion driver classification

Identify what drives each animated region before writing code:

| Motion driver | What to measure | Clean implementation |
| --- | --- | --- |
| **Time** | Cycle duration, pause/dwell, direction, loop seam | CSS `@keyframes`, `<video>`, or controlled WAAPI/motion loop |
| **Scroll reveal** | Entry threshold, start/end transform/opacity, whether it replays on reverse scroll | `IntersectionObserver` + CSS transitions (or `animation-timeline: view()`) |
| **Continuous scroll** | Outer scroll-track height (`vh`/`px`), sticky pin duration, per-layer parallax speeds, release point | Scroll progress (`0 → 1`) driving CSS variables or motion timeline |
| **Click / hover** | Alternate state content, easing/duration, dismissal trigger | Framework state + CSS/WAAPI transitions |
| **Pointer / canvas** | Cursor tracking lag/damping, renderer type (Canvas2D / WebGL / SVG) | Matched renderer or explicitly disclosed approximation |

### Sticky / pinned scenes & Lenis smooth scroll
- A pinned scene requires **outer scroll-track distance + sticky container + release behavior**, not just `position: sticky` on a short box. Measure the parent wrapper's exact height relative to `100vh`.
- Check for Lenis smooth scrolling (`html.lenis` or `window.lenis`) and read its live options (`lerp`, `duration`, `smoothWheel`) rather than guessing scroll inertia.
- Clean up all `requestAnimationFrame`, `ResizeObserver`, and scroll listeners on component unmount.

## 3. Verification across motion states

- Compare source vs local build in **initial**, **mid-transition/active**, **settled**, and **reverse-scroll** states at identical scroll offsets.
- Exercise controls *during* motion and navigate away/back to catch stuck opacity or locked scroll states.
- Confirm animations never create horizontal overflow (`scrollWidth > innerWidth`) or permanently hide content when `prefers-reduced-motion: reduce` is enabled.
- Disclose any unimplemented shader/canvas effect honestly instead of presenting a static frame as working parity.
