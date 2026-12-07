import { useEffect, useRef } from "react";
import {
  AGENT_TARGET_COUNT,
  NPM_PKG,
  REPO_URL,
  SKILLS,
  STACKS,
  TOTAL_REFERENCES,
  TOTAL_SCRIPTS,
  VERSION,
} from "../data";
import {
  gsap,
  MOTION_OK,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from "../lib/gsap";
import { PixelLogo } from "./PixelLogo";
import { CopyCommand, PixelIcon, useMotionPause } from "./pixel";

function StackTicker() {
  const track = useRef<HTMLUListElement>(null);
  const { paused } = useMotionPause();
  const tween = useRef<gsap.core.Tween | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const syncRef = useRef<(() => void) | null>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      tween.current = gsap.to(track.current, {
        xPercent: -50,
        duration: Math.max(64, Math.round(STACKS.length * 1.4)),
        ease: "none",
        repeat: -1,
        paused: true,
      });
      const st = ScrollTrigger.create({
        trigger: track.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: () => syncRef.current?.(),
      });
      const sync = () => {
        tween.current?.paused(
          !st.isActive || document.hidden || pausedRef.current,
        );
      };
      syncRef.current = sync;
      document.addEventListener("visibilitychange", sync);
      sync();
      return () => {
        st.kill();
        syncRef.current = null;
        document.removeEventListener("visibilitychange", sync);
      };
    });
    return () => mm.revert();
  });

  useEffect(() => {
    syncRef.current?.();
  }, [paused]);

  const items = [...STACKS, ...STACKS];
  return (
    <div className="relative overflow-hidden py-5 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
      <p className="sr-only">
        Framework coverage includes: {STACKS.join(", ")}.
      </p>
      <ul
        ref={track}
        aria-hidden="true"
        className="flex w-max gap-3 will-change-transform"
      >
        {items.map((s, i) => (
          <li
            key={`${s}-${i}`}
            className="surface rounded-full px-5 py-2.5 font-mono text-[0.875rem] whitespace-nowrap text-ink-muted"
          >
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Masthead() {
  const root = useRef<HTMLElement>(null);
  const { paused } = useMotionPause();

  useGSAP(
    () => {
      if (paused) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const tl = gsap.timeline({
          defaults: { ease: "expo.out" },
        });
        tl.from('[data-stage="badge"]', { y: 12, duration: 0.6 });
        tl.from('[data-stage="avg"]', { y: 10, duration: 0.55 }, 0.04);
        SplitText.create('[data-stage="claim"]', {
          type: "lines,words",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.words, {
              yPercent: 110,
              rotate: 2,
              duration: 0.9,
              stagger: 0.05,
              delay: 0.08,
              ease: "expo.out",
            }),
        });
        tl.from(
          '[data-stage="rest"] > *',
          { y: 18, duration: 0.75, stagger: 0.06, clearProps: "transform" },
          0.22,
        );
        tl.from(
          '[data-stage="stat"]',
          { y: 20, opacity: 0, duration: 0.8, stagger: 0.06 },
          0.45,
        );
        // Counters run once with the entrance.
        gsap.utils.toArray<HTMLElement>('[data-stage="num"]').forEach((el) => {
          const end = Number(el.dataset.value);
          const o = { v: 0 };
          tl.to(
            o,
            {
              v: end,
              duration: 0.9,
              ease: "power3.out",
              onUpdate: () => {
                el.textContent = String(Math.round(o.v) || end);
              },
            },
            0.9,
          );
        });
        // The copy block lifts slightly slower than the page, so the stage has depth.
        gsap.to('[data-stage="copy"]', {
          y: -44,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });
        gsap.fromTo(
          '[data-stage="trace"]',
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            duration: 1.8,
            stagger: 0.14,
            ease: "power2.inOut",
            delay: 0.4,
          },
        );
        gsap.from('[data-stage="coordinates"]', {
          opacity: 0,
          y: 8,
          duration: 0.8,
          delay: 1.2,
        });
        // Light travels along the mark's existing pixel-grid routes. These are
        // small SVG strokes / composited gradients, not extra canvas renderers.
        gsap.set('[data-stage="signal"]', { opacity: 0.75 });
        const signals = gsap.to('[data-stage="signal"]', {
          strokeDashoffset: -2,
          duration: 10,
          ease: "none",
          stagger: 0.8,
          repeat: -1,
          paused: true,
        });
        const light = gsap.to('[data-stage="light"]', {
          xPercent: 12,
          yPercent: -6,
          scale: 1.08,
          duration: 8,
          stagger: 1.5,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          paused: true,
        });
        let onscreen = false;
        const sync = () => {
          const stop = !onscreen || document.hidden;
          signals.paused(stop);
          light.paused(stop);
        };
        const visibility = ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            onscreen = self.isActive;
            sync();
          },
        });
        onscreen = visibility.isActive;
        document.addEventListener("visibilitychange", sync);
        sync();
        return () => document.removeEventListener("visibilitychange", sync);
      });
      return () => {
        mm.revert();
        root.current
          ?.querySelectorAll<HTMLElement>('[data-stage="num"]')
          .forEach((el) => {
            el.textContent = el.dataset.value ?? "";
          });
      };
    },
    { scope: root, dependencies: [paused], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      aria-labelledby="stage-title"
      className="relative isolate overflow-hidden"
    >
      {/* Brand light: diagonal streaks from assets/originals/pixelcraft-theme.png, plus the live mark. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div
          data-stage="light"
          className="absolute -start-[30%] -top-[25%] h-[140%] w-[85%] opacity-35 [background:radial-gradient(ellipse_at_center,var(--color-glow-cyan),transparent_64%)]"
        />
        <div
          data-stage="light"
          className="absolute -end-[18%] top-[8%] h-[110%] w-[82%] opacity-40 [background:radial-gradient(ellipse_at_center,var(--color-glow-orchid),transparent_65%)]"
        />
        <div className="absolute inset-0 opacity-35 pixel-field [mask-image:radial-gradient(ellipse_at_70%_45%,black,transparent_70%)]" />
      </div>
      <PixelLogo className="absolute inset-0 -z-10" />
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 -z-10 hidden h-full w-full text-action/15 lg:block"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1">
          <path
            data-stage="trace"
            pathLength="1"
            strokeDasharray="1"
            d="M800 160H1180V240H1270"
          />
          <path
            data-stage="trace"
            pathLength="1"
            strokeDasharray="1"
            d="M830 640H1000V720H1270"
          />
          <path
            data-stage="trace"
            pathLength="1"
            strokeDasharray="1"
            d="M1290 270V560H1200"
          />
        </g>
        <g fill="none" stroke="var(--color-action)" strokeWidth="2">
          {[
            "M800 160H1180V240H1270",
            "M830 640H1000V720H1270",
            "M1290 270V560H1200",
          ].map((d) => (
            <path
              key={d}
              data-stage="signal"
              pathLength="1"
              strokeDasharray="0.08 0.92"
              strokeDashoffset="1"
              opacity="0"
              d={d}
            />
          ))}
        </g>
        <g data-stage="coordinates" fill="currentColor">
          <rect x="795" y="155" width="9" height="9" />
          <rect x="1266" y="715" width="9" height="9" />
        </g>
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--color-void)_0%,color-mix(in_oklab,var(--color-void)_70%,transparent)_38%,transparent_60%)] max-lg:bg-[linear-gradient(180deg,transparent_0%,color-mix(in_oklab,var(--color-void)_70%,transparent)_36%,var(--color-void)_60%)]"
      />

      <div className="mx-auto flex min-h-[max(100svh,48rem)] max-w-[88rem] flex-col px-5 pt-[44svh] pb-10 sm:px-8 lg:pt-40">
        <div data-stage="copy" className="max-w-[46rem]">
          <p
            data-stage="badge"
            className="surface inline-flex min-h-9 items-center gap-3 rounded-full py-1.5 ps-3 pe-4 font-mono text-[0.8125rem] text-ink-muted backdrop-blur-md"
          >
            <span
              className="size-2 rounded-full bg-action shadow-[0_0_12px_var(--color-action)]"
              aria-hidden="true"
            />
            Open source · MIT · Agent Skills · v{VERSION}
          </p>

          <h1
            id="stage-title"
            className="mt-9 text-[clamp(2.4rem,4.7vw,4.6rem)] leading-[0.98]"
          >
            <span
              data-stage="avg"
              className="display-light block text-ink-muted"
            >
              Agents design the average.
            </span>
            <span
              data-stage="claim"
              className="display-wide mt-2 block text-ink"
            >
              Pixelcraft makes them{" "}
              <span className="text-action">diverge.</span>
            </span>
          </h1>

          <div data-stage="rest">
            <p className="mt-8 max-w-[44ch] text-[1.1875rem] leading-relaxed text-ink-muted">
              An open-source skill pack for coding agents. It forces divergent
              directions before code, applies an accessibility and UX floor by
              default, and reports only what was actually verified.
            </p>
            <div className="mt-9 max-w-[36rem]">
              <CopyCommand
                variant="featured"
                lines={[`npm i -g ${NPM_PKG}`, "pixelcraft"]}
              />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                data-magnetic
                href={REPO_URL}
                className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-ink px-6 font-mono text-[0.8125rem] font-medium text-void transition-colors duration-150 hover:bg-action motion-reduce:transition-none"
              >
                <PixelIcon name="star" size={13} />
                View on GitHub
              </a>
              <a
                data-magnetic
                href="#film"
                className="surface inline-flex min-h-12 items-center gap-2.5 rounded-full px-6 font-mono text-[0.8125rem] text-ink backdrop-blur-md transition-colors hover:bg-white/10 motion-reduce:transition-none"
              >
                <PixelIcon name="play" size={12} />
                Watch it work
              </a>
            </div>
          </div>
        </div>

        <dl className="mt-auto grid grid-cols-2 border-t border-line-strong pt-7 sm:grid-cols-4 lg:max-w-[46rem]">
          {[
            [SKILLS.length, "skills"],
            [TOTAL_REFERENCES, "reference files"],
            [TOTAL_SCRIPTS, "scripts that run"],
            [AGENT_TARGET_COUNT, "agent targets"],
          ].map(([n, l], idx) => (
            <div
              key={l}
              data-stage="stat"
              className={`flex flex-col-reverse py-2 pe-5 ${idx > 0 ? "sm:border-s sm:border-line sm:ps-5" : ""}`}
            >
              <dt className="mt-2 font-mono text-[0.75rem] tracking-[0.02em] text-ink-faint">
                {l}
              </dt>
              <dd
                data-stage="num"
                data-value={n}
                className="display-wide text-[clamp(2rem,2.9vw,2.75rem)] leading-none text-ink tabular"
              >
                {n}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <StackTicker />
    </section>
  );
}
