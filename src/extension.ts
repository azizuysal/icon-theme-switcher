import * as vscode from "vscode";

export function activate(context: vscode.ExtensionContext) {
  // Switch on activation
  void switchIconTheme();

  // Listen for color theme changes
  const disposable = vscode.window.onDidChangeActiveColorTheme((theme) => {
    void switchIconTheme(theme.kind);
  });

  context.subscriptions.push(disposable);

  // Listen for configuration changes
  const configDisposable = vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration("iconThemeSwitcher")) {
      void switchIconTheme();
    }
  });

  context.subscriptions.push(configDisposable);
}

function isIconThemeInstalled(themeId: string): boolean {
  return vscode.extensions.all.some((extension) => {
    const iconThemes: unknown = extension.packageJSON?.contributes?.iconThemes;
    return (
      Array.isArray(iconThemes) &&
      iconThemes.some(
        (theme: unknown) =>
          typeof theme === "object" &&
          theme !== null &&
          (theme as { id?: unknown }).id === themeId
      )
    );
  });
}

async function switchIconTheme(
  themeKind?: vscode.ColorThemeKind
): Promise<void> {
  const kind = themeKind ?? vscode.window.activeColorTheme.kind;
  const config = vscode.workspace.getConfiguration("iconThemeSwitcher");
  const workbenchConfig = vscode.workspace.getConfiguration("workbench");

  const lightIconTheme = config.get<string | null>(
    "lightIconTheme",
    "catppuccin-latte"
  );
  const darkIconTheme = config.get<string | null>(
    "darkIconTheme",
    "catppuccin-macchiato"
  );

  const isDark =
    kind === vscode.ColorThemeKind.Dark ||
    kind === vscode.ColorThemeKind.HighContrast;
  const targetIconTheme = isDark ? darkIconTheme : lightIconTheme;

  if (
    !targetIconTheme ||
    targetIconTheme.trim() === "" ||
    !isIconThemeInstalled(targetIconTheme)
  ) {
    return;
  }

  const inspected = workbenchConfig.inspect<string | null>("iconTheme");
  if (
    inspected?.workspaceValue !== undefined ||
    inspected?.workspaceFolderValue !== undefined
  ) {
    return;
  }

  const currentIconTheme =
    inspected?.globalValue !== undefined
      ? inspected.globalValue
      : workbenchConfig.get<string | null>("iconTheme");

  if (currentIconTheme !== targetIconTheme) {
    try {
      await workbenchConfig.update(
        "iconTheme",
        targetIconTheme,
        vscode.ConfigurationTarget.Global
      );
    } catch (error) {
      console.error("Failed to update workbench.iconTheme:", error);
    }
  }
}

export function deactivate() {}
