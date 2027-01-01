# Icon Theme Switcher

Icon Theme Switcher sets the VS Code file icon theme when VS Code starts and whenever you change the color theme or the extension's settings. Dark high contrast uses your dark icons. Light high contrast uses your light icons.

## Installation

Install from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=azizuysal.icon-theme-switcher):

```sh
code --install-extension azizuysal.icon-theme-switcher
```

Or install manually from a `.vsix`:

1. Download the `.vsix` from [GitHub Releases](https://github.com/azizuysal/icon-theme-switcher/releases/latest) or build it locally.
2. Open **Extensions** in VS Code, choose **Install from VSIX...** from the menu, and select the file.
3. Install **Catppuccin Icons for VSCode** for the defaults, or configure the IDs of two installed file icon themes.

## Settings

| Setting                            | Default                | Description               |
| ---------------------------------- | ---------------------- | ------------------------- |
| `iconThemeSwitcher.lightIconTheme` | `catppuccin-latte`     | Icon theme for light mode |
| `iconThemeSwitcher.darkIconTheme`  | `catppuccin-macchiato` | Icon theme for dark mode  |

The extension updates `workbench.iconTheme` in your user settings when the configured theme is installed, ignores blank or `null` values, and leaves workspace-level overrides intact. To follow your system appearance, enable `window.autoDetectColorScheme` in VS Code.

## Build locally

Use Node.js 24 and run these commands in the project directory.

```sh
npm ci
npm test
npm run package
```
