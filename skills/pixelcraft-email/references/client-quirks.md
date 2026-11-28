# Email client quirks

Treat this as verification guidance, not immutable truth. Client engines evolve—recheck current support on Can I email (`caniemail.com`) and real client previews before release.

## Outlook: 4 separate rendering engines

Never treat "Outlook" as a single engine. Corporate and consumer Microsoft inboxes split across **four distinct engines** with incompatible HTML, CSS, media, and dark-mode behavior:

| Client | Rendering engine | `<!--[if mso]>` & VML | Critical quirks & practical rule |
|---|---|---|---|
| **Classic Outlook for Windows** | Microsoft Word HTML engine (enterprise sunset 2026–2029) | **executed** | renders `<button>` as **plain text**; breaks **WebP & AVIF**; weak flex/grid/margin/`border-radius`/CSS-background; requires table cells, explicit widths, inline CSS, PNG/JPEG assets, and narrowly scoped MSO/VML fallbacks |
| **New Outlook for Windows** | WebView2 / Chromium wrapper | **ignored** (VML does not render) | has **separate CSS behavior** from both Classic Outlook and Outlook Web (different wrapper/sanitization quirks and `[data-ogsc]`/`[data-ogsb]` dark-mode hooks); never ship VML-only buttons or backgrounds |
| **Outlook on the Web (`Outlook.com` / OWA)** | Browser webmail sanitizer | **ignored** | **drops `<video>` fallback markup** completely (do not rely on `<video>` with nested fallback `<img>`); applies partial dark-mode rewrites via `[data-ogsc]`/`[data-ogsb]` |
| **Outlook Mobile (iOS & Android)** | Mobile webview + aggressive dark-mode color rewriter | **ignored** | partial/forced color rewrites **darken saturated brand greens (`#00a651 -> #005a09`)** and shift high-chroma accents; verify dark-mode contrast on device and keep brand accents calibrated |

Rules:

- **Dual-safe CTAs (never `<button>`)**: render a real styled HTML `<a>` inside a `<td bgcolor>` table cell for New Outlook, Outlook Web, Outlook Mobile, and modern clients, paired with `<!--[if mso]><v:roundrect>` only for Classic Outlook—never use `<button>` (Word renders it as plain text) and never hide the HTML fallback from New Outlook;
- test **all 4 Outlook engines** independently; a VML-only CTA vanishes in New Outlook/Web/Mobile, while a `<video>` block with nested fallback collapses in Outlook Web.

## 12-Client rendering quirks & image/asset format traps

| Client | Major rendering, asset & dark-mode quirks |
|---|---|
| **Gmail Web** | **Turns transparent WebP solid black** (export transparent logos/UI marks as **PNG**); `102 KB` hard clip; drops `<style>` `> 16 KB` or containing `@layer`/`@property`/nesting; strips inline `<svg>` |
| **Gmail iOS** | Partial dark-mode inversion; drops `<style>` `> ~8 KB`; strips inline `<svg>` |
| **Gmail Android** | Full forced dark-mode inversion (ignores `@media (prefers-color-scheme: dark)`): turns light gray panels (`#f2f4f7`) to `#222426` on `#121212` (**panels vanish without explicit borders!**) and shifts saturated red `#d50000 -> #ff562d` |
| **Gmail `GANGA` (IMAP/POP)** | Strips `<style>` completely; layout structure and `>= 4.5:1` contrast must survive on inline CSS alone |
| **Classic Outlook Windows** | Word engine; renders `<button>` as plain text; breaks WebP/AVIF; strips inline `<svg>`; executes MSO/VML |
| **New Outlook Windows** | WebView2; ignores MSO/VML; separate CSS behavior from OWA and Classic; `[data-ogsc]`/`[data-ogsb]` dark mode |
| **Outlook Web (OWA)** | Drops `<video>` fallback markup; ignores MSO/VML; strips `<svg>`; `[data-ogsc]`/`[data-ogsb]` dark mode |
| **Outlook Mobile (iOS/Android)** | Darkens saturated brand greens (`#00a651 -> #005a09`); ignores MSO/VML; strips `<svg>` |
| **Apple Mail (macOS)** | Strong CSS & `@media (prefers-color-scheme: dark)` support; MPP proxy pre-fetches tracking pixels; **rejects BIMI CMC** (VMC required) |
| **Apple Mail (iOS)** | Auto-links dates/phones (`a[x-apple-data-detectors]` reset required); Apple Intelligence summarizes opening live text; **rejects BIMI CMC** |
| **Yahoo Mail / AOL** | Strips unsupported `<style>` rules and inline `<svg>`; partial dark-mode behavior; enforces `RFC 8058` bulk-sender rules |
| **Samsung Mail / Proton / Fastmail** | Mixed dark-mode overrides and remote-image blocking by default; rely on live HTML copy, PNG/JPEG assets, and `text/plain` parity |

Asset rules:
- **Use PNG for transparent logos/UI marks and JPEG for opaque photos**: Gmail Web renders transparent WebP with a solid black background, and Classic Outlook fails to decode WebP and AVIF altogether.
- **Never ship inline `<svg>` as the sole mark**: inline `<svg>` fails or is stripped in Gmail, Outlook, and Yahoo—always export a raster **PNG** fallback (at `2×` physical dimensions constrained by HTML `width`/`height` attributes).

## Gmail / Google clients

- **102 KB clipping ceiling (`< 85–90 KB` pre-ESP target / `< 80 KB` ideal)**: Gmail clips the `text/html` MIME part strictly at **102 KB** (`104,448` UTF-8 bytes including whitespace, MSO comments, and ESP click-tracking URL rewrites), replacing the bottom of the email with `[Message clipped] View entire message` and hiding legal/unsubscribe footers plus open pixels. Keep **pre-ESP compiled HTML `< 85–90 KB`** so ESP link-wrapping never pushes final delivery over `102 KB`.
- **`<style>` size limit (`<= 8–16 KB`)**: Gmail webmail drops `<style>` blocks exceeding `~16 KB` and Gmail mobile apps drop around `~8 KB`; keep `<style>` **`<= 8–16 KB`** and inline critical layout/color properties.
- **Full `<style>` stripping on modern CSS (`@layer`, `@property`, CSS nesting)**: any unsupported at-rule or syntax inside `<style>`—specifically **`@layer`, `@property`, native CSS nesting (`& .child`), or unclosed declarations**—causes Gmail to discard the **entire** `<style>` block!
- **`GANGA` (Gmail Non-Google Account IMAP/POP) survival**: IMAP/POP accounts opened in Gmail iOS/Android strip `<style>` blocks completely; verify by deleting `<style>` in QA that **layout structure AND `>= 4.5:1` contrast remain intact on inline CSS alone**.
- **Image proxying & threading**: Gmail proxies remote images (requiring public HTTPS URLs) and groups threads; lead every message with clear subject, preheader, and opening live text.

## 3-Regime Dark Mode Matrix

Email clients handle dark mode across **three incompatible regimes**. Never assume `@media (prefers-color-scheme: dark)` works everywhere:

| Regime | Representative clients | Color behavior | `@media (prefers-color-scheme: dark)` | Survival strategy |
|---|---|---|---|---|
| **1. No change** | Gmail Web (default), Yahoo Mail Web, legacy desktop webmail | Renders authored light/dark hex colors verbatim | Ignored | Authored baseline palette must have `>= 4.5:1` contrast with zero reliance on dark-mode CSS |
| **2. Partial color inversion / CSS opt-in** | Apple Mail (macOS/iOS), `Outlook.com` / New Outlook, `Gmail iOS`, `Outlook Mobile` | Inverts light surfaces & dark text selectively; Apple Mail honors CSS dark media queries; Outlook exposes `[data-ogsc]` / `[data-ogsb]`; **Outlook Mobile darkens saturated greens (`#00a651 -> #005a09`)** | Honored in Apple Mail; Outlook uses `[data-ogsc]` / `[data-ogsb]` | Declare `<meta name="color-scheme" content="light dark">`, `@media (prefers-color-scheme: dark)` overrides with `!important`, `[data-ogsc]`/`[data-ogsb]` hooks, `.light-img` / `.dark-img` swaps, and contrast-checked brand greens |
| **3. Full forced inversion** | `Gmail Android`, `Classic Outlook for Windows` (Dark Mode) | Algorithmically inverts **all** light backgrounds to `#121212`–`#1e1e1e` and dark text to light gray, **ignoring CSS media queries**; in **Gmail Android**, light gray panels (`#f2f4f7`) collapse to `#222426` on `#121212` (**vanishing without explicit borders!**) and reds shift (`#d50000 -> #ff562d`) | **Ignored** | Avoid pure `#000000` / `#ffffff` glare (use `#111827` on `#f8fafc` / `#ffffff`), **put an explicit `1px solid` border on subtle tinted panels** so cards stay distinguishable on `#121212`, verify shifted red/green warning tones, and protect dark transparent PNG logos/icons with a **`1–2px` light keyline/halo or translucent light pill** |

Dark-mode head boilerplate + dual-logo swap (with MSO hide guard so Classic Outlook never renders duplicate logos, plus light-pill fallback on the default logo for Regime 3):

```html
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  a[x-apple-data-detectors] {
    color: inherit !important; text-decoration: none !important;
    font-size: inherit !important; font-family: inherit !important;
    font-weight: inherit !important; line-height: inherit !important;
  }
  @media (prefers-color-scheme: dark) {
    .bg-page { background-color: #121417 !important; }
    .bg-card { background-color: #1a1f26 !important; border-color: #334155 !important; }
    .text-body { color: #f1f5f9 !important; }
    .light-img { display: none !important; }
    .dark-img { display: block !important; width: auto !important; max-height: none !important; overflow: visible !important; }
  }
  [data-ogsc] .text-body { color: #f1f5f9 !important; }
  [data-ogsb] .bg-card { background-color: #1a1f26 !important; border-color: #334155 !important; }
  [data-ogsc] .light-img { display: none !important; }
  [data-ogsc] .dark-img { display: block !important; width: auto !important; max-height: none !important; overflow: visible !important; }
</style>

<!-- Default PNG logo carries a subtle light keyline/pill so Regime 3 (Gmail Android / Classic Outlook) stays legible -->
<img class="light-img" src="https://example.com/logo-dark-with-keyline.png" width="132" height="32" alt="Acme" style="display:block;border:0;">
<!--[if !mso]><!-->
<div class="dark-img" style="display:none;overflow:hidden;width:0;max-height:0;mso-hide:all;">
  <img src="https://example.com/logo-light.png" width="132" height="32" alt="Acme" style="display:block;border:0;">
</div>
<!--<![endif]-->
```

- **Apple Intelligence inbox summaries**: iOS/macOS Mail generates AI summaries from opening live text, competing with manual preheaders. State sender, action, date, and amount plainly in the first real `<p>` instead of burying them in an image hero.

## 2025–2026 Bulk Sender Mandate & BIMI Nuances

Mailbox providers enforce strict protocol gates at the SMTP/inbox edge (especially at `>= 5,000` messages/day to Gmail/Yahoo/Outlook.com, and best practice for every production domain):

| Requirement | Concrete specification | Promotional / Bulk | Transactional (Receipts, OTPs, Alerts) |
|---|---|---|---|
| **Authentication & alignment** | `SPF` + `DKIM` (`>= 2048-bit` RSA or Ed25519) + `DMARC` (`p=quarantine` or `p=reject` recommended; strict/relaxed alignment with visible `RFC5322.From`), valid forward/reverse DNS (`PTR`) | Mandatory | Mandatory (isolate on a dedicated subdomain e.g. `tx.example.com` so marketing reputation never delays OTPs) |
| **One-click unsubscribe (`RFC 8058`)** | Both `List-Unsubscribe: <https://example.com/unsub?t=...>, <mailto:unsub@...>` AND `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, plus a visible 1-click footer link; process within **`<= 48h` with zero login wall or survey gate** | **Mandatory** | **Omit** `List-Unsubscribe` on security/OTP/receipt mail—and **never** inject promotional cross-sells that reclassify transactional mail as marketing |
| **Spam complaint rate** | Monitor Google Postmaster Tools, Yahoo Sender Hub, and Microsoft SNDS | **`< 0.10%` target** (`>= 0.30%` triggers bulk rejection/spam routing) | `< 0.05%` expected |
| **Apple MPP analytics** | Apple Mail Privacy Protection pre-fetches tracking pixels via relay proxies regardless of whether the human opened the email | Measure **verified link clicks, conversions, and replies**; never trigger drip branches or purge lists solely from open pixels | Never use open pixels as delivery/read proof for legal or billing notices |
| **BIMI (2026 provider split)** | Enforced `DMARC` (`p=quarantine` or `p=reject`) + square **`SVG Tiny PS`** logo over HTTPS (`< 32 KB`, `baseProfile="tiny-ps"`, solid background, zero scripts/text elements) | Recommended | Recommended |

**2026 BIMI certificate & provider rules:**
- **Gmail**: accepts **VMC** (Verified Mark Certificate, trademarked logo — shows brand avatar **+ blue verified checkmark**) AND **CMC** (Common Mark Certificate, requires `>= 12 months` prior commercial logo use with no registered trademark — shows brand avatar **WITHOUT the blue checkmark**).
- **Apple Mail (iOS / macOS / iCloud)**: **rejects CMC** and requires a **VMC** issued by a qualified Mark Verifying Authority / CA (e.g., **Sectigo** or DigiCert), subject to the **`397-day` certificate validity cap** (plan annual renewal automation before expiry).
- **Outlook (`Outlook.com` / Microsoft 365)**: does **not** render standard BIMI VMC/CMC DNS records; Microsoft uses proprietary **Brand Cards** (managed through Microsoft 365 / Brand Impressions).

## Preheaders, merge-tag fallbacks & interactive extensions

- **Preheader zero-width padding (`50–90` repeats / `~140+` chars)**: keep preview text concise (`40–90` chars) and follow it with **50–90 repeats** of `&#847;&zwnj;&nbsp;` (`~150–270` invisible characters). Repeating only 3–5 times pads ~12 characters and leaks `"View in browser"` or header `alt` text into 120–140 character inbox snippets:

```html
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;" aria-hidden="true">
  Invoice #2026-041 due 15 Dec — €1,420.50&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;<!-- repeat &#847;&zwnj;&nbsp; 50–90 times (~140+ chars) in compiled output -->
</div>
```

- **Personalization merge-tag fallbacks**: guard every recipient variable (`{{ first_name | default: "there" }}`, Handlebars `{{#if firstName}}Hi {{firstName}},{{else}}Hello,{{/if}}`, or typed React Email props defaults) and test against a null/empty profile fixture so literal `{{name}}` or `"Hi ,"` never ships.
- **AMP for Email (`text/x-amp-html`)**: optional third MIME part (`text/plain`, `text/html`, `text/x-amp-html`) for interactive state in Gmail/Yahoo/Mail.ru. Requires SPF/DKIM/DMARC + sender approval, expires after ~30 days, and is ignored by Apple Mail and Outlook—always preserve full functional parity in `text/html` and `text/plain`.

## Body-level accessibility, link copy & VML suppression

- **Repeat `lang` and `dir` on the direct content wrapper inside `<body>`**: webmail clients strip `<html>` and `<head>` attributes during sanitization—always wrap the message body inside `<div role="article" aria-roledescription="email" lang="en" dir="ltr">` (matching the exact BCP-47 locale and writing direction) so screen readers switch pronunciation engines reliably.
- **Descriptive link text (ban `"click here"` / `"read more"` / `"learn more"`)**: never use bare `"click here"`, `"read more"`, `"learn more"`, or raw tracking URLs as anchor copy. Prefer **visible descriptive text** (`"Download Invoice #2026-041"`) or **visually-hidden `<span class="sr-only">` text inside `<a>`** rather than `aria-label` (many email clients strip `aria-label` or screen readers ignore it in favor of inner link text).
- **Explicit VML `alt` / decorative suppression**: on decorative Classic Outlook VML shapes, fills, or background rectangles, set `alt=""` (and `o:title=""` / wrap decorative VML blocks with `aria-hidden="true"`) so assistive tech does not announce empty graphic objects or duplicate CTA text; on meaningful VML images/buttons, supply explicit `alt` / inner accessible text.
- Include a descriptive `<title>` (announced by screen readers in webmail and browser views).
- Add `role="presentation"` (or `role="none"`) to **every** layout `<table>` so assistive technologies do not announce table row/column grids; leave real tabular data tables with semantic `<th>` headers and no `role="presentation"`.
- Mark decorative spacer cells, zero-width preheader blocks, and visual dividers with `aria-hidden="true"`, and set `alt=""` on purely decorative images.
- Use real semantic headings (`<h1>`–`<h3>`) and `<p>` elements with inline typography.

## Image blocking and plaintext parity

- Assume images may never load: essential copy, CTA, dates, amounts, and links must be live HTML text; alt text must convey meaning rather than filenames.
- Plaintext (`text/plain`) is a first-class surface: preserve reading order, absolute URLs, dates/time zones, merge-tag fallbacks, legal/preference/unsubscribe links, and clear section breaks generated from the same data model as HTML.

## Verification matrix

Record: client/app/version across the **4 Outlook engines** (Classic Windows, New Windows, Outlook Web, Outlook Mobile), **Gmail** (Web transparent PNG/WebP check, iOS, Android dark-mode border/color shift, **`GANGA` `<style>`-stripped IMAP/POP**), **Apple Mail** (macOS/iOS), and Yahoo/mobile clients; all 3 dark-mode regimes; images on/off; null-merge-tag fallback test; viewport width; zoom/text size; pre-ESP HTML byte size vs **`< 85–90 KB` target** / `102 KB` cap; `<style>` `<= 8–16 KB` (`0` `@layer`/`@property`/nesting); plaintext parity; `RFC 8058` / `SPF` / `DKIM` / `DMARC` / BIMI (VMC vs CMC) headers; and body-level `<div role="article" lang dir>` + VML suppression inspection (`rendered` vs `static` vs `not-checked`).
