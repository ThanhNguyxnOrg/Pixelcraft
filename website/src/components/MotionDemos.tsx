import { useRef, useState } from "react";
import { NPM_PKG, SKILLS, TOTAL_SCRIPTS } from "../data";
import { publicUrl } from "../lib/publicUrl";
import { usePromoMotion } from "../lib/usePromoMotion";
import { PixelIcon, PixelLabel } from "./pixel";

const frame =
  "gborder relative isolate w-full min-w-0 overflow-hidden rounded-card border border-line bg-deep";

const REFINE_SPECIMENS = [
  {
    id: "coffee",
    stack: "HTML / CSS 2026",
    label: "Small-batch roaster",
    beforeScore: 32,
    before: publicUrl("gallery/coffee/before.webp"),
    after: publicUrl("gallery/coffee/after.webp"),
  },
  {
    id: "swiftui",
    stack: "SwiftUI · iOS 26",
    label: "FX Treasury",
    beforeScore: 225,
    before: publicUrl("gallery/swiftui/before.webp"),
    after: publicUrl("gallery/swiftui/after.webp"),
  },
  {
    id: "kubetrace",
    stack: "Rust · Ratatui TUI",
    label: "Span Waterfall",
    beforeScore: 250,
    before: publicUrl("gallery/kubetrace/before.webp"),
    after: publicUrl("gallery/kubetrace/after.webp"),
  },
  {
    id: "saas",
    stack: "Next.js 15 · React",
    label: "B2B Workspace",
    beforeScore: 67,
    before: publicUrl("gallery/saas/before.webp"),
    after: publicUrl("gallery/saas/after.webp"),
  },
] as const;

function PackPromo() {
  const root = useRef<HTMLDivElement>(null);
  usePromoMotion(root, (tl) => {
    tl.fromTo(
      "[data-pack-scene]",
      { opacity: 0.15, y: 6 },
      { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" },
      0,
    )
      .fromTo(
        "[data-pack-command]",
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.5 },
        0.15,
      )
      .fromTo(
        "[data-pack-dot]",
        { opacity: 0.12, scale: 0.45 },
        {
          opacity: 1,
          scale: 1,
          stagger: 0.03,
          duration: 0.4,
          ease: "back.out(1.4)",
        },
        0.85,
      )
      .fromTo(
        "[data-pack-rule]",
        { scaleX: 0 },
        { scaleX: 1, duration: 0.75, ease: "power2.inOut" },
        1.25,
      )
      .fromTo(
        "[data-pack-verify]",
        { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: 0.45 },
        2.15,
      )
      .to(
        "[data-pack-scene]",
        { opacity: 0.15, y: -6, duration: 0.35, ease: "power2.in" },
        5.5,
      );
  });
  return (
    <div
      ref={root}
      data-promo="pack"
      aria-hidden="true"
      className={`${frame} flex aspect-[1.5] min-h-72 flex-col justify-center px-5 py-8 sm:px-9`}
    >
      <div className="absolute inset-x-0 top-0 flex h-10 items-center gap-1.5 border-b border-line px-5">
        <i className="size-1.5 rounded-full bg-ink-ghost" />
        <i className="size-1.5 rounded-full bg-ink-ghost" />
        <i className="size-1.5 rounded-full bg-action" />
        <span className="ms-auto font-mono text-[0.625rem] text-ink-faint">
          pixelcraft · install + verify loop
        </span>
      </div>
      <div data-pack-scene className="pt-5">
        <div
          data-pack-command
          className="font-mono text-[clamp(.72rem,1.2vw,.9375rem)] leading-7"
        >
          <span className="text-action">$</span> npm i -g {NPM_PKG}
          <br />
          <span className="text-action">$</span> pixelcraft add all --agent
          claude
          <br />
          <span className="text-action">$</span> pixelcraft verify --target src
        </div>
        <div className="my-6 grid grid-cols-13 gap-1.5 sm:gap-2">
          {SKILLS.map((skill) => (
            <span
              key={skill.name}
              data-pack-dot
              className="aspect-square rounded-[3px] bg-action"
            />
          ))}
        </div>
        <div data-pack-rule className="h-px origin-left bg-action/35" />
        <div
          data-pack-verify
          className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[0.6875rem] text-ink-muted"
        >
          <span className="text-action">
            {SKILLS.length} skills · {TOTAL_SCRIPTS} CLIs · DESIGN.md
          </span>
          <span>slop-scan: 0 · PASS</span>
        </div>
      </div>
    </div>
  );
}

function DirectionPromo() {
  const root = useRef<HTMLDivElement>(null);
  usePromoMotion(root, (tl) => {
    tl.fromTo(
      "[data-direction-scene]",
      { opacity: 0.15, y: 6 },
      { opacity: 1, y: 0, duration: 0.35 },
      0,
    )
      .fromTo(
        "[data-direction-card]",
        { y: 50, opacity: 0, scale: 0.88 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.8,
          stagger: 0.12,
          ease: "expo.out",
        },
        0.2,
      )
      .fromTo(
        "[data-roast-curve]",
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 0.95, ease: "power2.inOut" },
        1.05,
      )
      .to(
        "[data-direction-other]",
        { opacity: 0.28, y: 9, scale: 0.95, duration: 0.65 },
        2.75,
      )
      .to(
        "[data-direction-pick]",
        {
          y: -10,
          rotation: 0,
          scale: 1.05,
          duration: 0.75,
          ease: "power3.inOut",
        },
        2.75,
      )
      .fromTo(
        "[data-direction-note]",
        { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: 0.4 },
        3.15,
      )
      .to(
        "[data-direction-scene], [data-direction-note]",
        { opacity: 0.15, y: -6, duration: 0.4 },
        5.8,
      );
  });
  return (
    <div
      ref={root}
      data-promo="direction"
      aria-hidden="true"
      className={`${frame} aspect-[1.5] min-h-72`}
    >
      <div className="absolute inset-x-5 top-4 flex justify-between font-mono text-[0.625rem] tracking-wider text-ink-faint">
        <span>deal-direction.mjs · --kind product</span>
        <span>3 NON-OVERLAPPING AXES</span>
      </div>
      <div data-direction-scene className="absolute inset-0">
        <div
          data-direction-card
          data-direction-other
          className="absolute start-[6%] top-[24%] h-[58%] w-[42%] -rotate-9 rounded-tile bg-paper p-[5%] text-paper-ink shadow-lift"
        >
          <p className="flex justify-between font-mono text-[0.6rem] uppercase">
            <span>Data-led</span>
            <span>p=0.35</span>
          </p>
          <p className="mt-3 font-mono text-[clamp(1.3rem,3vw,2.4rem)] leading-none">
            ROAST
            <br />
            042.
          </p>
          <svg viewBox="0 0 180 65" className="mt-4 w-full" fill="none">
            <path
              d="M0 60H180M0 30H180M0 0H180"
              stroke="currentColor"
              opacity=".15"
            />
            <path
              data-roast-curve
              pathLength="1"
              strokeDasharray="1"
              d="M0 56C25 54 25 62 42 47S68 49 82 33S110 41 126 19S160 25 180 3"
              stroke="currentColor"
              strokeWidth="3"
            />
          </svg>
        </div>
        <div
          data-direction-card
          data-direction-other
          className="absolute start-[30%] top-[18%] h-[58%] w-[42%] rotate-2 rounded-tile border border-line-strong bg-panel p-[5%] text-glow-orange shadow-lift"
        >
          <p className="flex justify-between font-mono text-[0.6rem] uppercase">
            <span>Editorial</span>
            <span>p=0.25</span>
          </p>
          <p className="mt-4 display-condensed text-[clamp(2rem,5vw,4.3rem)] leading-[.8]">
            FIELD
            <br />
            NOTES.
          </p>
          <span className="mt-5 block h-px w-3/4 bg-current" />
          <span className="mt-2 block h-px w-1/2 bg-current opacity-40" />
        </div>
        <div
          data-direction-card
          data-direction-pick
          className="absolute start-[51%] top-[28%] z-10 h-[58%] w-[42%] rotate-9 rounded-tile bg-action p-[5%] text-on-action shadow-lift"
        >
          <p className="flex justify-between font-mono text-[0.6rem] uppercase">
            <span>Selected</span>
            <span>p=0.10</span>
          </p>
          <p className="mt-4 display-wide text-[clamp(1.25rem,3vw,2.5rem)] leading-[.88]">
            CEDAR
            <br />
            ROAST-
            <br />
            ERS.
          </p>
          <span className="absolute bottom-[9%] start-[12%] font-mono text-[0.6rem] uppercase">
            PORTLAND, OR · MODE 2
          </span>
        </div>
      </div>
      <div
        data-direction-note
        className="absolute inset-x-5 bottom-3 flex justify-between font-mono text-[0.625rem] tracking-wider text-action"
      >
        <span>A CHOICE. NOT AN AVERAGE.</span>
        <span>0 OVERLAPPING AXES</span>
      </div>
    </div>
  );
}

function RefinePromo({
  specimen,
}: {
  specimen: (typeof REFINE_SPECIMENS)[number];
}) {
  const root = useRef<HTMLDivElement>(null);
  usePromoMotion(root, (tl) => {
    tl.fromTo(
      "[data-refine-after]",
      { clipPath: "inset(0 0 0 100%)" },
      { clipPath: "inset(0 0 0 0%)", duration: 2.4, ease: "power2.inOut" },
      0.7,
    )
      .fromTo(
        "[data-refine-divider]",
        { left: "100%" },
        { left: "0%", duration: 2.4, ease: "power2.inOut" },
        0.7,
      )
      .to(
        "[data-refine-after]",
        { clipPath: "inset(0 0 0 100%)", duration: 1.5, ease: "power2.inOut" },
        4.9,
      )
      .to(
        "[data-refine-divider]",
        { left: "100%", duration: 1.5, ease: "power2.inOut" },
        4.9,
      );
  });
  return (
    <div
      ref={root}
      data-promo="refine"
      aria-hidden="true"
      className={`${frame} aspect-[1.6]`}
    >
      <img
        src={specimen.before}
        alt=""
        width={1440}
        height={900}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        data-refine-after
        style={{ clipPath: "inset(0 0 0 50%)" }}
        className="absolute inset-0"
      >
        <img
          src={specimen.after}
          alt=""
          width={1440}
          height={900}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
      <span
        data-promo-label
        className="absolute start-3 top-3 rounded-full bg-void/90 px-3 py-1.5 font-mono text-[0.6875rem] text-ink tabular"
      >
        DEFAULT · score {specimen.beforeScore}
      </span>
      <span
        data-promo-label
        className="absolute end-3 top-3 rounded-full bg-action px-3 py-1.5 font-mono text-[0.6875rem] font-medium text-on-action tabular"
      >
        {specimen.stack} · score 0
      </span>
      <div
        data-refine-divider
        style={{ left: "50%" }}
        className="absolute inset-y-0 w-0.5 bg-action shadow-lift"
      />
    </div>
  );
}

export function MotionDemos() {
  const [specimenId, setSpecimenId] =
    useState<(typeof REFINE_SPECIMENS)[number]["id"]>("coffee");
  const activeSpecimen =
    REFINE_SPECIMENS.find((s) => s.id === specimenId) ?? REFINE_SPECIMENS[0];

  return (
    <section
      id="film"
      aria-labelledby="demos-title"
      className="relative py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <PixelLabel>Pixelcraft, in motion</PixelLabel>
            <h2
              id="demos-title"
              className="mt-5 max-w-[17ch] display-wide text-[clamp(2rem,4.4vw,4rem)] leading-[.98]"
            >
              Less default.
              <br />
              <span className="text-action">More deliberate.</span>
            </h2>
          </div>
          <p className="max-w-[36ch] text-[0.9375rem] leading-relaxed text-ink-muted">
            Three interactive studies across install, deterministic divergence,
            and multi-stack verification. Authored specimens, not live AI runs.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-x-7 gap-y-14 lg:grid-cols-2">
          <article className="min-w-0">
            <PackPromo />
            <div className="mt-5 flex gap-4">
              <span className="pt-1 font-mono text-xs text-action">01 /</span>
              <div>
                <h3 className="text-xl font-semibold tracking-tight">
                  Install once. Verify every build.
                </h3>
                <p className="mt-2 max-w-[43ch] text-sm leading-relaxed text-ink-muted">
                  One command brings {SKILLS.length} source-backed skills and{" "}
                  {TOTAL_SCRIPTS} runnable CLIs into the agent you already use.
                </p>
              </div>
            </div>
          </article>
          <article className="min-w-0">
            <DirectionPromo />
            <div className="mt-5 flex gap-4">
              <span className="pt-1 font-mono text-xs text-action">02 /</span>
              <div>
                <h3 className="text-xl font-semibold tracking-tight">
                  Diverge with real priors before code.
                </h3>
                <p className="mt-2 max-w-[43ch] text-sm leading-relaxed text-ink-muted">
                  Deterministic dealing across non-overlapping page grammars and
                  containment modes—so the lowest-prior, highest-fit concept
                  wins.
                </p>
              </div>
            </div>
          </article>
          <article className="grid min-w-0 grid-cols-1 items-center gap-7 border-t border-line pt-10 lg:col-span-2 lg:grid-cols-[.75fr_1.25fr] lg:gap-14">
            <div className="flex gap-4">
              <span className="pt-1 font-mono text-xs text-action">03 /</span>
              <div className="min-w-0">
                <h3 className="max-w-[15ch] display-wide text-[clamp(1.75rem,3vw,2.75rem)] leading-none">
                  Same brief.
                  <br />
                  Native stack craft.
                </h3>
                <p className="mt-4 max-w-[36ch] text-sm leading-relaxed text-ink-muted">
                  Switch stacks below to watch real before-and-after specimens
                  wipe from generic AI defaults to idiomatic, zero-finding craft
                  in HTML/CSS, SwiftUI, Rust Ratatui, and Next.js.
                </p>
                <div
                  role="group"
                  aria-label="Choose multi-stack demo specimen"
                  className="mt-5 flex flex-wrap gap-1.5"
                >
                  {REFINE_SPECIMENS.map((s) => {
                    const selected = s.id === specimenId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSpecimenId(s.id)}
                        className={`min-h-9 rounded-full border px-3.5 font-mono text-[0.75rem] transition-colors duration-150 motion-reduce:transition-none ${
                          selected
                            ? "border-action bg-action text-on-action"
                            : "border-white/12 text-ink-muted hover:border-white/30 hover:text-ink"
                        }`}
                      >
                        {s.stack}
                      </button>
                    );
                  })}
                </div>
                <a
                  href={`#gallery`}
                  className="mt-5 inline-flex min-h-11 items-center gap-3 font-mono text-xs text-action underline underline-offset-4"
                >
                  Inspect all 22 exhibits in the gallery{" "}
                  <PixelIcon name="arrow" size={11} />
                </a>
              </div>
            </div>
            <RefinePromo key={activeSpecimen.id} specimen={activeSpecimen} />
          </article>
        </div>
      </div>
    </section>
  );
}
