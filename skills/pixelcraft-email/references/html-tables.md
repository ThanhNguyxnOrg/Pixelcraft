# Hand-authored HTML tables

## Accessible table skeleton

Always include `lang`, `dir`, `<title>`, dark-mode meta opt-in, a hidden preheader with zero-width padding, a direct `<div role="article" aria-roledescription="email" lang="en" dir="ltr">` body wrapper (because email clients strip `<html>` attributes), explicit card borders so subtle tinted panels survive Gmail Android forced dark mode, `role="presentation"` on every layout table, explicit VML `alt`/decorative suppression, and semantic headings/paragraphs:

```html
<!DOCTYPE html>
<html lang="en" dir="ltr" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Invoice #2026-041 due 15 Dec</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;">
  <div role="article" aria-roledescription="email" lang="en" dir="ltr" style="background-color:#f4f5f7;">
    <!-- Repeat &#847;&zwnj;&nbsp; 50–90 times (~140–200+ rendered chars); 3–5 repeats only pad ~9–15 chars and leak "View in browser" or logo alt text into 120-char inbox snippets -->
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;" aria-hidden="true">
      Invoice #2026-041 due 15 Dec — €1,420.50&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f5f7;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <!-- Explicit 1px border keeps subtle #f2f4f7/#ffffff cards visible after Gmail Android dark-mode inversion (#222426 on #121212) -->
          <table role="presentation" class="bg-card" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #d0d7de;border-radius:6px;">
            <tr>
              <td style="padding:28px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;">
                <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;">Invoice #2026-041</h1>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">Amount due: €1,420.50 by 15 Dec 2026.</p>
                <!-- Bulletproof Dual-Engine CTA: VML roundrect (with alt) for Classic Outlook Word + table/td bgcolor + padded <a> (never <button>) for New Outlook, OWA, Outlook Mobile, Gmail, and Apple Mail -->
                <!--[if mso]>
                <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word"
                  href="https://example.com/pay/2026-041" alt="Review and pay invoice #2026-041"
                  style="height:44px;v-text-anchor:middle;width:220px;" arcsize="14%" stroke="f" fillcolor="#0f5132">
                  <w:anchorlock/>
                  <center style="color:#ffffff;font-family:'Segoe UI',Arial,sans-serif;font-size:15px;font-weight:600;">
                    Review and pay invoice
                  </center>
                </v:roundrect>
                <![endif]-->
                <!--[if !mso]><!-->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center" bgcolor="#0f5132" style="border-radius:6px;background-color:#0f5132;">
                      <a href="https://example.com/pay/2026-041"
                         style="display:inline-block;padding:12px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:15px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:6px;border:1px solid #0f5132;">
                        Review and pay invoice
                      </a>
                    </td>
                  </tr>
                </table>
                <!--<![endif]-->
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>
```

## Token mapping

Email clients inconsistently support CSS variables. Treat generated token output as source-of-truth values, then inline final 6-digit hex colors and `px` measurements into attributes and `style` props. Keep a build-time constants map so semantic names remain meaningful before compilation.

## Layout and responsive idioms

Use table structure as the baseline: outer background table, `max-width: 600px` centered container with an explicit `1px solid` border when using subtle light-gray panels (so `#f2f4f7 -> #222426` on `#121212` never vanishes in Gmail Android dark mode), single-column-first modules, `role="presentation"` on every layout `<table>`, explicit `cellspacing="0" cellpadding="0" border="0"`, inline CSS, and narrowly scoped MSO conditional comments only when Classic Outlook requires them. Never use `<button>` (Classic Outlook Word renders it as plain text) and never hide the primary HTML button inside `<!--[if mso]>`—New Outlook, Outlook Web, and Outlook Mobile ignore MSO comments and VML. Export transparent logos/UI marks as **PNG** (not transparent WebP, which Gmail Web turns solid black, and not inline `<svg>`). Design mobile stacking through fluid-hybrid `max-width` + `display: inline-block` ghost tables rather than CSS Grid or Flexbox.

## Typography and custom fonts

Use robust websafe fallback stacks. Custom fonts are progressive enhancement only; never let meaning or layout depend on them. Set explicit `font-size`, `line-height`, and `color` directly on text containers (`<p>`, `<h1>`–`<h3>`, `<td>`) because Classic Outlook resets font inheritance across nested tables.

## Motion and reduced motion

Assume animation is unsupported or stripped. Never require animation to communicate state or meaning. Static fallback is the baseline.

## Accessibility & personalization specifics

- Always set `lang` and `dir` on `<html>` **AND repeat both on `<div role="article" aria-roledescription="email" lang="en" dir="ltr">`** directly inside `<body>` because email clients strip `<html>` attributes.
- Always include `<title>` and `role="presentation"` on every layout table (never on real data tables).
- Mark decorative spacers with `aria-hidden="true"`, decorative images with `alt=""`, and decorative VML shapes/fills with explicit `alt=""` / `o:title=""` / `aria-hidden="true"` suppression so screen readers never announce empty VML nodes.
- Use real `<h1>`–`<h3>` headings, `<p>` copy, **self-describing link text** (ban bare **`"click here"`, `"read more"`, and `"learn more"`**), and **prefer visible or visually-hidden (`sr-only`) text inside `<a>` over `aria-label`** (which many webmail sanitizers strip); pair with **merge-tag fallbacks** (never outputting raw `{{name}}` when fields are empty), `4.5:1+` inline contrast, padded CTA hit areas, and matching `text/plain` MIME parity.

## States and forms

Critical email states are: images off, dark-mode inversion (including Gmail Android `#f2f4f7 -> #222426` panel collapse and Outlook Mobile `#00a651 -> #005a09` green darkening), **Gmail `GANGA` (IMAP/POP `<style>` stripped completely)**, Gmail `102 KB` clipping (`< 85–90 KB` pre-ESP target), null/empty personalization merge tags, remote-content warning, plaintext-only, forwarded/quoted, print, narrow mobile viewport, and high-contrast mode. Do not depend on embedded HTML forms or `<video>` fallbacks (Outlook Web drops `<video>` fallback)—link to a secure, context-preserving web destination instead.

## Do/don't pairs

| Do | Don't |
|---|---|
| Wrap `<body>` content in `<div role="article" aria-roledescription="email" lang="en" dir="ltr">`, set `<title>`, and add `role="presentation"` on every layout `<table>` | Put `lang`/`dir` only on `<html>` (stripped by webmail) or omit `role="presentation"` |
| Write visible or visually-hidden (`sr-only`) descriptive text inside `<a>` and set explicit `alt=""` / `aria-hidden="true"` on decorative VML | Use bare `"click here"` / `"read more"` / `"learn more"` links, rely solely on stripped `aria-label`, or leave VML un-suppressed |
| Export transparent logos/UI marks as **PNG** (with `1–2px` light keyline/pill for Regime 3 dark mode) and rasterize `<svg>` to PNG | Ship transparent **WebP** (turns solid black in Gmail Web; breaks Classic Outlook), AVIF, or bare inline `<svg>` |
| Put explicit `1px solid` borders on subtle `#f2f4f7` panels and test saturated greens/reds in mobile dark modes | Ship borderless light-gray cards that collapse into `#222426` on `#121212` in Gmail Android |
| Inline 6-digit hex and `px` values so layout & contrast survive **`GANGA` (`<style>` stripped)**, keeping `<style>` **`<= 8–16 KB`** with **zero `@layer`, `@property`, or CSS nesting** | Emit `@layer` / `@property` / CSS nesting inside `<style>` (causing Gmail to strip the entire `<style>` block!) or rely on CSS variables, `oklch()`, Flexbox, or Grid |
| Use a Bulletproof Dual-Engine CTA (`<!--[if mso]><v:roundrect>` + `<!--[if !mso]><!--><table role="presentation"><tr><td bgcolor>` wrapping styled `<a>`) and explicit **merge-tag fallbacks** | Ship `<button>` (renders as plain text in Classic Outlook), a bare `<a style="padding:...">`, a VML-only button, or unguarded `{{name}}` tags |
| Pad hidden preheaders with 50–90 repeats (`~140+` chars) of `&#847;&zwnj;&nbsp;` | Use 3–5 repeats that let `"View in browser"` or header alt text leak into 120-char inbox previews |
| Keep pre-ESP compiled HTML **`< 85–90 KB`** (`< 102 KB` post-ESP hard Gmail clip cap) and wire `RFC 8058` one-click unsubscribe on promotional mail | Ship bloated nested tables that clip legal/unsubscribe footers after ESP link wrapping or gate unsubscribe behind a login wall |

## Known traps

4-engine Outlook divergence (Classic Word `<button>`-as-text + WebP/AVIF failure, New Outlook Windows separate CSS behavior, Outlook Web dropping `<video>` fallback, Outlook Mobile `#00a651 -> #005a09` green darkening), Gmail Web turning transparent WebP solid black, inline `<svg>` stripping, Gmail Android turning `#f2f4f7` panels to `#222426` on `#121212` and shifting `#d50000 -> #ff562d`, Gmail `102 KB` clipping (`< 85–90 KB` pre-ESP headroom), Gmail stripping `<style>` on `@layer`/`@property`/nesting or `> 8–16 KB`, `GANGA` dropping `<style>` completely, stripped `<html>` `lang`/`dir` and `aria-label`, raw `{{merge_tag}}` leaks, `"click here"`/`"read more"`/`"learn more"` links, Apple MPP proxy open inflation, and plaintext divergence.

## Verification commands

Run the repository's email build/template validation pipeline without suppressing failures:

```sh
npm run build
```

Inspect pre-ESP HTML byte size (`< 85–90 KB` target / `< 102 KB` cap) and `<style>` size (`<= 8–16 KB`, zero `@layer`/`@property`/nesting, `static`), validate body-level `<div role="article" aria-roledescription="email" lang dir>`, `role="presentation"`, VML suppression, PNG/JPEG asset formats, merge-tag fallbacks, descriptive links, and plaintext parity (`static`), and test real client previews across all 4 Outlook engines, Gmail (Web/iOS/Android dark mode + `<style>`-stripped `GANGA`), and Apple Mail across all 3 dark-mode regimes with images off (`rendered`).
