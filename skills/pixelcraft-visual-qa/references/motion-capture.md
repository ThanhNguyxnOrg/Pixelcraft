# Motion capture and verification

A screenshot is one frame, not proof that motion works. For a motion task, capture visual milestones, active animations, and the transition between states under both default and reduced-motion modes.

## Capture plan

- Record target route, build/revision, viewport, DPR, browser, input modality, state, and reduced-motion setting.
- Capture named timeline milestones: initial, mid-transition, settled/completed state, interrupted/closed state, and reduced-motion fallback.
- Record a screen video or interaction trace when timing, scrub, hover, drag, or route transitions matter.
- Test fast/reverse scroll, scrollbar drag, anchor navigation, resizing, font/image load, tab hide/show, route unmount, and reduced motion.
- Repeat with keyboard and touch; do not report pointer-only evidence as full interaction coverage.
- Check zero hidden copy, lost focus, layout shift, input blocking, or orphaned looping animations after navigation.

## Concrete Playwright / Chromium capture commands

```js
// Record video + Playwright trace + inspect Web Animations + verify reduced motion
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: 'visual-qa/videos', size: { width: 1280, height: 720 } },
});
await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
const page = await context.newPage();
await page.goto(url, { waitUntil: 'networkidle' });

// Inspect active animations (catch stuck loops or non-compositor transitions)
const running = await page.evaluate(() =>
  document.getAnimations().map((a) => ({
    name: a.animationName || a.transitionProperty || a.id,
    playState: a.playState,
    duration: a.effect?.getTiming().duration,
  }))
);

// Verify reduced-motion path explicitly
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.screenshot({ path: 'visual-qa/reduced-motion.png' });

await context.tracing.stop({ path: 'visual-qa/motion-trace.zip' });
await context.close(); // flushes recorded video file
```

For Chromium DevTools main-thread/compositor frame traces, wrap the interaction with `browser.startTracing(page, { path: 'visual-qa/perf-trace.json', screenshots: true })` and `await browser.stopTracing()`.

### Extract transition frames with FFmpeg

Convert recorded video into numbered PNG frames to inspect easing continuity, mid-flight clipping, and focus-ring stability:

```bash
mkdir -p visual-qa/frames
ffmpeg -i visual-qa/videos/transition.webm -vf "fps=12" visual-qa/frames/frame-%03d.png
```

## Scroll-motion & composited-frame defect checks

Static screenshots miss scroll-driven defects. When verifying scroll choreography or scrubbed video/canvas stages, run these concrete checks over a **local HTTP server** (never `file://`, which blocks Blob fetches and silently falls back to posters) using **installed Chrome** (not codec-stripped bundled Chromium, which lacks H.264 and falsely passes against static posters):

- **Per-act contact sheet (`sheet.png`)**: Sample fixed positions *inside each act/chapter* (e.g., 6 per act) rather than uniformly down `document.body.scrollHeight`, so unrelated height edits do not shift sample coordinates. Inspect the stitched contact sheet side by side across desktop, mobile (`390×844`), and `prefers-reduced-motion: reduce`.
- **Dead Scroll**: Flag consecutive samples where nothing visible changes (no cue moves, no playhead advances, no stage state updates) unless that span is explicitly marked as *authored silence* in `.pixelcraft/direction.md`. For bespoke fixed stages (canvas/WebGL/split), expose a compact rendered-state signature (e.g., `data-verify-state`) reflecting painted values—never raw scroll progress alone.
- **Frozen Clip**: Sample each scrubbed media act's **entry and exit slides**, not only its pinned travel. If the stage moves across the viewport while `video.currentTime` stays frozen on frame 0 or the final frame (outside a deliberate dwell settle or reduced-motion fallback), fail the gate.
- **Cues That Never Peak**: Flag any text/cue element (or split-line unit) that never reaches full `opacity: 1` at any sampled position, or whose fade-out straddles a sample as ghost text. Shorten ramps so copy holds a full plateau.
- **Composited-frame contrast over dynamic media**: Static color checks cannot catch headlines that pass over a poster yet fail 300 px later over a bright or matching-midtone video frame. Hide the text and fixed chrome, re-capture the exact composited frame underneath (preserving sibling scrims, gradients, and video frames), clamp the sampled box to the viewport, and evaluate every sampled patch under the box to report the **minimum contrast ratio** (the closest-luminance patch—not merely the brightest or darkest extreme, which can miss near-matching midtones). If strengthening a scrim leaves measured contrast unchanged, check whether the scrim was mistakenly mounted as a child/pseudo-element (`::before`) and hidden alongside the text.

### Automated scroll harness & real-device fallback

Run the framework-agnostic scroll harness over desktop, mobile, and reduced motion:

```bash
node scripts/shoot-scroll.mjs http://localhost:3000 --out visual-qa/scroll-desktop --per-act 6 --fail-on-defect
node scripts/shoot-scroll.mjs http://localhost:3000 --out visual-qa/scroll-mobile --width 390 --height 844 --per-act 6
node scripts/shoot-scroll.mjs http://localhost:3000 --out visual-qa/scroll-reduced --reduced-motion --per-act 4
```

- Pass `--act-selector "<css>"` when sections use custom containers outside `[data-act], [data-sc-act], [data-section], main > section, section[id]`.
- Mark intentional calm/hold windows with `data-authored-silence` so the harness distinguishes deliberate pacing from `dead-scroll`.
- **Inspect `sheet.png` and run a Cold Feel Check** (on `Persuade`/`Experience` surfaces): scroll the rendered page cold, note one felt emotion word per act, then diff against `.pixelcraft/direction.md`'s feeling curve—where they diverge, adjust the build rather than rewriting the brief.
- **Physical phones are a separate runtime**: headless Chrome cannot reproduce iOS Safari video decoders, Low Power Mode, or touch inertia. Always label desktop/headless mobile runs as emulation, and when a scrubbed clip stalls on physical hardware, deploy `assets/device-diag.html` on the same origin to isolate `blob:` vs direct URL vs decoder failure on the first round.

## 10× slow-motion frame audit

Fast transitions (`150–300ms`) hide clipping, layer-promotion jitters, and desynchronized opacity/container timing at normal speed. Inspect at `0.1×` speed (or scrub a 60fps screen recording frame by frame) to catch defects immediately:

| Symptom at 0.1× speed | Root cause | Fix |
| --- | --- | --- |
| Text or icon snaps in/out while its container is still resizing | Content mounts/unmounts without its own opacity transition | Cross-fade content over the same duration as the container |
| Content clips awkwardly while the container expands | New content mounts before container reaches target bounds | Synchronize clip/overflow reveal or fade content in after bounds clear |
| Empty void lingers before a closing container finishes shrinking | Content unmounts before exit transition completes | Keep content mounted and fade out in lockstep with container collapse |
| Element jumps `1–2px` on first or last frame | GPU layer promoted on start and dropped on finish (`will-change` churn or subpixel rounding) | Stabilize compositor layer only during active animation or avoid non-composited property flips |
| Popover/menu scales from center instead of its trigger | Missing `transform-origin` | Set `transform-origin` from the anchor corner/edge |
| Shared-element (`layoutId`) morph fades midway through travel | Shared element carries conflicting `initial`/`exit` opacity props | Let the shared layout projection own position/scale; keep opacity steady |
| Height snaps on first open, then animates cleanly on subsequent opens | Initial collapsed measurement read `0` or unmeasured `auto` | Measure/seed initial geometry or animate with `grid-template-rows: 0fr → 1fr` / WAAPI FLIP |

### How to slow animations down

- **CSS transitions & WAAPI**: use Chrome DevTools **Animations** panel (`25%` / `10%` playback + scrubber), or run right after triggering the interaction:
  ```js
  document.getAnimations().forEach((a) => { a.playbackRate = 0.1; });
  ```
- **JS-driven springs & independent transforms**: `document.getAnimations()` does not reach JS RAF loops (e.g., Motion/Framer Motion `x`/`scale` springs). Temporarily multiply transition durations by `10` (e.g., via a root `<MotionConfig transition={{ duration: 0.3 * 10 }}>` or dev `speed` multiplier) during QA, then revert before shipping.

## Determinism

- Freeze random seeds and virtual clocks when possible.
- Use stable content/fixtures and wait for `document.fonts.ready` and media decode before capturing.
- Keep capture scale and viewport identical for before/after comparisons.
- Store screenshots, videos, and traces alongside an evidence manifest, redact sensitive content, and name the exact tested state.

## Evidence label

Mark actual screen recording, extracted frames, or browser trace output `rendered`; source inspection `static`; visual taste comments `model-judgment`; inaccessible devices `not-checked`.

## Scroll-position checkpoint capture

For scroll-driven pages and scrollytelling, capture at **both desktop and mobile** viewports across normalized progress milestones (`0%`, `25%`, `50%`, `75%`, `100%`) plus a **reverse-scroll return to `0%`**:

```js
for (const pct of [0, 0.25, 0.5, 0.75, 1, 0]) {
  await page.evaluate((p) => {
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.round(maxY * p), behavior: 'instant' });
  }, pct);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `visual-qa/scroll-${Math.round(pct * 100)}.png` });
}
```

Verify pinned stages enter and release cleanly, headlines never collide across layers, and `scroll-0` matches on return.

## Interactive simulation / explainer invariant checks

When verifying interactive visual explainers or 2D/3D simulations, assert runtime health inside the same browser run:

- zero uncaught `pageerror` or WebGL/canvas context loss console errors;
- zero `NaN`, `Infinity`, or `undefined` strings in live telemetry readouts after sweeping sliders to min, mid, and max;
- zero clipped primary controls or overflowing callout labels at desktop (`1280×720`) and mobile (`390×844`).
