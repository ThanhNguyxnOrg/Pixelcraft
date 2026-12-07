# Color journey: hue shifting, split-toning, eased light, and color in motion

Use when a page's color feels flat, "Tailwind default", or AI-generic; when building atmospheric dark/obsidian surfaces; or when a hero/scroll sequence uses color and light to carry hierarchy. Extends `references/color.md` (OKLCH ramps, restraint, B4 elevation, APCA) with optical color grading.

## The grading system (in order)

| # | Technique | Rule | Failure it prevents |
|---|---|---|---|
| 1 | **One accent** | Commit to one brand hue plus tinted surfaces and ink. Any second hue requires a semantic role (status, data). | Competing saturated colors with no focal hierarchy |
| 2 | **Hue-shifted ramp** | Never lock `H` constant across steps `50–950`. Shift shadows `12–20°` deeper/cooler (orange → oxblood/espresso; blue → abyssal indigo) and highlights `10–18°` toward the light source (orange → peach/gold; blue → cyan/seafoam). | Plastic, flat "mathematical" ramps |
| 3 | **Asymmetric chroma curve** | Peak chroma in mid-shadows (`500–600`); keep deep shadows chromatically rich; mix light tints toward a chromatic highlight (`oklch(0.96 0.04 H_hi)`), never pure `#fff`. | Chalky washed-out pastels and muddy dead blacks |
| 4 | **Split-toned neutrals** | Give shadows and highlights *opposing temperatures* at micro-chroma (`C = 0.005–0.015`): e.g. cool titanium-slate shadows (`255°`) + warm bone/champagne highlights (`72°`). | Sterile gray or monotonous all-cool / all-warm flat pages |
| 5 | **Eased gradients** | Space `8–15` stops along `ease-in-out` or `ease-out` in `oklch`/`oklab`. Never rely on 2-stop linear alpha ramps (`color 0%, transparent 70%`). | Visible "corner" where a linear fade begins (cheap oval glow) |
| 6 | **4-layer optical light** | Build luminous fields from 4 layers: (1) low-chroma **Fill**, (2) off-center or horizon **Eased Key Light**, (3) smaller higher-`L`, hue-shifted **Core Bloom** (`screen` / `plus-lighter`), (4) hue-tinted **Vignette Anchor**. | Flat single-blob CSS tutorial gradient |
| 7 | **Material response** | Pair colored light with **3-layer chromatic shadows** (umbra + penumbra + ambient in shadow hue, never `rgba(0,0,0)`), **1px directional specular rim** facing the light source, and `backdrop-filter: blur(...) saturate(160%)`. | Floating navs/buttons looking pasted on top of the light |
| 8 | **Optical grain** | `4–8%` static fine grain blended with `overlay` or `soft-light`. | 8-bit banding on dark or subtle gradients |

## 360° perceptual hue-shift map (works for every hue family)

Never apply one blind hue-shift sign around the wheel—blue and orange bend in *opposite* directions under real light:

| Hue family (OKLCH `H`) | Shadow shift (`700–950`) | Highlight shift (`50–300`) | Failure prevented |
|---|---|---|---|
| **Crimson / Red (`0–30°`)** | `-14°` → deep wine/burgundy | `+18°` → coral/peach | Chalky pink highlights & muddy brown shadows |
| **Orange / Amber (`30–70°`)** | `-18°` → oxblood/espresso | `+16°` → sunlit gold/peach | Flat traffic-cone orange |
| **Yellow / Gold (`70–115°`)** | `-20°` → rich ochre/amber | `+6°` → warm ivory/cream | Sickly muddy olive-green shadows |
| **Emerald / Green (`115–175°`)** | `+22°` → deep pine/teal | `-16°` → sunlit lime-mint | Flat neon or murky swamp shadows |
| **Teal / Cyan (`175–225°`)** | `+24°` → abyssal cobalt | `-12°` → ice-aqua | Washed-out hospital cyan |
| **Cobalt / Blue (`225–275°`)** | `+16°` → deep ultramarine/indigo | `-22°` → luminous cyan-sky | Plastic Tailwind-default blue |
| **Indigo / Violet (`275–325°`)** | `-16°` → midnight indigo | `+14°` → orchid-lavender | Generic AI purple-neon |
| **Magenta / Rose (`325–360°`)** | `-16°` → deep plum | `+20°` → warm blush-coral | Harsh hot-pink glare |
| **Achromatic / Black / White (`C < 0.03`)** | Cool or warm shadow (`255°` / `38°`, `C ≈ 0.008`) | Opposite-temp highlight (`72°` / `212°`) | Hollow `#000` / dull `#222` dead grays |

## Grading "Black" (Obsidian / Noir)

True black (`#000000`) everywhere looks hollow; flat `#111/#222/#333` looks dull. Grade black by controlling **temperature + specular light**:

- **Base obsidian:** `L = 0.10–0.15`, `C = 0.006–0.012` at a cool or warm shadow hue (e.g. `255°` titanium-graphite or `45°` smoked espresso).
- **Split-tone the light:** keep surfaces cool-obsidian while highlights and primary ink lean subtly warm-bone (`oklch(0.955 0.008 72)`), or vice versa.
- **Sculpt with rim light, not drop shadows:** use an eased horizon/overhead spotlight + `1px` top specular hairline (`oklch(1 0 0 / 12%)` fading down to `3%`) so dark surfaces read like anodized metal or glass.

## Theme & text-color hierarchy (never flat white + gray)

Pick text colors from the theme's **highlight hue (`highlightH`)** on dark grounds and **shadow hue (`shadowH`)** on light grounds, split into 4 deliberate tiers:

| Tier | Dark ground (`L ≈ 0.12`) | Light ground (`L ≈ 0.97`) | Role & craft note |
|---|---|---|---|
| **Display ink** | `L 0.96 → 0.78` vertical sheen (`C 0.006–0.012`, `highlightH`) | `L 0.16 → 0.28` (`shadowH`) | Subtle top-to-bottom luminance gradient makes large type feel lit, not pasted |
| **Primary / UI ink** | `L 0.93–0.95` (`C 0.006`, `highlightH`) | `L 0.19` (`C 0.012`, `shadowH`) | Never pure `#fff` on dark (causes halation); tint gently to match light temperature |
| **Body ink** | `L 0.78–0.84` (`C 0.006`, `highlightH`) | `L 0.30–0.34` (`C 0.010`, `shadowH`) | Comfortable long-form reading (`APCA |Lc| ≥ 75`, `WCAG ≥ 7:1`) |
| **Muted / meta ink** | `L 0.58–0.64` (`C 0.008`, `shadowH`/`highlightH`) | `L 0.46–0.50` (`C 0.010`, `shadowH`) | Captions, timestamps, inactive nav—still clears `4.5:1` |
| **Primary CTA** | Inverted luminous pill (`L 0.95` bone/platinum fill + `L 0.14` obsidian ink) or lifted accent | Deep obsidian/accent fill + `L 0.96` ink | One high-contrast focal anchor per viewport |

## Generate and verify

```bash
# Chromatic hue-shifted + eased glow
node skills/pixelcraft-craft/scripts/palette-forge.mjs --accent "#0a6cff" --hue-shift -18,16 --stops 11

# Obsidian / Noir split-tone (auto-detects low chroma, or pass --split-tone)
node skills/pixelcraft-craft/scripts/palette-forge.mjs --accent "#09090b" --split-tone 255,72
```

Emits CSS custom properties (hue-shifted ramp, split-toned `light-dark()` surfaces/inks, `--journey` eased linear gradient, `--glow-eased` radial light, `--shadow-chromatic`) and WCAG 2.2 checks (`static` evidence). Exit `2` flags a failing stop—adjust lightness or restrict text at that stop to large display (`≥ 3:1`). Always confirm composited pixels with `shoot-scroll.mjs` in `pixelcraft-visual-qa` (`rendered` evidence).

## Color tied to scroll or state

| Moment | Do | Don't |
|---|---|---|
| Light enters | Rise an eased radial key-light + hue-shifted core bloom as scroll progresses | Swap section background color abruptly |
| Text over shifting ground | Sync ink illumination and blur-to-sharp with the arriving light so contrast crosses threshold on cue | Fade opacity alone over a mid-tone |
| Reverse scroll | Link directly to scroll progress (scrubbed) | One-shot animation that breaks on scroll back |
| Reduced motion | Render the illuminated resting state statically | Strip the color lighting with the motion |

## Anti-AI color craft (Sanzo Wada + Albers + attention hierarchy)

Correct OKLCH math still looks "AI-generated" if wrapped in AI color clichés. Break the fingerprint deliberately:

- **Attention hierarchy over uniform polish:** never light up every section. Keep 70%+ of the page in quiet, flat pigment (warm paper or matte obsidian) so **one** color plate or focal action commands the entire viewport.
- **Pigment & tension pairing (Sanzo Wada principle):** avoid monochrome-everything (11 shades of one digital hue). Pair a lead pigment with an earthy/unexpected anchor and at most one tiny (<3% area) tension accent:
  - **Pink / Rose:** Cameo/Carmine rose + **Oxblood-Plum (`#260c14`)** + unbleached paper (`#f6efe8`) + tiny olive-moss (`#3b4d2b`) punctuation.
  - **Green:** Emerald/Viridian + **Raw Umber / Deep Pine** + warm chalk (`#f5f1e8`) + tiny vermilion/ochre mark.
  - **Blue:** Cobalt/Cerulean + **Abyssal Indigo** + bone paper + tiny warm terracotta/amber signal.
  - **Yellow / Ochre:** Saffron/Amber + **Charcoal-Indigo** + warm ivory + tiny carmine dot.
- **Albers simultaneous contrast:** judge every accent *against its actual neighbor*, never in isolation. Dusty pink looks sugary on `#fff` but luminous beside deep oxblood; pale mint looks washed out on white but crisp beside deep pine.
- **Editorial color-blocking ≠ atmospheric glow:** solid, flat pigment bands with hairline rules often beat radial glows. Never combine `dark canvas + bottom neon orb + pill eyebrow badge + gradient-clipped H1 + glass nav + 3 rounded metric cards`—that stack is the #1 AI-slop tell.

## 5-point visual audit

1. **Squint test:** blur the capture—one dominant light/accent zone must lead.
2. **Grayscale test:** typographic and spatial hierarchy must survive without hue.
3. **Edge-corner probe:** inspect where a radial glow meets the canvas; if you can point to the oval boundary, replace with an eased 10+ stop ramp.
4. **Neutral temperature probe:** sample dark cards and light surfaces; zero chroma next to a rich accent reads disconnected.
5. **Shadow probe:** inspect shadows on colored or light grounds; pure black alpha looks muddy—tint to `shadowH`.
