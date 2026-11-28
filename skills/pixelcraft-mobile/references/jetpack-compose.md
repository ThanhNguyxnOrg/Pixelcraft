# Jetpack Compose

## Token mapping & Material 3 Expressive

Map DTCG semantic tokens into `ColorScheme`, `Typography`, `Shapes`, `MotionScheme`, and a typed spacing `CompositionLocal` only when Material theme slots cannot express the role. On Material 3 Expressive (`material3` 1.4+), use **`MaterialExpressiveTheme`** and **`MotionScheme.expressive()`** rather than scattering raw `Color(0xff…)` or ad-hoc spring specs:

```kotlin
@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun PixelcraftTheme(
  darkTheme: Boolean = isSystemInDarkTheme(),
  content: @Composable () -> Unit,
) {
  val colors = if (darkTheme) DarkSemanticColors else LightSemanticColors
  MaterialExpressiveTheme(
    colorScheme = colors,
    motionScheme = MotionScheme.expressive(),
    typography = SemanticTypography,
    content = content,
  )
}
```

Adopt Material 3 Expressive components where they clarify action hierarchy: **`FloatingToolbar`** (horizontal/vertical contextual toolbars), **`SplitButtonLayout`** (primary action + attached menu), **`ButtonGroup`** (connected option clusters), and **`LoadingIndicator` / `ContainedLoadingIndicator`** (shape-morphing indeterminate progress).

## Edge-to-Edge (Android 16 breaking gates) & responsive `WindowSizeClass` layouts

Android 15 (API 35) enforces edge-to-edge by default and **Android 16 (API 36) removes `windowOptOutEdgeToEdgeEnforcement`** completely—apps can no longer opt out via XML theme attributes. Call **`enableEdgeToEdge()`** before `setContent` in `ComponentActivity`, and consume `WindowInsets` deliberately so content never hides behind status bars, display cutouts, gesture navigation bars, or the soft keyboard:

```kotlin
enableEdgeToEdge()
setContent {
  PixelcraftTheme {
    Scaffold(
      contentWindowInsets = WindowInsets.safeDrawing,
      bottomBar = { ActionBar(Modifier.imePadding()) },
    ) { innerPadding ->
      ContentList(Modifier.padding(innerPadding).consumeWindowInsets(innerPadding))
    }
  }
}
```

For tablets, foldables, and ChromeOS/desktop windows (`sw >= 600dp`), Android 16 (`targetSdk 36`) **ignores fixed `screenOrientation="portrait"` and non-resizable manifest locks**:

- Declare **`android:resizeableActivity="true"`** in `AndroidManifest.xml` and branch layouts on **`WindowSizeClass`** (**`Compact`**, **`Medium`**, **`Expanded`** via `currentWindowAdaptiveInfo().windowSizeClass`) paired with **`material3-adaptive`** (`ListDetailPaneScaffold`, `SupportingPaneScaffold`, `NavigationSuiteScaffold`).
- Survive live fold/unfold posture transitions (`FoldingFeature.State.HALF_OPENED` / `FLAT`) without losing form input, scroll offset, or media playback.
- Publish at least **3 foldable / large-screen screenshots** in the Google Play Store listing—Play uses large-screen visual readiness and resizability as an active **Play Store ranking and quality signal** on tablets and foldables.

## Navigation 3 & Predictive Back

- **Replace deprecated `onBackPressed()` with Predictive Back**: remove all `Activity.onBackPressed()` overrides in favor of **`OnBackInvokedCallback`** (Views/Activity) and **`PredictiveBackHandler`** (Compose), declare `android:enableOnBackInvokedCallback="true"` in `AndroidManifest.xml`, and consume `progress: Flow<BackEventCompat>`—cleaning up on `CancellationException` when the user aborts the swipe and committing only on completion:

```kotlin
PredictiveBackHandler(enabled = hasUnsavedDraft) { progress: Flow<BackEventCompat> ->
  try {
    progress.collect { backEvent -> previewDismissProgress = backEvent.progress }
    discardOrPromptDraft()
  } catch (_: CancellationException) {
    previewDismissProgress = 0f
  }
}
```

- **Navigation 3 (`androidx.navigation3`)**: for new Compose-first architectures, prefer Navigation 3's user-owned back stack (`rememberNavBackStack` / `SnapshotStateList`), `NavDisplay`, `entryProvider`, and multi-pane `SceneStrategy` (retaining Navigation 2 where an existing codebase already standardizes on it).

## Typography & custom fonts

Use Material typography roles and `sp` scaling. Declare bundled or downloadable font weights and fallbacks explicitly. Test at `200%` font scale and large display size; switch horizontal rows to vertical stacks instead of single-line clipping essential values.

## Motion, `Choreographer` frame pacing, & reduced motion

`MotionScheme` separates **spatial springs** (`defaultSpatialSpec` / `fastSpatialSpec` — position, size, bounds, allowed subtle overshoot) from **effects springs** (`defaultEffectsSpec` — color, alpha, elevation, critically damped with zero overshoot). Seed gesture-driven `Animatable.animateTo(..., initialVelocity = velocity)` with finger release velocity, pace custom physics/canvas loops with **`Choreographer`** (`Choreographer.getInstance().postFrameCallback`) or Compose `withFrameNanos` (never drifting `Handler.postDelayed` or `Timer` ticks), and use **`SharedTransitionLayout`** (`Modifier.sharedElement` / `Modifier.sharedBounds`) for continuity between list and detail views.

Check `Settings.Global.ANIMATOR_DURATION_SCALE` (`0f` = Remove animations enabled): turn **parallax, shared-element zooms, and auto-playing transitions OFF** (instant or brief opacity cross-fade)—**merely slowing them down fails**.

## Accessibility specifics

Use `Modifier.semantics` (`contentDescription`, `stateDescription`, `role`, `heading()`, `liveRegion`, `customActions`, `isTraversalGroup`, `traversalIndex`). Pass `contentDescription = null` for purely decorative vectors. Keep touch targets ≥ `48×48 dp` (`minimumInteractiveComponentSize()`). Verify TalkBack focus order on a real device/emulator.

## States, process-death restoration, & Forms (`TextFieldState`)

Hoist explicit sealed UI state (`Loading`, `Content`, `Empty`, `Error`, `Offline`) from `ViewModel` via `collectAsStateWithLifecycle()`. Provide stable keys in `LazyColumn`/`LazyRow` (`items(rows, key = { it.id })`) and attach **`Modifier.imeNestedScroll()`** (`WindowInsetsAnimationCompat`) so scrolling interactively drags the soft keyboard open/closed at display refresh rate.

**Strong Skipping Mode** is enabled by default in Kotlin 2.0.20+ Compose compilers, yet stable immutable models, explicit lazy item keys, and **OS process-death restoration** (`rememberSaveable` for UI state + `SavedStateHandle` in `ViewModel` for route IDs/filters/drafts, verified via `adb shell am kill <package>` while backgrounded) remain mandatory.

For text input, prefer **`TextFieldState` + `BasicTextField` v2** (and Material `TextField(state = ...)` overloads) over legacy `value`/`onValueChange` to eliminate async IME/cursor race conditions:

```kotlin
val emailState = rememberTextFieldState()
OutlinedTextField(
  state = emailState,
  label = { Text("Work email") },
  lineLimits = TextFieldLineLimits.SingleLine,
  keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
  inputTransformation = InputTransformation.maxLength(120),
)
```

## 2026 Google Play submission, privacy parity, 16 KB page alignment & Baseline Profiles

- **`targetSdk 36`, signed `.aab` & 12-tester / 14-day closed testing**: compile and target **API 36 (Android 16)**, ship signed Android App Bundles (`.aab`) with Play App Signing, and upload R8/ProGuard mapping files + native debug symbols on every release to hold **`>= 99.5%` crash-free sessions** and **`0` ANRs**. For **new personal developer accounts**, budget Google Play's mandatory **12 opted-in testers / 14 continuous days closed testing** gate into the release calendar before production access unlocks.
- **Single-source Privacy parity & `AccessibilityService` ban**: maintain one canonical data inventory so **`Privacy Policy == Google Play Data Safety`** (and **diff every Gradle/SDK upgrade** for new telemetry, advertising IDs, or permissions before submission). **Never misuse `AccessibilityService` (`BIND_ACCESSIBILITY_SERVICE`)** for non-accessibility automation, screen scraping, auto-clicking, or overlays—Google Play enforces immediate rejection/suspension.
- **Mandatory `16 KB` memory page size native `.so` alignment**: Google Play requires all apps with native code (`.so` from C/C++/Rust/JNI or third-party SDKs) targeting Android 15/16+ to support **16 KB ELF segment alignment**. Build with **NDK r28+** (default 16 KB alignment) + **AGP 8.5.1+** (uncompressed shared libs), or pass `-Wl,-z,max-page-size=16384` on NDK r27, and verify every bundled `.so` before upload (`zipalign -c -P 16 -v 4 app-release.apk`).
- **Baseline Profiles & `< 800 ms–1.2 s` cold start**: generate Macrobenchmark **Baseline Profiles** (`androidx.profileinstaller`) for startup and critical scroll/navigation journeys, and initialize non-essential SDKs asynchronously via `androidx.startup` / background dispatchers so cold TTID stays `< 1.2 s` (hard ceiling `< 2.0 s`) on mid-tier Android hardware.
- **Android Keystore encrypted storage & Photo Picker**: store tokens and secrets with **Jetpack Tink (`AndroidKeysetManager`)** + DataStore (or Keystore-backed `EncryptedSharedPreferences` where maintained)—**never** plaintext `SharedPreferences`. Use the system **Android Photo Picker** (`PickVisualMedia`) instead of requesting broad `READ_MEDIA_IMAGES` permissions, and provide in-app + web Account Deletion parity per Google Play Data Safety rules.

## Do/don't pairs

| Do | Don't |
|---|---|
| `enableEdgeToEdge()` + `WindowInsets.safeDrawing` + `Modifier.imePadding()` + `imeNestedScroll()` | Rely on removed `windowOptOutEdgeToEdgeEnforcement` or hard-code `24.dp` status-bar padding |
| Replace `onBackPressed()` with `OnBackInvokedCallback` / `PredictiveBackHandler` handling cancellation gracefully | Override deprecated `onBackPressed()` or break Android predictive back preview |
| Adapt to `WindowSizeClass` (`Compact`/`Medium`/`Expanded`), set `resizeableActivity="true"`, and ship 3 foldable Play screenshots | Hard-lock `android:screenOrientation="portrait"` or ship phone-only screenshots on large screens |
| Pace custom motion with `Choreographer` / `withFrameNanos` and turn parallax/auto-playing transitions **OFF** at `ANIMATOR_DURATION_SCALE == 0f` | Drive custom loops with `Handler.postDelayed` or merely slow parallax under Remove animations |
| Build native libs with NDK r28+ (`16 KB` ELF alignment), ship Baseline Profiles, diff SDK upgrades against Data Safety, and encrypt tokens via Keystore/Tink | Ship `4 KB`-aligned `.so` binaries, misuse `AccessibilityService` for non-a11y tasks, or store JWTs in plaintext `SharedPreferences` |
| Persist route/draft keys in `SavedStateHandle` + `rememberSaveable` and test `adb shell am kill` | Hold critical screen state only in `remember` or unpersisted `ViewModel` fields |
| `TextFieldState` + `rememberTextFieldState()`, `items(invoices, key = { it.id })`, and grouped Material list sections with hairline dividers | Legacy `StateFlow` `value`/`onValueChange` IME cursor loops, index-keyed lazy lists, or wrapping every row in floating rounded cards |

## Known traps

Relying on removed `windowOptOutEdgeToEdgeEnforcement` on API 36, double-applying `WindowInsets` padding, deprecated `onBackPressed()` breaking Predictive Back, uncancelled `PredictiveBackHandler` leaving partial swipe offsets stuck, missing `resizeableActivity="true"` or 3 foldable Play screenshots hurting large-screen Play ranking, non-a11y `AccessibilityService` suspension, Data Safety drift after SDK upgrades, third-party AARs bundling unaligned `4 KB` `.so` files, state loss on foldable posture change or `adb shell am kill`, plaintext `SharedPreferences` token leaks, custom animations ignoring `ANIMATOR_DURATION_SCALE == 0f` (or slowing instead of turning OFF), skipping TalkBack verification on OEM skins.

## Verification commands

```sh
./gradlew assembleRelease
./gradlew testDebugUnitTest
./gradlew connectedDebugAndroidTest
./gradlew lint
# Verify 16 KB ELF page alignment on release APK extracted from bundle:
zipalign -c -P 16 -v 4 app/build/outputs/apk/release/app-release.apk
```

Build/unit tests and `zipalign -c -P 16` provide `static` evidence. Capture real-device/emulator runs (`>= 3` Android devices across Pixel + Samsung One UI / Xiaomi / OPPO OEM skins plus foldable `Compact`/`Medium`/`Expanded` postures) with TalkBack, `200%` font scale, Dark Mode, `adb shell am kill` background restoration, Android 16 edge-to-edge + predictive back, and Remove animations (parallax/auto-play OFF) enabled for `rendered` evidence; label untested hardware `not-checked`.
