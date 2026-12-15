const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const kinds = { Light: 1, Dark: 2, HighContrast: 3, HighContrastLight: 4 };
const source = readFileSync(require.resolve("../out/extension.js"), "utf8");

function start(kind, iconTheme) {
  const settings = { lightIconTheme: "day", darkIconTheme: "night" };
  const updates = [];
  const activeColorTheme = { kind };
  let onThemeChange, onConfigChange;
  const vscode = {
    ColorThemeKind: kinds,
    ConfigurationTarget: { Global: 1 },
    window: {
      activeColorTheme,
      onDidChangeActiveColorTheme(listener) {
        onThemeChange = listener;
      },
    },
    workspace: {
      onDidChangeConfiguration(listener) {
        onConfigChange = listener;
      },
      getConfiguration(section) {
        if (section === "iconThemeSwitcher") {
          return { get: (key) => settings[key] };
        }
        assert.equal(section, "workbench");
        return {
          get: (key) => (key === "iconTheme" ? iconTheme : undefined),
          update(key, value, target) {
            updates.push([key, value, target]);
            iconTheme = value;
            return Promise.resolve();
          },
        };
      },
    },
  };
  const extension = {};
  runInNewContext(source, { exports: extension, require: () => vscode });
  extension.activate({ subscriptions: [] });
  return {
    updates,
    changeTheme(next) {
      activeColorTheme.kind = next;
      onThemeChange(activeColorTheme);
    },
    changeDarkIcons(value) {
      settings.darkIconTheme = value;
      onConfigChange({
        affectsConfiguration: (key) => key === "iconThemeSwitcher",
      });
    },
  };
}

test("dark high contrast uses the dark icons at startup", () => {
  const { updates } = start(kinds.HighContrast, "day");
  assert.deepEqual(updates, [["iconTheme", "night", 1]]);
});

test("theme changes use the matching icons and skip redundant writes", () => {
  const app = start(kinds.Light, "day");
  app.changeTheme(kinds.Dark);
  app.changeTheme(kinds.HighContrast);
  assert.deepEqual(app.updates, [["iconTheme", "night", 1]]);
  app.changeTheme(kinds.HighContrastLight);
  assert.equal(app.updates.length, 2);
  app.changeTheme(kinds.Light);
  assert.deepEqual(app.updates, [
    ["iconTheme", "night", 1],
    ["iconTheme", "day", 1],
  ]);
});

test("editing the active theme's icon setting takes effect immediately", () => {
  const app = start(kinds.Dark, "night");
  app.changeDarkIcons("midnight");
  assert.deepEqual(app.updates, [["iconTheme", "midnight", 1]]);
});
