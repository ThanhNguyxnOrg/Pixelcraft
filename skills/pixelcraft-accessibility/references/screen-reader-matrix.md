# Screen reader testing matrix & verification scripts

Automated accessibility scanners cover only ~31% of WCAG 2.2 criteria and cannot verify how a screen reader announces live updates, modals, custom widgets, or reading order. Use this matrix when manual assistive-tech verification is in scope, and record untested rows honestly as `not-checked`.

## Coverage matrix

| Tier | Screen reader + OS + Browser | Why it is required |
|---|---|---|
| **Minimum (Tier 1)** | **NVDA** + Firefox (Windows) | Dominant free desktop screen reader; strict ARIA/HTML fidelity |
| **Minimum (Tier 1)** | **VoiceOver** + Safari (macOS) | Built-in macOS desktop parity; exposes Safari-specific focus/role bugs |
| **Minimum (Tier 1)** | **VoiceOver** + Safari (iOS) | Primary mobile touch screen reader (swipe order, Rotor, safe-area traps) |
| **Comprehensive (Tier 2)** | **JAWS** + Chrome (Windows) | Largest enterprise desktop footprint; virtual cursor edge cases |
| **Comprehensive (Tier 2)** | **TalkBack** + Chrome (Android) | Primary Android touch screen reader; Explore-by-Touch target verification |
| **Comprehensive (Tier 2)** | **Narrator** + Edge (Windows) | Built-in Windows baseline for enterprise/government audits |

## Screen reader modes & common traps

| Mode | User intent | Frequent engineering bug |
|---|---|---|
| **Browse / Virtual** | Arrow-key / swipe reading through headings, landmarks, links, tables | Div-soup with no landmarks or skipped heading levels (`h1 → h4`) breaks quick navigation |
| **Focus / Forms** | Typing into inputs, toggling checkboxes, operating selects | Custom `<div onClick>` controls fail to trigger Forms Mode or announce role/state |
| **Application (`role="application"`)** | Full custom keyboard shortcuts (spreadsheets, canvases, editors) | Putting `role="application"` on a normal page/form disables all standard screen-reader reading shortcuts—never use outside genuine app canvases |

## Mandatory manual test scenarios

1. **Modal dialog:** open via keyboard → confirm announcement of dialog role + `aria-labelledby` title + description → Tab stays trapped inside (background `inert`) → Escape closes → focus returns cleanly to the exact triggering button.
2. **Pre-mounted live region (toast / async error):** trigger an error or status update without moving focus → confirm the message is spoken once cleanly (never silent from conditional mount, never double-spoken from combining `role="alert"` + `aria-live`).
3. **Form validation:** submit invalid form → confirm focus moves to the error summary or first invalid input, `aria-invalid="true"` is announced, and `aria-describedby` reads the specific fix instruction.
4. **Dynamic list / deletion / "Load more":** delete an item or append items → confirm focus moves to the next logical item (or the first newly loaded item), never dropped to `<body>`.
5. **Data table:** navigate by cell/row/column → confirm `<th scope="col|row">` headers announce alongside every data cell and sort state (`aria-sort`) updates on click.
