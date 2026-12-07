import { useRef } from "react";
import { PHASES } from "../data";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "../lib/gsap";
import { PixelLabel, useMotionPause } from "./pixel";

export function Loop() {
  const root = useRef<HTMLElement>(null);
  const { paused } = useMotionPause();

  useGSAP(
    () => {
      if (paused) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          '[data-loop="bar"]',
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top 55%",
              end: "bottom 55%",
              scrub: 0.5,
            },
          },
        );
        gsap.utils
          .toArray<HTMLElement>('[data-loop="card"]')
          .forEach((card, i) => {
            gsap.from(card, {
              y: 22,
              opacity: 0.25,
              duration: 0.75,
              delay: (i % 3) * 0.05,
              ease: "expo.out",
              clearProps: "transform",
              scrollTrigger: { trigger: card, start: "top 92%", once: true },
            });
            ScrollTrigger.create({
              trigger: card,
              start: "top 72%",
              end: "bottom 30%",
              onToggle: (self) => {
                card.classList.toggle("is-active", self.isActive);
              },
            });
          });
      });
      return () => {
        mm.revert();
        root.current
          ?.querySelectorAll(".is-active")
          .forEach((el) => el.classList.remove("is-active"));
      };
    },
    { scope: root, dependencies: [paused], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      id="loop"
      aria-labelledby="loop-title"
      className="relative mx-2 overflow-hidden rounded-sheet bg-deep sm:mx-4"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30 pixel-field [mask-image:radial-gradient(ellipse_at_15%_30%,black,transparent_70%)]"
      />
      <div className="relative mx-auto max-w-[88rem] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <PixelLabel>The Pixelcraft loop</PixelLabel>
            <h2
              id="loop-title"
              data-split
              className="mt-5 max-w-[16ch] display-wide text-[clamp(2.25rem,4.4vw,4rem)] leading-[0.98]"
            >
              A process, not a prompt slogan.
            </h2>
          </div>
          <p className="max-w-[40ch] text-[1rem] leading-relaxed text-ink-muted lg:col-span-5">
            Seven phases. An artifact and a gate at every step. Not just “make
            it beautiful.”
          </p>
        </div>
        <div
          aria-hidden="true"
          className="mt-10 h-1 overflow-hidden rounded-full bg-white/8"
        >
          <div
            data-loop="bar"
            className="h-full origin-left rounded-full bg-action"
          />
        </div>
        <ol className="mt-10 border-t border-line-strong">
          {PHASES.map((p, i) => (
            <li
              key={p.id}
              data-loop="card"
              className="group relative grid gap-5 border-b border-line py-7 transition-colors duration-300 before:absolute before:inset-y-5 before:start-0 before:w-[3px] before:rounded-full before:bg-action before:opacity-0 [&.is-active]:bg-white/[0.03] [&.is-active]:before:opacity-100 motion-reduce:transition-none lg:grid-cols-12 lg:items-start lg:gap-8 lg:ps-6"
            >
              <div className="flex items-baseline gap-4 lg:col-span-3">
                <span
                  data-loop="index"
                  className="font-pixel text-[1.25rem] leading-none text-ink-faint transition-colors group-[.is-active]:text-action tabular"
                >
                  {String(i).padStart(2, "0")}
                </span>
                <h3 className="display-wide text-[1.625rem] leading-none text-ink">
                  {p.name}
                </h3>
              </div>

              <div className="min-w-0 lg:col-span-5">
                <p className="text-[0.9375rem] leading-relaxed text-ink-muted">
                  {p.does}
                </p>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {p.skills.map((s) => (
                    <code
                      key={s}
                      className="rounded-full border border-white/12 px-2.5 py-0.5 text-[0.6875rem] text-ink-muted"
                    >
                      {s}
                    </code>
                  ))}
                </div>
              </div>

              <div className="min-w-0 border-t border-line/60 pt-4 lg:col-span-4 lg:border-t-0 lg:border-s lg:border-line lg:ps-6 lg:pt-0">
                <p className="font-mono text-[0.625rem] tracking-[0.06em] text-ink-faint uppercase">
                  Artifact
                </p>
                <p className="mt-1 break-words font-mono text-[0.8125rem] text-action">
                  {p.artifact}
                </p>
                <p className="mt-3 text-[0.8125rem] leading-relaxed text-ink-faint">
                  <span className="font-pixel text-[0.625rem] text-ink-muted uppercase">
                    Gate ·{" "}
                  </span>
                  {p.gate}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
