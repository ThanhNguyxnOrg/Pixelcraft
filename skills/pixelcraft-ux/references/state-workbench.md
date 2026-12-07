# Throwaway state workbench (`__state` URL switcher)

Use this workflow when designing, polishing, or debugging every reachable state of **one** complex component (an audit log table, billing card, upload queue, or permission panel) without cluttering production code or clicking through 10 manual setup steps for every tweak.

## 1. Scope strictly to one component

One component per workbench. If the user names a whole page ("the settings page"), list its major components, pick the highest-risk one, and restate in one sentence what it displays, where it renders in production, and where its data enters.

## 2. Inventory every real branch in the code

Read the component and its data/account/feature hooks to list every reachable branch:

| Group | Example states |
|---|---|
| **Data** | `loading`, `empty`, `error`, `single-item`, `typical`, `long-scrollable`, `partial-resolved`, `stale-refetching` |
| **Account / Access** | `free-plan`, `enterprise`, `owner`, `member-read-only`, `no-access` |
| **Feature / Limits** | `trial-ending`, `quota-reached`, `feature-locked`, `disabled` |

- **Only real branches:** never invent states the component cannot reach, and never add temporary `if` branches inside the production component just to fake a state. List missing states separately as gaps.
- **Combine only where the code branches on the combination** (e.g., `member-empty`), never as a blind Cartesian product.

## 3. Build one throwaway route (easy single-delete cleanup)

- Mount the **real, untouched production component** inside a single scratch folder (e.g., `/states/<slug>`) so it inherits the app's real fonts, CSS tokens, layout width, and providers.
- In RSC frameworks (Next.js App Router), mark the scratch page `"use client"` so fixture data never silently vanishes across the server/client boundary.
- Match the component's real production container width. Add **zero** custom fonts or theme overrides to the scratch page.

## 4. Feed fixtures at the real data boundary

In order of preference:
1. **Props**, when the component accepts its data directly.
2. **The app's real data seam** (seeded query cache, mock provider, or MSW handler).

- Use **product-shaped fixtures in realistic quantities** (real-looking names, dates, currency amounts, 30+ rows for scroll states—never 3 rows of `"Test item"` or `"User 1"`).
- **Freeze `loading` and `pending` states:** keep promises pending until the user switches state rather than auto-resolving after a timer.

## 5. Mount a grouped `__state` URL switcher

- Drive active state from a `__state` query parameter (`?__state=empty`) so every state is a shareable link and survives reload without colliding with app query params.
- Render a compact grouped list beside the component (or a grouped `<select>` above it on narrow viewports) **visibly outside the project's design system** (neutral chrome, zero animation).

## 6. Verify plumbing, iterate, and delete cleanly

1. Open the workbench in a browser and flip through every state to confirm mock data actually renders (watch for live queries refetching over seeded cache or SSR boundaries dropping fixtures).
2. After every visual edit to one state, flip through **all** states again—fixing `empty` often regresses `loading` or `long-scrollable`.
3. On completion, delete the scratch folder in one step and grep the repo to confirm zero leftover route or fixture references.
