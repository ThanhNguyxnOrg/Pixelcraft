# XR comfort, ergonomics, and accessibility

## Locomotion, boot time (`<= 4 s`), and locked frame-rate comfort

Motion sickness stems from visual-vestibular conflict, camera acceleration, head-locked clutter, reprojection judder, or dropped head-tracked frames:

- **Meta `VRC.Quest.Performance.1` boot & frame lock**: render the **first head-tracked interactive frame in `<= 4 seconds`** from app launch (never hang on a frozen black stereo buffer!) and sustain the device's **`72 / 80 / 90 / 96 / 100 / 120 Hz`** refresh rate with a hard **`>= 60 fps` floor** and `0` head-pose stalls, enabling **Dynamic / Eye-Tracked Foveated Rendering (`FFR` / `ETFR`)** before sacrificing text resolution.
- **Zero head-locked world blockers & `VRC.PC.Performance.9` compositor layers**: **never bolt opaque world-blocking HUD panels rigidly to the HMD camera transform**—use lazy-follow tethers with angular deadzones, wrist anchors, or world-locked spatial panels. Whenever brief head-locked UI (loading status, reticle, safety alert) is required, route it to a **dedicated compositor layer** (`OVROverlay` / OpenXR `XrCompositionLayerQuad` / `UStereoLayerComponent`) to **eliminate SpaceWarp (`ASW`/`AppSW`) judder**.
- **Comfort locomotion defaults**: never move/rotate/tilt the camera involuntarily; default to **physical movement / teleport + `30–45°` snap-turn + angular tunneling vignette** (offering smooth locomotion/turn strictly as opt-in comfort settings).

## Ergonomic placement, FOV cones, angular sizing, and lap pinch

Use angular and physical ergonomics together (`physical size ≈ 2 × distance × tan(angle / 2)`; `1° ≈ 17.5 mm` at `1 m`, `35 mm` at `2 m`; on Android XR, **`0.868 dp-to-dmm`** preserves consistent angular density across distances):

| Concern | Studio-Grade spatial specification |
|---|---|
| **Primary panel anchor & depth bounds** | **`1.2–2.0 m`** ergonomic reading band (**Android XR: `0.75 m–5.0 m` hard depth bounds**, default spawn center **`1.75 m`** & **`5°` below eye level**; max panel **`2560dp × 1800dp`**; overall pitch **`5–15°` below eye horizon** to prevent cervical strain) |
| **Comfortable FOV cones** | Keep primary content inside the **`41°` center FOV** and all glanceable peripheral panels inside a **`60°` max horizontal cone** (wider spans force repetitive neck rotation) |
| **visionOS / spatial target & spacing floor** | **`>= 60×60 pt` (`dpt`)** interactive hit area with **`>= 4 pt` HIG minimum spacing** (`12–16 pt` comfortable spacing in dense clusters); nest glass corner radii concentrically (**`Inner = Outer - Padding`**); cap visionOS tab bars at **max `6` items** and overlap bottom **Ornaments by `20 pt`** |
| **Spatial typography floor** | Minimum **`>= 14dp` Normal (`400`) / Medium (`500`)+** weight on Android XR; never use hairline weights in stereo passthrough |
| **"Gorilla-arm" prevention** | Support **relaxed lap-level indirect gaze-and-pinch / controller ray** for sustained sessions (`> 2 min`); reserve `0.4–0.6 m` direct mid-air poke strictly for brief optional physical manipulation |
| **4-posture recentering & Quick Spatial Undo/Reset** | Support **Seated**, **Standing**, **Wheelchair** (reachable arm-arc & clearance without floor-crouch assumptions), **AND Lying-down / Reclined** (`up`-vector pitch tilt) recentering, plus a **Quick Spatial Undo/Reset Gesture** to recover accidentally moved/lost panels or 3D objects immediately |
| **Near boundary** | Keep sustained reading surfaces **`>= 0.5 m`** (`>= 0.75 m` on Android XR) away to avoid vergence-accommodation conflict |

## Depth Z-Ladder, Orbiters, and real-room passthrough lighting QA

- **Spatial Elevation Z-Ladder (Android XR)**: keep elevation layers strict and predictable—**`Orbiter` `16dp`** (`20dp` edge offset, `15–16dp` Z, never overlapping **`> 50%`** of the parent panel or using absolute X/Y coordinates), **`SpatialPopup` `32dp`**, and **`SpatialDialog` `56dp`**. **Never elevate large sheets or scrolling containers** off the panel plane.
- Near objects invite direct manipulation; mid-distance (`1.2–2.0 m` / `1.75 m`) panels support reading/selection; distant geometry provides ambient context. Avoid z-fighting, intersecting panels, and eye-level overlays that block real-world tripping hazards in mixed reality.
- **Dual-lighting passthrough legibility QA**: translucent glass/additive spatial materials wash out against sunlit windows and glare harshly in dark bedrooms. **Test passthrough UI legibility in BOTH sunlit bright rooms (`> 500–1,000 lux`) AND dim rooms (`< 20 lux`)**, providing adaptive dark scrims/plates behind typography.

## Zero-shift eye-gaze hover & system gaze-privacy wall

- **Zero geometry or layout shift on eye-gaze hover**: when a user's eyes sweep across controls, **never scale, translate, expand, or reflow button bounds on hover**! Moving target edges under eye-gaze triggers involuntary corrective saccades, hover oscillation loops, and severe eye strain. Use **subtle OS-rendered specular/luminance `.hoverEffect()` highlights only**, deferring size/layout transitions until explicit pinch/click commit.
- **System gaze-privacy wall**: keep raw eye-tracking vectors strictly behind the OS compositor hover boundary—never bypass or request raw gaze heatmaps/dwell biometrics without explicit opt-in clinical/research consent, and always provide controller/hand/voice parity when eye tracking is uncalibrated or denied.

## Interruption recovery, spatial captions & multi-user headset comfort QA

- Use sturdy font weights (`Normal`/`Medium`+, `>= 14dp`), generous leading, perpendicular/billboarded text planes, and native **compositor quad/cylinder layers** (`ViewAttachmentComponent`, `WebXR Layers`, `OVROverlay`, `UStereoLayerComponent`) rather than double-sampled eye-buffer textures.
- **Accessibility & spatial audio cues**: provide **Seated / Standing / Wheelchair / Reclined** posture modes, **full one-handed mode** (zero mandatory two-hand chorded gestures without single-hand alternative), **world/lazy-anchored spatial captions AND directional visual edge/radar cues for spatial audio**, adjustable text/panel scale, Quick Spatial Undo/Reset, and an always-reachable pause/exit action.
- **Hardware & environment interruption states**: handle **tracking-lost, low-light hand-tracking fallback, small-room / stationary guardian boundary, and headset-removed / re-donned session pause & re-anchoring** cleanly without camera lurch or state loss.
- **Multi-user physical headset comfort testing**: run comfort and legibility sessions across **multiple users spanning different heights, IPDs, glasses/prescription inserts, and motion-sensitivity profiles on physical headsets** (`rendered`—simulator previews never satisfy `Rule #0.3` for stereo comfort, SpaceWarp judder, or thermal `72–120 Hz` lock; mark unavailable hardware `not-checked`).
