# Adversarial UI stress testing ("Break UI")

Demo fixtures hide layout, wrapping, pluralization, escaping, and performance bugs. Stress-test every data-driven component against realistic, schema-backed worst-case data before declaring it ready.

## Hard rules

1. **Plausible or schema-backed, never random.** Derive worst-case values from real naming/formatting patterns or the actual limits in the validation schema (Zod/Yup/Valibot), database migration, API contract, or `maxLength`. Where frontend and backend limits disagree (e.g., 50-char form input vs 255-char DB column), test the larger limit and report the mismatch.
2. **Change the data, not the component.** Inject the worst-case fixture through the exact same boundary as demo data (props, fixture file, mock, or API stub). Never hand-edit component markup or CSS to simulate a failure.
3. **One dataset, many failures.** Spread distinct failure classes across the first few visible rows (row 1: long hyphenated name; row 2: unbreakable email; row 3: one-letter name + missing optional field; row 4: Vietnamese/CJK/RTL + ZWJ emoji) instead of piling every extreme into row 1.
4. **Dev-only toggle.** Gate any stress-test switcher behind dev mode or a prototype route so it never ships to production.
5. **Report before fixing.** Many breaks require a product decision (truncate vs wrap, hide optional row vs show `—`, paginate vs virtualize). List each break, propose the fix, and confirm before rewriting layout rules when ambiguous.

## Workflow

### 1. Map every rendered field

List every rendered value — including forgotten chrome such as header counts, relative timestamps, status badges, dynamic button labels, tooltips, avatars, and collection length:

| Field | Source | Type | Schema / DB limit | Optional? |
| --- | --- | --- | --- | --- |
| `name` | `member.name` | string | `255` (`schema.ts:14`) | No |
| `email` | `member.email` | string | `none found` | No |
| `role` | `member.title` | string | `120` | Yes |
| `status` | enum | `active \| invited \| expired` | — | No |
| `count` | `workspace.memberCount` | int | — | No |

### 2. Assemble the worst-case catalog

Pick every row that applies to your mapped fields. Always use `.test`, `example.com`, or `example.org` for synthetic addresses.

#### People & names

| Worst-case value | Failure mode tested |
| --- | --- |
| `Aleksandra Wiśniewska-Kowalczyk` | Long hyphenated string with diacritics; hyphen line-break behavior |
| `Christopher Alexander Montgomery III` | Suffix breaks naive first+last initials (`CI` instead of `CM`) |
| `Đặng Thị Ngọc Hân` | Stacked Vietnamese diacritics clipped by tight `line-height` + `overflow: hidden` |
| `王秀英` | CJK with no spaces; word-split initials and arbitrary break rules |
| `نور الهدى عبد الرحمن` | RTL text; misaligned icons/punctuation without `dir="auto"` |
| `Seán O'Brien-Ó Súilleabháin` | Apostrophes and accents in escaping, search, and initials |
| `Jo` / `J` | 1–2 char names; collapsed hit targets when the name is a link |
| `🦊 Fox` / `👩🏽‍💻 Priya` | Surrogate pairs & ZWJ emoji sequences; `.charAt(0)` / `.slice(0, 1)` produces `` |
| `  Sam   Lee ` / *(missing)* | Extra whitespace and null/empty fallback when only email exists |

#### Emails, URLs & identifiers (unbreakable strings)

| Worst-case value | Failure mode tested |
| --- | --- |
| `bartholomew.fitzgerald@northwind-industries-holdings.example.com` | Zero spaces; blows out flex/grid siblings without `min-width: 0` + `overflow-wrap: anywhere` |
| `first.last+billing-notifications@example.com` | Plus-addressing validation and meaningful-part truncation |
| `https://example.com/workspaces/acme/projects/q3/docs/9f8e7d6c?tab=comments` | End-truncation hides the query/ID that differentiates items |
| `Q3 Board Deck — FINAL (revised) v12 [approved].pdf` | End-truncation hides version and `.pdf` extension; prefer middle truncation |
| `9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f` | Monospace UUID width and copy/select ergonomics |

#### Labels, numbers, collections & media

| Category | Worst-case values | Failure mode tested |
| --- | --- | --- |
| Copy & i18n | `Benachrichtigungseinstellungen` (30-char German compound), `Paramètres de confidentialité et de sécurité` (+30–50% expansion), 12 tags on one item, `<script>alert(1)</script>`, `&amp;`, `**bold**`, multi-line pasted text | Unbreakable compound overflow, fixed-width buttons, tag wall (needs `+N` overflow), double/missing escaping |
| Numbers | `0`, `1`, `1284`, `1000000`, `-42.5`, `12345678.9`, `0.1 + 0.2`, `142%`, `-3%`, `null`/`NaN`, live `99 → 100` | Plurals (`1 members`), raw floats (`0.30000000000000004`), out-of-bounds meters, width jitter without `tabular-nums`, hardcoded separators |
| Collections | **Empty (`0`)**, **One (`1`)**, **Huge (`1,000+` rows)** | Empty-state layout, singular/plural grammar, scroll jank without virtualization or pagination |
| Media & time | Broken image `404`, portrait `9:16` and ultrawide `21:9` in square avatar, `just now` vs `11 months ago` vs `2026-12-31T23:59:59Z` | Missing `onError` initials fallback, aspect distortion without `object-fit: cover`, timestamp width jumps |

### 3. Wire a dev-only segmented toggle

Place a compact, neutral, dev-only segmented control (fixed bottom-center, plain system font, zero animation on data swap) persisted via URL query param (e.g., `?data=demo|worst|empty|one|huge`) so reloads preserve the active dataset:

- **Demo** — normal baseline fixture
- **Worst case** — single multi-failure dataset
- **Empty** — `0` items
- **One** — `1` item (pluralization check)
- **1,000 rows** — realistic upper-bound list performance check

### 4. Inspect across hostile environments

Test the worst-case fixture at:
- The component's **real container width** (e.g., sidebar width, not full viewport), `320px`, and widest supported breakpoint
- **200% browser zoom** (or raised root font size)
- **Dark mode** and **RTL (`dir="rtl"`)** where supported
- **Slow 3G / broken media** and **macOS `Show scroll bars: Always`**

## Visual failure signatures → exact fixes

| Visual symptom | Root cause | Fix |
| --- | --- | --- |
| Avatar or icon squished into an oval | Flex child shrinking | `flex-shrink: 0` on avatar, icon, and fixed-size boxes |
| Text overflows box instead of wrapping/truncating | Flex/grid item defaults to `min-width: auto` | `min-width: 0` on flex column (`minmax(0, 1fr)` in CSS Grid) |
| Email or URL runs past right edge | No break opportunities | `overflow-wrap: anywhere` on that element |
| Trailing action (`•••` / button) clipped off-screen | Middle slot expanded without bound | `min-width: 0` on middle column; `flex-shrink: 0` on trailing action |
| Status badge wraps onto two lines | Badge allowed to shrink | `white-space: nowrap; flex-shrink: 0` on badge; let primary label yield |
| Avatar centered against a 3-line name looks adrift | `align-items: center` on variable-height rows | `align-items: flex-start` once text can wrap |
| Last row clipped mid-glyph at container bottom | Fixed-height scroll container without cue | Visible scroll affordance or edge fade; verify overflow is intentional |
| Heading breaks mid-word arbitrarily | `word-break: break-all` | Replace with `overflow-wrap: anywhere` (breaks only when required) |
| Wrong initials (`CI` for `… Montgomery III`, `` for emoji) | `.split(' ')[0][0]` or `.charAt(0)` | Segment graphemes with `Intl.Segmenter`, strip suffixes (`Jr`, `Sr`, `II`, `III`), fall back to icon |
| Orphaned `—` or blank gap for missing optional field | Unconditional placeholder row | Omit the element or reserve intentional aligned space |
| `"1 members"`, `"0 member"` | Hardcoded plural string | `Intl.PluralRules` or explicit count branches |
| Updating numbers jitter horizontally | Proportional numerals | `font-variant-numeric: tabular-nums` |
| `1284`, `0.30000000000000004`, `NaN`, `undefined` | Unformatted / unguarded raw value | `Intl.NumberFormat` with active locale; guard nullish/non-finite values |
| Translated button label overflows | Fixed `width` on button | Content-driven width with `min-width` + padding |
| Vietnamese/Thai diacritics clipped top or bottom | Tight `line-height` + `overflow: hidden` | Looser `line-height` (`>= 1.35`) or remove box clipping |
| Broken-image icon in avatar | Missing error fallback | `onError` fallback to initials; `object-fit: cover` for arbitrary aspect ratios |
| Ellipsized text has no way to read full value | `text-overflow: ellipsis` alone | Provide tooltip/title and full value in detail view |
| 1,000-row list stutters on scroll | All DOM nodes rendered eagerly | Virtualize or paginate, and document which |
| Literal `<b>`, `&amp;`, or `**text**` broken/executed | Escaping at wrong layer | Escape once at render; never inject user data into `innerHTML` |

## Truncate, wrap, or clamp?

| Slot | Default choice | Rule |
| --- | --- | --- |
| Primary names & titles in cards/lists | **Clamp (2 lines)** or **wrap** | Prefer wrapping or 2-line clamp with full value accessible; never silently truncate critical identifiers in single-line cells without recovery. |
| Emails, URLs, file names | **Middle-truncate** (filenames/IDs) or **wrap (`overflow-wrap: anywhere`)** | End-truncation hides extensions (`.pdf`), versions (`v12`), and query diffs. |
| Status badges & short actions | **Never wrap** (`white-space: nowrap; flex-shrink: 0`) | Keep badges concise and let adjacent flexible columns yield. |
| Long user descriptions | **Clamp (2–4 lines)** + expand control | Avoid unbounded vertical blowouts in lists. |

## Evidence label

Label side-by-side Demo vs Worst-Case captures inspected in a real browser/device `rendered`; CSS/code inference without rendering `static`; subjective truncation trade-offs `model-judgment`.
