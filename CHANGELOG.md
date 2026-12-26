# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-16

### Added

- First version of the DATS 24 électricité integration: a dynamic price device (current and next all-in price in EUR/kWh) built from the Belgian day-ahead market (Energy-Charts) and the terms of the user's contract (margin, network costs, VAT).
- Scene trigger `price_level_changed`, scene actions `refresh_prices` and `find_cheapest_window`, dashboard widget `dynamic_price`.
- Manifest and documentation in English, French, German and Spanish; Belgium (`BE`) only, cloud transport.
- Cover image drawn for the integration.

### Changed

- Integration SDK checked: `@gladysassistant/integration-sdk` 0.16.1 is already the latest version.

### Removed

- The template's demo devices, weather provider, scene trigger, action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-dats-24-electricite/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-dats-24-electricite/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-dats-24-electricite/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-dats-24-electricite/releases/tag/v1.1.0
