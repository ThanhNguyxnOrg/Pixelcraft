# SVG banners, programmatic video, and vector motion export

Vector banners, video loops, and motion graphics are consumed through crops, scaling, platform recompression, and host UI overlays outside the author's control. Build deterministically from real content and inspect the exported artifact.

## SVG banners and posters

SVG is ideal for deterministic banners because it is scalable, inspectable, and diffable—but it is not automatically accessible or portable.

Rules:

- set an explicit `viewBox` plus width/height and export mapping;
- include `<title>` and `<desc>` when SVG is inline in HTML; raster exports need platform alt text instead;
- do not assume viewer fonts—embed/convert text deliberately or export with bundled licensed fonts;
- verify text wrapping manually because ordinary SVG `<text>` does not reflow like HTML;
- strip scripts, foreignObject, and untrusted external URLs from crawler-facing or user-supplied SVG;
- test light and dark embedding contexts (`prefers-color-scheme` or solid backing) so transparent art never disappears or halos.

For repository banners/docs, export PNG/WebP fallbacks where inline SVG is blocked, preserving the source SVG and exact export command.

## Aspect-ratio variants & `9:16` vertical video safe zones

Design a system rather than center-cropping one master:

| Ratio | Typical frame | Role & mandatory safe inset |
|---|---:|---|
| 16:9 | 1920×1080 or 1280×720 | presentation, YouTube, landscape video, docs (`5–10%` edge inset; YouTube bottom-right duration badge clear) |
| 1:1 | 1080×1080 | square feed/embed (`>= 80 px` edge inset) |
| 9:16 | 1080×1920 | **TikTok / Shorts**: upper-middle & center-left (`top >= 150–220 px`, `bottom >= 320–420 px` organic, `right >= 120–160 px`, `left >= 60 px`); **Reels**: central framing + `1:1`/`4:5` profile-grid cover crop; **Paid ads**: stricter **`bottom >= 480–540 px`** for Sponsored/CTA overlays |
| 1.91:1 / 2:1 | 1200×630 / 1280×640 | universal OG (**`1080×455` readable canvas** = `60px` outer + empty **`115px` bottom band**, plus **center `630×630` identifying square `cols 285..915`**) / GitHub social preview |

`9:16` (`1080×1920`) composition & guide-strip rules:
- **TikTok & YouTube Shorts**: anchor speaker faces, hooks, and burned-in captions in the **upper-middle & center-left** (`x: 60..920`, `y: 220..1500` organic) so the right-side engagement rail and bottom caption/audio drawer never occlude copy.
- **Instagram Reels**: keep key visual framing and cover headlines **centered** inside the **`1:1` (`1080×1080`) / `4:5` (`1080×1350`) cover crop** so profile-grid thumbnails never clip faces or titles.
- **Paid-ad placements**: when exporting Spark Ads, Reels Ads, or Shorts Ads, enforce a **stricter bottom margin (`>= 480–540 px` clear at bottom)** to leave room for `"Sponsored"` labels and full-width CTA banners.
- **Strip guide overlays before export**: render a toggleable `--guides` safe-zone layer in Remotion/Motion Canvas/Revideo during QA previews, and **strip/disable the guide overlay before final master export** (verify zero guide boxes appear in `0.0s`, middle, or final exported frames).
- Recompose hierarchy per ratio: never center-crop a `16:9` master into `9:16`.

## Remotion (v4+)

Remotion renders deterministic video from React components using frame-driven state (`useCurrentFrame()`, `useVideoConfig()`, `spring()`, `interpolate()`).

```tsx
import { Composition, OffthreadVideo, staticFile } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { loadFont } from '@remotion/google-fonts/Inter';

const { fontFamily } = loadFont('normal', { weights: ['600', '700'], subsets: ['latin'] });

export const Root = () => (
  <Composition
    id="ReleaseHighlight"
    component={ReleaseHighlight}
    durationInFrames={180}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ title: 'Pixelcraft v2', clip: staticFile('demo.mp4') }}
  />
);
```

Remotion v4+ production rules:

- **`<OffthreadVideo>` vs `<Video>`**: prefer `<OffthreadVideo>` during headless/server renders—it decodes exact frames via native FFmpeg outside Chromium's `<video>` element, preventing dropped frames, seek drift, and browser codec mismatches; use `<Video>` primarily inside interactive browser `<Player>` previews.
- **Interactive preview (`@remotion/player`)**: embed `<Player>` in web apps for real-time parameter previewing and scrubbing without invoking server rendering on every edit.
- **Cloud rendering**: scale batch/user-generated exports with **Remotion Lambda** (AWS Lambda distributed chunk rendering) or **Remotion Cloud Run** rather than blocking web request threads.
- **Official v4 packages**: use `@remotion/transitions` (`<TransitionSeries>`), `@remotion/captions` (SRT/WebVTT parsing + timed captions), and `@remotion/google-fonts` (deterministic font loading before frame 0).
- Derive every pixel strictly from `frame` and props; never use `Date.now()`, `Math.random()` without `random(seed)`, or unawaited CSS transitions (`transition: all`) which desync during frame-by-frame capture.

## Motion Canvas and Revideo

**Motion Canvas** uses generator-based TypeScript scenes with a visual timeline editor; **Revideo** is the maintained headless-first fork of Motion Canvas built for CLI/server-side programmatic rendering, parameterized scenes, audio tracks, and cloud video pipelines.

```tsx
import { makeScene2D, Txt } from '@motion-canvas/2d';
import { createRef, waitFor } from '@motion-canvas/core';

export default makeScene2D(function* (view) {
  const title = createRef<Txt>();
  const subtitle = createRef<Txt>();
  // Frame 0 (0.0s) MUST render a legible title/poster immediately when autoplay is disabled
  view.add(
    <>
      <Txt ref={title} fill="#f8fafc" fontSize={84} y={-26} opacity={1}>Pixelcraft v2</Txt>
      <Txt ref={subtitle} fill="#94a3b8" fontSize={36} y={42} opacity={0}>Studio-Grade Motion</Txt>
    </>,
  );
  yield* waitFor(0.2);
  yield* subtitle().opacity(1, 0.45);
  yield* waitFor(1.2);
});
```

- Pick **Motion Canvas** for author-driven visual editing and technical explainer animations; pick **Revideo** (`@revideo/2d`, `@revideo/core`, `@revideo/renderer`) when you need headless CI/server video generation from the same generator paradigm;
- **Never start frame `0` (`0.0s`) empty or at `opacity={0}`**: paused embeds, reduced-motion fallbacks, and social feed scrubbers display `0.0s` whenever no external poster overrides it—render a legible title/poster state at `0.0s` before secondary transitions;
- use signals/layout references rather than visual guesses, pin project resolution/fps, and verify fonts in both editor and headless render.

## HyperFrames (HTML/GSAP to MP4)

Use **HyperFrames** (open-source HTML-to-MP4 renderer) when a launch, changelog, or product explainer video is authored directly in standard HTML/CSS/GSAP rather than React (Remotion) or generator canvases (Motion Canvas/Revideo).

## Scene-seam continuity & motion doctrine (all video runtimes)

Whether rendering with Remotion, Motion Canvas, Revideo, or HyperFrames, enforce these seam and pacing laws so scenes do not die at every cut:

- **The Vector Law ("Cut the Curve"):** Scene A's exit dictates Scene B's entry—**same axis, same direction, matched velocity, cut mid-motion on both sides**. Pair mirrored eases (`power4.in` exit + `power4.out` entry, same duration and **~12% partial travel** rather than full off-screen slides) so the cut feels like one continuous curve.
- **Z-axis sign discipline:** Preserve the sign of `d(scale)/dt` across every Z cut: **Zoom-Through** grows on both sides (`1 → 1.2` cut to `0.75 → 1`); **Inverse Zoom-Through** shrinks on both sides (`1 → 0.8` cut to `1.25 → 1`). Never answer a receding exit with a default grow-from-small entry (mirrored Z-vector collision).
- **Scale blur to subject size:** Cap transition blur at **`≤ 10px`** for text-scale headlines (20px smears letterforms like a glitch) and **`18–20px`** for full-frame surfaces; always blur the scene wrapper, never individual children.
- **One dominant current (no ping-pong):** Pick one default forward direction (e.g., leftward) for ordinary beats. Reserve direction reversals strictly for a visible physical cause (click, bounce, impact) or a chapter boundary.
- **No idle wobble:** Ban decorative sine loops (breathe, float, drift, glow pulse) as filler between entry and exit. Own every mid-scene second with real story: *staged reveals on narration beats*, *mapped camera pan/scale*, *live sequenced UI state*, *animated assembly*, or *cursor-led interaction*.
- **White-flash guard & audio clock:** Paint an **opaque stage ground** (`#root { background: var(--canvas-deep, #000); }`) so transition frames where summed wrapper opacity drops below `1` never flash white on dark films. Treat **voiceover audio as the master clock**: align scene cuts to real spoken word timestamps rather than rushing narration to fit arbitrary slots.

## FFmpeg export pipeline

Standardize web and social video exports with explicit pixel format, container atom ordering, codec budget, loudness normalization, and caption tracks:

```sh
# 1. Universal H.264 MP4 (Safari/QuickTime/iOS safe + fast web start + -14 LUFS social/web loudness)
ffmpeg -i input.mov -i captions.vtt \
  -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p \
  -c:a aac -b:a 160k -af "loudnorm=I=-14:TP=-1.5:LRA=11" \
  -c:s mov_text -metadata:s:s:0 language=eng \
  -movflags +faststart output.mp4

# 2. Compact web loop replacing heavy animated GIFs (VP9 WebM + H.264 MP4 fallback)
ffmpeg -i source.mov -an -c:v libvpx-vp9 -crf 32 -b:v 0 -pix_fmt yuv420p loop.webm
ffmpeg -i source.mov -an -c:v libx264 -crf 22 -pix_fmt yuv420p -movflags +faststart loop.mp4
```

Critical FFmpeg rules:

- **`-pix_fmt yuv420p` is mandatory for H.264 compatibility**: default `yuv444p` / 10-bit output renders black or fails to open in Safari, QuickTime, and iOS;
- **`-movflags +faststart`**: relocates the MP4 `moov` atom to the start of the file so browsers begin playback immediately instead of downloading the entire file first;
- **Codec ladder**: use H.264 (`libx264`, `-crf 18–23`) as the universal baseline; add VP9 (`libvpx-vp9`) or AV1 (`libsvtav1`) `<source>` variants for bandwidth-heavy loops where target decoders support them;
- **Audio loudness (`loudnorm`)**: normalize social and web video feeds (YouTube, Reels, TikTok, Shorts, X, LinkedIn) to `loudnorm=I=-14:TP=-1.5:LRA=11` (`-14 LUFS` integrated loudness, `-1.5 dBTP` true-peak ceiling); use `-16 LUFS` only for Apple Podcasts and spoken-word mobile audio;
- **Captions**: mux WebVTT/SRT soft tracks (`-c:s mov_text` for MP4) AND keep burned-in open captions inside vertical/feed safe zones for muted social autoplay;
- **MP4/WebM loops over heavy GIFs**: replace multi-megabyte GIFs with muted looping `<video autoplay loop muted playsinline poster="first-frame.webp">` (typically 5–10× smaller with full 24-bit color and 60 fps); use GIF only on surfaces that disallow video embeds.

## Lottie (`dotLottie`) and Rive vector export pipelines

- **Lottie (`dotLottie`, `.lottie`)**: package JSON animations + bitmap assets/themes into a compressed `.lottie` archive rather than shipping bloated raw `.json`. Strip unsupported After Effects expressions, merge/track-matte glitches, and verify playback in the exact target player (`@lottiefiles/dotlottie-web`, iOS/Android native).
- **Rive (`.riv`)**: export compact binary `.riv` files with explicit artboard bounds, state-machine inputs, embedded fonts (or vector outlines), and a static reduced-motion state/poster image. Never hide critical UI copy exclusively inside opaque vector animation files without accessible text equivalents.

## Captions, sound, and export verification

- Never rely on sound for essential meaning; avoid flashing/strobing luminance changes (>3 flashes/sec);
- keep burned-in captions inside platform safe zones and supply sidecar WebVTT/SRT where supported;
- inspect exported `ffprobe` metadata (dimensions, `pix_fmt`, fps, duration, codecs, bitrate, audio sample rate, byte size) (`static`) and inspect first/middle/last frames plus key transitions on light/dark backgrounds and mobile feed scale (`rendered`);
- reject endless floating gradients, fake tilted UI fly-throughs, sparkles replacing substance, and unreadable kinetic typography.

## Vertical short-form (9:16) beat sheet and word-synced captions

For programmatic local shorts (YouTube Shorts, Reels, TikTok — 30–70s) rendered with **Remotion** and/or **Three.js** without external AI video APIs:

1. **Plan a beat/shot sheet before coding:** list each shot's time range (`start–end`), visual subject, camera move, narration line, and on-screen hook. Keep the opening visual hook legible on **frame `0` (`0.0s`)**.
2. **Word-synced caption geometry:** highlight the active word inside short chunks (2–4 words per line) using bold high-contrast typography with a crisp dark outline or subtle scrim/drop shadow for legibility over busy motion.
3. **Respect 9:16 UI exclusion zones:** position captions inside the clear vertical corridor (`top >= 220 px`, `bottom >= 420 px`, `right >= 160 px`, `left >= 60 px` on `1080×1920`) so platform descriptions, usernames, and action rails never cover words.
4. **Green-screen or transparent caption pass:** when exporting captions for downstream editors (e.g., After Effects / Premiere / DaVinci), render clean alpha (ProRes 4444 / WebM VP9 alpha) or solid chroma-key backing with zero anti-aliased edge spill.
5. **Local deterministic render:** tie every animation, particle, and caption frame strictly to `frame` / timestamp and `random(seed)` so audio sync (`-14 LUFS`, `-1.5 dBTP`) stays locked across re-renders.
