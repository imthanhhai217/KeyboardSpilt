---
name: kotlin-conventions
description: Coding conventions for the Android native bridge (android/app/src/main/kotlin/) in this Flutter project. Read before editing any .kt file.
---

# Kotlin — Coding Conventions

> **Scope:** Android boilerplate only (`android/app/src/main/kotlin/`).
> The app's core logic is written in Dart/Flutter — Kotlin files are thin Flutter integration bridges.

## Android / Flutter Integration

- `MainActivity` must extend `FlutterActivity` — do not add custom logic here
- Keep `MainActivity` minimal: no business logic, no state, no coroutines
- If adding a platform channel (`MethodChannel`), define it in `MainActivity.configureFlutterEngine()` only
- Use `@UiThread` annotations when calling back into Flutter from a background thread
- Never add direct dependencies to `build.gradle.kts` unless required for a native plugin

## Conventions

- Class names: PascalCase
- Functions and properties: camelCase
- Constants: `UPPER_SNAKE_CASE` or `val CONSTANT_NAME`
- Indentation: 4 spaces (Kotlin default)
- Use `val` over `var` wherever possible
- Prefer Kotlin null-safety operators (`?.`, `?:`, `!!` only as last resort)

## Anti-patterns to avoid

- Do not add coroutines or async logic — Flutter handles all async on the Dart side
- Do not import Android Jetpack / Room / Hilt — this project does not use them
- Do not override Flutter lifecycle methods (`onResume`, `onPause`) without a clear native plugin reason
