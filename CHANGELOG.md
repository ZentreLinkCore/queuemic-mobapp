# Changelog

All notable changes to the QueueMic mobile app will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-10-11

### Added
- Native Picture-in-Picture (PiP) and background audio playback for room hosts.
- Automatic app version checking against backend with in-app update prompt (`VersionUpdateModal`).
- HTTP 426 (Upgrade Required) enforcement handling for outdated clients.
- Bluetooth disconnect auto-pause and background playback synchronization.
- Android foreground service permissions and custom native PiP bridge module.
- Host and guest screen resume resync.

### Changed
- Android `versionCode` bumped to `2` and iOS `buildNumber` set to `2`.
- Pinned native Android NDK version to `28.0.12674087` via config plugin.
