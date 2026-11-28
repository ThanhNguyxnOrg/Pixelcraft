# Figma plugins/widgets and Office add-ins

## Figma plugins

Figma plugins split execution between a **main sandbox thread** (accessing the Figma document API, no browser DOM) and an optional **UI iframe** (`null` origin, no cookies or `localStorage`).

- **Theme adaptation**: Pass `{ themeColors: true }` to `figma.showUI(...)` and style with Figma's native CSS custom properties (`--figma-color-bg`, `--figma-color-bg-secondary`, `--figma-color-text`, `--figma-color-border`, `--figma-color-bg-brand`, `--figma-color-text-onbrand`) so the plugin adapts automatically to Figma light and dark themes.
- **Explicit `figma.commitUndo()` on plugin edits**: Figma's plugin runtime merges or skips clean undo boundaries on async/multi-step canvas mutations by default—call **`figma.commitUndo()`** explicitly at the end of every logical edit batch so `Cmd/Ctrl+Z` reverts the plugin change atomically in a single step.
- **Mandatory dynamic page access**: Declare `"documentAccess": "dynamic-page"` in `manifest.json` and use **async** page/node APIs (`await figma.getNodeByIdAsync(id)`, `await figma.loadAllPagesAsync()`, `await figma.currentPage.loadAsync()`) instead of deprecated sync APIs.
- **Native Variables / DTCG & Code Connect**: read and bind native **Figma Variables** (`await figma.variables.getLocalVariablesAsync()`, `setBoundVariableForPaint`, DTCG-aligned collections/modes) rather than baking raw hex fills onto nodes, and wire **`@figma/code-connect`** alongside `"dev"` in `editorType` (`figma.mode === 'inspect'` / `figma.codegen.on('generate', ...)`) for design-system-to-code fidelity.
- **Declared network domains & storage boundaries**: declare exact production hosts in `manifest.json` `networkAccess.allowedDomains` (use `["none"]` if offline) with a truthful `networkAccess.reasoning` string explaining why each domain is called. Store persistent settings in `figma.clientStorage.getAsync/setAsync` rather than browser `localStorage` (which throws in the `null`-origin iframe). Validate every `postMessage` payload shape in both directions.
- **Diff-first AI plugin flows (`propose → preview diff → apply / revert`) + `Preserve Log`**: never silently overwrite layers, copy, or variables when running AI generation inside Figma. Always return a structured proposal (`nodeId`, before/after values, affected variable bindings), display a scannable preview diff, apply atomically followed by **`figma.commitUndo()`** (with a one-click **Revert** action), and keep a **`Preserve Log`** history list of runs, prompts, and applied/reverted diffs across iterations.

```ts
// Figma plugin main controller (code.ts) — dynamic-page async + Variables + explicit commitUndo()
figma.showUI(__html__, { width: 320, height: 420, themeColors: true });

figma.ui.onmessage = async (msg: unknown) => {
  if (!msg || typeof msg !== 'object' || !('type' in msg)) return;
  if (msg.type === 'apply-proposal' && 'changes' in msg && Array.isArray(msg.changes)) {
    const applied: Array<{ id: string; before: string; after: string }> = [];
    for (const change of msg.changes as Array<{ id: string; text: string }>) {
      const node = await figma.getNodeByIdAsync(change.id);
      if (node?.type === 'TEXT') {
        await figma.loadFontAsync(node.fontName as FontName);
        applied.push({ id: node.id, before: node.characters, after: change.text });
        node.characters = change.text;
      }
    }
    figma.commitUndo(); // mandatory so Cmd/Ctrl+Z reverts the full AI batch cleanly
    figma.ui.postMessage({ type: 'applied', count: applied.length, logEntry: applied });
  }
};
```

## Figma widgets (multiplayer canvas objects)

Use a **Figma Widget** (`figma.widget`) when the UI belongs **directly on the FigJam or Figma canvas** shared synchronously across all collaborators (voting boards, status cards, sprint checklists, live embeds), rather than a single-user floating plugin modal:

- Build UI declaratively with `figma.widget` primitives (`AutoLayout`, `Text`, `Input`, `SVG`, `Frame`), store shared multiplayer state in **`useSyncedState`** and **`useSyncedMap`** (never module globals!), expose toolbar controls with **`usePropertyMenu`**, and wrap async work or temporary helper iframes in **`waitForTask(...)`**.

```tsx
const { widget } = figma;
const { AutoLayout, Text, useSyncedState, usePropertyMenu } = widget;

function DecisionCard() {
  const [status, setStatus] = useSyncedState<'Open' | 'Approved'>('status', 'Open');
  const [votes, setVotes] = useSyncedState<number>('votes', 0);

  usePropertyMenu(
    [{ itemType: 'action', propertyName: 'toggle', tooltip: 'Toggle status' }],
    ({ propertyName }) => {
      if (propertyName === 'toggle') setStatus(status === 'Open' ? 'Approved' : 'Open');
    },
  );

  return (
    <AutoLayout direction="vertical" spacing={8} padding={16} cornerRadius={8} fill="#FFFFFF" stroke="#D4D4D8">
      <Text fontSize={14} fontWeight={600}>Status: {status}</Text>
      <AutoLayout padding={{ vertical: 6, horizontal: 10 }} cornerRadius={6} fill="#0074CA" onClick={() => setVotes(votes + 1)}>
        <Text fill="#FFFFFF" fontSize={12}>Upvote ({votes})</Text>
      </AutoLayout>
    </AutoLayout>
  );
}
widget.register(DecisionCard);
```

## Microsoft Office add-ins (Word, Excel, PowerPoint, Outlook)

- **Unified Manifest for Microsoft 365**: Prefer the **Unified Manifest (`manifest.json`)** for new M365 add-ins targeting Outlook, Teams, M365 Copilot, and supported Office hosts (use legacy XML manifest only where older desktop Office versions require it).
- **Host lifecycle & Requirement Sets**: Wrap initialization in `Office.onReady()`, always verify API support via `Office.context.requirements.isSetSupported('ExcelApi', '1.14')` before calling newer APIs, and batch reads/writes cleanly around `await context.sync()` (avoid calling `context.sync()` inside loops!).
- **Fluent UI v9 & host theme**: Use **`@fluentui/react-components`** (`FluentProvider`) adapted to `Office.context.officeTheme` (`bodyBackgroundColor`, `bodyForegroundColor`) inside narrow resizable task panes (320 px default width).
- **Mandatory OAuth dialog**: Never run third-party OAuth inside the task-pane iframe (blocked by `X-Frame-Options` and third-party cookie restrictions). Always launch **`Office.context.ui.displayDialogAsync(authUrl, { height: 60, width: 35 })`** and receive results via `DialogMessageReceived` (or use **Nested App Authentication (NAA)** for Microsoft Entra ID SSO).

```ts
// Office Excel add-in: Office.onReady + Requirement Set guard + batched context.sync()
Office.onReady(async (info) => {
  if (info.host !== Office.HostType.Excel) return;
  if (!Office.context.requirements.isSetSupported('ExcelApi', '1.14')) {
    renderUnsupportedHostNotice('Requires Excel API 1.14 or newer.');
    return;
  }
  await Excel.run(async (context) => {
    const range = context.workbook.getSelectedRange();
    range.load(['address', 'values']);
    await context.sync();
    renderSelectionPreview(range.address, range.values);
  });
});
```

## Do/don't pairs

| Do | Don't |
|---|---|
| Call `figma.commitUndo()` explicitly after every logical plugin mutation batch | Skip `figma.commitUndo()` and break user `Cmd/Ctrl+Z` undo history |
| Bind native Figma Variables/DTCG + `@figma/code-connect` and declare exact `networkAccess.allowedDomains` + `reasoning` | Hardcode raw hex fills, request wildcard `["*"]` domains, or omit network reasoning |
| Run AI plugin edits as `propose → preview diff → apply / revert` with a `Preserve Log` audit list | Silently overwrite canvas layers/copy on AI generation with no diff preview or history |
| `figma.showUI(__html__, { themeColors: true })` + `--figma-color-*` | Hardcode white plugin backgrounds that blind users in Figma dark mode |
| `"documentAccess": "dynamic-page"` + async `getNodeByIdAsync` | Call deprecated sync `figma.getNodeById` / `root.findAll` |
| `figma.clientStorage` in Figma plugins & `useSyncedState` in Widgets | Call `window.localStorage` inside a `null`-origin Figma plugin iframe |
| `Office.context.ui.displayDialogAsync` (or NAA) for Office OAuth | Redirect the Office task-pane iframe directly to an IdP login page |
| Check `isSetSupported(...)` and batch operations before `context.sync()` | Call `await context.sync()` inside a 500-row loop |

## Verification commands

```sh
npm run build
npx office-addin-manifest validate manifest.json
```

Build and manifest validation (`documentAccess: "dynamic-page"`, exact `networkAccess.allowedDomains`, `figma.commitUndo()` call sites) are `static` evidence. Test Figma plugins/widgets inside real Figma Desktop + Browser (light/dark, empty selection, mixed selection, `Cmd/Ctrl+Z` undo after `figma.commitUndo()`, AI diff preview + revert + `Preserve Log`, dynamic multi-page docs) and Office add-ins across Windows, macOS, and Office on the Web task panes (`rendered` evidence).
