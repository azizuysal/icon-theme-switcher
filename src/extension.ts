import * as vscode from "vscode";

export function activate(context: vscode.ExtensionContext) {
  // Switch on activation
  switchIconTheme();

  // Listen for color theme changes
  const disposable = vscode.window.onDidChangeActiveColorTheme((theme) => {
    switchIconTheme(theme.kind);
  });

  context.subscriptions.push(disposable);

  // Listen for configuration changes
  const configDisposable = vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration("iconThemeSwitcher")) {
      switchIconTheme();
    }
  });

  context.subscriptions.push(configDisposable);
}

function switchIconTheme(themeKind?: vscode.ColorThemeKind) {
  const kind = themeKind ?? vscode.window.activeColorTheme.kind;
  const config = vscode.workspace.getConfiguration("iconThemeSwitcher");
  const workbenchConfig = vscode.workspace.getConfiguration("workbench");

  const lightIconTheme = config.get<string>(
    "lightIconTheme",
    "catppuccin-latte"
  );
  const darkIconTheme = config.get<string>(
    "darkIconTheme",
    "catppuccin-macchiato"
  );

  const isDark =
    kind === vscode.ColorThemeKind.Dark ||
    kind === vscode.ColorThemeKind.HighContrast;
  const targetIconTheme = isDark ? darkIconTheme : lightIconTheme;

  const currentIconTheme = workbenchConfig.get<string>("iconTheme");

  if (currentIconTheme !== targetIconTheme) {
    workbenchConfig.update(
      "iconTheme",
      targetIconTheme,
      vscode.ConfigurationTarget.Global
    );
  }
}

export function deactivate() {}
