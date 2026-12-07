import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "./gsap";

/**
 * Page-wide, attribute-driven motion. Content is visible by default; from-states are applied only
 * inside MOTION_OK, so static-view visitors see the finished page without animation.
 *   data-split     heading lines rise out of a mask
 *   data-reveal    block fades up, batched with its neighbours
 *   data-scramble  pixel label decodes once
 *   data-count     integer counts up once
 */
export function useGlobalMotion(
  scope: React.RefObject<HTMLElement | null>,
  paused: boolean,
) {
  useGSAP(
    () => {
      if (paused) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, (context) => {
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                yPercent: 110,
                duration: 0.85,
                ease: "expo.out",
                stagger: 0.065,
                scrollTrigger: { trigger: el, start: "top 88%", once: true },
              }),
          });
        });

        const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]");
        ScrollTrigger.batch(reveals, {
          start: "top 94%",
          once: true,
          onEnter: (batch) => {
            // Own deferred reveals in this media context, not its useGSAP parent.
            // Re-entering the parent here makes a cyclic context tree during cleanup.
            context.add(() => {
              gsap.fromTo(
                batch,
                { y: 24, opacity: 0.2 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.8,
                  ease: "power3.out",
                  stagger: 0.055,
                  overwrite: true,
                },
              );
            });
          },
        });

        gsap.utils.toArray<HTMLElement>("[data-scramble]").forEach((el) => {
          gsap.to(el, {
            duration: 0.65,
            scrambleText: {
              text: "{original}",
              chars: "▖▗▘▙▚▛▜▝▞▟",
              speed: 0.5,
            },
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
          const end = Number(el.dataset.count);
          const o = { v: 0 };
          gsap.to(o, {
            v: end,
            duration: 0.9,
            ease: "power3.out",
            onUpdate: () => {
              el.textContent = String(Math.round(o.v) || end);
            },
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
          });
        });

        const gallerySheet =
          scope.current?.querySelector<HTMLElement>("#gallery");
        if (gallerySheet) {
          gsap.fromTo(
            gallerySheet,
            { scale: 0.968, y: 24 },
            {
              scale: 1,
              y: 0,
              ease: "none",
              scrollTrigger: {
                trigger: gallerySheet,
                start: "top 95%",
                end: "top 35%",
                scrub: 0.6,
              },
            },
          );
        }
      });

      // Disclosures, filters and font reflow change section positions without a viewport resize.
      let refreshTimer = 0;
      const ro = new ResizeObserver(() => {
        // Text wrapping and disclosures can resize on consecutive frames. Wait
        // for layout to settle instead of measuring every trigger on each frame.
        // Safe refresh defers until scrollEnd, so measurements cannot interrupt
        // a long native smooth-anchor jump while the intervening text reveals.
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(
          () => ScrollTrigger.refresh(true),
          160,
        );
      });
      if (scope.current) ro.observe(scope.current);
      return () => {
        ro.disconnect();
        window.clearTimeout(refreshTimer);
        mm.revert();
      };
    },
    { scope, dependencies: [paused], revertOnUpdate: true },
  );
}
