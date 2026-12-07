import { EVIDENCE, FLOOR } from "../data";
import { EvidenceStamp, PixelLabel, Reveal } from "./pixel";

export function Floor() {
  return (
    <section id="floor" aria-labelledby="floor-title" className="relative">
      <div className="mx-auto max-w-[88rem] px-5 py-24 sm:px-8 lg:py-36">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <Reveal className="lg:sticky lg:top-28 lg:col-span-5">
            <PixelLabel>pixelcraft · floor.md</PixelLabel>
            <h2
              id="floor-title"
              data-split
              className="mt-6 max-w-[13ch] display-wide text-[clamp(2.25rem,4.4vw,3.85rem)] leading-[0.95]"
            >
              The floor is not a style. It is the minimum.
            </h2>
            <p className="mt-6 max-w-[42ch] text-[1.0625rem] leading-relaxed text-ink-muted">
              Ten constraints apply on every surface unless the user waives a
              scoped item. The floor never mandates a hero, a card, a palette, a
              typeface, or a radius. It constrains quality, not appearance.
            </p>
          </Reveal>

          <ol className="border-t border-line-strong lg:col-span-7">
            {FLOOR.map((f, i) => (
              <li
                key={f.name}
                data-reveal
                className="group grid grid-cols-[2.5rem_1fr] items-baseline gap-x-5 gap-y-2 border-b border-line py-5 transition-colors duration-150 hover:bg-white/[0.025] motion-reduce:transition-none sm:grid-cols-[3rem_12rem_1fr] sm:px-3"
              >
                <span className="font-pixel text-[0.75rem] text-ink-faint transition-colors group-hover:text-action tabular">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="display-wide text-[1.1875rem] leading-tight text-ink">
                  {f.name}
                </h3>
                <p className="col-start-2 text-[0.9375rem] leading-relaxed text-ink-muted sm:col-start-auto">
                  {f.rule}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <div id="evidence" className="mt-28 border-t border-line-strong pt-14">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-6">
              <PixelLabel>Evidence labels</PixelLabel>
              <h3
                data-split
                className="mt-5 max-w-[16ch] display-wide text-[clamp(2rem,3.6vw,3rem)] leading-[0.98]"
              >
                Five labels. No unlabeled claims.
              </h3>
            </Reveal>
            <p className="max-w-[46ch] text-[1rem] leading-relaxed text-ink-muted lg:col-span-6">
              A successful build, DOM presence, or page load is not evidence
              that visual or UX quality was inspected. Every finding carries one
              of these five labels paired with its own glyph.
            </p>
          </div>

          <dl className="mt-10 grid border-y border-line sm:grid-cols-2 lg:grid-cols-5">
            {EVIDENCE.map((e, idx) => (
              <div
                key={e.id}
                data-reveal
                className={`flex flex-col gap-4 py-6 pe-5 ${idx > 0 ? "border-t border-line sm:border-t-0 lg:border-s lg:ps-5" : ""}`}
              >
                <dt>
                  <EvidenceStamp
                    label={e.id}
                    className="px-3 py-1 text-[0.8125rem]"
                  />
                </dt>
                <dd className="text-[0.875rem] leading-relaxed text-ink-muted">
                  {e.meaning}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
