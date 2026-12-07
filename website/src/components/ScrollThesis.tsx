import { useRef, useState } from "react";
import { THESIS } from "../data";
import { gsap, MOTION_OK, useGSAP } from "../lib/gsap";
import { EvidenceStamp, PixelLabel, useMotionPause } from "./pixel";

const STEP_META = [
  {
    resLabel: "01 × 01 px",
    tag: "CONVENTIONAL MEAN · p = 0.85",
    caption: "Every default prompt collapses to the same centered template.",
  },
  {
    resLabel: "04 × 04 px",
    tag: "PLAN & FRAME · .pixelcraft/plan.md",
    caption:
      "Stack scored, facts classified, acceptance thresholds locked first.",
  },
  {
    resLabel: "16 × 16 px",
    tag: "DIVERGENCE · deal-direction.mjs",
    caption:
      "Four far-apart axes compete. The likeliest template loses on evidence.",
  },
  {
    resLabel: "512 × 512 px",
    tag: "VERIFIED SHIP · pixelcraft verify",
    caption:
      "Rendered capture, slop-scan === 0, and every claim labeled honestly.",
  },
] as const;

export function ScrollThesis() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { paused } = useMotionPause();
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      if (paused) {
        setActive(3);
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(`${MOTION_OK} and (min-width: 1024px)`, () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stage.current,
            start: "top top",
            end: "+=240%",
            pin: true,
            scrub: 0.65,
            anticipatePin: 1,
            onUpdate: (self) => {
              const idx = Math.min(
                THESIS.length - 1,
                Math.floor(self.progress * THESIS.length),
              );
              setActive(idx);
            },
          },
        });

        // Continuous progress scrub rail
        tl.fromTo(
          '[data-thesis="rail"]',
          { scaleX: 0.25 },
          { scaleX: 1, ease: "none", duration: 3 },
          0,
        );

        // Beat 0 -> 1: Average collapses into 4x4 architectural blueprint grid
        tl.to(
          '[data-specimen="0"]',
          { opacity: 0, scale: 0.9, duration: 0.6, ease: "power2.inOut" },
          0.6,
        )
          .fromTo(
            '[data-specimen="1"]',
            { opacity: 0, scale: 1.06, y: 18 },
            { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: "power2.out" },
            0.75,
          )
          // Beat 1 -> 2: Grid fans out into 4 contrasting direction planes
          .to(
            '[data-specimen="1"]',
            { opacity: 0, scale: 0.92, duration: 0.6, ease: "power2.inOut" },
            1.6,
          )
          .fromTo(
            '[data-specimen="2"]',
            { opacity: 0, scale: 0.94, y: 20 },
            { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: "power2.out" },
            1.75,
          )
          // Beat 2 -> 3: Winning direction snaps into verified 512px specimen
          .to(
            '[data-specimen="2"]',
            { opacity: 0, scale: 0.92, duration: 0.6, ease: "power2.inOut" },
            2.45,
          )
          .fromTo(
            '[data-specimen="3"]',
            { opacity: 0, scale: 1.05, y: 16 },
            { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: "expo.out" },
            2.55,
          );
      });

      return () => {
        mm.revert();
      };
    },
    { scope: root, dependencies: [paused], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      id="thesis"
      aria-labelledby="thesis-title"
      className="relative overflow-x-clip border-y border-line bg-deep/70"
    >
      {/* Desktop pinned scroll-craft chapter stage */}
      <div
        ref={stage}
        className="mx-auto hidden min-h-[100svh] max-w-[88rem] flex-col justify-center px-8 py-24 lg:flex"
      >
        <div className="flex items-end justify-between gap-8 border-b border-line pb-6">
          <div>
            <PixelLabel>Scroll study · resolution to verification</PixelLabel>
            <h2
              id="thesis-title"
              className="mt-4 display-wide text-[clamp(2rem,3.6vw,3.25rem)] leading-[0.98]"
            >
              From one blurred average to verified craft.
            </h2>
          </div>
          <div className="text-end font-mono text-[0.8125rem] tabular">
            <p className="text-action">{STEP_META[active].resLabel}</p>
            <p className="mt-1 text-ink-faint">
              CHAPTER 0{active + 1} / 0{THESIS.length}
            </p>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="mt-4 h-[3px] overflow-hidden rounded-full bg-white/8"
        >
          <div
            data-thesis="rail"
            className="h-full origin-left rounded-full bg-[linear-gradient(90deg,var(--color-glow-cyan),var(--color-action),var(--color-glow-orchid))]"
          />
        </div>

        <div className="mt-10 grid grid-cols-12 items-center gap-10">
          {/* Left: 4 narrative chapters synchronized to scroll progress */}
          <ol className="col-span-5 grid gap-3">
            {THESIS.map((ch, idx) => {
              const isCurrent = idx === active;
              return (
                <li
                  key={ch.res}
                  className={`rounded-tile border px-5 py-4 transition-[border-color,background-color,opacity] duration-200 motion-reduce:transition-none ${
                    isCurrent
                      ? "border-action/60 bg-raised/90 opacity-100"
                      : "border-white/8 bg-void/35 opacity-55"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-pixel text-[0.6875rem] text-action uppercase tabular">
                      {String(ch.res).padStart(3, "0")} px
                    </span>
                    <span className="font-mono text-[0.6875rem] text-ink-faint">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-2 display-wide text-[1.25rem] leading-tight text-ink">
                    {ch.title}
                  </h3>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-ink-muted">
                    {ch.body}
                  </p>
                </li>
              );
            })}
          </ol>

          {/* Right: Scrubbed visual specimen morphing across 4 states */}
          <div className="gborder relative col-span-7 aspect-[16/11] overflow-hidden rounded-card bg-void p-8 shadow-lift">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25 pixel-field"
            />
            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-center justify-between font-mono text-[0.75rem]">
                <span className="text-action">{STEP_META[active].tag}</span>
                <span className="text-ink-faint tabular">
                  {STEP_META[active].resLabel}
                </span>
              </div>

              <div className="relative my-6 flex-1">
                {/* Specimen 0: The blurred generic average */}
                <div
                  data-specimen="0"
                  className="absolute inset-0 flex flex-col items-center justify-center rounded-tile border border-white/10 bg-deep/90 p-6"
                >
                  <div className="size-24 rounded-full bg-[radial-gradient(circle,var(--color-glow-orchid),var(--color-glow-blue),transparent_72%)] opacity-80 blur-md" />
                  <p className="mt-5 font-mono text-[0.8125rem] text-ink-muted">
                    mean(landing_pages) → 1 blurred pixel
                  </p>
                  <div className="mt-5 grid w-full max-w-md grid-cols-3 gap-2 opacity-60">
                    <div className="h-14 rounded-ctl border border-white/15 bg-white/5" />
                    <div className="h-14 rounded-ctl border border-white/15 bg-white/5" />
                    <div className="h-14 rounded-ctl border border-white/15 bg-white/5" />
                  </div>
                </div>

                {/* Specimen 1: 4x4 architectural blueprint grid */}
                <div
                  data-specimen="1"
                  className="absolute inset-0 flex flex-col justify-between rounded-tile border border-action/30 bg-deep/95 p-6 opacity-0"
                >
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      "repo-observed",
                      "user-provided",
                      "platform-floor",
                      "unknown -> ask",
                    ].map((label) => (
                      <span
                        key={label}
                        className="rounded-ctl border border-action/30 bg-action/8 px-2.5 py-2 font-mono text-[0.7rem] text-action"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                  <div className="grid flex-1 grid-cols-12 gap-3 pt-4">
                    <div className="col-span-4 rounded-ctl border border-dashed border-line-strong bg-void/60 p-3 font-mono text-[0.7rem] text-ink-faint">
                      .pixelcraft/plan.md
                      <span className="mt-2 block text-ink">
                        Stack matrix + acceptance.json locked
                      </span>
                    </div>
                    <div className="col-span-8 rounded-ctl border border-line bg-void/60 p-3 font-mono text-[0.7rem] text-ink-faint">
                      Containment &amp; IA skeleton
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <span className="h-16 rounded border border-white/10 bg-white/4" />
                        <span className="col-span-2 h-16 rounded border border-action/35 bg-action/10" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Specimen 2: 16x16 four contrasting directions */}
                <div
                  data-specimen="2"
                  className="absolute inset-0 grid grid-cols-2 gap-3 opacity-0"
                >
                  {[
                    {
                      id: "A",
                      title: "Neon launch",
                      p: "p = 0.55",
                      won: false,
                    },
                    {
                      id: "B",
                      title: "Swiss sheet",
                      p: "p = 0.15",
                      won: false,
                    },
                    {
                      id: "C",
                      title: "Fake terminal",
                      p: "p = 0.20",
                      won: false,
                    },
                    {
                      id: "D",
                      title: "Evidence ledger",
                      p: "p = 0.10 · WON",
                      won: true,
                    },
                  ].map((d) => (
                    <div
                      key={d.id}
                      className={`flex flex-col justify-between rounded-tile border p-4 font-mono ${
                        d.won
                          ? "border-action bg-raised shadow-glow-action"
                          : "border-white/10 bg-deep/75 opacity-60"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[0.75rem]">
                        <span
                          className={d.won ? "text-action" : "text-ink-faint"}
                        >
                          DIR {d.id}
                        </span>
                        <span className={d.won ? "text-action" : "text-p1"}>
                          {d.p}
                        </span>
                      </div>
                      <p className="display-wide text-[1.125rem] text-ink">
                        {d.title}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Specimen 3: 512px verified ship ledger */}
                <div
                  data-specimen="3"
                  className="absolute inset-0 flex flex-col justify-between rounded-tile border border-action/60 bg-raised/90 p-6 opacity-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <EvidenceStamp label="rendered" />
                    <EvidenceStamp label="static" />
                    <span className="ms-auto rounded-full bg-action px-3 py-1 font-mono text-[0.75rem] font-medium text-on-action">
                      slop-scan: 0 · PASS
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 font-mono text-[0.75rem]">
                    <div className="rounded-ctl bg-void/70 p-3">
                      <span className="block text-ink-faint">Breakpoints</span>
                      <span className="mt-1 block text-ink tabular">
                        390 · 768 · 1440
                      </span>
                    </div>
                    <div className="rounded-ctl bg-void/70 p-3">
                      <span className="block text-ink-faint">Contrast</span>
                      <span className="mt-1 block text-action tabular">
                        WCAG 2.2 AA
                      </span>
                    </div>
                    <div className="rounded-ctl bg-void/70 p-3">
                      <span className="block text-ink-faint">Tokens</span>
                      <span className="mt-1 block text-ink">
                        DTCG + DESIGN.md
                      </span>
                    </div>
                  </div>
                  <p className="font-mono text-[0.8125rem] text-ink-muted">
                    $ pixelcraft verify --target src → exit 0 (PASS_STUDIO)
                  </p>
                </div>
              </div>

              <p className="font-mono text-[0.8125rem] text-ink-muted">
                {STEP_META[active].caption}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / reduced-motion editorial stack (no scroll trap) */}
      <div className="mx-auto max-w-[88rem] px-5 py-16 sm:px-8 lg:hidden">
        <PixelLabel>Resolution to verification</PixelLabel>
        <h2 className="mt-4 display-wide text-[clamp(1.85rem,6vw,2.75rem)] leading-[1.02]">
          From one blurred average to verified craft.
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {THESIS.map((ch, idx) => (
            <li
              key={ch.res}
              className="surface rounded-card p-5"
              data-reveal=""
            >
              <p className="font-pixel text-[0.6875rem] text-action uppercase tabular">
                {STEP_META[idx].resLabel}
              </p>
              <h3 className="mt-3 display-wide text-[1.25rem] leading-tight">
                {ch.title}
              </h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
                {ch.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
