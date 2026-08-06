---
name: dart-conventions
description: Detailed Dart/Flutter coding conventions for the waterball project — real architecture, core library contents, and the (short) dependency list. Read this before writing or editing any .dart file, beyond the always-on rules in CLAUDE.md.
---

# Dart / Flutter — Coding Conventions

> Everything below was verified against the code on 2026-08-04. An earlier
> version of this file described a different project (Riverpod, `lib/state/`,
> notifications, timezone, in_app_review, path_provider) — none of that exists
> here. **If this file and the code ever disagree, the code wins; fix this file.**

## ⛔ HARD GATE — Verify Conventions (mandatory after every Dart edit)

After modifying **any** `.dart` file, you MUST run:

```bash
dart lib/tool/verify_convension.dart --all 2>&1 | tail -5
```

Note the `lib/` prefix and the spelling `convension` — that really is the path.

- ⛔ **Do NOT mark a task done** until this passes with no violations.
- If violations are found → fix them immediately, then re-run.
- This rule has **no exceptions**.

## Architecture

There is **no Riverpod, no DI container, and no `lib/state/` / `lib/models/` /
`lib/widgets/`**. The layout is flat:

```
lib/
  core/       extensions.dart, sizes.dart, theme.dart — shared only
  game/       everything else; one sub-folder per skin mode
              (ocean/ candy/ ice/ neon/ space/ alchemy/ classic/ powerup/ renderer/)
  l10n/       l10n.dart helper; .arb sources live in /l10n at the repo root
  tool/       verify_convension.dart
  main.dart
```

- **State:** `BlobEngine` (`game/physics_engine.dart`) is a `ChangeNotifier` and
  holds the game state. Widgets listen to it directly (`AnimatedBuilder`, or
  `CustomPainter(repaint: engine)`). Screen-local UI state is plain `setState`.
- **Persistence:** `SharedPreferences` is created once in `main()` and passed
  down through constructors — `BlobGamePage({required this.prefs})`. Do not add
  a provider layer for one feature.
- **Per-mode work goes behind an interface**, not a `switch`: `BlobSkinLayer`
  (visuals) and `BlobMechanicLayer` (mechanic overlays). `BlobPainter` is
  deliberately free of per-mode branches, so a new skin or mechanic is a new
  implementation of those interfaces.
- **Gameplay effects live as methods on `BlobEngine`**, called from `step()`
  (see `_resolveMerges`, `_resolvePredation`, `_resolvePowerOrbs`,
  `fireSafetyValve`). There is no separate effects file.
- **Navigation:** `Navigator.push` with `MaterialPageRoute` directly — no named
  routes.
- **File size:** split a screen widget past ~300 lines. `blob_game_page.dart`
  and `physics_engine.dart` are already far past that — pre-existing, so flag
  rather than refactor unprompted.

## Core Library (`lib/core/`) — check before writing anything

**Read `lib/core/` first**, and confirm a helper exists before relying on it.
`extensions.dart` is deliberately small — this is the whole of it:

| Extension / Constant | Location | Usage |
|---------------------|----------|-------|
| `.onTap(fn)` | `extensions.dart` | Wrap any tappable widget — fires haptics automatically |
| `.fontOutfit()` | `extensions.dart` | Outfit heading font |
| `.fontInter()` | `extensions.dart` | Inter body font |
| `context.theme` / `.colorScheme` | `extensions.dart` | Theme access |
| `context.primary` / `.onPrimary` / `.secondary` / `.surface` / `.onSurface` | `extensions.dart` | Shorthand colours |
| `Gap.xxs/xs/sm/md/lg/xl/xxl/xxxl/section` | `sizes.dart` | Spacing widgets |
| `Gap.bottomClearance` | `sizes.dart` | Bottom padding clearing the nav bar |
| `AppSizes.*` | `sizes.dart` | Sizes / padding, incl. `AppSizes.wb*` waterball-specific |
| `AppSizes.radius*` | `sizes.dart` | Border radii |
| `TextSizes.*` | `sizes.dart` | Font sizes |
| `ZenTheme.wb*` | `theme.dart` | Waterball palette (`wbCream`, `wbGold`, `wbCard`, per-mode accents…) |
`theme.dart` also defines `ZenTheme.difficultyColor()`, `.gameColors`, `.boardBg`
and `.boardCellBg`, but nothing outside `theme.dart` references any of them —
they are dead API carried over from the sibling project. Don't reach for them.

There is **no** `.beat()`, `.paddingAll()`, `.cornerRadius()`, and no
`context.isMobile/isTablet/isDesktop/isWide` — a stale comment in `sizes.dart`
still mentions the last group. Write what you need inline, or add it to
`extensions.dart` if it will be reused.

## Colors

- Prefer `context.colorScheme`, `context.primary`, `ZenTheme.*`
- **Never** hardcode a hex literal (`Color(0xFF...)`) outside `theme.dart` and
  the per-mode config files that legitimately define palettes
- `Colors.black` / `Colors.white` **with an alpha** are fine and widely used for
  scrims and overlays (~80 sites). Named hues like `Colors.red` are not — take
  those from the theme.

## Spacing & Sizing

- `Gap.*` for spacing; `AppSizes.*` for padding/size; `AppSizes.radius*` for radii
- Allowed raw pixel literals: `1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 52, 64, 72, 112, 180, 999`
- Any other pixel value requires `// ignore: custom_dimen`
- End every main scrollable view with `Gap.bottomClearance` (not `SizedBox(height: 112)`)

## Haptic Feedback

- **Every tap/click action** must trigger haptics
- Prefer the `.onTap(fn)` extension — the convention verifier rejects a bare
  `GestureDetector(onTap:)` and will fail the build
- Explicit calls where `.onTap` does not fit: `HapticFeedback.selectionClick()`,
  `.mediumImpact()`, `.heavyImpact()`, `.lightImpact()`
- Gameplay haptics are queued on the engine (`hapticEvents`) and drained once per
  frame, which is what makes them respect the Settings "Rung" toggle. `.onTap`
  does **not** check that toggle — worth knowing when adding a rapid-fire control.

## Typography

- `Outfit` → headings/labels via `.fontOutfit()`; `Inter` → body via `.fontInter()`
- Fonts are **bundled `.ttf` assets** under `assets/fonts/` (Outfit, Inter,
  PlusJakartaSans) and applied with `fontFamily:`. Never hardcode
  `fontFamily: 'Outfit'` at a call site — use the extensions.

## Logging

- Use `debugPrint()` — never `print()`

## Animations

- Always release `AnimationController` / `Ticker` in `dispose()`

## Randomness in gameplay code

Prefer deriving variation from a blob's `id` over `Random` when the result is
observable (spawn orientation, bob phase, tie-breaks). Tests assert on these and
must stay reproducible.

---

## Dependencies

The entire runtime dependency list is:

| Package | Notes |
|---|---|
| `shared_preferences` ^2.3.2 | See below |
| `intl` | Used by generated localisations |
| `cupertino_icons` ^1.0.8 | |
| `google_fonts` ^6.2.1 | **Declared but imported nowhere.** Fonts are bundled assets instead; treat this as a leftover, not a tool to reach for. |

Dev: `flutter_test`, `flutter_lints` ^6.0.0.

Adding a package is a decision to raise with the user, never a silent step
inside another task.

### shared_preferences

- Obtained once in `main()` and passed through constructors — there is no
  provider to inject it into
- Check `containsKey(key)` before reading whenever "unset" must be told apart
  from `0` / `false` / `""`
- Typed accessors only: `getInt`, `getString`, `getBool` — not `get()`
- On first launch **do not seed fake defaults**; counters start at zero. If a
  feature needs starting resources, grant them through a visible reward event
  the player can see (see `PowerUpInventory.claimStarterGift`), not a silent
  write.

## Localisation

`.arb` sources live in `/l10n/app_vi.arb` and `/l10n/app_en.arb` (repo root, not
`lib/`). `app_en.arb` is the template and carries the `@key` metadata for
placeholders. After editing either file run `flutter gen-l10n`, which regenerates
the checked-in `lib/app_localizations*.dart`. Access strings with `context.l10n`.
