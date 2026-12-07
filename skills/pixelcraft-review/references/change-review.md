# Diff-scoped change & regression review (`interface-review`)

Use this protocol when reviewing a pull request, feature branch, or uncommitted diff rather than auditing an entire application. The author is asking **"Did this change introduce or regress a UI problem?"**—stay focused on what the change caused.

## 1. Resolve scope first (never invent a review on a clean tree)

Run `node scripts/diff-review-scope.mjs --json` to resolve `$BASE`, list UI files in scope, name excluded lockfiles/snapshots/binaries, extract removed-line (`-`) regression leads, and expand up to 5 direct 1-hop consumers.

- **If the resolved scope is empty:** never silently fall back to `HEAD~1..HEAD` and never report `Approve` on nothing. Ask the user whether to review an open PR, a specific commit range, or a full-repository audit.
- **Read the entire diff before forming an opinion:** a skimmed hunk produces false findings that the next hunk already fixed.

## 2. Blast radius (a diff is not a surface)

A changed file is evidence, not the whole surface:
- Expand **1 hop** to direct importers/callers of changed components.
- Expand **2 hops** only when design tokens, theme files, or shared primitives changed.
- Cap consumer inspection at **5 surfaces** and explicitly state how many remaining consumers were not expanded (`+N omitted`) so an unstated cutoff never reads as completeness.

## 3. Read the removed (`-`) lines for regressions

Regressions are invisible if you only inspect the post-change file. Check every unmatched removal flagged by `diff-review-scope.mjs`:
- Removed `aria-*`, `role=`, `alt=`, `htmlFor`/`for=`, `:focus-visible`, `prefers-reduced-motion`, `scroll-margin-top`, `env(safe-area-inset-*)`, `tabular-nums`, or `translate="no"`.
- A removal is a **`Regression`** only when nothing in the change replaces it with an equivalent or native semantic primitive.

## 4. Classify every finding strictly by cause

| Status | Definition | Reporting rule |
|---|---|---|
| **`Introduced`** | Created by lines added/modified in this change | Always report with `file:line`, severity, and fix |
| **`Regression`** | Weakened or removed something previously correct | Always report; verify with `git blame -L <line>,<line> "$BASE"..HEAD -- <file>` |
| **`Pre-existing`** | Existed before `$BASE` and not worsened by this change | Cap at **3** high-impact courtesy mentions; do not hijack a PR review into a full-repo audit |

## 5. Hold the change to its stated intent (catch absent states)

Read the PR title/description and commit messages to catch what is **missing**, not just what is visibly broken:
- New variant, size, or theme applied to resting state but missing `hover`, `focus-visible`, `active`, `disabled`, `loading`, or `selected`.
- New user-facing string missing from the project's translation catalog.
- New component missing `empty`, `loading`, `error`, `disabled`, or `320px` narrow-width handling.
- Control added to one view without updating sibling peer views that share the same toolbar/pattern.
