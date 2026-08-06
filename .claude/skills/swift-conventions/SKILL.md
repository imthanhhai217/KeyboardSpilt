---
name: swift-conventions
description: Coding conventions for the iOS native bridge (ios/Runner/, macos/Runner/) in this Flutter project. Read before editing any .swift file.
---

# Swift — Coding Conventions

> **Scope:** iOS boilerplate only (`ios/Runner/`, `macos/Runner/`).
> The app's core logic is written in Dart/Flutter — Swift files are thin Flutter integration bridges.

## iOS / Flutter Integration

- `AppDelegate` must extend `FlutterAppDelegate` — do not add custom logic unless bridging a native plugin
- `SceneDelegate` is present for multi-scene support — keep it minimal
- If adding a platform channel (`FlutterMethodChannel`), register it in `AppDelegate.application(_:didFinishLaunchingWithOptions:)` only
- Use `FlutterViewController` as the root view controller — do not replace it with a custom UIViewController
- Never add CocoaPods dependencies to `Podfile` unless required for a native Flutter plugin

## Conventions

- Class names: PascalCase
- Functions and properties: camelCase
- Constants: `camelCase` (Swift convention) or `UPPER_SNAKE_CASE` for C-style constants
- Indentation: 4 spaces
- Prefer `let` over `var` wherever possible
- Use Swift optionals safely: `guard let` / `if let` — avoid force-unwrap (`!`) unless absolutely necessary

## Anti-patterns to avoid

- Do not add UIKit view controllers or SwiftUI views — Flutter manages all UI
- Do not add background tasks or push notification handling unless implementing a native plugin
- Do not import third-party Swift packages (SPM) — all dependencies are managed by Flutter/pub
