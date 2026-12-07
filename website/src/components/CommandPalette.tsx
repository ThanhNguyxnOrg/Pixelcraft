import { useEffect, useMemo, useRef, useState } from "react";
import { SKILLS, TOOLS } from "../data";
import { PixelIcon } from "./pixel";

type PaletteItem = {
  id: string;
  group: "Section" | "Skill" | "Script";
  label: string;
  detail: string;
  href: string;
  skillName?: string;
};

const SECTION_ITEMS: PaletteItem[] = [
  {
    id: "sec-thesis",
    group: "Section",
    label: "Scroll study: 1px to 512px",
    detail: "Pinned scroll-scrubbed thesis from average to verified craft",
    href: "#thesis",
  },
  {
    id: "sec-demos",
    group: "Section",
    label: "Motion & interactive studies",
    detail: "Scroll-linked and micro-interaction demos",
    href: "#film",
  },
  {
    id: "sec-gallery",
    group: "Section",
    label: "22-exhibit proof gallery",
    detail: "Before/after multi-stack comparisons with real slop-scan pins",
    href: "#gallery",
  },
  {
    id: "sec-loop",
    group: "Section",
    label: "The 7-phase Pixelcraft loop",
    detail: "Plan, Frame, Diverge, Specify, Build, Verify, Report",
    href: "#loop",
  },
  {
    id: "sec-dealer",
    group: "Section",
    label: "Live Direction Dealer (deal-direction.mjs)",
    detail: "Deterministic 8-axis divergence workbench",
    href: "#dealer",
  },
  {
    id: "sec-tools",
    group: "Section",
    label: "13 zero-dependency scripts",
    detail: "slop-scan, verify-loop, export-tokens, export-design-md, shoot",
    href: "#tools",
  },
  {
    id: "sec-skills",
    group: "Section",
    label: "26-skill searchable index",
    detail: "Filter by Core, System, Platforms, Channels, Verify",
    href: "#skills",
  },
  {
    id: "sec-floor",
    group: "Section",
    label: "Mandatory quality floor & evidence labels",
    detail: "10 floor rules and 5 verification labels",
    href: "#floor",
  },
  {
    id: "sec-install",
    group: "Section",
    label: "Install command builder",
    detail: "Generate pixelcraft add + init-hook commands",
    href: "#install",
  },
];

const ALL_ITEMS: PaletteItem[] = [
  ...SECTION_ITEMS,
  ...TOOLS.map(
    (t): PaletteItem => ({
      id: `tool-${t.id}`,
      group: "Script",
      label: t.file,
      detail: `${t.skill} · ${t.blurb}`,
      href: `#tool-${t.id}`,
    }),
  ),
  ...SKILLS.map(
    (s): PaletteItem => ({
      id: `skill-${s.name}`,
      group: "Skill",
      label: s.name,
      detail: `${s.category} · ${s.purpose}`,
      href: "#skills",
      skillName: s.name,
    }),
  ),
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_ITEMS.slice(0, 12);
    return ALL_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    ).slice(0, 14);
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery("");
      window.requestAnimationFrame(() => inputRef.current?.focus());
    } else if (prevFocusRef.current) {
      prevFocusRef.current.focus();
      prevFocusRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activate = (item: PaletteItem) => {
    onClose();
    if (item.skillName) {
      window.dispatchEvent(
        new CustomEvent("pixelcraft:focus-skill", { detail: item.skillName }),
      );
    }
    const target = document.querySelector(item.href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.location.hash = item.href;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12svh]">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close quick jump backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-void/75 backdrop-blur-md"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick jump to sections, skills, and scripts"
        className="gborder relative z-10 w-full max-w-[40rem] overflow-hidden rounded-card bg-deep shadow-lift"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <PixelIcon name="search" size={14} className="text-action" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) =>
                  results.length ? (i + 1) % results.length : 0,
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) =>
                  results.length
                    ? (i - 1 + results.length) % results.length
                    : 0,
                );
              } else if (e.key === "Enter" && results[activeIndex]) {
                e.preventDefault();
                activate(results[activeIndex]);
              }
            }}
            placeholder="Jump to skill, script, or section (e.g. design-md, flutter, verify)"
            aria-label="Search sections, skills, and scripts"
            autoComplete="off"
            spellCheck={false}
            className="min-h-10 w-full bg-transparent font-mono text-[0.9375rem] text-ink placeholder:text-ink-faint"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="inline-flex min-h-9 items-center rounded-full border border-white/15 px-3 font-mono text-[0.75rem] text-ink-muted hover:border-white/35 hover:text-ink"
          >
            Esc
          </button>
        </div>

        <ul
          role="listbox"
          aria-label="Matching destinations"
          className="max-h-[56svh] overflow-y-auto overscroll-contain p-2"
        >
          {results.length === 0 ? (
            <li className="px-4 py-6 text-start font-mono text-[0.875rem] text-ink-faint">
              No section, skill, or script matches “{query}”.
            </li>
          ) : (
            results.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => activate(item)}
                    className={`flex w-full items-start justify-between gap-4 rounded-tile px-4 py-3 text-start transition-colors duration-100 motion-reduce:transition-none ${
                      active ? "bg-action/14 text-ink" : "text-ink-muted"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block font-mono text-[0.875rem] font-medium text-ink">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[0.8125rem] text-ink-faint">
                        {item.detail}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-white/12 px-2.5 py-0.5 font-pixel text-[0.625rem] text-action uppercase">
                      {item.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 font-mono text-[0.75rem] text-ink-faint">
          <span>↑↓ navigate · Enter jump · Esc close</span>
          <span>
            {SKILLS.length} skills · {TOOLS.length} scripts
          </span>
        </div>
      </div>
    </div>
  );
}
