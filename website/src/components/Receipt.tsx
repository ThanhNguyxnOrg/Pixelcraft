import { useMemo, useState } from "react";
import { THIS_PAGE_DIRECTIONS } from "../data";
import {
  CopyCommand,
  EvidenceStamp,
  PixelFrame,
  PixelIcon,
  Reveal,
  SectionHead,
} from "./pixel";

const MAX_SCORE = 28; // 7 criteria × 4 points

const DEAL_KINDS = [
  "software",
  "gaming",
  "hardware",
  "product",
  "service",
  "place",
  "editorial",
  "creative",
] as const;

type DealKind = (typeof DEAL_KINDS)[number];

const GRAMMARS_BY_KIND: Record<DealKind, string[]> = {
  software: [
    "live-surface",
    "chaptered-editorial",
    "asymmetric-workbench",
    "filmic-one-shot",
  ],
  gaming: [
    "continuous-world",
    "filmic-one-shot",
    "key-art-showcase",
    "chaptered-editorial",
  ],
  hardware: [
    "object-led-cutaway",
    "continuous-world",
    "chaptered-editorial",
    "filmic-one-shot",
  ],
  product: [
    "object-led-cutaway",
    "editorial-lookbook",
    "chaptered-editorial",
    "gallery-index",
  ],
  service: [
    "chaptered-editorial",
    "dossier-ledger",
    "editorial-lookbook",
    "conversation-letter",
  ],
  place: [
    "photo-chapters",
    "editorial-lookbook",
    "poster-broadsheet",
    "conversation-letter",
  ],
  editorial: [
    "chaptered-editorial",
    "marginalia-essay",
    "gallery-index",
    "poster-broadsheet",
  ],
  creative: [
    "gallery-index",
    "continuous-world",
    "poster-broadsheet",
    "asymmetric-workbench",
  ],
};

const WORLDS_BY_KIND: Record<DealKind, string[]> = {
  software: [
    "crisp-light-instrument",
    "graphite-pro-studio",
    "cobalt-paper-spec",
    "high-contrast-swiss",
    "warm-stone-utility",
  ],
  gaming: [
    "cinematic-deep-atmosphere",
    "high-contrast-arcade-pop",
    "tactile-print-manual",
    "obsidian-signal",
  ],
  hardware: [
    "anodized-industrial",
    "gallery-white-specimen",
    "dark-studio-lighting",
    "swiss-technical-poster",
  ],
  product: [
    "gallery-white-specimen",
    "tactile-analog-print",
    "playful-saturated-pop",
    "botanical-paper-flat",
    "monochrome-editorial",
  ],
  service: [
    "editorial-ink-on-paper",
    "warm-architectural-stone",
    "high-contrast-swiss",
    "quiet-navy-dossier",
  ],
  place: [
    "sunlit-photo-flat",
    "tactile-analog-print",
    "warm-plaster-editorial",
    "botanical-paper-flat",
    "poster-color-block",
  ],
  editorial: [
    "editorial-ink-on-paper",
    "high-contrast-swiss",
    "marginalia-bookplate",
    "poster-color-block",
  ],
  creative: [
    "playful-saturated-pop",
    "high-contrast-swiss",
    "cinematic-deep-atmosphere",
    "tactile-analog-print",
    "gallery-white-specimen",
  ],
};

const CONTAINMENT_MODES = [
  "mode-1-open-canvas",
  "mode-2-hairline-index",
  "mode-3-tonal-field",
  "mode-4-asymmetric-specimen",
  "mode-5-selective-bounded",
];

const HEADING_PLACEMENTS = [
  "left-margin-marginalia",
  "hanging-display-top",
  "bottom-anchored-over-field",
  "overlapping-media-edge",
  "sticky-chapter-rail",
  "inline-prose-emergence",
  "centered-title-page",
];

const DIVIDER_LANGUAGES = [
  "negative-space-only",
  "bleed-color-block",
  "hairline-varied-weight",
  "typographic-ornament-mark",
  "double-rule-chapter",
];

const EXCLUDABLE_TROPES = [
  "centered-eyebrow-h1-two-ctas",
  "three-equal-icon-feature-cards",
  "broadsheet-0px-hairline-everywhere",
  "cream-serif-terracotta-palette",
  "numbered-01-02-03-non-sequence",
  "single-italic-accent-word-in-headline",
  "arrow-glyph-appended-to-every-button",
  "middle-dot-meta-chains",
  "fake-stats-strip-before-proof",
];

function makePrng(seedText: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedText.length; i += 1) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickUnique(pool: string[], used: Set<string>, rng: () => number) {
  const fresh = pool.filter((item) => !used.has(item));
  const list = fresh.length ? fresh : pool;
  const choice = list[Math.floor(rng() * list.length)];
  used.add(choice);
  return choice;
}

function dealBatch(kind: DealKind, seed: number) {
  const rng = makePrng(`${seed}:${kind}`);
  const used = {
    grammar: new Set<string>(),
    world: new Set<string>(),
    containment: new Set<string>(),
    heading: new Set<string>(),
    divider: new Set<string>(),
  };
  return Array.from({ length: 3 }, (_, idx) => {
    const grammar = pickUnique(GRAMMARS_BY_KIND[kind], used.grammar, rng);
    const world = pickUnique(WORLDS_BY_KIND[kind], used.world, rng);
    const containment = pickUnique(CONTAINMENT_MODES, used.containment, rng);
    const heading = pickUnique(HEADING_PLACEMENTS, used.heading, rng);
    const divider = pickUnique(DIVIDER_LANGUAGES, used.divider, rng);
    const tropeUsed = new Set<string>();
    const exclude = [
      pickUnique(EXCLUDABLE_TROPES, tropeUsed, rng),
      pickUnique(EXCLUDABLE_TROPES, tropeUsed, rng),
    ];
    return {
      option: idx + 1,
      grammar,
      world,
      containment,
      heading,
      divider,
      exclude,
    };
  });
}

function Meter({
  value,
  max,
  tone,
}: {
  value: number;
  max: number;
  tone: "action" | "muted" | "faint";
}) {
  const cells = 14;
  const lit = Math.round((value / max) * cells);
  const color =
    tone === "action"
      ? "bg-action"
      : tone === "muted"
        ? "bg-ink-muted"
        : "bg-ink-faint";
  return (
    <span className="flex gap-[3px]" aria-hidden="true">
      {Array.from({ length: cells }, (_, i) => (
        <span
          key={i}
          className={`h-3 flex-1 rounded-full ${i < lit ? color : "bg-white/10"}`}
        />
      ))}
    </span>
  );
}

export function Receipt() {
  const [dealKind, setDealKind] = useState<DealKind>("software");
  const [seed, setSeed] = useState(42);
  const deals = useMemo(() => dealBatch(dealKind, seed), [dealKind, seed]);

  return (
    <section
      id="receipt"
      aria-labelledby="receipt-title"
      className="relative overflow-x-clip"
    >
      <div className="mx-auto max-w-[88rem] px-5 py-24 sm:px-8 lg:py-36">
        <SectionHead
          id="receipt-title"
          kicker="pixelcraft-direction · applied here"
          title="This page diverged before it was built."
        >
          <p>
            Four directions were sampled, each with the probability a typical
            model would choose it. The likeliest lost first. The winner had the
            lowest prior and the highest evidence-weighted score.
          </p>
        </SectionHead>

        <ol className="mt-16 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {THIS_PAGE_DIRECTIONS.map((d, i) => (
            <li key={d.id} className="relative">
              {d.won ? (
                <div
                  aria-hidden="true"
                  className="absolute -inset-6 -z-10 opacity-50 blur-2xl"
                  style={{
                    background:
                      "radial-gradient(closest-side, color-mix(in oklab, var(--color-glow-cyan) 40%, transparent), transparent)",
                  }}
                />
              ) : null}
              <Reveal delay={i * 0.06} className="h-full">
                <PixelFrame
                  lit={d.won}
                  className="h-full"
                  innerClassName={`flex flex-col p-6 ${d.won ? "bg-raised" : ""}`}
                >
                  <p className="flex items-center justify-between font-pixel text-[0.75rem] uppercase">
                    <span className={d.won ? "text-action" : "text-ink-faint"}>
                      Direction {d.id}
                    </span>
                    <span className={d.won ? "text-action" : "text-ink-faint"}>
                      {d.won ? "Selected" : "Rejected"}
                    </span>
                  </p>
                  <h3 className="mt-6 display-wide text-[1.625rem] leading-[1.02]">
                    {d.name}
                  </h3>
                  <dl className="mt-8 grid gap-5">
                    <div>
                      <dt className="flex justify-between font-mono text-[0.75rem] text-ink-faint">
                        <span>p(conventional)</span>
                        <span className="text-ink tabular">
                          {d.p.toFixed(2)}
                        </span>
                      </dt>
                      <dd className="mt-2">
                        <Meter value={d.p} max={1} tone="faint" />
                      </dd>
                    </div>
                    <div>
                      <dt className="flex justify-between font-mono text-[0.75rem] text-ink-faint">
                        <span>score</span>
                        <span className="text-ink tabular">
                          <span data-count={d.score}>{d.score}</span> /{" "}
                          {MAX_SCORE}
                        </span>
                      </dt>
                      <dd className="mt-2">
                        <Meter
                          value={d.score}
                          max={MAX_SCORE}
                          tone={d.won ? "action" : "muted"}
                        />
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-8 border-t border-line pt-5 text-[0.9375rem] leading-relaxed text-ink-muted">
                    {d.verdict}
                  </p>
                </PixelFrame>
              </Reveal>
            </li>
          ))}
        </ol>

        <dl className="mt-16 grid gap-x-10 gap-y-8 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [
              "Signature",
              "The real mark assembles from muted pixels. A slow light sweep keeps the identity alive.",
            ],
            [
              "Type",
              "Archivo at 125% width for display, 100% for reading. Silkscreen only for pixel labels.",
            ],
            [
              "Light",
              "Petrol ink, pale mint, a touch of iris. The gallery gets its own quiet light table.",
            ],
            [
              "Motion",
              "Assembly, comparison, then a deliberate sequence. No 3D, click-to-reveal content, or scroll hijacking.",
            ],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="font-pixel text-[0.75rem] text-action uppercase">
                {k}
              </dt>
              <dd className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
                {v}
              </dd>
            </div>
          ))}
        </dl>

        {/* Interactive deal-direction.mjs workbench */}
        <div
          id="dealer"
          className="mt-20 border-t border-line-strong pt-14"
          aria-labelledby="dealer-title"
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-pixel text-[0.75rem] tracking-[0.06em] text-action uppercase">
                Try deal-direction.mjs · deterministic divergence
              </p>
              <h3
                id="dealer-title"
                className="mt-4 display-wide text-[clamp(1.75rem,3.2vw,2.75rem)] leading-[1.02]"
              >
                Break monotony before the first line of code.
              </h3>
            </div>
            <p className="max-w-[44ch] text-[0.9375rem] leading-relaxed text-ink-muted lg:col-span-5">
              Pick a business kind and deal three non-overlapping structural
              combinations across page grammar, aesthetic world, containment
              mode, and excluded clichés.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Business kind"
              className="flex flex-wrap gap-1.5"
            >
              {DEAL_KINDS.map((k) => {
                const active = dealKind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDealKind(k)}
                    className={`min-h-10 rounded-full border px-4 font-mono text-[0.8125rem] transition-colors duration-150 motion-reduce:transition-none ${
                      active
                        ? "border-action bg-action text-on-action"
                        : "border-white/12 text-ink-muted hover:border-white/30 hover:text-ink"
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="ms-auto inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-5 font-mono text-[0.8125rem] font-medium text-void transition-colors duration-150 hover:bg-action motion-reduce:transition-none"
            >
              <PixelIcon name="reset" size={12} />
              Deal fresh seed ({seed})
            </button>
          </div>

          <ol
            aria-live="polite"
            className="mt-8 grid gap-6 border-t border-line pt-8 lg:grid-cols-3"
          >
            {deals.map((d) => (
              <li
                key={d.option}
                className="flex flex-col border-b border-line pb-6 lg:border-b-0 lg:border-e lg:pe-6 lg:pb-0 lg:last:border-e-0 lg:last:pe-0"
              >
                <p className="font-pixel text-[0.75rem] text-action uppercase tabular">
                  Option 0{d.option} · {dealKind}
                </p>
                <dl className="mt-5 grid gap-3 font-mono text-[0.8125rem]">
                  {[
                    ["Grammar", d.grammar],
                    ["World", d.world],
                    ["Containment", d.containment],
                    ["Heading", d.heading],
                    ["Divider", d.divider],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="flex items-baseline justify-between gap-4 border-b border-white/6 pb-2"
                    >
                      <dt className="text-ink-faint">{label}</dt>
                      <dd className="text-end text-ink">{val}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 font-mono text-[0.75rem] leading-relaxed text-ink-faint">
                  Exclude:{" "}
                  <span className="text-p1">{d.exclude.join(", ")}</span>
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-8 grid gap-4 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-8">
              <CopyCommand
                lines={[
                  `node skills/pixelcraft-direction/scripts/deal-direction.mjs deal --kind ${dealKind} --seed ${seed}`,
                ]}
                wrap
              />
            </div>
            <p className="flex flex-wrap items-center gap-2.5 text-[0.8125rem] text-ink-faint lg:col-span-4">
              <EvidenceStamp label="static" />
              <span>
                Client-side mirror of <code>deal-direction.mjs</code>. Zero AI
                inference; deterministic per seed.
              </span>
            </p>
          </div>
        </div>

        <p className="mt-10 flex flex-wrap items-center gap-3 text-[0.875rem] text-ink-faint">
          <EvidenceStamp label="waived" />
          <span>
            The supplied pixel identity stays. The quieter palette is a
            deliberate refinement, not a new template.
          </span>
        </p>
      </div>
    </section>
  );
}
