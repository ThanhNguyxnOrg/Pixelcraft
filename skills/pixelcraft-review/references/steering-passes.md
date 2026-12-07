# Aesthetic steering passes (10-verb surgical vocabulary)

Use these surgical refinement passes inside `pixelcraft-review` when an existing screen is functional and floor-compliant, yet needs a targeted elevation without rewriting the whole product. Every pass honors **scope sovereignty**: touch only the named target and preserve tokens, truthfulness, accessibility, and working behavior.

## Quick routing table

| Verb | Trigger symptom | Primary move |
|---|---|---|
| **`bolder`** | Flat, timid, forgettable section | Amplify one move the system already owns + pass the Skeleton Test |
| **`quieter`** | Noisy, overstimulating, everything shouting | Demote secondary chrome so 1 focal point owns peak contrast |
| **`distill`** | Cluttered, over-nested, redundant controls | Remove obstacles, flatten card-in-card, keep 1 primary action |
| **`delight`** | Competent but soulless | Add 1 earned subject-derived tactile or interactive touch |
| **`colorize`** | Washed-out gray/neutral page | Step up the Color Strategy (`Committed` / `Full` / `Drenched`) at region scale |
| **`typeset`** | Generic fonts, weak hierarchy, sloppy punctuation | Replace Reflex Fonts, tune cap-height/scale, tracking, `45–75ch`, `tnum` |
| **`layout`** | Uneven edges, peeking next sections, cramped rhythm | Enforce equal margins, screen cadence (`100svh`/`200svh`), heading spacing |
| **`animate`** | Dead static UI or chaotic scattered transitions | Orchestrate 1 coherent motion grammar (load entrance, `2px` lift, `1.02` zoom) |
| **`overdrive`** | Flagship `Tech`/`Experience` asks for spectacle | Add 1 bounded shader/WebGL/spring/scroll-morph centerpiece with static fallback |
| **`clarify`** | Hedging, AI clichés, vague buttons, word walls | Rewrite to plain category/buyer headlines, verb-object CTAs, `<= 80` words/screen |

---

## 1. `bolder` — Amplify a flat or timid section

A section usually reads flat because it quietly opted out of the strongest moves the rest of the system already owns. **Never fix flatness by bolting on random gradients, glows, or extra animations.**

- **Amplify what the system already owns:** turn up the existing display type scale, structural contrast, tonal shift, or domain signature motif rather than inventing a second visual language.
- **Commit, then quiet everything around it:** make one decisive move completely (e.g., full-bleed real artifact, decisive typographic scale step, or a genuine interactive demonstration), then strip competing noise so that single move reads unmistakably.
- **Run the Skeleton Test:** mentally strip every word of copy out of the section and inspect the bare layout geometry. Does the skeleton alone still signal what this section is and why it matters? If it only works once text returns, the boldness was just bigger font size, not design.

## 2. `quieter` — Calm an aggressive or noisy surface

Use when every region shouts at the same volume (competing accents, dense motion, heavy borders/shadows, excessive uppercase eyebrows).

- Demote secondary actions and decorative badges so **one focal point per viewport** carries peak contrast.
- Replace scattered borders, pills, and shadows with spacing rhythm and alignment (more space above a heading than below it).
- Cut non-user-triggered motion to at most one purposeful moment per page.

## 3. `distill` — Strip to essence without removing capability

Simplicity removes obstacles between the user and their goal—never essential information or accessibility.

- **IA & interactions:** consolidate redundant buttons/links into ONE clear next action; move rare controls behind progressive disclosure; replace unnecessary modal hops with inline editing where safe.
- **Visual & copy:** flatten nested containers (zero card-in-card); remove headers that merely restate the intro paragraph; switch passive/hedging copy to active plain verbs; apply Chanel's edit—inspect the rendered capture and remove one accessory that does not earn its place.

## 4. `delight` — Add one earned, subject-derived memorable touch

Only after hierarchy, truthfulness, and accessibility are clean:

- Spend boldness in **one place** tied directly to the subject (e.g., a tactile physical micro-response, an interactive preview tied to the user's real choice, or a crisp domain-native detail).
- Keep the surrounding chrome quiet and verify that the touch degrades cleanly to a complete static experience under `prefers-reduced-motion: reduce` and keyboard-only navigation.

## 5. `colorize` — Bring conviction to a timid gray surface

Use when an interface hides behind safe white/gray neutrals with a tiny isolated accent button.

- Commit color at **region scale**: promote the target section or band to `Committed` (30–60% saturated field), `Full Palette`, or `Drenched` (chromatic ground) using domain-derived pigments in `.pixelcraft/tokens.json`.
- Tint neutral ink and borders toward the brand hue rather than using pure `#000`/`#888`, and re-verify WCAG 2.2 + APCA `Lc` (`check-contrast.mjs`) across every ink/surface pair.

## 6. `typeset` — Fix font voice, hierarchy, and optical detail

Use when type looks generic, flat, or mechanically sized.

- On `Persuade`/`Experience`, replace over-indexed Reflex Fonts (`Inter`-as-display, `Space Grotesk`, `Playfair Display`, `Fraunces`, `DM Sans`, `Outfit`, `Plus Jakarta Sans`) with a subject-appropriate display/body pairing (`<= 2` families + `1` mono).
- Tighten tracking and line-height as size grows; keep body prose `45–75ch` ragged-end; enforce `tabular-nums` (`tnum`) on numbers/prices/timers; fix punctuation (`−`, `“ ”`, `…`, `–`, `×`) and hover-weight layout jitter.

## 7. `layout` — Fix spacing rhythm, edges, and screen cadence

Use when sections feel cramped, misaligned, or awkwardly sliced across viewport folds.

- Lock **equal left and right content edges** on centered containers and ensure **more vertical space above every heading than below it**.
- On landing/marketing surfaces, tune section heights toward clean screen cadence (`100svh` / `200svh`, hero alone above the fold, zero half-peeking next section headings) and verify with `shoot.mjs --rhythm`.

## 8. `animate` — Replace dead or chaotic motion with one coherent grammar

Use when controls feel lifeless or every element has a different ad-hoc easing curve.

- Establish one entrance once on load, subtle purposeful hover micro-interactions (`2px` linked-card lift, `1.02–1.03` photo zoom inside frame, button step/press), and critically-damped exits (`100–130ms`).
- Strip gratuitous tilt, timed carousels, and utilitarian bounce; verify full usability under `prefers-reduced-motion: reduce`.

## 9. `overdrive` — Add one bounded flagship interactive centerpiece (`Tech` / `Experience` only)

Use **only** when the brief warrants flagship technical craft (never on a local cafe, bakery, hotel, or plain operational form).

- Introduce **one** authored centerpiece (shader ground, WebGL/3D object, spring physics interaction, or scroll-scrubbed canvas morph) bounded to a clear GPU/frame budget.
- Pair it with an exact static poster fallback (for no-WebGL and `prefers-reduced-motion: reduce`) and verify via `shoot-scroll.mjs` (`pixelcraft-visual-qa`).

## 10. `clarify` — Cut AI prose and sharpen every headline and CTA

Use when copy sounds marketing-generated, padded, or vague.

- Run `node scripts/copy-lint.mjs <target>` to catch AI clichés, `"Stop X. Start Y."` formulas, placeholders, rambling `<h1>`s, vague CTAs (`Learn more`, `Click here`, `Submit`), and bloated section word counts (`> 80–90` words/screen).
- Rewrite every `<h1>` to name the category and buyer/subject plainly, every button as a concrete **verb + object** naming the consequence, and remove redundant captions under marketing photos.
