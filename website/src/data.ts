// Synced automatically from ../package.json, ../skills/*, and ../bin/pixelcraft.mjs
// via scripts/sync-repo-data.mjs (predev/prebuild/CI). Nothing here is invented proof.
import repoMeta from "./generated/repo-meta.json";

export const REPO_URL = repoMeta.repoUrl;
export const VERSION = repoMeta.version;
export const NPM_PKG = repoMeta.npmPkg;
export const AGENT_TARGET_COUNT = repoMeta.agentTargetCount;

export type Category = "Core" | "System" | "Platforms" | "Channels" | "Verify";

export type Skill = {
  name: string;
  category: Category;
  purpose: string;
  references: string[];
  scripts?: string[];
};

export const SKILLS: Skill[] = repoMeta.skills as Skill[];

export const CATEGORIES: { id: Category; blurb: string }[] = [
  { id: "Core", blurb: "Run first. Plan, frame, diverge." },
  { id: "System", blurb: "Craft, tokens, UX, patterns, data, access, brand." },
  { id: "Platforms", blurb: "Idiomatic translation per rendering surface." },
  { id: "Channels", blurb: "Constrained media: email, print, social, chat." },
  { id: "Verify", blurb: "Critique, rendered QA, design handoff." },
];

export const TOTAL_REFERENCES = repoMeta.totalReferences;
export const TOTAL_SCRIPTS = repoMeta.totalScripts;

export type EvidenceLabel =
  | "rendered"
  | "static"
  | "model-judgment"
  | "not-checked"
  | "waived";

export const EVIDENCE: { id: EvidenceLabel; meaning: string }[] = [
  {
    id: "rendered",
    meaning:
      "Inspected actual rendered output: screenshot, device, simulator, snapshot, or browser surface.",
  },
  {
    id: "static",
    meaning:
      "Inferred from source, schema, configuration, or deterministic static analysis.",
  },
  {
    id: "model-judgment",
    meaning: "Heuristic or model evaluation. A useful hypothesis, not proof.",
  },
  {
    id: "not-checked",
    meaning: "Relevant but not inspected. State why when it matters.",
  },
  {
    id: "waived",
    meaning:
      "The user or brief explicitly overrides the rule. Scope and consequence are recorded.",
  },
];

export type Phase = {
  id: string;
  name: string;
  does: string;
  skills: string[];
  artifact: string;
  gate: string;
};

export const PHASES: Phase[] = [
  {
    id: "plan",
    name: "Plan",
    does: "Read .pixelcraft/lessons.md, map the repository or run one-question-at-a-time Grill-Me discovery, justify the stack, and lock acceptance thresholds.",
    skills: ["pixelcraft-plan"],
    artifact: ".pixelcraft/plan.md · acceptance.json",
    gate: "No visual direction before stack, thresholds, and verify contract are recorded.",
  },
  {
    id: "frame",
    name: "Frame",
    does: "Detect stack, surface mode, input modality, audience, job-to-be-done, real material, and locale scope.",
    skills: ["pixelcraft"],
    artifact: "design brief",
    gate: "Every fact is classed: user-provided, repo-observed, research, assumption, or unknown.",
  },
  {
    id: "diverge",
    name: "Diverge",
    does: "Deal 3–5 far-apart directions with deal-direction.mjs across containment modes, score them, and log why each loser lost.",
    skills: ["pixelcraft-direction", "pixelcraft-brandkit"],
    artifact: ".pixelcraft/history.json · ASCII / mockups",
    gate: "Every pair differs on at least three axes. Pre-code approval required; approved designs are never rediverged.",
  },
  {
    id: "specify",
    name: "Specify",
    does: "Commit the direction card, DTCG 2025.10 tokens, portable root DESIGN.md, KLM flow budgets, and the 14-state recovery matrix.",
    skills: [
      "pixelcraft-tokens",
      "pixelcraft-ux",
      "pixelcraft-patterns",
      "pixelcraft-dataviz",
      "pixelcraft-handoff",
    ],
    artifact: "direction.md · tokens.json · DESIGN.md",
    gate: "One signature element, positive-paired taboos, click/field budgets, and every unhappy-path state named.",
  },
  {
    id: "build",
    name: "Build",
    does: "Translate the direction idiomatically into the actual stack, with the floor applied by default and zero TODO stubs or dead handlers.",
    skills: [
      "pixelcraft-web",
      "pixelcraft-mobile",
      "pixelcraft-desktop",
      "pixelcraft-tui",
      "+9 more",
    ],
    artifact: "code in the resolved stack",
    gate: "Version-sensitive APIs are verified against official docs; reproducible lockfiles committed.",
  },
  {
    id: "verify",
    name: "Verify",
    does: "Run pixelcraft verify (conformance, slop-scan --fail-on p2, cross-platform CLIs, acceptance rubric), rendered capture, and targeted steering passes.",
    skills: [
      "pixelcraft-review",
      "pixelcraft-visual-qa",
      "pixelcraft-accessibility",
    ],
    artifact: "verify-loop.mjs · shoot.mjs · finish-gate.mjs",
    gate: "Scan-until-clean on deterministic checks; monotonic accept ledger blocks regressions.",
  },
  {
    id: "report",
    name: "Report",
    does: "Record newly learned lessons in .pixelcraft/lessons.md and report the 3-tier Studio verdict with every claim labeled by evidence.",
    skills: ["pixelcraft"],
    artifact: "final report · .pixelcraft/lessons.md",
    gate: "No claim of visual quality because the app compiled or a page loaded.",
  },
];

export const FLOOR: { name: string; rule: string }[] = [
  {
    name: "Truthfulness",
    rule: "No invented facts, proof, assets, metrics, logos, or testimonials.",
  },
  {
    name: "Accessibility",
    rule: "Semantic controls, names and labels, keyboard path, contrast floor, reduced motion, text scaling, no color-only meaning.",
  },
  {
    name: "Interaction",
    rule: "Visible feedback, suitable targets, cancel/undo/escape, no conflicting gestures, complete states.",
  },
  {
    name: "Adaptation",
    rule: "Restructure across sizes, orientations, input modalities, and platform idioms.",
  },
  {
    name: "Localization",
    rule: "Expansion, directionality, script fallback, input composition, plurals, locale formats, cultural fit.",
  },
  {
    name: "Performance",
    rule: "Fast acknowledgment, stable layout, asset budgets, nonblocking interaction.",
  },
  {
    name: "Robustness",
    rule: "Zero, one, many, long, missing, error, offline, permission, interruption, concurrency.",
  },
  {
    name: "Coherence",
    rule: "Semantic tokens and consistent hierarchy, affordances, motion, iconography, copy.",
  },
  {
    name: "Distinctiveness",
    rule: "At least one deliberate subject-specific commitment when the mode permits.",
  },
  { name: "Verifiability", rule: "No claim without an evidence label." },
];

export type Finding = {
  rule: string;
  severity: "P0" | "P1" | "P2" | "P3";
  target: string;
  fix: string;
};

// Rule IDs are the real identifiers emitted by skills/pixelcraft-review/scripts/slop-scan.mjs.
export const SPECIMEN_FINDINGS: Finding[] = [
  {
    rule: "outline-removed",
    severity: "P0",
    target: "CTA button",
    fix: "Restore a visible :focus-visible outline.",
  },
  {
    rule: "purple-blue-gradient",
    severity: "P2",
    target: "hero background",
    fix: "Use color with a physical or symbolic basis.",
  },
  {
    rule: "generic-copy",
    severity: "P2",
    target: "headline",
    fix: "Make a subject-specific claim with evidence.",
  },
  {
    rule: "emoji-as-icon",
    severity: "P2",
    target: "feature icons",
    fix: "Use one coherent icon system, or text.",
  },
  {
    rule: "centered-hero-two-ctas",
    severity: "P3",
    target: "hero layout",
    fix: "Order hierarchy by the user’s decision.",
  },
  {
    rule: "rounded-2xl-repetition",
    severity: "P3",
    target: "feature cards",
    fix: "Derive radius from component semantics.",
  },
];

export const SCAN_DISCLAIMER =
  "A zero score means only that these known fingerprints were not detected; zero findings is not evidence of good design.";

export type Direction = {
  id: string;
  name: string;
  p: number;
  score: number;
  verdict: string;
  won?: boolean;
};

// The divergence actually run for this page; mirrors .pixelcraft/plan.md.
export const THIS_PAGE_DIRECTIONS: Direction[] = [
  {
    id: "A",
    name: "Neon launch page",
    p: 0.55,
    score: 19,
    verdict:
      "Depends on two slop fingerprints: a centered hero over three cards, and a decorative gradient wash.",
  },
  {
    id: "B",
    name: "Swiss specification sheet",
    p: 0.15,
    score: 23,
    verdict: "Abandons the navy pixel brand the project already owns.",
  },
  {
    id: "C",
    name: "Agent terminal transcript",
    p: 0.2,
    score: 17,
    verdict:
      "Fake-terminal risk; long prose in monospace hurts scanning 26 skills.",
  },
  {
    id: "D",
    name: "Evidence ledger on a pixel grid",
    p: 0.1,
    score: 25,
    verdict:
      "The page proves its own process, keeps the owned brand, and scales to an index.",
    won: true,
  },
];

export type InstallMethod = {
  id: string;
  label: string;
  note: string;
  lines: string[];
};

// Commands come from the published package (`pixelcraft --help`, 0.1.0) and the README.
export const INSTALL: InstallMethod[] = [
  {
    id: "wizard",
    label: "Interactive wizard",
    note: "Interactive: pick agents, skills, and project or user scope. Node.js 18 or newer.",
    lines: [`npm i -g ${NPM_PKG}`, "pixelcraft"],
  },
  {
    id: "global",
    label: "npm global",
    note: "Installs the `pixelcraft` command once; then add skills to any project.",
    lines: [`npm i -g ${NPM_PKG}`, "pixelcraft add all --agent claude"],
  },
  {
    id: "skills",
    label: "skills CLI",
    note: "Cross-agent discovery from GitHub. Requires Node.js 22.20 or newer.",
    lines: ["npx skills add ThanhNguyxnOrg/Pixelcraft"],
  },
  {
    id: "claude",
    label: "Claude Code plugin",
    note: "Plugin-managed updates inside Claude Code.",
    lines: [
      "/plugin marketplace add ThanhNguyxnOrg/Pixelcraft",
      "/plugin install pixelcraft@pixelcraft",
    ],
  },
  {
    id: "curl",
    label: "curl / bash",
    note: "Linux and macOS without Node.js. Never uses sudo.",
    lines: [
      "curl -fsSL https://raw.githubusercontent.com/ThanhNguyxnOrg/Pixelcraft/main/install.sh | bash -s -- --agent claude --skills all",
    ],
  },
  {
    id: "pwsh",
    label: "PowerShell",
    note: "Windows without Node.js. Installs into .agents/skills.",
    lines: [
      "irm https://raw.githubusercontent.com/ThanhNguyxnOrg/Pixelcraft/main/install.ps1 | iex",
    ],
  },
];

export type AgentTarget = {
  id: string;
  label: string;
  project: string;
  global: string;
  also?: string;
};

// Paths from `pixelcraft --help` (0.1.0). `also` lists adapter files the README says are written alongside the skills.
export const AGENT_TARGETS: AgentTarget[] = [
  {
    id: "claude",
    label: "Claude Code",
    project: ".claude/skills",
    global: "~/.claude/skills",
    also: ".claude/commands/*.md",
  },
  {
    id: "codex",
    label: "Codex",
    project: ".agents/skills",
    global: "~/.agents/skills",
  },
  {
    id: "cursor",
    label: "Cursor",
    project: ".cursor/skills",
    global: "~/.cursor/skills",
    also: ".cursor/rules/pixelcraft.mdc",
  },
  {
    id: "gemini",
    label: "Gemini CLI",
    project: ".gemini/skills",
    global: "~/.gemini/skills",
  },
  {
    id: "copilot",
    label: "GitHub Copilot",
    project: ".github/skills",
    global: "~/.copilot/skills",
    also: "instruction and prompt files",
  },
  {
    id: "opencode",
    label: "OpenCode",
    project: ".opencode/skills",
    global: "~/.config/opencode/skills",
  },
  {
    id: "windsurf",
    label: "Windsurf",
    project: ".windsurf/skills",
    global: "~/.codeium/windsurf/skills",
    also: "rules, memory, and workflow routers",
  },
  {
    id: "kiro",
    label: "Kiro",
    project: ".kiro/skills",
    global: "~/.kiro/skills",
    also: "steering adapter",
  },
  {
    id: "cline",
    label: "Cline",
    project: ".cline/skills",
    global: "~/.cline/skills",
  },
  {
    id: "roo",
    label: "Roo Code",
    project: ".roo/skills",
    global: "~/.roo/skills",
  },
  {
    id: "droid",
    label: "Factory Droid",
    project: ".factory/skills",
    global: "~/.factory/skills",
  },
  {
    id: "antigravity",
    label: "Antigravity",
    project: ".agents/skills",
    global: "~/.gemini/config/skills",
  },
  {
    id: "devin",
    label: "Devin",
    project: ".agents/skills",
    global: "~/.agents/skills",
  },
  {
    id: "agents",
    label: "Generic .agents",
    project: ".agents/skills",
    global: "~/.agents/skills",
  },
];

// The package always installs these two when any subset is requested (real CLI output: "including required core skill(s)").
export const REQUIRED_SKILLS = ["pixelcraft", "pixelcraft-plan"];

export const AGENTS = [
  "Claude Code",
  "Codex",
  "Cursor",
  "Gemini CLI",
  "GitHub Copilot",
  "OpenCode",
  "Windsurf",
  "Kiro",
  "Cline",
  "Roo Code",
  "Factory Droid",
  "Google Antigravity",
  "Amp",
  "Zed",
  "Goose",
  "Devin",
  "Pi",
];

// Synced automatically from skills/*/references/*.md via scripts/sync-repo-data.mjs.
export const STACKS: string[] = repoMeta.stacks;

export type Chapter = { res: number; title: string; body: string };

// Resolution steps map to the Pixelcraft loop; the hero logo is the specimen.
export const THESIS: Chapter[] = [
  {
    res: 1,
    title: "The average.",
    body: "Models have seen the same landing pages thousands of times. Ask for a design and you get their mean: a centered hero, a gradient, three cards. At one pixel, every logo is this color.",
  },
  {
    res: 4,
    title: "Structure before style.",
    body: "Pixelcraft plans before it paints. It maps the repository, scores the stack with a weighted matrix, and classifies every fact in the brief as observed, assumed, or unknown.",
  },
  {
    res: 16,
    title: "Then, divergence.",
    body: "Three to five far-apart directions, each with the probability a typical model would pick it. They are scored against evidence, and the losers’ reasons are logged. The likely one often loses.",
  },
  {
    res: 512,
    title: "Detail you can verify.",
    body: "The floor is applied while building, not after. Findings are labeled rendered, static, model-judgment, not-checked, or waived, so a page that compiles is never mistaken for one that was inspected.",
  },
];

// ---------- lightweight coffee specimen for MotionDemos & Tools (full 22 exhibits live in galleryData.ts) ----------
import { publicUrl } from "./lib/publicUrl";

export type ScanFinding = {
  rule: string;
  severity: "P0" | "P1" | "P2" | "P3";
  line: number;
  snippet: string;
  fix: string;
  pin?: { x: number; y: number };
};
export type ScanResult = { score: number; findings: ScanFinding[] };

export type GalleryItem = {
  id: string;
  title: string;
  kind: string;
  mode: "Persuade" | "Operate";
  brief: string;
  direction: string;
  decisions: string[];
  skills: string[];
  judgment: string[];
  limits: string[];
  scanBefore: ScanResult;
  scanAfter: ScanResult;
  before: string;
  after: string;
  liveBefore: string;
  liveAfter: string;
};

export const GALLERY: GalleryItem[] = [
  {
    id: "coffee",
    title: "Small-batch roaster",
    kind: "Landing page",
    mode: "Persuade",
    brief: "A coffee landing page, built around the roast. Fictional brand.",
    direction: "Roast-curve data sheet",
    decisions: [
      "A roast curve becomes the hero. Amber marks the data and one clear action.",
      "Condensed headlines, quiet body copy, mono readings. Each has one job.",
      "The fictional offer is specific: roasted Tuesday, delivered Friday.",
    ],
    skills: [
      "pixelcraft-direction",
      "pixelcraft-craft",
      "pixelcraft-web",
      "pixelcraft-review",
    ],
    judgment: [
      "The default could sell anything. The revision only makes sense for coffee.",
      "One purchase action replaces two equally loud buttons.",
    ],
    limits: [
      "Single viewport captured at 1440 x 900. Mobile layout verified separately.",
    ],
    scanBefore: {
      score: 28,
      findings: [
        {
          rule: "outline-removed",
          severity: "P0",
          line: 17,
          snippet: ".btn:focus { outline: none; }",
          fix: "Restore a visible keyboard focus indicator.",
        },
        {
          rule: "default-font-only",
          severity: "P2",
          line: 9,
          snippet: "font-family: Inter, sans-serif;",
          fix: "Choose type by voice/platform and provide deliberate fallbacks.",
        },
        {
          rule: "transition-all",
          severity: "P2",
          line: 20,
          snippet: "transition: all 0.3s ease;",
          fix: "Animate only intentional properties with semantic durations/easing.",
        },
        {
          rule: "generic-copy",
          severity: "P2",
          line: 27,
          snippet: "New · AI-powered",
          fix: "Replace template copy with concrete user/domain language.",
        },
        {
          rule: "generic-copy",
          severity: "P2",
          line: 28,
          snippet: "Elevate your coffee experience seamlessly",
          fix: "Replace template copy with concrete user/domain language.",
        },
        {
          rule: "generic-copy",
          severity: "P2",
          line: 29,
          snippet:
            "Unlock revolutionary flavor with our cutting-edge roasting platform.",
          fix: "Replace template copy with concrete user/domain language.",
        },
      ],
    },
    scanAfter: { score: 0, findings: [] },
    before: publicUrl("gallery/coffee/before.webp"),
    after: publicUrl("gallery/coffee/after.webp"),
    liveBefore: publicUrl("gallery/coffee/before.html"),
    liveAfter: publicUrl("gallery/coffee/after.html"),
  },
];

export type QueuedItem = { id: string; title: string; skill: string };

// Slots the gallery is ready for. Nothing is shown for these until real work exists.
export const GALLERY_QUEUE: QueuedItem[] = [
  { id: "email", title: "Order confirmation email", skill: "pixelcraft-email" },
  { id: "mobile", title: "Mobile checkout", skill: "pixelcraft-mobile" },
  { id: "social", title: "Release social card", skill: "pixelcraft-media" },
  { id: "brand", title: "Brand kit board", skill: "pixelcraft-brandkit" },
];

// ---------- authority, tools, commands, FAQ (all from the repo's SKILL.md, README, and scripts) ----------

export const AUTHORITY: { rank: number; name: string; detail: string }[] = [
  {
    rank: 1,
    name: "Your brief",
    detail: "What you asked for, in your words. Nothing below can override it.",
  },
  {
    rank: 2,
    name: "Your project",
    detail:
      "Existing design system, root DESIGN.md, tokens, components, content, and conventions.",
  },
  {
    rank: 3,
    name: "The platform",
    detail:
      "Platform conventions, legal requirements, and the accessibility floor.",
  },
  {
    rank: 4,
    name: "Pixelcraft",
    detail: "Its own guidance: divergence, craft, and the verification loop.",
  },
  {
    rank: 5,
    name: "Model taste",
    detail:
      "The agent’s own preference. Last, and the only one that loses every conflict.",
  },
];

export type ToolCategory = "Verify & QA" | "Tokens & Handoff" | "Direction";

export type Tool = {
  id: string;
  file: string;
  skill: string;
  category: ToolCategory;
  blurb: string;
  command: string;
};

export const TOOLS: Tool[] = [
  {
    id: "scan",
    file: "slop-scan.mjs",
    skill: "pixelcraft-review",
    category: "Verify & QA",
    blurb:
      "Static scan across 62 UI extensions for fingerprints models converge on. Prints file:line, severity, and a fix.",
    command:
      "node skills/pixelcraft-review/scripts/slop-scan.mjs <dir> --fail-on p2 [--json]",
  },
  {
    id: "shoot",
    file: "shoot.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "Captures rendered pages at three breakpoints, light/dark/reduced-motion modes, and Tab focus probes.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/shoot.mjs <url|file> --keyboard --out visual-qa",
  },
  {
    id: "inventory",
    file: "style-inventory.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "Measures rendered type, color clusters, estimated geometry, motion signals, and payload.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/style-inventory.mjs <url|file> --out inventory.json",
  },
  {
    id: "gate",
    file: "finish-gate.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "Surface-typed evidence manifest gate that rejects reused screenshots and lazy n/a excuses.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/finish-gate.mjs visual-qa/evidence.json",
  },
  {
    id: "tokens",
    file: "export-tokens.mjs",
    skill: "pixelcraft-tokens",
    category: "Tokens & Handoff",
    blurb: `Exports DTCG 2025.10 design tokens ($root, $deprecated, modes) to ${repoMeta.totalTokenFormats} targets with zero dependencies.`,
    command:
      "node skills/pixelcraft-tokens/scripts/export-tokens.mjs tokens.json --format all",
  },
  {
    id: "verify-loop",
    file: "verify-loop.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "Unified verification runner (pixelcraft verify): checks direction/token conformance, slop-scan, platform CLIs, acceptance rubric, and monotonic regressions.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/verify-loop.mjs --target src [--json]",
  },
  {
    id: "design-md",
    file: "export-design-md.mjs",
    skill: "pixelcraft-tokens",
    category: "Tokens & Handoff",
    blurb:
      "Exports DTCG .pixelcraft/tokens.json and optional .pixelcraft/direction.md into a portable root DESIGN.md readable by any coding agent.",
    command:
      "node skills/pixelcraft-tokens/scripts/export-design-md.mjs --tokens .pixelcraft/tokens.json --out DESIGN.md",
  },
  {
    id: "deal",
    file: "deal-direction.mjs",
    skill: "pixelcraft-direction",
    category: "Direction",
    blurb:
      "Deterministically deals 3–5 contrasting 8-axis visual directions filtered by business kind and cleared against cross-project history.",
    command:
      "node skills/pixelcraft-direction/scripts/deal-direction.mjs deal --kind software --n 3",
  },
  {
    id: "acceptance",
    file: "check-acceptance.mjs",
    skill: "pixelcraft-review",
    category: "Verify & QA",
    blurb:
      "Studio Acceptance Checklist & Hybrid Weighted 100-Point Rubric across 14 platforms enforcing Rule #0.3 rendered evidence.",
    command:
      "node skills/pixelcraft-review/scripts/check-acceptance.mjs --init web --out .pixelcraft/acceptance.json",
  },
  {
    id: "contrast",
    file: "check-contrast.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "Exact WCAG 2.2 luminance contrast + APCA Lc (SAPC 0.0.98G-4g) directly on DTCG token JSON across modes.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/check-contrast.mjs tokens.json --mode dark [--json]",
  },
  {
    id: "email",
    file: "check-email.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "HTML email QA: Gmail 102 KB clip threshold, Outlook Word-engine unsafe CSS, WebP/SVG traps, plaintext parity, and RFC 8058 headers.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/check-email.mjs receipt.html --plaintext receipt.txt",
  },
  {
    id: "tui",
    file: "check-tui.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "Terminal QA: inspects output under NO_COLOR=1 and non-TTY pipes for ANSI leaks, UAX #29 grapheme widths, and clean teardown.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/check-tui.mjs --cols 80 -- ./my-cli status",
  },
  {
    id: "pdf",
    file: "check-pdf.mjs",
    skill: "pixelcraft-visual-qa",
    category: "Verify & QA",
    blurb:
      "Static PDF binary inspector for PDF/UA-1, PDF/UA-2/WTPDF structure markers, embedded fonts, ToUnicode CMap, and PDF/X prepress gates.",
    command:
      "node skills/pixelcraft-visual-qa/scripts/check-pdf.mjs invoice.pdf [--prepress]",
  },
];

export const SCAN_RULES: string[] = repoMeta.scanRules;

export const SHOOT_BREAKPOINTS = [
  { w: 390, h: 844, label: "phone" },
  { w: 768, h: 1024, label: "tablet" },
  { w: 1440, h: 900, label: "desktop" },
];

export const TOKEN_FORMATS: string[] = repoMeta.tokenFormats;

export const GATE_EXITS: { code: number; label: string }[] = [
  { code: 0, label: "PASS" },
  { code: 1, label: "FAIL / OPEN" },
  { code: 2, label: "NOT CHECKED" },
];

// Slash commands the installer writes for Claude Code (`installed adapter: .claude/commands/...`).
export const COMMANDS: { cmd: string; does: string }[] = [
  {
    cmd: "/pixelcraft",
    does: "Run the orchestrator for UI design and build work.",
  },
  {
    cmd: "/pixelcraft-plan",
    does: "Run step-zero planning before any UI work.",
  },
  {
    cmd: "/pixelcraft-review",
    does: "Audit or critique UI with evidence rules.",
  },
  {
    cmd: "/pixelcraft-visual-qa",
    does: "Capture and inspect rendered UI evidence.",
  },
];

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Does it replace my design system or DESIGN.md?",
    a: "No. Authority level 2 puts your existing design system, root DESIGN.md, tokens, and components above Pixelcraft’s own guidance. If they conflict, the agent flags it instead of silently replacing your decision—and can export a portable DESIGN.md from your DTCG tokens.",
  },
  {
    q: "What if my design is already approved?",
    a: "Then it does not diverge. The handoff skill preserves layout, hierarchy, tokens, and interaction meaning while translating into your stack. Divergence only applies to what is still undecided: missing states, breakpoints, and gaps.",
  },
  {
    q: "Is it only for websites?",
    a: "No. There are references for web, server-rendered UI, mobile, data apps, desktop, terminal, email, documents, social cards, chat platforms, game UI, XR, and browser or editor extensions.",
  },
  {
    q: "Does a clean scan mean the design is good?",
    a: "No, and the scanner says so on every run. A zero score means only that the known fingerprints were not detected. That is why every claim in a Pixelcraft report carries one of five evidence labels.",
  },
  {
    q: "Can verification run automatically before an agent stops?",
    a: "Yes. Run pixelcraft init-hook --agent <host|all|git> to wire pixelcraft verify into native agent stop-hooks (Claude Code, Cursor, Gemini CLI, Copilot, Codex, Droid, Kiro, Windsurf, Cline) or a universal Git pre-commit fallback.",
  },
  {
    q: "What does installing change in my project?",
    a: "It copies self-contained skill folders into your agent’s skills directory, plus small adapter files for some hosts. It skips folders that already exist unless you pass --force, refuses symlinked targets, and never uses sudo.",
  },
  {
    q: "How do I know the skills actually help?",
    a: "The repo ships an evaluation corpus: one file per skill with at least two prompt cases, each meant to be run once without the skill and once with it, then compared on the same model, tools, and fixture.",
  },
  {
    q: "What is the license?",
    a: `${repoMeta.license}. The current version is ${VERSION}.`,
  },
];
