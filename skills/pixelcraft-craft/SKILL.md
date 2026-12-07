---
name: pixelcraft-craft
description: Applies high-craft visual design decisions across platforms. Use when choosing typography, color systems, layout, composition, spacing, motion, imagery, icons, density, or visual hierarchy for any UI surface. Translates a committed direction into concrete typographic scales, OKLCH color roles, grid/rhythm, accessible motion, and imagery/icon rules without assuming a web framework.
license: MIT
metadata:
  version: 0.1.0
---

# Pixelcraft craft

Craft is controlled decision-making under constraints. Apply the committed direction card and existing project tokens first; do not restyle by default.

## References

- Read [references/typography.md](references/typography.md) when selecting type (`≤ 2` families + `1` mono), setting `45–75ch` prose measure, preventing hover/selected `font-weight` jitter, enforcing tabular numerals (`B6`), `U+2212` minus, real typographic punctuation (`“ ”`, `…`, `–`, `×`, `&nbsp;`), positive-paired prose/eyebrow/em-dash refusals, or handling script fallbacks.
- Read [references/color.md](references/color.md) when building OKLCH ramps, deliberate restrained palettes, dark-surface `+5–8%` lightness steps & `1px` specular edges (`B4`), hue-tinted shadow-ring edges, single-mechanism framing & `backdrop-blur` caps, `5–10%` anti-banding noise/grain, vibrancy fallbacks, or checking WCAG + APCA contrast.
- Read [references/color-journey.md](references/color-journey.md) when a palette feels flat or generic, building one-accent systems with hue-tinted neutrals, `in oklch` gradients, scroll-driven color with synced text, or running `scripts/palette-forge.mjs` for ramps and contrast evidence.
- Read [references/layout.md](references/layout.md) when designing grids, **Anti-Boxiness Separation Craft** across stacks (Modes 1–5), optical icon centroids & concentric corner radii (`B2`), invisible hit-slop, Safe Triangle submenus & slider pointer capture (`B5`), or responsive adaptation.
- Read [references/layout-quality.md](references/layout-quality.md) before accepting a layout or judging rendered spacing/complexity.
- Read [references/motion.md](references/motion.md) when calibrating motion via the Delight-Impact Curve & instant subsequent tooltips (`B1`), spinner anti-flicker, press compression & icon cross-fade, subtle exits (`B3`), critically-damped easing & live-telemetry dot rules, interruptible Apple Gesture Physics, 3-state flicker-free theme switching, or reduced-motion paths.
- Read [references/imagery-icons.md](references/imagery-icons.md) when framing media with `1px` `10%` inset outlines, using purposeful brand-aligned graphics without decorative noise, replacing sparkle AI clichés with concrete capability icons, or building unified icon systems.

## Operating rules

1. Translate the committed `.pixelcraft/direction.md` contract and `.pixelcraft/tokens.json` into a small set of repeatable decisions. If every component is special, nothing is.
2. Use semantic roles rather than raw values: surface/ink/accent/state/data; display/body/ui/caption/data type (`≤ 2` font families + `1` mono unless brief-justified; `45–75ch` reading measure); spacing rhythm; motion intent.
3. Preserve existing project tokens and component conventions unless explicitly asked to redesign them.
4. Test choices against real content: long and short strings, empty/error/loading states, dark/light themes, text scaling, RTL/script coverage, and the actual input modality.
5. Let mode control intensity. Operate prioritizes scanability and consistency; Persuade/Experience can carry stronger composition and imagery; Communicate must survive constrained renderers.
6. Do not use decoration to hide missing hierarchy, and do not confuse minimalism with simplicity: strip the unnecessary so the core task shines, while keeping helpful context visible rather than burying common actions behind hidden menus. Establish position, scale, weight, spacing, and grouping first.
7. Keep platform translation idiomatic: CSS pixels are not pt/dp/sp/native units; desktop windows are not mobile screens; terminal cells and email clients are not browsers.
8. Measure a craft choice in its own units: text scaling or terminal cells for hierarchy, actual output/client crop for geometry and color, and input-to-feedback or frame stability for motion. A web corpus range is not a quota for native or exported surfaces.
9. Commit to the brief's page-scale color strategy (`Restrained`, `Committed`, `Full Palette`, or `Drenched`), avoid over-indexed reflex fonts on expressive surfaces without a concrete non-association reason, respect `Tech` vs `Place/Physical` media discipline, and ship authored raster/3D plates instead of crude inline SVG approximations (`pixelcraft-direction` calibration rules).

## Studio Invisible Craft (`B1–B6`)

| Law | Mandatory micro-craft bar | Reference |
|---|---|---|
| **`B1` Frequency & Delight-Impact Curve** | `0` animation on `100+/day` & keyboard-initiated actions (`0ms` instant subsequent tooltips `data-instant`); `150–300ms` spinner delay + `300–500ms` hold preserving width; delight reserved for rare ceremonial moments | `references/motion.md` |
| **`B2` Optical alignment & concentric radii** | `+1–2` unit optical centroid offset on asymmetric glyphs (play, chevron, arrow), concentric radii (`R_outer = R_inner + padding`, clamped `≥ 0`), balanced vertical text padding | `references/layout.md` |
| **`B3` Tactile physics, subtle exits & theme switch** | Trigger-anchored `0.95→1.0` overlays, lighter partial-travel exits (`100–130ms`), press compression (`scale(0.97)`), icon scale+blur cross-fade, interruptible live-value Apple Gesture Physics (independent X/Y springs, velocity blending, rubber-band, `>0.11` momentum dismiss), flicker-free 3-state theme switching | `references/motion.md` |
| **`B4` Luminance elevation, shadow-rings & grain** | Dark `+5–8%` OKLCH `L` steps & `1px` specular edges (`7–12%` white), hue-tinted shadow-ring edges (`1px` ring + contact + ambient on floating overlays), `5–10%` static anti-banding noise on large dark/subtle gradients, `1px` `10%` inset photo/avatar outlines, deliberate color restraint, opaque reduced-transparency fallback | `references/color.md` |
| **`B5` Forgiving pointer & touch mechanics** | `+6–10` unit invisible hit-slop around compact `24–28` unit icons, Safe Triangle diagonal submenu corridor (or `120–180ms` grace), pointer capture + multi-touch guard on drags/sliders + `Shift`/arrow fine-step | `references/layout.md` |
| **`B6` Optical tracking, tabular numerals & typography** | Size-specific tracking & inverse leading (tighten tracking and leading on large display type; loosen slightly on small body/UI text; build hierarchy from coupled `weight + size + leading`), cross-platform tabular figures (`tnum`) on counters/timers/prices/tables, zero hover/selected `font-weight` layout jitter, and true glyphs (`−` `U+2212`, `“ ”`, `…`, `–`, `×`, `&nbsp;` for units/shortcuts) | `references/typography.md` |

## Anti-boxiness separation & positive-paired neo-slop refusals ("Do X instead of Y")

Execute the committed Containment Mode from `.pixelcraft/direction.md` across stacks without untouched library defaults or decorative noise. Always apply positive replacements so banning one cliché never rebounds into another:

| Do (positive craft replacement) | Instead of (neo-slop defect) | Reference |
|---|---|---|
| Separate groups with whitespace proximity, `1px` hairlines, tonal surface shifts, asymmetric split specimens, or Mode 5 selective containers strictly for clickable/draggable/comparable items | Box-soup card-in-card nesting, boxed wrappers around static prose or KPIs, and tinted `40×40` icon card grids | `references/layout.md` |
| Pick **either** a crisp `1px` hairline border **or** directional surface/shadow elevation on flat content containers (reserve `B4`'s `1px` low-alpha ring + contact + ambient shadow for floating interactive overlays) | Hairline `1px` border + wide soft drop shadow ("ghost card" double-framing) on ordinary content cards | `references/color.md` |
| Use crisp critically-damped easing (`ζ ≥ 0.85`) or brisk `ease-out` on utilitarian buttons, menus, and dialogs | Bounce or elastic overshoot easing (`animate-bounce`, overshoot `cubic-bezier`) on operational controls | `references/motion.md` |
| Reserve live pulsing indicators strictly for verified active telemetry (live stream, WebSocket, recording) paired with accessible status text | Decorative pulsing dots (`animate-ping`) on static badges, version pills, or launch banners | `references/motion.md` |
| Cap translucency at `1–2` functional foreground chrome layers over rich media, paired with solid `prefers-reduced-transparency` fallback | `backdrop-blur` overload (`>= 4` glass panels per view) or cargo-cult glassmorphism without layered context | `references/color.md` |
| Set body prose ragged-end (`text-align: start`)—or enable `hyphens: auto` with valid `lang`—and use natural sentence case (`<= 4` words max for tracked uppercase metadata) | Justified prose without `hyphens: auto` (creating whitespace rivers) or all-caps body paragraphs | `references/typography.md` |
| Let heading scale, weight, and spacing announce sections, and write direct prose using periods, commas, colons, or structured lists | Eyebrow label spam (`>40%` of sections), `"Stop X. Start Y."` antithesis copy, or heavy em-dash overuse (`>= 4` in short UI copy) | `references/typography.md` |
| Pair AI/assisted controls with concrete capability verbs (`Summarize diff`, `Generate SQL`) and a domain-coherent icon from the unified icon system | Sparkle AI icon clichés (`✨`), emoji-as-icons, untouched starter zinc skins, or ambient purple-pink mesh/border-beam glows | `references/imagery-icons.md` |

## Scroll-Craft & Experiential Choreography (Tier 3 / Flagship Persuade & Experience)

When `.pixelcraft/plan.md` commits to **Cinematic / Scroll-Craft** (or an `Experience` / flagship `Persuade` surface), apply these front-line rules alongside `B1–B6`—do not fall back to passive opacity fade-up slideshows:

1. **Feeling curve & one engineered peak:** Define a distinct emotion per act before authoring motion (two adjacent acts with the same feeling means one is filler) and commit to **one deliberate peak** given silence in front of it, the largest scroll span, and the focal visual budget (*"A page with three peaks has none"*). Validate it with the **Tell-Someone Test** (*"it's the site where ___"*—an experience that happened to the visitor, never a device name).
2. **Continuous scroll-scrubbed morph & Cue Contract:** Drive real visual geometry (`<canvas>` particle/pixel/vector morphs, `SVG` `pathLength` interpolation, `clip-path` wipes, or kinetic type scale) continuously from scroll progress `0 → 1` (`scrub`). Inside pinned acts (`span >= 1.2`), enforce the **Cue Contract**: opening/hero beats **greet at `p = 0`** (`opacity: 1` on arrival), consecutive beats overlap by `~15%` and hold a **full-opacity plateau** (never a 1-pixel triangle peak), and **only the final act holds** so middle pinned acts never bleed under sticky chrome.
3. **Full-bleed `100svh` pinned centerpiece & Multi-Plane Hero Depth:** Commit at least one full-viewport pinned chapter on desktop (`>= 1024px` + `prefers-reduced-motion: no-preference`) with a single dominant editorial headline and sibling scrim—never a cramped sidebar of tiny cards. For hero depth, layer background, focal subject, and foreground planes at small differential scroll rates (`10–30%` apart) with anchored contact points while **primary copy always rides at `1x`** and mobile is art-directed separately. On narrow viewports and `prefers-reduced-motion: reduce`, degrade cleanly to a static non-pinned editorial stack (zero scroll trap).
4. **Restrained pointer, kinetic & counter craft:** Reserve **magnetic CTAs** (`0.2–0.35` spring pull, `(hover: hover) and (pointer: fine)` only) strictly for primary CTAs without stacking conflicting transforms (`magnet` + `parallax` + `cue`) on the same DOM node. Use **descender-safe masks** (`g, y, p, j` bottom clearance after `document.fonts.ready`) on kinetic line reveals (max 1 per act). Animate **verified real-number counters** once on entry with a hard **cubic ease-out** (`1.2–1.8s`, `tabular-nums`, instant final value under reduced motion; never invent metrics).
5. **Ruthless chrome deletion, pan-overflow & GPU budget:** Strip redundant boxes, floating badge clutter, and decorative text strips so typography and the centerpiece own the viewport. For horizontal `pan` rails, measure `rail.scrollWidth - innerWidth` on desktop to guarantee healthy positive overflow (zero dead scroll) and provide a native `overflow-x: auto` or stacked fallback under reduced motion. Animate only `transform`, `opacity`, `clip-path`, or `<canvas>`/`WebGL` (never `transition: transform` on scroll-parallaxed planes, never hijack native `wheel` scrolling, and never animate layout properties).

## Pre-submit checklist

- [ ] First fixation point and 5-second scan path are established by scale, position, spacing, and contrast (`≤ 2` font families + `1` mono; `45–75ch` prose measure; deliberate color restraint).
- [ ] Committed Containment Mode (`1–5`) executed cleanly across the target stack: zero card-in-card nesting, zero boxed static prose/KPIs, and zero adjacent sections sharing the same container archetype.
- [ ] All positive-paired neo-slop refusals honored: zero ghost-card double-framing, zero utilitarian bounce/elastic overshoot, zero decorative pulsing dots, `<= 2` `backdrop-blur` layers per view, zero unhyphenated justified or all-caps prose, `<= 40%` section eyebrows, zero sparkle AI icon clichés, and zero heavy em-dash chains.
- [ ] Exactly one subject-derived signature element carries expression; surrounding chrome and unified icon stroke/corner language stay quiet for the mode.
- [ ] All color, type, spacing, elevation, and motion decisions map to semantic roles/tokens—zero untouched starter defaults or arbitrary raw-value sprawl.
- [ ] Invisible Craft `B1–B6` verified: Delight-Impact timing, spinner anti-flicker & `data-instant` tooltips; optical centroids & concentric radii; press compression, subtle exits, interruptible Gesture Physics & flicker-free 3-state theme switching; dark elevation, hue-tinted shadow-rings, anti-banding grain & `1px` `10%` inset media outlines; hit-slop, Safe Triangle & pointer capture; tabular numerals, stable interactive weights & true punctuation.
- [ ] Composition, type measure, and density adapt cleanly across narrow, wide, text-scaled (`200%`), RTL, dark/light, reduced-motion, and reduced-transparency states.
- [ ] Purposeful brand-aligned imagery and unified icons break walls of text with zero decorative visual noise and verified commercial provenance (real, licensed, generated, or visibly marked user-requested placeholder).
- [ ] Every visual-craft claim is labeled with its actual evidence (`rendered`, `static`, `model-judgment`, or `not-checked`).
