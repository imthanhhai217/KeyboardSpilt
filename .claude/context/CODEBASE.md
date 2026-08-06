# Codebase Context
_generated: 2026-07-24_
_codegraph: enabled_

---

## TECH

- **Language:** Dart (primary Flutter app) · JavaScript (blob_drop_game + tooling) · Python (AI agent scripts) · Swift / Kotlin (iOS/Android runners)
- **Framework:** Flutter 3.x (Material 3) · Vanilla HTML5 Canvas (blob_drop_game)
- **Runtime:** Dart VM / AOT (mobile) · Browser JS (blob_drop_game — no bundler, single `<script>`)
- **Build:** Flutter CLI (`flutter build`, `flutter run`) — iOS via Xcode, Android via Gradle · blob_drop_game is standalone (open `index.html` directly)
- **Test:** `flutter_test` (widget test only) — run: `flutter test`
- **Package manager:** pub (`pubspec.yaml`)
- **Dart SDK:** `^3.11.4`

---

## ARCH

This repo contains **two distinct sub-projects** plus AI agent tooling:

### 1. Flutter App (`lib/`)
- **Pattern:** Feature module — self-contained `lib/game/` (no shared core library)
- **Source root:** `lib/`
- **Entry point:** `lib/main.dart` → `BlobDropApp` → `BlobGamePage`

| Folder / File | Role |
|--------|------|
| `lib/main.dart` | App entry: portrait lock, launches `BlobGamePage` |
| `lib/game/blob_config.dart` | Static config: design space, jar geometry, physics constants, per-level `BlobType` table |
| `lib/game/blob.dart` | `Blob` soft-body class (ring of particles in `Float32List`) |
| `lib/game/physics_engine.dart` | `BlobEngine` (ChangeNotifier): PBD solver, merges, danger, burst particles |
| `lib/game/blob_painter.dart` | `BlobPainter` CustomPainter + `GameLayout` (design→screen mapping) |
| `lib/game/blob_game_page.dart` | `BlobGamePage`: Ticker loop, gesture input, HUD, game-over overlay |
| `test/widget_test.dart` | Boot smoke test |

### 2. Blob Drop Game (`blob_drop_game/`)
- **Pattern:** Flat — single `game.js` + `index.html` + `style.css`
- **Description:** Suika/Watermelon Game clone with soft-body blob physics, reverse-engineered from a Godot project (`.tscn` scene files). Uses position-based dynamics (PBD) — a ring of particles with edge + area constraints — for "water balloon" deformation on impact.
- **Entry point:** `blob_drop_game/index.html`

| File | Role |
|------|------|
| `blob_drop_game/game.js` | All game logic: physics sim, rendering, game state, input (70 symbols) |
| `blob_drop_game/index.html` | HTML shell + game over overlay |
| `blob_drop_game/style.css` | Canvas layout styling |
| `blob_drop_game/assets/images/` | Concept art sprites (`.webp`) — background, glass jar, UI elements, mini-blob icons |
| `blob_drop_game/blob_assets/assets/scenes/` | Original Godot `.tscn` scene files (reference data for blob radii/colors) |

**Key constants:**
- `BLOB_TYPES` (levels 1–11): radius 32–122px, colors from Godot scenes
- `PARTICLE_COUNT = 16` — particles per blob ring
- `ITERATIONS = 3` — PBD solver passes (matches Godot `QWorldNode.iteration_count`)
- Score persistence: `localStorage.getItem/setItem('blobDropBest')`

### 3. AI Agent Tooling (`.claude/skills/`)
Python and JavaScript scripts invoked by Claude skills. Not part of the Flutter app.

| Folder | Scripts | Purpose |
|--------|---------|---------|
| `brand/scripts/` | `extract-colors.cjs`, `inject-brand-context.cjs`, `sync-brand-to-tokens.cjs`, `validate-asset.cjs` | Brand token extraction & sync |
| `design/scripts/cip/` | `core.py`, `generate.py`, `render-html.py`, `search.py` | CIP (concept image prompt) generation |
| `design/scripts/icon/` | `generate.py` | Icon generation |
| `design/scripts/logo/` | `core.py`, `generate.py`, `search.py` | Logo generation |
| `design-system/scripts/` | `generate-tokens.cjs`, `embed-tokens.cjs`, `validate-tokens.cjs`, `generate-slide.py`, `fetch-background.py`, `html-token-validator.py`, `slide_search_core.py` | Design token pipeline |
| `ui-styling/scripts/` | `shadcn_add.py`, `tailwind_config_gen.py` | Tailwind/shadcn config generation |
| `ui-ux-pro-max/scripts/` | `core.py`, `design_system.py`, `search.py` | UI/UX design research + system search |

---

## QUALITY

- **Naming:** Flutter: `PascalCase` classes · `camelCase` methods — default Flutter conventions apply
- **Error handling:** Flutter app: default (exceptions bubble); blob_drop_game: no error handling (game jam style)
- **Async:** Flutter: `async/await` (framework default); tooling scripts: `argparse` CLI, no async
- **Comment style:** blob_drop_game is well-commented (physics constants explained with Godot references); Flutter app has framework scaffold comments only
- **Test pattern:** Widget smoke test only (counter increment) — no tests for blob_drop_game

---

## CONCERNS

- **Blob Drop ported to Flutter** (`lib/game/`) — physics is a faithful pure-Dart port of `blob_drop_game/game.js`; the JS build remains as reference only
- **No engine unit tests** — `BlobEngine` physics is untested (only a boot smoke test exists)
- **blob_drop_game/ (web build) is now reference-only** — kept for asset extraction + physics comparison
- **Tooling scripts have no test coverage** for `design/`, `brand/`, `design-system/` Python scripts (only `ui-styling` and `brand` have test files)

---

## SYMBOLS

| Symbol | Kind | File | Notes |
|--------|------|------|-------|
| `MyApp` | class | `lib/main.dart` | Flutter root widget |
| `MyHomePage` | class | `lib/main.dart` | Counter scaffold page |
| `_MyHomePageState` | class | `lib/main.dart` | Counter state |
| `BLOB_TYPES` | constant | `blob_drop_game/game.js` | 11 blob level definitions (radius, color) |
| `makeBlob` | function | `blob_drop_game/game.js` | Creates a PBD soft-body blob |
| `resetGame` | function | `blob_drop_game/game.js` | Resets full game state |
| `scoreForMerge` | function | `blob_drop_game/game.js` | Score formula: `level*(level+1)` |
| `TailwindConfigGenerator` | class | `.claude/skills/ui-styling/scripts/tailwind_config_gen.py` | Tailwind config generator |
| `main` | function | `.claude/skills/*/scripts/*.py` | CLI entry points for all tooling scripts |

_Index: 53 files · 688 nodes · 1,382 edges (from codegraph status)_
