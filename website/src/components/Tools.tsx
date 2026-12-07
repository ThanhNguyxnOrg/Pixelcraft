import { useState } from "react";
import {
  COMMANDS,
  GALLERY,
  GATE_EXITS,
  SCAN_RULES,
  SHOOT_BREAKPOINTS,
  TOKEN_FORMATS,
  TOOLS,
  TOTAL_SCRIPTS,
  type ToolCategory,
} from "../data";
import { PixelIcon, SectionHead, SpotTile } from "./pixel";

const SEV: Record<string, string> = {
  P0: "text-p0",
  P1: "text-p1",
  P2: "text-p2",
  P3: "text-p3",
};
const scan = GALLERY[0].scanBefore;

type TokenPreviewId = "css" | "tailwind" | "design-md";

const TOKEN_PREVIEWS: Record<
  TokenPreviewId,
  { label: string; script: string; lines: string[] }
> = {
  css: {
    label: "CSS",
    script: "export-tokens.mjs --format css",
    lines: [
      ":root {",
      "  --color-brand: oklch(0.55 0.16 250);",
      "  --color-ink: oklch(0.22 0.02 265);",
      "  --space-base: 4px;",
      "  --radius-medium: 10px;",
      "  --motion-duration-fast: 120ms;",
      "}",
    ],
  },
  tailwind: {
    label: "Tailwind v4",
    script: "export-tokens.mjs --format tailwind",
    lines: [
      "@theme {",
      "  --color-brand: oklch(0.55 0.16 250);",
      "  --color-ink: oklch(0.22 0.02 265);",
      "  --spacing-base: 4px;",
      "  --radius-medium: 10px;",
      "}",
    ],
  },
  "design-md": {
    label: "DESIGN.md",
    script: "export-design-md.mjs --out DESIGN.md",
    lines: [
      "# DESIGN.md — Sample System",
      "## Colors",
      "| Token | Value | Role / Notes |",
      "| `color.brand` | `oklch(0.55 0.16 250)` | Primary subject accent |",
      "## Do's and Don'ts",
      "- Do consume semantic tokens over raw hex literals.",
    ],
  },
};

type ToolFilter = "All" | ToolCategory;
const TOOL_FILTERS: ToolFilter[] = [
  "All",
  "Verify & QA",
  "Tokens & Handoff",
  "Direction",
];

function Head({ i }: { i: number }) {
  const t = TOOLS[i];
  return (
    <div>
      <p className="font-pixel text-[0.6875rem] tracking-[0.06em] text-action uppercase">
        {t.file}
      </p>
      <p className="mt-3 max-w-[48ch] text-[0.9375rem] leading-relaxed text-ink-muted">
        {t.blurb}
      </p>
      <code className="mt-4 block w-fit max-w-full overflow-x-auto rounded-full bg-void/60 px-4 py-2 text-[0.75rem] whitespace-nowrap text-ink-muted">
        $ {t.command}
      </code>
    </div>
  );
}

export function Tools() {
  const [tokenPreview, setTokenPreview] = useState<TokenPreviewId>("css");
  const [toolFilter, setToolFilter] = useState<ToolFilter>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleTools =
    toolFilter === "All"
      ? TOOLS
      : TOOLS.filter((t) => t.category === toolFilter);

  const copyCmd = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts; command stays selectable.
    }
  };

  const device = (w: number, h: number) => {
    const k = 120 / 1440;
    return {
      width: Math.round(w * k * (w > 1000 ? 1 : 1.9)),
      height: Math.round(h * k * (w > 1000 ? 1 : 1.9)),
    };
  };

  const activePreview = TOKEN_PREVIEWS[tokenPreview];

  return (
    <section id="tools" aria-labelledby="tools-title" className="relative">
      <div className="mx-auto max-w-[88rem] px-5 py-24 sm:px-8 lg:py-36">
        <SectionHead
          id="tools-title"
          kicker="Scripts that actually run"
          title={`Not just prose. ${TOTAL_SCRIPTS} tools you can execute.`}
        >
          <p>
            Skills are instructions, backed by {TOTAL_SCRIPTS} zero-dependency
            Node.js scripts across direction dealing, DTCG and DESIGN.md export,
            multi-stack scanning, and rendered QA. They turn “looks fine” into a
            number, a screenshot, or an exit code.
          </p>
        </SectionHead>

        <div className="mt-16 grid gap-3 lg:grid-cols-6">
          <SpotTile className="rounded-card p-7 sm:p-8 lg:col-span-4 lg:row-span-2">
            <div className="flex h-full flex-col gap-7">
              <Head i={0} />
              <div>
                <p className="font-mono text-[0.75rem] text-ink-faint">
                  real output on the default coffee page
                </p>
                <ul className="mt-3 grid gap-1.5">
                  {scan.findings.slice(0, 6).map((f, i) => (
                    <li
                      key={f.rule + i}
                      className="flex items-baseline gap-3 rounded-full bg-void/50 px-4 py-2 font-mono text-[0.8125rem]"
                    >
                      <span className={`${SEV[f.severity]} w-6`}>
                        {f.severity}
                      </span>
                      <span className="text-ink">{f.rule}</span>
                      <span className="ms-auto text-ink-faint tabular">
                        before.html:{f.line}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto">
                <p className="font-mono text-[0.75rem] text-ink-faint">
                  {SCAN_RULES.length} rule IDs
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {SCAN_RULES.map((r) => (
                    <li
                      key={r}
                      className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[0.6875rem] text-ink-muted"
                    >
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </SpotTile>

          <SpotTile className="rounded-card p-7 lg:col-span-2">
            <Head i={1} />
            <div className="mt-6 flex items-end gap-4">
              {SHOOT_BREAKPOINTS.map((b) => {
                const d = device(b.w, b.h);
                return (
                  <figure
                    key={b.label}
                    className="flex flex-col items-center gap-2"
                  >
                    <div
                      style={d}
                      className="rounded-[10px] border-2 border-action/70 bg-action/8"
                    />
                    <figcaption className="flex flex-col items-center font-mono text-[0.6875rem] leading-tight text-ink-faint">
                      <span>{b.label}</span>
                      <span className="tabular">
                        {b.w}×{b.h}
                      </span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </SpotTile>

          <SpotTile className="rounded-card p-7 lg:col-span-2">
            <Head i={3} />
            <ul className="mt-6 grid gap-2">
              {GATE_EXITS.map((g) => (
                <li
                  key={g.code}
                  className="flex items-center gap-3 rounded-full bg-void/50 px-4 py-2.5 font-mono text-[0.8125rem]"
                >
                  <span className="grid size-6 place-items-center rounded-full bg-white/10 text-[0.75rem] tabular">
                    {g.code}
                  </span>
                  <span className="text-ink">{g.label}</span>
                </li>
              ))}
            </ul>
          </SpotTile>

          <SpotTile className="rounded-card p-7 sm:p-8 lg:col-span-3">
            <Head i={4} />
            <div
              role="group"
              aria-label="Token output format preview"
              className="mt-5 flex flex-wrap items-center gap-1.5"
            >
              {(Object.keys(TOKEN_PREVIEWS) as TokenPreviewId[]).map((id) => {
                const active = tokenPreview === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTokenPreview(id)}
                    className={`min-h-9 rounded-full border px-3.5 font-mono text-[0.75rem] transition-colors duration-150 motion-reduce:transition-none ${
                      active
                        ? "border-action bg-action text-on-action"
                        : "border-white/12 text-ink-muted hover:border-white/30 hover:text-ink"
                    }`}
                  >
                    {TOKEN_PREVIEWS[id].label}
                  </button>
                );
              })}
              <span className="ms-auto font-mono text-[0.6875rem] text-ink-faint">
                {activePreview.script}
              </span>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-tile bg-void/60 p-5 text-[0.8125rem] leading-relaxed text-ink-muted">
              <code>{activePreview.lines.join("\n")}</code>
            </pre>
            <ul className="mt-5 flex flex-wrap gap-1.5">
              {TOKEN_FORMATS.map((f) => (
                <li
                  key={f}
                  className="rounded-full bg-action/10 px-3 py-1 font-mono text-[0.75rem] text-action"
                >
                  {f}
                </li>
              ))}
              <li className="rounded-full border border-action/40 px-3 py-1 font-mono text-[0.75rem] text-ink">
                DESIGN.md
              </li>
            </ul>
          </SpotTile>

          <SpotTile className="rounded-card p-7 sm:p-8 lg:col-span-3">
            <Head i={2} />
            <ul className="mt-6 grid grid-cols-2 gap-2">
              {[
                "Type sizes and families",
                "Color groups",
                "Estimated geometry",
                "Motion signals",
                "Payload",
                "Two breakpoints",
              ].map((m) => (
                <li
                  key={m}
                  className="flex items-center gap-2.5 rounded-full bg-void/50 px-4 py-2.5 text-[0.8125rem] text-ink-muted"
                >
                  <PixelIcon name="check" size={11} className="text-action" />
                  {m}
                </li>
              ))}
            </ul>
          </SpotTile>
        </div>

        {/* Hairline index of all 13 zero-dependency scripts (Mode 2: zero nested cards). */}
        <div className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-pixel text-[0.75rem] tracking-[0.06em] text-action uppercase">
                Complete script ledger · {TOOLS.length} CLIs
              </p>
              <p className="mt-2 max-w-[54ch] text-[0.9375rem] leading-relaxed text-ink-muted">
                Every script is zero-dependency Node.js (≥ 18) and supports{" "}
                <code className="text-ink">--help</code>. Run them individually
                or orchestrate QA through{" "}
                <code className="text-ink">pixelcraft verify</code>.
              </p>
            </div>
            <fieldset>
              <legend className="sr-only">Filter scripts by role</legend>
              <div className="flex flex-wrap gap-1.5">
                {TOOL_FILTERS.map((cat) => {
                  const selected = toolFilter === cat;
                  const count =
                    cat === "All"
                      ? TOOLS.length
                      : TOOLS.filter((t) => t.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setToolFilter(cat)}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 font-mono text-[0.75rem] transition-colors duration-150 motion-reduce:transition-none ${
                        selected
                          ? "border-action bg-action text-on-action"
                          : "border-white/12 text-ink-muted hover:border-white/30 hover:text-ink"
                      }`}
                    >
                      {cat}
                      <span
                        className={`tabular ${selected ? "text-on-action" : "text-ink-faint"}`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <ul className="mt-6 border-t border-line-strong">
            {visibleTools.map((t) => {
              const copied = copiedId === t.id;
              return (
                <li
                  key={t.id}
                  id={`tool-${t.id}`}
                  className="grid gap-3 border-b border-line py-4 sm:py-5 lg:grid-cols-[15rem_1fr_auto] lg:items-center lg:gap-6"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[0.9375rem] font-medium text-ink">
                      {t.file}
                    </p>
                    <p className="mt-1 font-mono text-[0.75rem] text-ink-faint">
                      {t.skill}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.875rem] leading-relaxed text-ink-muted">
                      {t.blurb}
                    </p>
                    <code className="mt-2 block overflow-x-auto text-[0.75rem] whitespace-nowrap text-action/90">
                      $ {t.command}
                    </code>
                  </div>
                  <div className="flex items-center gap-2 lg:justify-end">
                    <button
                      type="button"
                      onClick={() => void copyCmd(t.id, t.command)}
                      aria-label={`Copy command for ${t.file}`}
                      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 px-4 font-mono text-[0.75rem] text-ink transition-colors duration-150 hover:border-action hover:text-action motion-reduce:transition-none"
                    >
                      <PixelIcon name={copied ? "check" : "copy"} size={11} />
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="sr-only" aria-live="polite">
            {copiedId ? `Copied command for ${copiedId}.` : ""}
          </p>
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-4">
            <p className="font-pixel text-[0.75rem] tracking-[0.06em] text-ink-faint uppercase">
              Installed for Claude Code
            </p>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
              The installer adds four slash commands next to the skills.
            </p>
          </div>
          <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:col-span-8">
            {COMMANDS.map((c) => (
              <li
                key={c.cmd}
                className="surface flex min-w-0 flex-col items-start gap-3 rounded-tile p-4 xl:flex-row xl:items-center xl:gap-4 xl:rounded-full"
              >
                <code className="rounded-full bg-action px-4 py-2 text-[0.8125rem] font-medium whitespace-nowrap text-on-action">
                  {c.cmd}
                </code>
                <span className="text-[0.875rem] leading-snug text-ink-muted">
                  {c.does}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
