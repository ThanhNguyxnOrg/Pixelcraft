# Mobile-web native feel (platform-layer polish)

Use this reference whenever a web app or responsive site must feel like an installed native app on phones—not a website trapped in a mobile browser. Every fix below lives at the CSS/meta platform layer; reach for JavaScript only when CSS cannot express the capability.

## Symptom-to-fix index

| Mobile-web tell | Platform-layer fix | Scope & caveat |
|---|---|---|
| Hover state sticks after tap | Gate `:hover` in `@media (hover: hover) and (pointer: fine)` | Always pair with `:active` for touch press feedback |
| Gray/blue flash on tap | `html { -webkit-tap-highlight-color: transparent; }` | Mandatory to author explicit `:active` feedback |
| `100vh` overflows behind URL bar | `100dvh` (app shell) or `100svh` (hero) | Never use `100dvh` on scrolling marketing sections |
| iOS Safari zooms on input focus | `font-size: max(16px, 1em)` on mobile form controls | **Never** set `user-scalable=no` or `maximum-scale=1` |
| Taps feel laggy | `touch-action: manipulation` + immediate `:active` press | Eliminates double-tap zoom delay on buttons/links |
| Pull-to-refresh hijacks vertical drag | `overscroll-behavior: none` (app) / `contain` (sheets) | Keep native scroll bounce on ordinary reading pages |
| Content clipped by notch / home bar | `viewport-fit=cover` + `env(safe-area-inset-*)` | Required on fixed headers, bottom bars, and sheets |
| Long-press selects button text | `user-select: none` on controls/drag handles | **Never** apply globally to body prose or data |
| Carousel fights vertical page scroll | `touch-action: pan-y` on horizontal rails | Lets vertical scroll pass through cleanly |
| Browser chrome clashes with theme | `<meta name="theme-color">` per color scheme | Sync dynamically when manual theme toggle runs |
| Works in Chrome DevTools, broken on phone | Test on physical iOS Safari & Android Chrome | Label DevTools emulation honestly; never hardware proof |

---

## Concrete implementation recipes

### 1. Gate hover behind capability queries (stop sticky hover)

Touch browsers emulate `:hover` on tap and leave it stuck until the user taps elsewhere. Never use a JS `useIsTouchDevice()` hook; gate with CSS capability queries and provide `:active` for every input modality:

```css
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--surface-hover); }
}
.btn:active { transform: scale(0.97); }
```

- **Tailwind CSS v4:** `hover:` already compiles inside `@media (hover: hover)`.
- **Tailwind CSS v3:** enable `future: { hoverOnlyWhenSupported: true }` in `tailwind.config`.

### 2. Remove the browser tap-highlight flash

```css
html {
  -webkit-tap-highlight-color: transparent;
}
```

Because this removes the platform's default tap indicator, **every tappable control must define an explicit `:active` state** (background shift, ink change, or `scale(0.97)`).

### 3. Use `100dvh` for app shells and `100svh` for heroes (never raw `100vh`)

`100vh` equals the largest viewport (with browser chrome hidden), pushing bottom bars under Safari's address bar on initial load:

```css
/* Full-screen app shells, drawers, and modals that track visible chrome */
.app-shell { height: 100vh; height: 100dvh; }

/* Marketing heroes: stable smallest viewport height (zero mid-scroll jump) */
.hero { min-height: 100vh; min-height: 100svh; }
```

### 4. Prevent iOS input auto-zoom without disabling pinch-zoom

iOS Safari zooms the viewport whenever a focused `<input>`, `<select>`, or `<textarea>` computes below `16px`. Fix the font size—**never** break WCAG 1.4.4 with `maximum-scale=1` or `user-scalable=no`:

```css
@media (pointer: coarse) {
  input, select, textarea {
    font-size: max(16px, 1em);
  }
}
```

### 5. Eliminate laggy taps & accidental text selection on controls

```css
button, a, [role="button"], [role="tab"] {
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
```

Keep body prose, error messages, order IDs, and code blocks selectable—never put `user-select: none` on `body`.

### 6. Contain overscroll & horizontal carousel gestures

```css
/* App-like full-viewport web apps (prevent pull-to-refresh hijacking drags) */
html, body { overscroll-behavior: none; }

/* Bottom sheets / scrollable drawers (stop scroll chaining to background) */
.sheet-body { overscroll-behavior-y: contain; }

/* Horizontal carousels / swipe rails (allow vertical page scroll to pass through) */
.carousel-track { touch-action: pan-y; }
```

### 7. Respect hardware safe areas (notch, Dynamic Island, home indicator)

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

```css
.top-bar {
  padding-top: max(12px, env(safe-area-inset-top));
  padding-inline: max(16px, env(safe-area-inset-left)) max(16px, env(safe-area-inset-right));
}
.bottom-bar {
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
}
```

### 8. Match browser chrome to light/dark themes

```html
<meta name="theme-color" content="#f7f6f3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#111318" media="(prefers-color-scheme: dark)">
```

When the app supports a manual theme switch, update `<meta name="theme-color">` content to match the active canvas token in the same synchronous handler that switches `data-theme`.

### 9. Physical-hardware verification rule

Chrome DevTools' device toolbar **cannot** reproduce sticky hover, tap-highlight flashes, iOS Safari rubber-banding, safe-area keyboard resizing, or Low Power Mode video throttling. Always test on real iOS Safari and Android Chrome over LAN when mobile polish is in scope; otherwise mark physical-device items `not-checked (emulation only)`.
