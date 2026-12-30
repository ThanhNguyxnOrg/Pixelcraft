# Repetition history

Use this reference before direction generation and during review. Its purpose is to prevent unrelated outputs from converging on the same composition, palette, typography, motion, imagery, and copy formulas. It is not a ban on coherent design-system reuse inside one product.

## Location and privacy

Use `.pixelcraft/history.json` in the user's project when writable. Do not commit it unless the user asks; it may reveal project strategy or unreleased surfaces. If the file cannot be written, keep the same structure in `.pixelcraft/plan.md` or the final report for the current run.

## Canonical format

```json
{
  "version": 1,
  "entries": [
    {
      "date": "2026-04-12",
      "project": "kitchen-pass",
      "surface": "station-queue",
      "mode": "Operate",
      "direction": "high-contrast-ticket-rail",
      "axes": {
        "composition": "modular-tile-board",
        "type": "geometric-sans-bold",
        "color": "cool-slate-signal-amber",
        "material": "flat-color-planes",
        "motion": "snappy-spring-tactile",
        "imagery": "icon-only",
        "density": "high",
        "copy": "plain-direct-verb"
      },
      "signature": "elapsed-ticket-urgency-band",
      "fingerprint": "a91c4e2b",
      "selected": true,
      "rejectedReason": "",
      "notes": "Avoided paper/blueprint look for dark kitchen glare legibility"
    },
    {
      "date": "2026-05-03",
      "project": "sound-club",
      "surface": "release-showcase",
      "mode": "Experience",
      "direction": "kinetic-poster-reel",
      "axes": {
        "composition": "horizontal-reel-sequence",
        "type": "condensed-poster-caps",
        "color": "high-chroma-primary-block",
        "material": "grainy-print-risograph",
        "motion": "scroll-scrubbed-stage",
        "imagery": "archive-photo",
        "density": "low",
        "copy": "editorial-narrative"
      },
      "signature": "beat-synced-track-strip",
      "fingerprint": "f04d88c1",
      "selected": true,
      "rejectedReason": "",
      "notes": "Contrasts sharply with prior neutral operational build"
    }
  ]
}
```

Record rejected candidates only when their signatures are strong enough that seeing them again would be useful. Do not fill the ledger with every discarded sketch.

## Normalization

Use stable, open-ended lowercase hyphenated descriptors derived from what you actually built — never pick from a fixed style menu:

- composition family: describe the real geometry (`<axis>-<primary-structure>`, e.g., spatial rhythm and navigation shape);
- type voice: `<classification>-<temperament>` (describe weight, width, contrast, and role pairing);
- color posture: `<ground-temperature>-<surface-contrast>-<accent-role>` (describe the real ground, ink, and accent relationship);
- material: physical or graphic surface logic (flat color planes, translucent media, textured print, hardware matte, native platform chrome, pixel grid);
- motion behavior: `<driver>-<feel>` (instant, spring-tactile, scroll-linked, stepped, ambient-shader, or none);
- imagery/material source: what genuinely fills the frame (product photography, live UI, real data/diagrams, archive media, generated focal art, or type-only);
- density (`low`, `medium`, `high`, `mixed`);
- copy formula: how headlines and actions speak (factual, documentary, conversational, specification-led, or narrative).

The fingerprint may be a stable short hash of normalized axes. Never use screenshots, proprietary copy, or secrets as the fingerprint.

## Recall procedure

Before scoring directions:

1. read entries for this project and nearby unrelated projects when the user permits;
2. group repeated composition families, type voices, color postures, motion behavior, signature shapes, and copy formulas;
3. distinguish intentional product-system continuity from accidental repetition;
4. penalize candidates repeating a recent fingerprint unless the brief explicitly asks for continuity;
5. force at least one axis family to change materially when a repeat is selected for a valid reason;
6. record the final selected direction and meaningful rejected near-misses.

## Review use

During review, compare the implementation rather than only the proposal. Agents often propose diversity and then collapse back to default cards during implementation. A repetition finding should name the repeated axes and evidence, not merely say “looks generic.”

## Limits

History detects recurrence, not quality. A repeated system may be correct within one product suite; a never-used composition may still be wrong. Use history as a divergence constraint alongside task fit, accessibility, platform conventions, and content truth.
