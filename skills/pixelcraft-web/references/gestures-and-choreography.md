# Physical gestures & multi-element motion choreography

Use this reference whenever two or more elements animate together in response to one event, or when building drag, swipe, fling, sheet, or press-and-hold interactions on the web.

## Part 1: Multi-element choreography

Good choreography cuts moving parts and runs the remaining ones in parallel. Sequence only when order carries meaning (reading order, cause → effect, or physical arrival).

### Hard choreography rules

1. **One entrance per container:** if a drawer/panel slides in, its children are already there—never animate the container *and* stagger its items.
2. **Never stagger high-frequency or keyboard UI:** dropdowns, menus, command palettes, and tabs appear together (or at `0ms`).
3. **Never use uniform stagger (`delay: i * 0.1`):** assign roles and vary travel and timing so the group moves as a wave, not a metronome:
   - **Lead** (title, active view, acted-on item): moves first, travels most.
   - **Support** (subtitle, CTAs, list body): shorter travel, tighter delay.
   - **Decoration** (badges, dividers, accents): opacity only—or stay static.
   - **Static** (containers whose content animates): zero motion.
4. **Never block interaction:** controls must be clickable the instant they are visible.
5. **Exits are simultaneous, shorter, and simpler:** never reverse-stagger items out on close.

### Choosing the relationship between two moving parts

| Relationship | When to choose | Implementation rule |
|---|---|---|
| **Together** *(default)* | Same visual object, or order carries no meaning | Share one timing family (`MotionConfig` / shared CSS custom property). On exit, remove from flow immediately (`AnimatePresence mode="popLayout"` or `position: absolute`) so siblings close the gap *while* the item fades |
| **Overlap (stagger)** | Reading order or wave reinforces hierarchy | Product UI: `30–80ms` steps, total `< 300ms` (stagger only the first handful on long lists). Marketing hero: `100–150ms` steps once per visit |
| **Sequence** | Two rich states morphing in both width & height, or element would pass through another | Use `mode="wait"` or start the second move just before the first ends (`~80%` mark) so it reads as one gesture |
| **Carry** | Shared-layout children moving into a target | Animate the **parent** container and let children ride inside it |

- **Scale duration by distance:** when container height changes dynamically, clamp duration to travel (`clamp(0.15s, Δheight / 500, 0.27s)`).
- **Mental-model direction:** Forward slides new content in from the right (old exits left); Back reverses it. Always pass direction via `custom` so exiting elements read the new direction immediately.

---

## Part 2: Physical gesture engineering

Prefer battle-tested primitives (`@base-ui/react/drawer`, `vaul`) for sheets/drawers before hand-rolling drag physics. When building custom drag/swipe/hold interactions, split strictly into two phases:

### 1. Track phase (pointer down) — 1:1 direct manipulation

- **Zero easing, zero spring, zero transition while dragging:** write `transform` directly (`useMotionValue` or `el.style.transform`), and disable CSS transitions during swipe (`.drawer[data-swiping] { transition: none; }`).
- **Never update an inheritable CSS custom property on a parent during drag:** CSS variables inherit and force style recalculation across every descendant, tanking frame rate on lists. Write `transform` directly on the dragged node.
- **Zero React state updates on `pointermove`:** keep frame updates off the React render cycle.
- **Rubber-band past boundaries:** apply damped resistance (`dragElastic ≈ 0.2`) rather than a dead hard stop.

### 2. Release phase (pointer up) — physics takes over

- **Seed the release spring with pointer velocity:** never finish a fling with a fixed-duration ease.
- **Dismiss on distance OR velocity:** trigger dismiss if `offset > 40–50%` of travel **or** `velocity > 500 px/s` so quick short flicks always register.
- **Bounce belongs only to drag release (`0.1–0.3`), never button closes:** a drag applies physical force; clicking Close applies none.
- **Interruptibility is mandatory:** never use CSS `@keyframes` on anything a gesture can catch mid-flight (keyframes restart from 0 and jump). Use springs or CSS transitions only.
- **Derive linked visuals from one progress value:** tie backdrop opacity and background scale directly to the drag `MotionValue` (`useTransform`) so reversing mid-drag stays 100% synchronized.

### 3. Sheet curves, spatial consistency & hold gestures

- **iOS full-width edge sheet (CSS-only):** `cubic-bezier(0.32, 0.72, 0, 1)` over `500ms`.
- **Small floating drawer (not edge-attached):** `cubic-bezier(0.165, 0.84, 0.44, 1)` over `200ms`.
- **Inner interactive controls:** mark inner buttons/horizontal chip rows with `data-base-ui-swipe-ignore` (or `data-vaul-no-drag`) so tapping/scrolling them does not drag the sheet.
- **Spatial consistency:** always dismiss along the exact reverse axis of entrance (slides up from bottom → swipe down to dismiss).
- **Asymmetric hold-to-confirm (e.g., hold-to-delete):** animate progress with **`linear`** during the hold (time passes linearly—any ease lies about remaining time) and snap back instantly with `ease-out` on early release.
- **Reduced motion:** direct 1:1 finger tracking stays (user-driven), while momentum flings, bounce, and decorative surround motion reduce to a short opacity/position settle.
