# Happy-path click budgets & unhappy-path recovery costs

Visual polish cannot rescue a high-friction flow or a form that wipes user input on error. Measure task cost quantitatively before shipping high-frequency or conversion-critical flows.

## 1. Happy-path click & field budget (KLM)

Trace the cheapest realistic route from **start state** to **observable goal state** through actual code (or a live run) and tag every figure as `Measured` (live run/test), `Traced` (code inspection), or `Estimated` (ambiguous):

- **Count totals:** **Clicks/taps** (control activations including opening menus/closing modals; focusing a text input is part of filling it), **Fields** + realistic character counts, **Screens/modals**, **Decisions**, **Blocking network waits**, **Scrolls**, and **Context switches** (leaving the app for email/2FA).
- **Keystroke-Level Model (desktop comparison only):** `K` keystroke (`0.28s`), `P` mouse point (`1.1s`), `B` button press/release (`0.1s`, click = `BB`), `H` hand move keyboard↔mouse (`0.4s`), `M` mental prep (`1.35s` before decisions, new fields, or new screens), `R` system wait. Use KLM strictly to compare before/after flow revisions, never to promise users exact seconds.

### 9 ranked friction-reduction levers

Apply in descending order of impact before decorating the flow:

1. **Remove the step** — replace confirmation modals with reversible undo.
2. **Default or infer** — prefill from profile, org settings, last-used choice, URL params, or parent object.
3. **Defer** — move non-essential fields out of the critical path (progressive profiling).
4. **Merge inline** — edit or create in place instead of bouncing through a modal or separate route.
5. **Upgrade the input** — pickers for small closed sets, searchable combobox for long lists, `autocomplete="one-time-code"` for verification codes.
6. **Shorten entry** — place contextual triggers where the need occurs and deep-link notifications straight to the step.
7. **Eliminate waits** — prefetch next-screen data, run requests in parallel, or apply optimistic UI with rollback.
8. **Keyboard acceleration** — autofocus the first input when safe, submit on `Enter` (guarded against active `IME`), set proper `type`/`inputmode`/`autocomplete`.
9. **Remove context switches** — passkeys or autofilled OTPs instead of manual email round-trips.

Lock a concrete **click budget** and **field budget** (current vs. target) so future edits cannot silently bloat the flow.

## 2. Unhappy-path matrix & recovery cost

Walk every step of the primary flow through all 14 failure/edge states and grade each cell as **`Handled`** (clear cause + next action), **`Weak`** (generic message, lost scroll/focus, or no retry), **`Missing`** (blank/crash/infinite spinner/silent failure), or **`Dead end`** (user must reload or abandon—always a blocker):

| State | Required check |
|---|---|
| **Loading** | Visible stable skeleton/progress with zero layout jump |
| **Slow (`> 1s` / `> 10s`)** | Explicit progress status, timeout handling, and cancel path |
| **Empty** | Explains what belongs here and offers the primary creation action |
| **Validation error** | Inline next to field in plain language, **input preserved**, focus moves to first error |
| **Server error (`4xx`/`5xx`)** | Caught visibly with concrete next step (retry/support) and **input preserved** |
| **Offline** | Fails visibly with retry without forcing re-entry |
| **Permission denied** | Hide unreachable triggers, or explain why blocked and who grants access |
| **Session expired** | Re-authenticating mid-form restores the user's unsaved input |
| **Double submit** | Trigger disabled while pending + idempotent server handling |
| **Refresh / Back / Deep link** | Mid-flow reload or direct URL to step 3 never crashes or silently drops work |
| **Concurrent edit** | Another tab/user modifying or deleting the record is detected, not silently overwritten |
| **Disabled control** | Explains why disabled and what unlocks it |
| **Extreme limits** | Long names, `+30–40%` translations, `0` / `1` / `10,000` items, quota limits, large files |
| **Partial success** | Bulk/multi-step actions report exactly which items succeeded and which failed |

For every `Weak` or `Dead end` cell, record its **recovery cost** (extra clicks + re-typed fields required to return to the happy path—e.g., clearing a 12-field form on validation error costs 12 fields) and fix `Dead end` and `Missing` cells first.
