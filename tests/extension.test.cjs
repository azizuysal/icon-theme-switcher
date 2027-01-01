const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const kinds = { Light: 1, Dark: 2, HighContrast: 3, HighContrastLight: 4 };
const source = readFileSync(require.resolve("../out/extension.js"), "utf8");

function start(kind, iconTheme, options = {}) {
  const settings = {
    lightIconTheme: "day",
    darkIconTheme: "night",
    ...(options.settings || {}),
  };
  const installedThemes = options.installedThemes ?? [
    "day",
    "night",
    "midnight",
  ];
  const updates = [];
  const errors = [];
  const activeColorTheme = { kind };
  let globalValue =
    "globalValue" in options ? options.globalValue : iconTheme;
  const workspaceValue = options.workspaceValue;
  const workspaceFolderValue = options.workspaceFolderValue;
  let onThemeChange, onConfigChange;
  const vscode = {
    ColorThemeKind: kinds,
    ConfigurationTarget: { Global: 1 },
    extensions: {
      all: [
        {
          packageJSON: {
            contributes: {
              iconThemes: installedThemes.map((id) => ({ id })),
            },
          },
        },
      ],
    },
    window: {
      activeColorTheme,
      onDidChangeActiveColorTheme(listener) {
        onThemeChange = listener;
        return { dispose() {} };
      },
    },
    workspace: {
      onDidChangeConfiguration(listener) {
        onConfigChange = listener;
        return { dispose() {} };
      },
      getConfiguration(section) {
        if (section === "iconThemeSwitcher") {
          return {
            get: (key, fallback) =>
              Object.prototype.hasOwnProperty.call(settings, key)
                ? settings[key]
                : fallback,
          };
        }
        assert.equal(section, "workbench");
        return {
          get: (key) =>
            key === "iconTheme"
              ? (workspaceFolderValue ?? workspaceValue ?? globalValue)
              : undefined,
          inspect: (key) =>
            key === "iconTheme"
              ? { globalValue, workspaceValue, workspaceFolderValue }
              : undefined,
          update(key, value, target) {
            if (options.rejectUpdate) {
              return Promise.reject(options.rejectUpdate);
            }
            updates.push([key, value, target]);
            globalValue = value;
            return Promise.resolve();
          },
        };
      },
    },
  };
  const extension = {};
  const subscriptions = [];
  runInNewContext(source, {
    exports: extension,
    require: () => vscode,
    console: { error: (...args) => errors.push(args) },
  });
  extension.activate({ subscriptions });
  return {
    updates,
    errors,
    subscriptions,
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
  const { updates, subscriptions } = start(kinds.HighContrast, "day");
  assert.deepEqual(updates, [["iconTheme", "night", 1]]);
  assert.equal(subscriptions.length, 2);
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

test("skips uninstalled, blank, and null icon themes", () => {
  assert.deepEqual(
    start(kinds.Dark, "vs-seti", { installedThemes: ["vs-seti"] }).updates,
    []
  );
  assert.deepEqual(
    start(kinds.Dark, "vs-seti", { settings: { darkIconTheme: "   " } })
      .updates,
    []
  );
  assert.deepEqual(
    start(kinds.Dark, "vs-seti", { settings: { darkIconTheme: null } }).updates,
    []
  );
});

test("respects workspace and folder icon theme overrides", () => {
  const ws = start(kinds.Dark, "day", { workspaceValue: "custom-ws" });
  ws.changeTheme(kinds.Light);
  assert.deepEqual(ws.updates, []);

  const wsNull = start(kinds.Dark, "day", { workspaceValue: null });
  wsNull.changeTheme(kinds.Light);
  assert.deepEqual(wsNull.updates, []);

  const folder = start(kinds.Dark, "day", {
    workspaceFolderValue: "custom-folder",
  });
  folder.changeDarkIcons("midnight");
  assert.deepEqual(folder.updates, []);
});

test("catches rejected workbench.iconTheme updates", async () => {
  const app = start(kinds.Dark, "day", {
    rejectUpdate: new Error("read-only"),
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(app.errors.length, 1);
  assert.match(String(app.errors[0][0]), /Failed to update/);
});
