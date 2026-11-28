# Raycast extensions

Raycast compiles React declarations (`@raycast/api`) into **native launcher UI** (AppKit on macOS, native controls on Windows). Treat the API as a strict native design system—compose `List`, `Grid`, `Detail`, `Form`, `ActionPanel`, and `MenuBarExtra` rather than fighting the host with custom layout hacks.

## Core components, `@raycast/utils`, and ActionPanel ergonomics

- Prefer **`@raycast/utils`** hooks (`useCachedPromise`, `usePromise`, `useFetch`, `useForm`) so commands paint immediately from cache while revalidating, cancel stale async requests automatically, and format validation errors cleanly.
- Put the single highest-frequency action first inside `ActionPanel` (it automatically maps to `Enter`; the second action maps to `Cmd+Enter` / `Ctrl+Enter`), and group destructive actions in a bottom `ActionPanel.Section` with `Action.Style.Destructive` and `confirmAlert(...)`.

```tsx
import { Action, ActionPanel, Icon, List, Toast, confirmAlert, getPreferenceValues, showToast } from '@raycast/api';
import { useCachedPromise } from '@raycast/utils';
import { useState } from 'react';

interface Preferences {
  apiToken: string; // declared with "type": "password" in package.json
}

export default function SearchIssuesCommand() {
  const { apiToken } = getPreferenceValues<Preferences>();
  const [query, setQuery] = useState('');

  const { data = [], isLoading, error, revalidate } = useCachedPromise(
    async (q: string) => fetchIssues(apiToken, q),
    [query],
    { keepPreviousData: true, onError: (err) => showToast({ style: Toast.Style.Failure, title: 'Search failed', message: err.message }) },
  );

  return (
    <List isLoading={isLoading} onSearchTextChange={setQuery} searchBarPlaceholder="Filter issues…" throttle>
      {error && <List.EmptyView icon={Icon.ExclamationMark} title="Could not load issues" description={error.message} />}
      {!error && data.length === 0 && (
        <List.EmptyView icon={Icon.MagnifyingGlass} title="No matching issues" description="Try another search term or clear filters." />
      )}
      {data.map((issue) => (
        <List.Item
          key={issue.id}
          title={issue.title}
          subtitle={issue.key}
          accessories={[{ tag: issue.status }]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser url={issue.url} />
              <Action.CopyToClipboard title="Copy Issue Key" content={issue.key} />
              <ActionPanel.Section>
                <Action
                  title="Archive Issue"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  onAction={async () => {
                    if (await confirmAlert({ title: `Archive ${issue.key}?` })) {
                      await archiveIssue(apiToken, issue.id);
                      revalidate();
                    }
                  }}
                />
              </ActionPanel.Section>
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
```

## `MenuBarExtra`, no-view commands, storage, and AI Extensions/Tools + Enterprise Allow-List

| Capability | API / manifest idiom | Concrete rule |
|---|---|---|
| **Menu bar item** | `<MenuBarExtra icon={...} title={...} isLoading={...}>` + `"interval": "5m"` | Keep refreshes lightweight and avoid launching noisy popups on background polls; show explicit error state inside the menu. |
| **No-view commands** | `"mode": "no-view"` in `package.json` | Perform instant single-shot tasks (toggle setting, copy formatted link) and close cleanly with `showHUD("Copied URL")` or `showToast(...)` on failure. |
| **Storage & secrets** | `getPreferenceValues()` (`"type": "password"`), `Cache`, `LocalStorage` | Store secrets only in password preferences or OAuth (`OAuth.PKCEClient`), use synchronous `Cache` for instant UI hydration, and async `LocalStorage` for durable per-device records. |
| **Raycast AI Extensions & Tools** | `AI.ask(...)`, `environment.canAccess(AI)`, `src/tools/*.ts`, `package.json` `tools[]` | Guard `AI.ask()` with `environment.canAccess(AI)` (Pro feature) and provide a graceful fallback. Expose focused single-purpose **AI Tools** (`src/tools/*.ts`) with crisp descriptions, strict TypeScript input params, and a **`confirmation` callback** (`propose → confirm → apply`) on every mutating or external side-effect tool. |
| **Enterprise Allow-List readiness** | Pinned API base URLs, transparent preferences, zero hidden telemetry | Design extensions so security admins reviewing for **Raycast for Teams / Enterprise Allow-List** can audit every network endpoint, OAuth scope, AI tool side effect, and self-hosted base-URL override directly from `package.json` and `README.md`. |

## Raycast Store submission bar & metadata hygiene

Every Raycast Store PR is reviewed mechanically and visually against strict Store requirements:

| Requirement | Concrete specification |
|---|---|
| **Extension icon (`assets/`)** | **`512×512` PNG** validated for **both Light and Dark appearances** (either an icon with sufficient contrast on both light/dark backgrounds or paired `@dark` asset convention, zero jagged alpha edges or baked Raycast window frames). |
| **Store screenshots (`media/`)** | **`2000×1250` (16:10)** PNGs, **`3–6` screenshots max**, shot with Raycast's built-in Window Capture over a **consistent, clean wallpaper** across all shots, containing **zero PII** (no real user emails, API tokens, private customer names, or messy desktop icons). |
| **`media/` vs `assets/` split** | Place Store screenshots and promotional banners strictly in **`media/`** (excluded from the runtime bundle) and place runtime command/item icons strictly in **`assets/`** so installed extensions stay tiny. |
| **Apple Style Guide titles & description** | **Extension title** = **Noun** in Title Case (`Linear`, `Docker Compose`). **Command title** = **`<Verb> <Noun>`** in Title Case with **no articles** (`Search Issues`, `Create Branch`—not `Search the Issues` or `Create a Branch`). **Description** = **`50–155` characters**, concrete, free of filler. |
| **`help.md` beside preferences** | Add contextual **`help.md`** (or command-adjacent documentation referenced in setup) beside non-obvious preferences so users immediately see how to create an API token, set required scopes, or configure self-hosted URLs without leaving Raycast. |
| **`CHANGELOG.md` `{PR_MERGE_DATE}`** | Use the literal **`{PR_MERGE_DATE}`** placeholder on new release headings (`## [Add Issue Triage AI Tool] - {PR_MERGE_DATE}`)—never hardcode a manual date that drifts before Store merge. |

```markdown
<!-- CHANGELOG.md -->
# Linear Changelog

## [Add AI Issue Triage Tool] - {PR_MERGE_DATE}
- Exposed `triage-issue` AI Tool with confirmation preview before updating labels or assignees.
- Added `help.md` setup guidance for scoped personal API tokens.
```

## Cross-platform parity (macOS and Windows)

Raycast runs on both **macOS and Windows**. Unless your extension genuinely depends on macOS-only frameworks (`osascript`, AppleScript, `~/Library`, Spotlight), keep paths cross-platform (`os.homedir()`, `path.join`), avoid hardcoding `Cmd` in copy text (Raycast maps shortcut labels automatically), and set `"platforms": ["macOS", "Windows"]` (or `["macOS"]` explicitly when Apple-only) in `package.json`.

## Do/don't pairs

| Do | Don't |
|---|---|
| `useCachedPromise` + `throttle` on live search lists | Fire unthrottled fetches on every keystroke with blank flicker |
| Ship `512×512` PNG light+dark icon in `assets/`, `3–6` `2000×1250` (16:10) zero-PII consistent-wallpaper shots in `media/`, `help.md` beside preferences, and `{PR_MERGE_DATE}` in `CHANGELOG.md` | Put screenshots inside `assets/`, hardcode merge dates, leak real emails/tokens in shots, or omit setup help for API keys |
| Follow Apple Style Guide (`Extension` = Noun, `Command` = `<Verb> <Noun>`, no articles, `50–155` char description) | Name commands `"View the All Open Issues"` or exceed 155 characters in the Store description |
| Guard `AI.ask` with `environment.canAccess(AI)`, confirm mutating `src/tools/*.ts` AI Tools, and keep domains/scopes auditable for Enterprise Allow-List | Crash non-Pro users, auto-delete records from an AI tool call, or hide undocumented telemetry domains |
| Store tokens in `password` preferences or `OAuth.PKCEClient` | Render API keys in plaintext `Form.TextField` or `Cache` |
| Declare `"platforms"` honestly and guard macOS-only shell commands | Invoke `osascript` unconditionally in a cross-platform extension |
| Group destructive actions at bottom of `ActionPanel` with `confirmAlert` | Put Delete as the first `Enter` action on a list row |

## Verification commands

```sh
npm run lint
npm run build
npm run dev
```

`npm run lint` and `npm run build` provide `static` evidence (manifest schema, TypeScript, Raycast ESLint rules, `media/` vs `assets/` layout, Apple Style Guide title/description lengths, `{PR_MERGE_DATE}` changelog). Launch inside Raycast (`npm run dev`) to verify fast paint, empty/error states, keyboard-only `ActionPanel` flow, `512×512` light+dark icon contrast, `2000×1250` Store captures, AI tool confirmations, `MenuBarExtra` updates, and Windows/macOS parity (`rendered` evidence).
