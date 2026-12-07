# Aesthetic calibration & anti-default discipline

Read this reference before locking palette, typography, imagery, or effects on any `Persuade` or `Experience` surface. Its purpose is to break timid neutral defaults and category-reflex aesthetics without dictating a single house style.

## 1. Page-scale color commitment strategies

Pick **one** strategy before picking individual hex/OKLCH values, and record it in `.pixelcraft/direction.md`:

| Strategy | Distribution | Best fit | Trap to avoid |
|---|---|---|---|
| **Restrained** | World-tinted neutrals + 1 purposeful accent | `Operate`, `Read`, dense tools, clinical/financial workspaces | Letting `Persuade` landing pages collapse into timid gray + blue buttons |
| **Committed** | One saturated brand color owns **30–60%** of the surface area | Flagship `Persuade`, consumer products, events, editorial launches | Sprinkling tiny accent chips on a neutral page instead of letting a color field own whole regions |
| **Full Palette** | 3–4 named semantic roles (ground, contrast band, primary ink/accent, highlight) | Multi-chapter editorial, retail, culture, hospitality | Uncoordinated rainbow bands without a clear dominant ground |
| **Drenched** | **The surface itself IS the saturated color** (chromatic ground + high-contrast ink) | Bold `Experience`, exhibition, music/film, high-conviction brand statements | Washing out body text contrast (verify WCAG 2.2 + APCA `Lc` on the chromatic ground) |

- **Dark vs. light is never a silent default.** Write one sentence naming the physical scene (who uses it, where, under what ambient light) and let that scene decide the ground polarity.

## 2. Anti-reflex-font gate (`Persuade` & `Experience`)

Workhorse UI stacks (`Inter`, system sans) belong on `Operate` and `Read` surfaces. On `Persuade` and `Experience` surfaces, the following over-indexed model reflex faces indicate you stopped looking:

`Fraunces`, `Playfair Display`, `Cormorant`, `Lora`, `Crimson`, `Newsreader`, `Syne`, `Space Grotesk`, `Space Mono`, `IBM Plex`, `Inter` (as display), `DM Sans`, `DM Serif`, `Outfit`, `Plus Jakarta Sans`, `Instrument Sans`.

- **Rule:** Never pick one of these faces on an expressive surface unless the user's brand guidelines require it or you state a concrete structural reason no other face satisfies.
- **Category association is never a valid reason:** "books want a serif", "bookshops want hand-lettering", and "tech wants a monospace" are the exact clichés this gate exists to break.

## 3. Model-prior calibration

LLMs systematically collapse open briefs into three saturated looks regardless of subject:
1. Warm cream/parchment ground + high-contrast serif + italic accent word + terracotta/signal-red button (especially on bookish, warm, family, or hospitality subjects).
2. Near-black ground + purple/cyan neon glow + glass cards (on tech/AI subjects).
3. Broadsheet hairlines + tracked uppercase mono kickers everywhere (on editorial/studio subjects).

- **Self-check before coding:** If a skeptical reviewer could guess your palette and font pairing from the industry name alone (or from "industry + avoid SaaS blue"), rework the palette from the subject's **saturated physical materials** (e.g., bookcloth, jacket ink, thread, anodized aluminum, ceramic glaze, packaging pigment) rather than its softest neutral backdrop.
- **Negative constraints rule out devices, not energy:** "no hype / no gamification / calm coaching" bans countdown timers and badges—it does not force a timid, lifeless beige page.

## 4. Subject-kind media discipline (`Tech` vs. `Place` / `Physical`)

Match the rendering medium to what is actually being sold:

| Business kind | What leads the page | Permitted visual devices | Forbidden devices |
|---|---|---|---|
| **Tech** (`software`, `gaming`, `hardware`) | Real product UI in a live frame (showing actual domain data/workflows), hardware/world photography, or requested 3D render | At most **1** deliberate shader/WebGL/3D centerpiece, pulsing architecture diagrams, real full-color tool/brand icons, dark ground when scene-justified | Generic fake dashboards, decorative WebGL on every section, empty grey boxes |
| **Place** (`cafe`, `bakery`, `restaurant`, `hotel`, `shop`, `studio`) | **Real photography** (12–20 photos full page, 8–12 compact; or explicitly labeled licensed stand-ins) + clear visit/booking block | Flat colour grounds, large display typography, crisp micro-hover (`card lift 2px`, `photo zoom 1.02–1.03`), 1–2 photo/type moments | Shaders, WebGL backgrounds, neon dark mode, glassmorphism, fake telemetry loops, caption clutter under photos |
| **Physical Product / Service** (non-tech) | Large whole-product & in-use photography (different angle/context per section; swatch changes the photo), real team/work photography | Flat grounds + 1 contrasting brand band, real tool icons where relevant, at most 1 still diagram, interactive swatch/specifier | Gratuitous shaders/particles, mid-size product trapped in a grey rounded box on a grey ground, repeating the same photo |

## 5. Authored plates, zero fake SVG chrome

- **Never substitute crude code for painted or photographic material.** Inline SVG is strictly for clean UI icons (`<= 64px`, minimal paths), brand wordmarks, and data-driven charts rendered from real data.
- Illustrations, portraits, textures, and complex visual scenes must ship as **authored raster/3D plates** (sourced, client-supplied, or generated at asset resolution with verified alpha/provenance—never a rough multi-vertex `clip-path` polygon, CSS gradient blob, or hand-coded SVG approximation).
- On `Mockup-First` / comp-led builds, measure fidelity against the approved comp with `pixelcraft-visual-qa`'s `comp-diff.mjs` rather than trusting memory.
