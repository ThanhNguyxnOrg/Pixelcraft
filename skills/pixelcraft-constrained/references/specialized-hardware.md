# E-ink, POS, industrial HMI, kiosks, embedded MCUs, and automotive surfaces

## E-ink / electronic paper & EPDC physics

E-ink is a stateful, reflective, bistable display (~**`15:1` reflective contrast**, never backlit OLED black)—never treat it as a slow LCD:

- **Refresh & waveform discipline**: full refreshes invert/flash to clear ghosting; fast partial modes (`Speed` / `A2` / `X`) degrade contrast and accumulate ghosting. **Zero `A2` dither for reading**, **zero animations**, **zero shimmers**, **zero soft shadows**, and **zero gradients**—render reading and static UI in crisp `GC16` / `Regal` waveforms, reserving fast modes strictly for brief stylus stroke/panning followed by a clean refresh + manual full-refresh control.
- **High-contrast stroke, focus & state encoding**:
  - **`3px` solid focus outline**: unmistakable sharp focus ring (no translucent/glow rings).
  - **Full press/select inversion**: invert black <-> white across the entire button/row surface on press or active selection (no subtle opacity hover states).
  - **1-bit diagonal hatch fills**: encode disabled, unavailable, or error regions with crisp **1-bit diagonal hatch patterns** rather than murky mid-grays that vanish at `~15:1` contrast.
  - **`>= 2px` borders & `2px` square-cap miter-join icons**: eliminate `1px` hairlines and soft rounded anti-aliased strokes that drop pixels on monochrome/CFA EPDCs.
- **Dirty-rectangle patching, zero tick timers & `:not(:defined)` flash guard**:
  - Patch only changed bounding boxes (**dirty-rectangle surgical DOM/framebuffer updates**) so unrelated regions never trigger full-screen flashes or bleed ghosting.
  - **Zero autonomous tick timers**: forbid 1-second clocks, pulsing dots, and background polling repaints; display honest static timestamps (`Updated 14:20`, never `Live`) because the last rendered frame persists when asleep.
  - **`:not(:defined)` pre-upgrade flash guard** (Web/WebView E-Ink UIs): reserve exact box geometry and hide un-upgraded custom elements (`custom-el:not(:defined) { visibility: hidden; }`) so Web Component hydration never fires a second full-page repaint/ghosting flash.
- **Color EPD & Bayer-8 dithering**:
  - **Kaleido 3 / Spectra**: passive CFA yields ~150 PPI muted color and darker white point; keep small body text pure crisp black-on-white and run a **Bayer-8 ordered dither check** on imagery/charts to prevent muddy color banding or shimmering error-diffusion artifacts across partial refreshes.
  - **Gallery 3**: multi-pigment capsules deliver richer color but slower multi-stage flashes—batch updates tightly and avoid continuous hover/scroll repaints.

## POS, industrial HMI (`ISA-101` + `ISA-18.2` + `Endsley SA`), & kiosk lockdown

### Point-of-Sale (POS)
- **Dual cashier + customer displays**: show itemized totals, discounts, tax, and clear tap/insert prompts on the customer-facing display while keeping staff-only overrides, PIN fields, and back-office actions strictly on the cashier screen.
- **EMV / NFC tap idempotency**: attach an idempotency key to every card-present authorization and lock the payment state machine while awaiting terminal response so a network timeout or double-tap **never** double-charges a customer.
- **Fixed muscle-memory grids**: keep high-frequency item/tender buttons in deterministic, fixed screen positions—never dynamically reorder cashier grids by "trending" or recent popularity.
- **Offline store-and-forward**: visibly badge queued offline orders (`Offline queue: 3 pending`), enforce configured offline floor limits, and reconcile cleanly upon reconnect.

### Industrial HMI (`ISA-101` + `ISA-18.2` + `Endsley SA`)
- **Muted normal state (`ISA-101`)**: render normal operating equipment, pipes, and backgrounds in low-saturation neutral grays—**never** bright animated 3D gradients or saturated green pumps everywhere (which obscure real faults).
- **Endsley Situational Awareness (Perception -> Comprehension -> Projection)**: replace bare numeric tables with inline **sparklines** (recent trend), **safe-range shading** (analog moving-pointer bands showing normal envelope vs high/low limits), and **time-to-limit projections** (ETA to alarm trip threshold so operators intervene *before* upset).
- **`ISA-18.2` Alarm Management KPIs**:
  - Target **`<= 6` alarms/hr average** per operator (**`<= 12` alarms/hr max** manageable rate);
  - Enforce **zero Standing Alarms** (eliminate stale, chattering, or permanently active nuisance alarms; route out-of-service points to explicit shelved/suppressed lists);
  - Cap alarm floods strictly **`< 10` alarms per `10 min`** via state-based suppression and first-out root-cause grouping;
  - Reserve high-chroma red, amber/yellow, and cyan strictly for active abnormal/alarm priorities, always paired with a unique geometric shape, priority number (`P1`/`P2`), and concise text.
- **Glove-friendly control & interlock safety**: size operator touch targets **`15–20 mm`** physical width/height for heavy-glove accuracy, require **two-step interlock confirmation** (`Select / Arm -> Confirm Execute` displaying active interlock permissives) for hazardous or state-changing writes, and **never** use a touchscreen button as a safety-rated physical E-stop (physical E-stop always supersedes software).
- **Stale / bad-quality telemetry**: when a PLC/OPC-UA/Modbus tag loses communication or exceeds freshness TTL, immediately replace normal numeric values with a distinct bad-quality state (dashed frame, `?` / `STALE`, last-good timestamp)—never leave frozen stale readings styled as live normal state.

### Public kiosks (`ADA §308 / §707` & `EN 301 549`) & terminal reliability
- **Wheelchair reach (`38–122 cm` / `15–48"`) & Reachability Mode**: place all interactive controls within **`38–122 cm` (`15–48"`)** above the finished floor, **OR** render a persistent, high-contrast **"Lower Screen / Reachability Mode"** button anchored inside the bottom reach zone that shifts upper interactive controls down into reach.
- **Touch target floor & tactile audio-jack navigation**: size touch buttons **`>= 60×60 px` (`12–15 mm` physical)** with generous spacing against Parallax/gloved taps; support **tactile keypad / `3.5 mm` audio-jack spoken navigation** (`ADA §707` / `EN 301 549`) and **automatically reset audio volume, speech rate, and UI language to default** at the end of every customer session.
- **Idle timeout (`30–60 s`) + `"Still there?"` countdown (`WCAG 2.2.1`) & PII wipe**: after `30–60 s` of inactivity, display an accessible **`"Still there?"` countdown modal** (`>= 20 s` to extend session); if unanswered or when a user taps `Finish`/`Cancel`, **atomically purge all PII, auth tokens, form inputs, cached receipts, and cart state** before returning to the non-audio-dependent attract loop.
- **Hardware telemetry & `72 h+` soak gate**: monitor receipt-printer **paper-low / cover-open / cutter-jam** states (degrading gracefully to SMS/QR digital receipt or queued offline print rather than freezing checkout), lock OS chrome (`LockTask` / `Single App Mode` / `Assigned Access`), and pass a **`72 h+` continuous automated session-loop soak test** with zero heap/DOM/WebGL memory leaks.

## Embedded MCUs: LVGL v9, Slint MCU, `embedded-graphics`, TouchGFX, & Qt for MCUs

Measure real framebuffer bytes, **compile-time static `Flash` / `SRAM` budgets**, DMA2D/GPU acceleration, worst-case input latency, and thermal limits before selecting a toolkit:

| Framework | Language | Rendering & footprint | Best fit |
|---|---|---|---|
| **LVGL v9** | C (C++/Rust/MicroPython bindings) | Retained `lv_obj_t` tree, partial draw buffers (`1/10` screen RAM), ~32–64 KB RAM floor | Broadest MCU/RTOS ecosystem (ESP32, STM32, Zephyr, NuttX) |
| **Slint MCU** | Rust (`#![no_std]`) / C++ + `.slint` DSL | Static-allocation declarative UI compiled ahead-of-time, line-by-line renderer | Safety/Rust teams sharing clean declarative UI across desktop + MCU |
| **`embedded-graphics`** | Rust (`#![no_std]`) | Zero-allocation immediate draw primitives (`DrawTarget`, bitmaps, mono fonts) | Ultra-tiny monochrome OLEDs, e-paper tags, bare-metal sensors (<16 KB RAM) |
| **TouchGFX** | C++ (STM32) | Hardware-accelerated STM32 Chrom-ART (DMA2D) / NeoChrom GPU | High-FPS 60fps appliance/medical displays on STM32 MCUs |
| **Qt for MCUs** | QML subset → C++ (`Qt Quick Ultralite`) | Static compiled QML engine with hardware acceleration | Teams standardizing on Qt/QML across Linux MPU and RTOS MCU product lines |

**LVGL v9 concrete idiom** (double-buffered DMA, reusable static `lv_style_t`, and `lv_group_t` for rotary encoder / physical keypad navigation):

```c
static lv_style_t style_focus;
lv_style_init(&style_focus);
lv_style_set_outline_width(&style_focus, 3);
lv_style_set_outline_color(&style_focus, lv_color_hex(0x0074CA));

lv_display_t *disp = lv_display_create(320, 240);
/* Synchronize double-buffered DMA flush to panel VSYNC / Tearing-Effect (TE) pin */
lv_display_set_buffers(disp, draw_buf1, draw_buf2, sizeof(draw_buf1), LV_DISPLAY_RENDER_MODE_PARTIAL);

lv_group_t *group = lv_group_create();
lv_obj_t *btn = lv_button_create(lv_screen_active());
lv_obj_add_style(btn, &style_focus, LV_STATE_FOCUSED);
lv_group_add_obj(group, btn); // binds rotary encoder / debounced physical keypad focus
```

MCU engineering gates:
- **`0` runtime heap fragmentation**: allocate widgets, glyph bitmaps, and framebuffers statically at boot/compile time (`LV_STDLIB_BUILTIN` fixed pool or `#![no_std]` static structs)—never `malloc`/`free` dynamically per frame.
- **Tear-free `VSYNC` / `TE` double-buffered DMA**: synchronize SPI/RGB/MIPI-DSI DMA buffer swaps to the panel's hardware **Tearing-Effect (`TE`)** or **`VSYNC`** interrupt so horizontal motion never shears diagonally.
- **Physical button & rotary debounce (`15–30 ms`)**: apply hardware RC or deterministic **`15–30 ms` software state-machine debounce** on tactile switches and quadrature encoders so contact bounce never double-submits confirmations.

## Automotive IVI & ADAS (`NHTSA` + `Euro NCAP 2026` + `UNECE R171` + `GB 15084-2024`)

Driver distraction and missed automated-driving handovers are physical safety hazards—enforce regulatory visual-manual and ADAS constraints strictly:

- **`Euro NCAP 2026` physical-controls floor & `2 s` / `12 s` glance penalties**: preserve dedicated physical stalks/buttons for primary safety functions (turn signals, hazard lights, wipers, horn, SOS eCall—do not bury them inside touchscreens), keep every driving-accessible screen task under **`< 2.0 s` per single glance** and **`< 12.0 s` cumulative glance time** (`NHTSA` / `ISO 15005` / `Euro NCAP 2026`), and size touch targets **`>= 15×15 mm`** with `>= 4.5:1`–`7:1` sunlight contrast.
- **`UNECE R171` escalating L2+ / L3 takeover cues**: automated-driving handovers (DCAS / hands-off L2+ / conditional L3) must show unambiguous control ownership (Driver vs System) and escalate deterministically across multi-modal stages (**visual cluster/HUD prompt -> auditory chime/voice -> haptic steering/seatbelt/brake pulse -> Minimum Risk Maneuver (MRM)**).
- **`GB 15084-2024` / `EC 2021/1958` speed-threshold lockouts**: enforce regional type-approval speed lockouts (`CarUxRestrictionsManager` / vehicle bus speed gate)—the instant vehicle speed exceeds the motion threshold (`> 0` / configured low-speed lockout), **lock complex QWERTY typing, video playback, web browsing, long-list scrolling, and setup flows**, handing off cleanly to **voice (`PTT`) and steering-wheel switches** without losing state.
- **`< 50 ms` ADAS emergency takeover & zero heavy blur shaders on 5–15 W IVI SoCs**: route safety-critical ADAS warnings (FCW / AEB / emergency takeover) through a deterministic **`< 50 ms` native/RTOS compositor path** isolated from heavy IVI webviews; **ban multi-pass Gaussian blur / glassmorphism shaders on 5–15 W automotive IVI SoCs** (use opaque or pre-baked tinted scrims so thermal/GPU headroom never drops cluster/HMI frames).
- **Instant zero-flash Day <-> Night tunnel switch**: pre-load both Day and Night token palettes in GPU/RAM so entering or exiting a dark highway tunnel switches themes in **`1` frame with zero white-screen flash** (never reload stylesheets or flash `#FFFFFF` into a night-adapted driver's eyes!).

### Apple CarPlay, Live Activities & CarPlay Ultra
- Build apps exclusively on Apple's category-entitled **CarPlay templates** (**`CPListTemplate`**, **`CPMapTemplate`**, **`CPTabBarTemplate`**, **`CPInformationTemplate`**, **`CPNowPlayingTemplate`**, **`CPGridTemplate`**) plus **CarPlay Live Activities** (glanceable live trip, EV charging, or delivery progress cards without forcing deep screen navigation).
- **CarPlay Ultra** (instrument cluster + center console): respect strict cluster glance budgets, instant Day/Night luminance parity, and OEM telltale priority.

### Android Auto & Android Automotive OS (AAOS)
- **Car App Library (`androidx.car.app`) 5-template task quota**: cap flows at **5 templates**, ending on a documented terminal template (`NavigationTemplate`, `PaneTemplate`, `MessageTemplate`, `MediaPlaybackTemplate`, `SignInTemplate`, `LongMessageTemplate`).
- **AAOS Distraction Optimization (`CarUxRestrictionsManager`)**: declare `<meta-data android:name="distractionOptimized" android:value="true" />` and obey `UX_RESTRICTIONS_NO_KEYBOARD`, `UX_RESTRICTIONS_LIMIT_STRING_LENGTH`, `UX_RESTRICTIONS_LIMIT_CONTENT`, and `UX_RESTRICTIONS_NO_SETUP` live; keep passenger-zone screens strictly isolated from the driver display.

## Shared hardware verification

Never certify hardware surfaces from desktop browser screenshots. Verify on target devices (`rendered`; label missing hardware or regulatory sign-off `not-checked`):
- **E-Ink / EPDC**: `~15:1` contrast, zero `A2` reading/animations/shimmers/soft shadows/gradients, `3px` solid focus, full press/select inversion, 1-bit diagonal hatch, `>= 2px` borders + `2px` square-cap miter-join icons, dirty-rect patching, zero tick timers, `:not(:defined)` pre-upgrade flash guard, Bayer-8 check (Kaleido/Spectra), and sleep-screen timestamp honesty;
- **Industrial HMI**: `ISA-101` muted gray normal state, **Endsley SA** sparklines + safe-range shading + time-to-limit projections, **`ISA-18.2`** KPIs (`<= 6` avg / `<= 12` max alarms/hr, zero Standing Alarms, `< 10` alarms/10m flood cap), glove-friendly `15–20 mm` targets + two-step interlock confirmation, and bad-quality telemetry states;
- **POS / Kiosk**: `38–122 cm` reachability mode, `>= 60×60 px` (`12–15 mm`) targets, audio-jack volume reset, `30–60 s` `"Still there?"` PII purge, printer paper-low/offline queue, and `72 h+` soak memory stability;
- **MCU**: static `Flash`/`SRAM` map (`0` runtime heap churn), `VSYNC`/`TE` DMA tear check, and `15–30 ms` button debounce;
- **Automotive**: `Euro NCAP 2026` physical controls + `< 2.0 s` / `< 12.0 s` glance timing, `UNECE R171` escalating takeover cues, `GB 15084-2024` / `EC 2021/1958` speed lockouts, **`< 50 ms` ADAS takeover latency**, zero heavy blur shaders on 5–15 W SoCs, zero-flash tunnel Day <-> Night switch, and CarPlay Live Activities / AAOS `CarUxRestrictions`.
