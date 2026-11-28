# Cross-engine HUD principles

## UI spatial taxonomy (diegetic, spatial, meta, non-diegetic)

Choose each HUD layer deliberately based on legibility vs immersion—never let world-space spectacle destroy survival-critical readability:

| Category | Exists in game story? | Exists in 3D space? | Examples & design rule |
|---|---|---|---|
| **Diegetic** | Yes | Yes | Ammo counter on weapon, cockpit dials, wrist health rig. High immersion, but vulnerable to motion blur, lighting, FOV, and low vision—always pair with a readable HUD/subtitle/audio fallback option. |
| **Spatial** | No | Yes | Floating enemy health bars, 3D objective waypoints, interaction prompts anchored to world objects. Apply distance scaling clamps and occlusion rules so overlapping markers never obscure targets. |
| **Meta** | Yes | No | Screen-edge blood/frost vignette, lens condensation, cracked visor. Never rely on meta effects alone for exact survival state (pair with clear numeric/icon/audio indicators and offer a reduced-effect toggle). |
| **Non-diegetic** | No | No | Classic 2D HUD bars, minimap, subtitle box, pause menus. Highest glanceability and accessibility; keep anchored cleanly inside safe zones without blocking the crosshair or action center. |

## Legibility under play

- Define criticality tiers: survival-critical, objective-critical, tactical/optional, ambient/flavor.
- Critical information must survive motion, particles, explosions, variable scene luminance, distance, low brightness, colorblindness, localization expansion, and streaming compression.
- Use multi-channel redundancy: color + distinct shape/icon + text/number + position + audio/haptic cue.
- Never cover the crosshair, objective path, or incoming threats with decorative panels or modal tutorial prompts.

## Dynamic input-glyph hot-swapping (`<= 1 frame`, zero layout jump)

- **Instant `<= 1 frame` hot-swap (`0` hysteresis timer lag)**: switch glyphs on the **very next rendered frame** across **Xbox**, **PlayStation (DualSense)**, **Nintendo Switch**, **Steam Deck**, **Keyboard + Mouse**, and **Touch** the moment an explicit button/key press or stick/mouse delta exceeding the hardware noise floor (`stick magnitude > 0.35`, `mouse delta > 4px`) occurs—filter stick drift by deadzone threshold, **never** by multi-second delay timers that leave stale icons onscreen.
- **Zero layout jump**: render button prompts inside fixed-dimension inline glyph slots or monospaced sprite atlases (`min-width` sized for wide keys like `[Space]` / `[LShift]`) so swapping `(A)` <-> `[Enter]` never reflows surrounding HUD or dialog text.
- **Manual override & live bindings**: provide a **Button Prompt Style** override (`Auto / Xbox / DualSense / Switch / Steam Deck / KBM`) in Settings and resolve glyphs from the player's **live remapped action bindings** rather than hardcoded `"Press [E]"` strings.

## Steam Deck Verified (`1280×800`, `16:10`), Safe Areas & Ultrawide Clamping

| Target surface | Resolution / aspect | Mandatory UI & runtime engineering contract |
|---|---|---|
| **Steam Deck Verified** | `1280×800` (`16:10` native) | **`>= 12px` recommended (`9px` Valve floor) @ `1280×800`**; **`SteamInput`** automatic controller glyphs with **zero KB/M prompt leaks**; **100% gamepad navigation from boot with zero external mouse-only launchers**; automatic virtual keyboard (`SteamUtils.ShowFloatingGamepadTextInput` / `DisplayServer.virtual_keyboard_show`); **Suspend/Resume survival** (audio contexts, timers, shaders, cloud-save/network reconnection survive SteamOS sleep/wake without desync or crash); in-game **`30 / 40 / 45 / 60 fps` frame cap + battery/TDP mode**; native `16:10` without black bars or clipped sidebars |
| **10-Foot Console / Living-Room TV** | `1920×1080` / `3840×2160` (`16:9`) | Official `XAG 101` default floor **`>= 26px @ 1080p` / `>= 52px @ 4K`**; keep all vital HUD/subtitle elements inside a **`90%` title-safe inset** (`5%` margin per edge) respecting overscan and OS achievement/party toast corners |
| **Ultrawide & Super-Ultrawide** | `21:9` (`3440×1440`) & `32:9` (`5120×1440`) | Clamp peripheral HUD anchors (health, minimap, ammo, objective feed) to a **centered `16:9` container** by default (with a `HUD Horizontal Bounds` slider `16:9 <-> Full`) while spanning world render and edge vignettes edge-to-edge—**never stretch 2D sprites, circular reticles, or minimap aspect ratios** |

## Official Microsoft `XAG 101 / 104` & Accessible Games Initiative (AGI) Feature Tags

Only claim store **Accessible Games Initiative (AGI) Feature Tags** (*Clear Text*, *Large and Clear Subtitles*, *Narrated Menus*, *Mono Audio*, *Color Alternatives*, *Adjustable Difficulty*) when every concrete threshold below is verified on target builds:

### Default text & subtitle size floors (`XAG 101`)

| Platform class | Minimum default text / subtitle floor | Notes |
|---|---|---|
| **Console (10-foot TV)** | **`>= 26px @ 1080p`** / **`>= 52px @ 4K`** | Scale linearly across output resolution without clipping or overlapping safe areas |
| **PC / VR (monitor & headset)** | **`>= 18px @ 1080p`** / **`>= 36px @ 4K`** | Keep diegetic and tooltip labels at or above floor when HUD scale is at `100%` |
| **Mobile / Cloud Streaming** | **`18px @ 100 DPI`** / **`36px @ 200 DPI`** / **`72px @ 400 DPI`** | Verify over compressed 720p/1080p streaming bitrates and touch-overlay zones |
| **Steam Deck Handheld** | **`>= 12px` recommended (`9px` Valve floor) @ `1280×800`** | Pair with independent HUD / Menu Text Scale (`80%–150%+`) |

### Subtitles & captions specification (`XAG 104`)

- **Scale & line layout**: scalable up to **`200%` (`46px @ 1080p`)**, hard wrap at **max `40 chars/line`** and **max `2` lines** on screen at once; use **mixed case** (never ALL CAPS) with an explicit **sans-serif typeface option**.
- **Contrast & live preview**: provide a configurable **solid background box** with **`0–100%` opacity** reaching **`>= 7:1` text-to-box contrast**, backed by an interactive **live preview** right inside Settings (never force players back into a cutscene to test readability).
- **Attribution & spatial cues**: prefix **speaker name** + **medium tag** (e.g., `Kira (on radio):`) and render **directional arrows (`<` / `>`)** for off-screen speakers and critical audio cues (`< [Alarm]`).
- **Independent channel toggles**: expose separate on/off toggles for **Conversation**, **Bark** (ambient/combat callouts), and **Cinematic** subtitles.
- **System & capture continuity**: **persist subtitles inside UGC captures** (screenshots, built-in clips, and console share streams) and **honor OS accessibility defaults** (auto-enabling captions/high-contrast/TTS on first boot when the platform OS has them enabled).

## Audio, Narration & Difficulty Craft

- **Mandatory in-game Mono Audio toggle**: expose an explicit **Mono Audio** toggle inside game Audio Settings that sums stereo/spatial channels cleanly without phase cancellation—**relying on the OS mono setting alone does not qualify** for accessibility or AGI compliance.
- **8 Granular Volume Sliders**: split audio mixing into **8 independent volume sliders** (`0–100%` with mute & live audio preview):
  1. **Master**
  2. **Gameplay SFX**
  3. **Speech** (dialogue/barks)
  4. **Ambient** (world beds/weather)
  5. **Music**
  6. **Voice Chat** (party/proximity comms)
  7. **Menu Narration TTS** (screen/menu reader volume)
  8. **Accessible Audio Cues** (navigation pings, target lock, interact beacons, UI ticks)
- **Direct single-action menu focus + interrupting narration**: every menu control must be reachable by direct single-action focus navigation (D-pad/stick/arrow/tab, no virtual mouse cursor required), and **Menu Narration TTS must immediately interrupt the prior utterance** on focus change so rapid list scrolling never queues stale announcements.
- **Transparent difficulty presets**: every difficulty preset must **explicitly describe what gameplay parameters change** (e.g., *"Story: enemy damage 50%, parry window +120 ms, aim assist High, puzzle hints On"*—never opaque flavor labels like *"Normal / Hardcore"* with hidden mechanics) and allow granular assist overrides where feasible.

## Colorblind Craft (`XAG 103` & AGI Color Alternatives)

| Do | Don't |
|---|---|
| Ship independent **`Protan` / `Deutan` / `Tritan`** presets + an **intensity slider (`0–100%`)** + an in-menu **live preview** (showing HUD bars, enemy outlines, minimap, and loot icons) | Rely on a single binary "Colorblind Mode" toggle or a destructive full-screen shader that muddies contrast across menus |
| Encode minimap actors, teammates, objectives, and pings with **distinct geometric shapes/silhouettes** (circle, triangle, diamond, square, chevron) in addition to customizable palette colors | Use red vs green identical dots on minimaps or radar pings |
| Differentiate item/gear rarity tiers with **distinct border patterns, corner notches, and tier icons/roman numerals** alongside color | Rely on purple/blue/green glow color alone to distinguish Epic, Rare, and Uncommon loot |

## Console Lotcheck / TRC / XR Compliance & Game-Feel Polish

Design these certification and feel mechanics into core UI systems from day one (still label formal console submission `not-checked` unless verified against the NDA checklist):

- **Active controller disconnect auto-pause**: subscribe to hardware device-loss events (`InputSystem.onDeviceChange`, `Input.joy_connection_changed`, `PlatformUser` pairing); immediately **pause gameplay simulation and present a controller-reconnect modal** specifying which player slot disconnected.
- **Persistent active profile / gamertag**: display the signed-in player's gamertag/avatar on title, main menu, and profile-switching surfaces so save-data ownership is unambiguous.
- **Explicit autosave notice**: display a non-blocking **"Saving — do not turn off your system…"** indicator + animated icon **before and during** non-volatile storage writes, performing serialization asynchronously off the UI/render thread.
- **Menu input buffering (`100–150 ms`)**: queue `Confirm` / `Cancel` / `Tab` presses arriving during the final `100–150 ms` of a screen/tab transition instead of dropping player inputs during brief animations.
- **UI SFX `±3%` pitch modulation**: randomize hover/tick/inventory SFX pitch by **`±3%` (`0.97–1.03`)** (with `>= 30–40 ms` retrigger cooldown) on its decoupled audio bus so rapid list scrolling never sounds robotic.
- **`0 B/frame` steady-state UI GC allocation**: preallocate text buffers (`TMP_Text.SetText`, reusable `StringBuilder`, pooled combat floaters, cached delegates) so active gameplay HUD updates allocate **`0 bytes/frame`** on the managed heap and never trigger GC frame spikes.

## HDR UI paper-white calibration

- Separate UI luminance from scene HDR specular peaks (`1,000–4,000 nits`). Render the UI layer at a calibrated **SDR paper-white target (`150–250 nits` default)** with a user-adjustable **HDR UI Brightness / Paper-White slider**, composited **after** scene tone-mapping, bloom, and chromatic aberration.

## Motor, photosensitivity & localization floor (`XAG 107 / 108 / 115`)

| Area | Concrete testable pattern |
|---|---|
| **Full input remapping & motor assists (`XAG 107/108`)** | Remap every gameplay/UI action across gamepad & KBM with conflict resolution, one-button **Reset to Default**, **hold-to-toggle** (`Aim`, `Sprint`, `Crouch`, `Radial Wheel`), and **hold-instead-of-mash (`tap-assist`)** QTE bypass |
| **Photosensitivity & motion (`XAG 115`)** | Hard cap luminance/red transitions at **`<= 3 Hz`** across HUD alerts, hit-flashes, and menus; independent **Camera Shake (`0–100%`)**, **FOV**, **Motion Blur**, **Vignette**, and **Reduced UI Motion** toggles |
| **Localization** | Pseudo-localize early (`+35–40%` expansion for German/Finnish), bundle dynamic CJK/Arabic/RTL/Vietnamese/Cyrillic fallback font atlases, and pull live remapped glyphs into localized templates |

## State hierarchy

Separate persistent HUD state, transient non-blocking pickups (mirrored permanently in the inventory/log), modal controller-disconnect/pause interruptions, subtitles, autosave indicators, and OS overlays with an explicit z-order and input-capture stack.

## Verification matrix

Record engine/version/target hardware, resolution matrix (`1280×800` Steam Deck, `1920×1080` TV, `3840×2160` `4K`, `3440×1440` `21:9`), `XAG 101/104` text/subtitle floors & `200%` scale + UGC capture persistence + OS default inheritance, in-game Mono Audio + 8 volume sliders + interrupting TTS, explicit difficulty parameter copy, `SteamInput` glyphs (zero KB/M leaks) + Suspend/Resume + `30/40/45/60 fps` TDP modes, `Protan/Deutan/Tritan` presets + intensity slider + live preview + shape/border rarity cues, `<= 1 frame` glyph hot-swap, controller-disconnect auto-pause, `0 B/frame` profiler trace, `<= 3 Hz` flash check, and localization passes (`rendered`; mark uninspected console NDA checklists `not-checked`).
