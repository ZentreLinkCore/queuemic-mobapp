# Changelog

All notable changes to the QueueMic mobile app will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-10-17

### Added
- Feature parity with web mobile view across navigation, layout, and room interaction (T00003).
- Dual-view switcher in `GuestRoomScreen` ("Video Stage" vs "Live Progress") mounting `GuestPlaybackBar` with zero video reloads.
- Real-time connection health banner (`ConnectionBanner`) for immediate offline/reconnecting feedback.
- Tap-to-copy 6-character room code with 2-second checkmark feedback and TV icon container badge in `HeaderBar`.
- Direct invite link generator and full URL encoding in `QRCodeModal` (`https://queuemic.com/join?code=...`).
- 8-color avatar picker palette chips in `CreateRoomScreen` and `JoinRoomScreen`.
- Room creation active hosted session collision pre-check banner with "Re-enter Active Room" and "End Room" options.
- Deep link and route parameter auto-fill for room code in `JoinRoomScreen`.
- Modernized `HomeScreen` with hero headline ("Sing Together. In Perfect Sync."), singer profile pill, paired neon action buttons, 3 party pillars, and 2nd fold feature highlights.
- Floating `Toast` notification and queued badge tracking in `SongSearchModal`.

### Changed
- Android `versionCode` bumped to `3` and iOS `buildNumber` set to `3`.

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
