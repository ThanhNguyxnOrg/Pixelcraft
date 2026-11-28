# Working context: linked panes, persistence, and multi-monitor safety

In desktop editors, debuggers, CAD tools, and inspectors, secondary panes exist to act on a specific subject in the primary canvas or source view. Never let a detached inspector or result pane leave its subject ambiguous.

## Linked source, canvas, & inspector context

- **Mark the active subject in both places**: a debugger marks the paused source line with an icon + highlight while the call-stack pane names the selected frame and file:line; a document inspector names the selected layer/node in its header while the canvas renders selection handles. Never rely on color alone—pair visual selection with a text label, icon, or breadcrumb.
- **Explicit empty & multi-selection states**: when nothing is selected, show document/page properties or a clear `"No item selected"` state rather than stale fields from the previous item. When N items are selected, show `"3 layers selected"`, display shared values, and label divergent fields `"Mixed"` rather than silently overwriting differing values on blur.
- **Bi-directional synchronization**: navigating to an error/search result focuses and scrolls the primary pane without stealing keyboard focus unintentionally; editing a property in the inspector updates the primary view with a single coherent undo step (`Cmd/Ctrl+Z`).

## Pane focus-ring traversal (`F6`)

Keyboard-only users must traverse major workspace regions without tabbing through 200 toolbar or tree items:

| Shortcut | Action |
|---|---|
| `F6` / `Shift+F6` (Windows/Linux) or `Ctrl+F6` / documented landmark key (macOS) | Cycle focus between primary landmark panes (Sidebar → Editor/Canvas → Inspector → Bottom Output/Console) while restoring the last focused item inside each pane. |
| `Escape` | Return focus from a secondary inspector, search bar, or quick-filter input back to the primary working canvas/editor without clearing the active selection. |
| `Cmd/Ctrl+B`, `Cmd/Ctrl+Alt+I`, etc. | Toggle sidebar/inspector visibility via discoverable menu commands so collapsed panes remain reachable when hidden. |

## Minimum-width disclosure fallback

Define a tested minimum window width (e.g., `720–900 px` logical) and split-pane minimum widths so panes cannot be dragged to an irreversible `0 px` slit:

- Below the multi-pane threshold, collapse the secondary inspector into a tab, slide-over drawer, or temporary sheet—preserving the active selection and keeping all inspector commands accessible in menus and the command palette.
- Provide a visible re-open button and menu toggle whenever a pane is collapsed; persist collapsed/expanded state independently of last known width so reopening restores a usable width.

## Desktop anti-boxiness & lossless local resilience

Treat desktop windows as dense, resizable **workbenches** (split-panes, compact toolbars, contextual inspectors, and dense aligned tables separated by `1 px` hairline dividers and surface tonal steps)—**never** ship a generic web-dashboard layout of a dark left sidebar plus 4 floating rounded KPI summary cards.

### `Hot Exit`, `Local History`, `Preserve Log`, Named Profiles & CLI/Config Underneath

| Resilience pillar | Concrete rule |
|---|---|
| **`Hot Exit` (zero-nag recovery)** | Snapshot dirty/unsaved editor buffers, open windows/tabs, split ratios, active filters, expanded tree paths, and scroll/cursor positions continuously to local state so crashes, OS reboots, or quits restore cleanly in **one move with zero modal nag dialogs** (`Save / Don't Save / Cancel` only when `Hot Exit` is explicitly disabled). |
| **`Local History`** | Maintain automatic timestamped local revision snapshots on save/interval for non-VCS files (pruned by retention cap) so accidental overwrites or bad refactors recover in one click without Git. |
| **`Preserve Log`** | Expose a persistent **`Preserve Log`** toggle on console, terminal, network, and task-output panes so reloads, task reruns, or crashes never wipe diagnostic evidence. |
| **Named Workspace Profiles + 1-click reset** | Support saving/switching named pane/toolbar layouts (`Debug`, `Review`, `Compact`) and always expose a discoverable **1-click `Reset Workspace Layout`** command in menus and Command Palette. |
| **"UI on Top, CLI/Config Underneath"** | Back every durable setting, profile, and batch action with an inspectable, diffable text config file (JSON/TOML/YAML) and/or a matching CLI/deep-link command so power users can script, version-control, and share workflows without GUI lock-in. |

Store workspace and session state in a versioned schema (JSON/SQLite/Preferences) so restarts restore **dirty buffers, open windows, tabs, split ratios, filters, expanded trees, scroll offsets, and selection** cleanly across schema upgrades:

```json
{
  "schemaVersion": 3,
  "activeProfile": "triage",
  "preserveLog": true,
  "windows": [{
    "width": 1280, "height": 800, "x": 120, "y": 80, "maximized": false, "displayId": "DELL-U2723QE",
    "openTabs": ["doc-1", "doc-2"], "activeTab": "doc-2",
    "dirtyBuffers": { "doc-2": "backups/doc-2.hotexit.tmp" },
    "filters": { "severity": ["error", "warn"], "query": "timeout" },
    "expandedTreeIds": ["workspace/src", "workspace/src/ipc"],
    "panes": { "sidebarOpen": true, "sidebarWidth": 260, "inspectorOpen": true, "inspectorWidth": 320 }
  }]
}
```

**Multi-monitor & mixed-DPI (`100%` ↔ `200%`) clamping rule**: users unplug external monitors, drag windows between `100%` 1080p and `200%` 4K/Retina displays, and rearrange display layouts. Persist logical DIPs alongside display scale/ID, handle live `PerMonitorV2` / backing-scale changes cleanly, and on restore (on X11/Windows/macOS where coordinates apply; on Wayland persist only `width`/`height`/maximized because Wayland disallows global positioning):

1. Enumerate all currently connected displays' **usable work areas** (excluding taskbar/dock/menu bar).
2. Verify that at least the window's titlebar drag band and a usable portion (e.g., ≥ `120×80 px`) intersect a connected display's work area.
3. If the saved bounds fall off-screen or exceed the current display's work area, clamp `width`/`height` to the primary display's work area and re-center the window—**never restore an unreachable off-screen window**.

## Performance envelope (`p99` tail latency), OS paths, SBOM & support logs

- **Startup, idle CPU, `p99` tail latency & 30-minute active RAM budgets**: hit **`< 300–500 ms`** cold start on Native/Tauri/Rust/C++/Qt/AppKit/WinUI/GTK apps and **`< 1.0–1.2 s`** on Electron (whose Chromium memory footprint must be explicitly justified in the project brief). Maintain **`~0%` idle CPU** when minimized, occluded, or unfocused, and **measure RSS/private RAM after 30 minutes of active editing/navigation** to confirm zero unbounded leaks. Enforce **`p99` tail-latency & microfreeze discipline**: keep interactive input-to-paint **`p99 < 50 ms`** with zero `> 100 ms` UI-thread hitches by running file/Git/SQLite/indexing work on worker threads/utility processes, **streaming partial results** progressively into tables/search/logs, and wiring **cheap immediate cancellation** (`CancellationToken` / `AbortController`) whenever the user edits a query or presses `Esc`.
- **High-contrast OS modes**: honor **Windows `forced-colors` / High Contrast themes** (`SystemColors` / `@media (forced-colors: active)`) and **macOS `Increase Contrast` + `Reduce Transparency`** so borders, focus rings, selection states, and translucent sidebars stay unmistakable.
- **OS-standard storage paths**: **never** write user config, caches, databases, or logs next to the application binary (`Program Files`, `/Applications`, `/usr/bin` are read-only or invalidate code signatures). Resolve platform-standard directories (`directories` crate in Rust, `app.getPath()` in Electron, `QStandardPaths` in Qt, `os.UserConfigDir()` in Go):
  - **macOS**: `~/Library/Application Support/<AppId>`, `~/Library/Caches/<AppId>`, `~/Library/Logs/<AppId>`
  - **Windows**: `%APPDATA%\<AppId>` (roaming config), `%LOCALAPPDATA%\<AppId>` (local DB, cache, logs)
  - **Linux**: XDG Base Directory spec (`$XDG_CONFIG_HOME`, `$XDG_DATA_HOME`, `$XDG_STATE_HOME`, `$XDG_CACHE_HOME`)
- **Atomic file persistence (`write temp → fsync → rename`) & SQLite `WAL`**: never `truncate` + overwrite project files or `settings.json` in place; write to `<target>.tmp.<pid>` in the same directory, flush kernel buffers (`File::sync_all()` / `fsync` / `FlushFileBuffers`), and atomically `rename` onto `<target>`. Configure SQLite with `PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;` and numbered migrations.
- **SBOM, visible policy exceptions, clean uninstaller & support logs**: publish a signed **SBOM** (CycloneDX or SPDX) with every release artifact; display active **policy exceptions** (custom CA certs, disabled TLS checks in dev, telemetry opt-out, enterprise proxy/plugin overrides) visibly in Settings/About rather than hiding them in env vars; ensure uninstallers cleanly remove binaries, background helpers/daemons, `LaunchAgents`, Windows Services, file associations, and registry keys (prompting before deleting user workspaces); and provide a one-click **opt-in diagnostic/support log export** (`Help → Export Diagnostic Logs…`) with auth tokens, secrets, and PII automatically redacted.

## 2026 code signing, clean-VM install proof & live `v(N-1) -> vN` update rollback

- **macOS**: sign with **Developer ID Application** + **Hardened Runtime** + minimal audited Entitlements, submit via **`xcrun notarytool submit --wait`**, staple (`xcrun stapler staple`), and capture a **clean-VM install screenshot** verifying Gatekeeper opens the app cleanly without `"unidentified developer"` blocks.
- **Windows (post-2024 EV SmartScreen reality)**: sign `.exe`/`.msi`/`.msix` via **Azure Artifact Signing (Trusted Signing)** or FIPS 140-2 Level 2+ HSM-backed OV/EV certificates, and capture a **clean-VM install screenshot** documenting exact SmartScreen/publisher behavior (**since 2024, Microsoft removed instant EV certificate SmartScreen bypass**, so reputation builds across consistent signed CI releases under one stable publisher identity).
- **Linux**: ship `.deb`/`.rpm`, **Flatpak** (with XDG Portals + valid AppStream metainfo XML), or GPG-signed **AppImage**.
- **Live `v(N-1) -> vN` delta auto-update + rollback verification**: sign update manifests and delta bundles with **`Ed25519` / `minisign`** (`tauri-plugin-updater`, Sparkle 2 `EdDSA`, Velopack, or verified `electron-updater`), stage silently in the background, prompt before restarting dirty windows, and **test a live upgrade AND simulated crash rollback across 2 consecutive packaged versions (`v(N-1) -> vN`)** before release.

## Do/don't pairs

| Do | Don't |
|---|---|
| Compose workbench split-panes, compact toolbars, inspectors, and dense aligned tables with hairline dividers | Default a desktop tool to a dark sidebar + 4 floating rounded KPI summary cards |
| Show selected object name/breadcrumb in the inspector header AND mark it on canvas | Leave stale fields in a detached inspector when selection clears |
| Support `F6`/`Shift+F6` pane hopping, `Esc` back to canvas, and Windows `forced-colors` + macOS `Increase Contrast` | Force keyboard users to `Tab` through 100 tree rows or hide borders in High Contrast mode |
| Ship `Hot Exit` (zero-nag restore of dirty buffers, filters, trees, scroll), `Local History`, `Preserve Log`, Named Profiles + 1-click reset, and inspectable CLI/config files | Wipe unsaved buffers/filters/logs on crash, nag users with modal dialogs on every exit, or lock config inside opaque binary blobs |
| Stream partial results with cheap cancel (`p99 < 50 ms`, zero `> 100 ms` microfreezes), hold `~0%` idle CPU, and verify steady RAM after **30 minutes of active usage** | Freeze the UI thread waiting for full query completion, spin timers in minimized windows, or ignore slow leaks |
| Store data in XDG / `Application Support` / `%APPDATA%` with atomic writes, clean uninstallers, signed SBOM + visible policy exceptions, and redacted support log export | Write `config.json` beside the binary, bury security/policy overrides, or leave orphan daemons/registry keys after uninstall |
| Capture clean-VM Gatekeeper/SmartScreen install proofs and test live `v(N-1) -> vN` updates + rollback | Assume a Windows EV cert buys instant SmartScreen bypass or ship an untested auto-updater |

## Verification checks

Verify in a real running desktop app (`rendered`; static showcase screenshots never prove keyboard traversal, clamping, signing, or restoration—label untested OSes `not-checked`):

1. Select an item, press `F6` to move to the inspector, edit a field, press `Esc` back to canvas, and undo (`Cmd/Ctrl+Z`): verify selection, focus ring, High Contrast / `Increase Contrast` visibility, and undo agree (`rendered`).
2. Edit a dirty buffer, apply table filters, expand tree nodes, toggle `Preserve Log`, force-kill/relaunch the app, and verify **`Hot Exit` one-move zero-nag recovery**, `Local History` diff/restore, Named Profile switching + **1-click layout reset**, `100%` ↔ `200%` mixed-DPI resize, and off-screen (`x: 9999`) bounds clamping (`rendered`).
3. Measure `p99` input-to-paint latency under heavy streaming + rapid cancellation, `~0%` idle CPU, and **RAM after 30 minutes of active usage**; verify atomic save, clean uninstall, SBOM + visible policy exceptions, and redacted log export; walk `NVDA`/`JAWS`/`Narrator`, `VoiceOver`, and `Orca`; and attach **clean-VM Gatekeeper/SmartScreen install screenshots** plus **live `v(N-1) -> vN` update + rollback** evidence (`rendered` / `static`).
