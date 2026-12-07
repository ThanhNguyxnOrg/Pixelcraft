# Web interface micro-craft & guidelines checklist

High-signal, terse web engineering checklist complementing WCAG 2.2 and Invisible Craft `B1–B6`. Use during Build and Review to catch the subtle browser/DOM details that separate studio-grade web apps from ordinary code.

## Micro-craft & animation performance cheatsheet

| Symptom | Concrete fix |
|---|---|
| Relative timestamp reads `"340 days ago"` | Switch to an absolute locale date (`Intl.DateTimeFormat`) after 7 days |
| Count reads `"1 members"` | Always pluralize with `Intl.PluralRules` |
| Avatar squishes into an oval inside flex | Add `flex-shrink: 0` on the avatar container |
| `truncate` fails inside a flex row | Add `min-w-0` on the flex child holding the text |
| Gradient fade shows a hard visible edge | Use an **eased gradient** (4–6 intermediate stops along a smooth ease curve) |
| State cross-fade still feels abrupt | Add subtle `filter: blur(2px)` mid-transition (keep animated `blur()` `< 20px`) |
| Animated SVG element orbits wrong point | Transform the `<g>` wrapper with `transform-box: fill-box; transform-origin: center` |
| Element shifts `1px` when transform starts | Apply `will-change: transform` **only** after observing the shift (never globally) |
| React re-renders on every pointer/scroll frame | Write live frame values to `ref.current.style` or CSS custom properties, not React state |
| Motion library `x`/`y` drops frames | Use compositor `transform` strings or Motion `>= 14.2` hardware-accelerated transforms |

## Browser, form, i18n & hydration hygiene

- **Heading anchors:** set `scroll-margin-top` on `h1`–`h6` / `[id]` targets so `#anchor` jumps never hide behind fixed headers.
- **Auto-translation safety:** wrap brand names, CLI commands, API keys, and code identifiers with `translate="no"` so browser auto-translate never garbles them.
- **Forms:**
  - Set accurate `type` (`email`, `tel`, `url`, `number`), `inputmode`, `autocomplete`, and `name`.
  - Disable spellcheck on emails, usernames, and codes (`spellCheck={false}`).
  - **Never** block paste (`onPaste` + `preventDefault()`); warn before leaving unsaved edits (`beforeunload` or router guard).
  - Placeholders end with `…` and show an example format (`name@company.com…`); loading labels end with `…` (`Saving…`).
  - Keep submit buttons enabled until the request starts (show inline spinner + disable while in flight); focus the first invalid field on submit.
  - Use `autoFocus` sparingly—desktop primary input only, **never** on mobile (pops software keyboard over the viewport).
- **Typography & wrapping:** apply `text-wrap: balance` on headings and `text-wrap: pretty` on short paragraphs to eliminate single-word widows.
- **Images & LCP:** every `<img>` carries explicit `width` and `height`; mark below-fold images `loading="lazy"` and the above-fold LCP hero image `fetchpriority="high"` (discoverable in initial HTML, never buried inside CSS `background-image` or `useEffect`).
- **Dark mode & hydration:** declare `color-scheme: dark` on `<html>` in dark themes so native scrollbars and controls match; guard client-only dates/times against SSR hydration mismatches (`suppressHydrationWarning` only where genuinely unavoidable).
- **Large lists:** virtualize lists `> 50` items or apply `content-visibility: auto` with `contain-intrinsic-size`; never interleave DOM layout reads (`getBoundingClientRect`, `offsetHeight`) with DOM writes inside loops.
