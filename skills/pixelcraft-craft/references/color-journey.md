# Color journey: one accent, tinted neutrals, gradients that move

Use when a page's color feels flat, noisy, or "AI default", when a hero or scroll sequence needs color to carry the story, or before committing a palette. Extends `references/color.md` (ramps, restraint, APCA) with the system that makes a palette look designed.

## The system in order

| # | Decision | Rule | Failure it prevents |
|---|---|---|---|
| 1 | One accent | One brand hue plus tinted ground plus ink. A second hue needs a semantic role (status, data). | Evenly saturated rainbow, no focal point |
| 2 | Perceptual ramp | Build 11 steps (50–950) in OKLCH, vary `L` evenly, taper chroma toward both ends, clip to sRGB by lowering `C`. | Hex/HSL ramps where yellow looks brighter than blue |
| 3 | Tinted neutrals | Put the accent hue at chroma `0.005–0.02` into every neutral (surface, ink, muted, borders). | Cold gray under a warm accent: the page looks assembled from kits |
| 4 | Area budget | About 60% ground, 30% secondary surface and ink, 5–10% accent. | Accent everywhere means nothing stands out |
| 5 | Journey, not swap | Color changes between sections as a gradient or sweep, never a hard cut, unless the cut is the design. | Jarring section changes |
| 6 | Interpolation | Write `linear-gradient(in oklch ...)` (or `in oklab`). Drift hue by 15–30° across the sweep. | Muddy gray midpoint from sRGB mixing; flat single-hue ramps |
| 7 | Ink follows ground | Text color changes with the ground it sits on, on the same timeline, and is legible only once the ground arrives. | Text unreadable mid-transition |
| 8 | Grain | `5–10%` static noise over large gradients. | 8-bit banding |

## Generate it, then judge it

```bash
node skills/pixelcraft-craft/scripts/palette-forge.mjs --accent "#e8550f" --stops 5 --journey -20,8
```

Outputs CSS custom properties (ramp, `light-dark()` surface and ink, `--journey` gradient) and WCAG 2.2 checks (evidence label: `static`). Exit `2` means at least one pair fails; fix the stop or the ink, do not hide the line. Pass `--json` for tooling.

- Treat a failing mid-gradient stop as a design signal: either shift that stop's lightness, or restrict text there to large display size (WCAG large text needs `3:1`; state the size).
- The script never replaces a rendered check. Verify composited pixels with `shoot-scroll.mjs` in `pixelcraft-visual-qa`.

## Color tied to scroll or state

| Moment | Do | Don't |
|---|---|---|
| Accent enters | Grow a soft radial mass (blurred, no hard edge) from one edge as scroll progresses | Switch the whole background at a threshold |
| Text on the changing ground | Animate color and blur-to-sharp together so contrast crosses the threshold when the ground does | Fade text opacity alone on a mid-tone |
| Return trip | Make reverse scroll reverse the color (scrub-linked) | Play a one-shot animation that desyncs on scroll back |
| Reduced motion | Show the final color state statically | Remove the color story with the motion |

## Quick judgment tests

1. **Squint:** blur the screenshot; one focal accent should remain. If three compete, remove two.
2. **Grayscale:** hierarchy must survive. If it collapses, color was doing structure's job.
3. **Neutral probe:** sample the "gray"; if chroma is zero beside a warm accent, tint it.
4. **Midpoint probe:** sample the gradient midpoint; if it is gray or muddy, interpolate in OKLCH and drift hue.
5. **Both modes:** re-run the generator's dark surfaces; do not invert light values mechanically.

## Do / Don't

| Do | Don't |
|---|---|
| `linear-gradient(in oklch to top, #1b0002, #de3c12, #fef2ec)` | `linear-gradient(#6a00f4, #00c2ff)` purple-to-blue default |
| Cream ink on saturated accent only at large display sizes, with measured ratio | Claim a pass without a ratio or a rendered capture |
| One hue family with lightness doing the work | Add a color per section |

Palette direction (hue, mood) still belongs to the committed direction card; this file only governs how the chosen color is built, moved, and verified.
