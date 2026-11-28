# Social cards, frames, and platform safe zones

Platform behavior changes frequently and varies by client. Treat dimensions and constraints below as production baselines, then validate with current platform debuggers/previews before release.

## Working size table

| Placement | Working frame | Ratio / constraint | Practical guidance |
|---|---:|---|---|
| Open Graph default (`og:image`) | 1200×630 | 1.91:1 | safest general baseline; keep readable copy inside **`1080×455`** (`60px` outer margin + empty **`115px`** bottom band) and core identity inside the **center `630×630` square (`columns 285..915`)** |
| YouTube thumbnail | 1280×720 | 16:9; JPG/PNG/WebP under 2 MB | keep critical text/faces out of the **bottom-right duration timestamp overlay zone** (~20% width × 15% height); validate legibility at mobile feed width (~160px) |
| X / Twitter large & summary cards | 1200×630 (2:1 crop) | 2:1 / 1.91:1; under 5 MB | set `twitter:card="summary_large_image"` + `twitter:image:alt`; leave the **bottom `115px` band empty** to clear X's bottom-left domain/title pill, and keep key identity inside the **center `630×630` square** for `summary` fallback crops |
| Facebook / Meta & LinkedIn | 1200×630 / 1200×627 | ~1.91:1 | use absolute HTTPS URL; LinkedIn organic/compact thumbnails frequently crop toward the **center `630×630` square (`columns 285..915`)** |
| Bluesky | 1200×630 | 1.91:1; blob limit ~1 MB | AT Protocol card crawler fetches `og:image` and re-encodes to JPEG/WebP; requires public unauthenticated fetch |
| Mastodon / Fediverse | 1200×630 | 1.91:1 | federated instances crawl/cache independently and crop across web/Ivory/Elk clients; set `og:image:alt` and optional `fediverse:creator` |
| Discord | 1200×630 | 1.91:1 | **mandatory trio**: `twitter:card="summary_large_image"` (without it Discord shrinks `og:image` to a small right-aligned square) + explicit **`og:image:width`/`og:image:height`** + **`<meta name="theme-color">`** embed accent stripe |
| Slack | 1200×630 | 1.91:1; `< 1 MB` fast crawl | unfurls `og:title`/`og:description`/`og:image` (PNG/JPEG safest) downscaled to **`~360px` wide**—keep primary headlines **`>= 56px`** on `1200×630` so they survive `~30%` scaling; supports `twitter:label1`/`twitter:data1` rows |
| **Zalo** (chat & Official Account) | 1200×630 | 1.91:1; **`< 300 KB–500 KB`**, PNG/JPEG | Zalo link crawler caches `og:image` aggressively, requires fast public HTTPS TTFB (`< 2 s`), and frequently drops `svg`/`webp` or oversized PNGs—keep core mark/subject inside the **center `630×630` square** and readable text inside **`1080×455`** |
| WhatsApp | 1200×630 (or 1:1) | **strict `< 300 KB` image** AND **`og:` tags in first `300 KB` of HTML** | WhatsApp truncates HTML parsing at ~300 KB and drops images `> 300 KB` or slow TTFB silently; emit `og:image`, `og:image:width`, `og:image:height`, `og:image:type` near the top of `<head>`, use optimized **JPEG/PNG**, keep core mark inside the **center `630×630` square** for small previews, and bust stale caches with **`?v=2`** |
| Telegram | 1200×630 | 1.91:1; `< 1 MB` | uses `og:image` + `twitter:card="summary_large_image"`; refresh stale caches with `@WebpageBot` |
| iMessage / Apple Rich Links | 1200×630 | 1.91:1; `< 1 MB` PNG/JPEG | Apple `LPLinkMetadata` requires `og:image` (`>= 300px` wide so it does not collapse to a small icon; SVG `og:image` is ignored) plus `apple-touch-icon` |
| GitHub repository social preview | 1280×640 rec.; 640×320 min | exactly 2:1; PNG/JPG/GIF under 1 MB | upload in Settings → General → Social preview; keep essential copy inside a `60px` outer margin (`1160×520` safe frame) |
| Video / presentation landscape | 1920×1080 | 16:9 | standard video/slide frame; inset edges 5–10% |
| Vertical short video (`Reels / TikTok / Shorts`) | 1080×1920 | 9:16 | **TikTok/Shorts**: upper-middle & center-left; **Reels**: central + cover crop; organic `top >= 150–220 px`, `bottom >= 320–420 px`, `right >= 120–160 px`; **paid-ad bottom `>= 480–540 px`** |
| Square feed / thumbnail fallback | 1080×1080 or 1200×1200 | 1:1 | use only when the platform/card type favors square |

## Universal `1200×630` OG & `9:16` exclusion-zone geometry

No single rectangle is universally safe. Lock layout guides to exact pixel coordinates and build a **toggleable `--guides` overlay** into every template (stripped before production export!):

1. **Universal `1200×630` (`1.91:1`) OG Safe Geometry**:
   - **Outer margin (`60px`) + empty bottom `115px` band** -> **`1080×455` readable canvas** (`x: 60..1140`, `y: 60..515`): the bottom `115px` band (`y: 515..630`) stays clear of headlines, logos, and captions so **X's bottom-left domain/title overlay** never collides with copy;
   - **Center `630×630` identifying square (`columns 285..915`)**: anchor the primary brand mark, subject, or focal phrase inside `x: 285..915` so **LinkedIn organic thumbnails**, **X `summary` square cards**, and **WhatsApp small previews** still read coherently when side wings crop away;
   - **Slack `~360px` scale floor (`>= 56px` primary headline)**: Slack renders inline unfurls around `~360px` wide (`~30%` scale); keep primary headlines **`>= 56px`** (and supporting text `>= 28–32px`) so text stays legible without zooming.
2. **`1080×1920` (`9:16`) Reels / TikTok / YouTube Shorts safe zones**:
   - **TikTok & YouTube Shorts**: place key subjects, titles, and burned-in captions in the **upper-middle & center-left** corridor (`x: 60..920`, `y: 220..1500` organic), clearing `top >= 150–220 px`, `bottom >= 320–420 px`, and `right >= 120–160 px`;
   - **Instagram Reels**: anchor primary composition **centrally** so both the `9:16` stream AND the **`1:1` (`1080×1080`) / `4:5` (`1080×1350`) profile-grid cover crop** keep faces and cover titles intact;
   - **Paid-ad placements (Sponsored / CTA banners)**: paid social ads inject taller bottom CTA bars and `"Sponsored"` badges—enforce a **stricter bottom margin (`>= 480–540 px` clear at bottom)** instead of the organic `320–420 px` floor;
   - **Strip guide overlays before export**: render `--guides` strictly for QA proof sheets and verify zero guide lines, crosshairs, or safe-zone labels appear in the exported asset.
3. **YouTube `1280×720` thumbnails**: leave the bottom-right `~260×110 px` clear of words or faces for the duration timestamp badge;
4. export a `--guides` crop & overlay contact sheet (`1200×630` showing `1080×455` readable box + `115px` bottom band + `630×630` center square `cols 285..915`, `9:16` organic + paid-ad UI masks, Slack `~360px`, and `25%` thumbnail scale) alongside the clean production file.

## Thumbnail legibility (Slack `~360px` & `150–300 px` downscale check)

Design at final dimensions, then verify scaled down:

- one short headline or product name (typically `<= 6–8` words) set at **`>= 56px`** on `1200×630` so Slack's `~360px` unfurl renders `>= ~16–17px` effective text;
- test readability when downscaled to **Slack `~360px`** and **`150–300 px` mobile thumbnail width** (`25–33%` scale) in **both light and dark social feeds**;
- prefer high x-height, sturdy weight, generous tracking, and strong foreground/background contrast;
- avoid thin strokes, dense code screenshots, tiny chart axes, busy textures behind text, and legal footnotes;
- use one dominant visual anchor inside the **center `630×630` square (`columns 285..915`)**: real product detail, simplified diagram, decisive metric, or recognizable mark;
- test light and dark host feed backgrounds so transparent PNG edges never halo or vanish.

## Metadata, format fallbacks, byte budgets, and delivery

- **Absolute `https://` + PNG/JPEG `og:image` compatibility**: **never point `og:image` or `twitter:image` at an `.svg`** (all major social/chat crawlers reject SVG for security), and **prefer optimized `.png` or `.jpg` over `.webp`/`.avif`** for `og:image` because Zalo, older Outlook/Slack unfurlers, LinkedIn edge scrapers, and enterprise link-preview proxies still drop WebP/AVIF thumbnails silently;
- **WhatsApp `<head>` placement + cache-busting**: emit all `og:*` tags **within the first `300 KB` of the HTML response** (before heavy inline CSS/JSON hydration scripts) and append a version query/path (`https://example.com/og/post.png?v=2` or `/og/v2/post.png`) whenever updating artwork because WhatsApp, Zalo, LinkedIn, Telegram (`@WebpageBot`), Slack, and iMessage cache unfurls aggressively;
- **Discord & universal metadata set**: include `og:title`, `og:description`, `og:image`, `og:image:secure_url`, **`og:image:width` (`1200`)**, **`og:image:height` (`630`)**, `og:image:type` (`image/png` or `image/jpeg`), `og:image:alt`, **`twitter:card="summary_large_image"`**, `twitter:image:alt`, and **`<meta name="theme-color" content="#0f172a">`**;
- keep **WhatsApp / Zalo** OG assets **`< 200–300 KB`** (`< 1 MB` across Slack/iMessage/X/LinkedIn/Bluesky) with crawler response **`< 1.5–2.0 s`** (no auth wall, `robots.txt` block on `/og/*`, or slow cold-start timeouts).

## Composition patterns

- **artifact-first:** real product interface cropped intentionally and enlarged;
- **statement-first:** short claim/name in editorial typography with one supporting visual motif;
- **system-first:** architecture/flow diagram simplified to one readable idea;
- **identity-first:** bold mark/wordmark only when audience recognition already exists.

Anti-slop: centered logo over purple-blue gradient, floating glass browser chrome, random rocket/sparkle clip art, fake avatars, tiny feature checklists, and unrelated stock photos.

## Verification matrix & required deliverables

- inspect exported file dimensions, MIME type, exact byte count against target caps (WhatsApp/Zalo `< 300 KB`, GitHub `< 1 MB`, YouTube `< 2 MB`), WhatsApp first-`300 KB` HTML `<head>` tag placement, `?v=2` cache-busting URL, Discord `summary_large_image` + dimensions + `theme-color`, and attach a complete **asset license table** (fonts, photos, icons, audio/music, AI provenance) (`static`);
- inspect `--guides` crop overlay proof (`60px` outer + `115px` bottom -> `1080×455`, center `630×630` `cols 285..915`, `>= 56px` headline, `9:16` TikTok/Shorts/Reels + paid-ad masks) AND confirm **guide overlays are stripped from final production exports** (`rendered`);
- inspect at `100%`, **Slack `~360px`**, and **`150–300 px` downscaled thumbnail width** on **both light and dark social feed backgrounds** (`rendered`);
- capture **live share-debugger / unfurl previews (`Facebook`, `X`, `LinkedIn`, `Zalo`)** (`rendered`, or explicitly label unhosted/offline platforms `not-checked`);
- confirm `og:image:alt`, `twitter:card`, absolute HTTPS URLs, and reproducible export preset (`static`).
