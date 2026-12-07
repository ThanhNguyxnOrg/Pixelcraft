# Reference website replication & fidelity protocol

Use when rebuilding or porting an existing web page or multi-page site into clean, editable local code (matching real content, assets, responsive rules, and interactions). Screenshots, iframes, and minified production bundles are **references**, never the implementation.

## 1. Map ownership & routes first

Before writing components, record a concise **source-to-local route map**:

- **Preserve source pathnames** when replicating multiple routes from one origin; treat query/fragment variations as states of the same route rather than duplicate pages.
- **Protect existing routes**: never silently overwrite authored routes or global styles; when extending an existing app, scope new fonts, CSS variables, and layout shells cleanly.
- **Escape framework-conflicting segments**: URL segments containing `_`, `@`, `[...]`, or `(...)` can collide with Next.js/file-router syntax — escape them using the framework's supported mechanism and verify the live requested URL.

## 2. Rule-over-sample observation

Treat every single-viewport observation as one sample of an underlying **rule**:

1. **Read declared rules, not one static pixel snapshot**: inspect computed styles, CSS custom properties, `@media`/`@container` breakpoints, and live library options.
2. **Sweep dimensions**: inspect desktop, mobile, **wider than the design** (e.g., `1920px` to verify gutter growth vs container cap), and short viewport heights.
3. **Drive with real visitor inputs**: use real `wheel`, `touch`, `keyboard`, and `pointer` events — programmatic `window.scrollTo` bypasses smooth-scroll listeners and wheel-driven scenes.
4. **Classify every motion trigger**: distinguish **scroll-driven**, **click-driven**, **hover-driven**, and **time-driven** changes. Replacing a scroll-linked pinned scene with a click carousel is a different product.
5. **Scroll top-to-bottom before capturing**: trigger lazy-loaded images, sticky/pinned reveals, and below-the-fold sections; label saved reference captures with viewport, scroll position, and active state.

## 3. Real asset & link fidelity

- **Use the source's actual assets and fonts** (when licensed/permitted): a same-named substitute from another font foundry or icon pack shifts line wrapping and optical weight.
- **Track `source URL → local asset path`** and inspect actual MIME type and intrinsic dimensions — a URL ending in `.png` frequently serves `image/avif` or `image/webp`.
- **Inspect layered media** before rebuilding a graphic as HTML/CSS (check whether a visual is a composite of video, SVG mask, and foreground PNG).
- **Preserve outbound links**: rewrite in-scope routes to local paths; leave out-of-scope links pointing to the real destination and disclose them clearly. Every visible control must perform the action it promises.

## 4. Priority repair order (Compare → Repair → Repeat)

Open source and local builds at the **identical viewport, scroll position, and interaction state** after fonts, media, and reveal animations settle. Fix the largest structural differences first:

1. **Geometry & section presence** (missing sections, wrong column count, container max-width)
2. **Layering & z-index** (sticky headers, overlapping media, backdrops)
3. **Typography & wrapping** (font family, weight, tracking, line breaks)
4. **Asset crop & focal point** (`object-fit`, `object-position`, aspect ratio)
5. **Spacing & surface polish** (padding rhythm, borders, shadows)
6. **Motion & reverse scroll** (compare animated regions in `initial`, `active`, `settled`, and **reverse-scroll** states)

Exercise the real local workflow (route transitions, mobile menu, tabs/accordions, carousel bounds, media controls, zero console errors, zero horizontal overflow). Never call an unchecked build "pixel-perfect" — report exact remaining visual or behavioral deltas alongside `rendered` captures.
