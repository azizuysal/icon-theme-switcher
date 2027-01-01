# Changelog

## [Unreleased]

## [1.0.2]

### Fixed
- Only switch `workbench.iconTheme` when the configured icon theme is installed.
- Ignore empty or `null` icon theme settings.
- Respect workspace-level and folder-level `workbench.iconTheme` overrides instead of writing to global settings.
- Handle rejected `workbench.iconTheme` updates without unhandled promise rejections.

### Added
- Support Restricted Mode (untrusted workspaces).

## [1.0.1]

### Fixed
- Use dark file icons for high contrast themes.

## [1.0.0]

- Initial release.
