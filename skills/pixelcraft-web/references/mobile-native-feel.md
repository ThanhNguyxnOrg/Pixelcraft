# Mobile-web native feel (platform-layer polish)

Use this reference whenever a web app or responsive site must feel like an installed native app on phones—not a website trapped in a mobile browser. Every fix below lives at the CSS/meta platform layer; reach for JavaScript only when CSS cannot express the capability.

## Symptom-to-fix table

| Mobile-web tell | Platform-layer fix | Scope & caveat |
|---|---|---|
| Hover state sticks after tap | Gate every `:hover` inside `@media (hover: hover) and (pointer: fine)` | Always pair with `:active` so touch still gives press feedback |
| Gray/blue flash on tap | `html { -webkit-tap-highlight-color: transparent; }` | Mandatory to author explicit `:active` feedback on every control |
| `100vh` overflows behind URL bar | `height: 100dvh` for app shells/drawers; `min-height: 100svh` for marketing heroes | Never use `100dvh` on scrolling marketing sections (triggers mid-scroll shifts) |
| iOS Safari zooms on input focus | Set input/select/textarea `font-size: max(16px, 1em)` on narrow viewports | **Never** set `user-scalable=no` or `maximum-scale=1` (WCAG failure) |
| Taps feel laggy (`~300ms` feel) | Apply `touch-action: manipulation` + immediate `:active` pointer-down press (`scale(0.97)`) | Removes double-tap zoom delay on interactive controls |
| Pull-to-refresh hijacks vertical drag | `overscroll-behavior: none` on `html, body` (or `overscroll-behavior-y: contain` inside sheets) | Preserve native scroll physics inside ordinary articles |
| Content clipped by notch / home indicator | `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` + `env(safe-area-inset-*)` padding | Apply safe-area insets to fixed headers, bottom bars, and sheets |
| Long-press selects button text | `user-select: none` on buttons, tabs, nav items, and drag handles | **Never** apply globally to body prose, codes, or selectable data |
| Horizontal carousel fights page scroll | `touch-action: pan-y` on horizontal gesture rails/carousels | Allows vertical scroll to pass through cleanly while swiping horizontally |
| Browser status bar clashes with theme | `<meta name="theme-color" content="..." media="(prefers-color-scheme: light)">` + dark pair | Update dynamically if the app exposes a manual theme toggle |
| Looks fine in Chrome DevTools, broken on phone | Test on physical iOS Safari & Android Chrome over LAN | Label DevTools device toolbar as emulation, never hardware proof |

## Core rules

1. **Capability queries over device sniffing:** gate by `(hover: hover)`, `(pointer: fine)`, `env()`, and `dvh`/`svh`—never `navigator.userAgent` or viewport-width heuristics for touch (iPads with trackpads and touch laptops use both).
2. **Never disable pinch zoom:** fix input font size (`>= 16px`) instead of locking viewport scale.
3. **Honest hardware boundary:** Chrome DevTools device emulation cannot reproduce sticky hover, iOS rubber-banding, safe-area keyboard resizing, or `-webkit-tap-highlight-color`. Mark unverified hardware behaviors `not-checked (physical device required)` until tested on real phones.
