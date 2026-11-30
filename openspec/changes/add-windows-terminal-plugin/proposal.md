# Proposal

## Why

themectl supports no apps itself; every app needs a plugin. This repo holds
only tooling so far, so Windows Terminal does not follow `themectl set`. The
themectl core (API 1, with `fs.touch`) is finished, so the plugin can be
built now.

## What changes

- Add the plugin files: `plugin.toml`, `index.js`, `scheme.js`,
  `theme.schema.json`, `settings.schema.json`, `README.md`.
- `apply` writes one file,
  `%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\themectl\themectl.json`.
  It holds one color scheme named `themectl` and nothing else.
- The theme section is `windows-terminal = { scheme_url = "<https url>" }`.
  The plugin downloads the scheme and writes it with the name `themectl`.
- Without `scheme_url`, the plugin builds the scheme from the palette.
- If the download fails, the plugin falls back to the palette and warns. If
  the file loads but is not a scheme, the plugin fails.
- After the fragment changed, the plugin touches Windows Terminal's
  `settings.json` so the terminal reloads. The content of `settings.json` is
  never changed.
- The plugin finds `settings.json` for the Store, Preview and unpackaged
  installs. A `[windows-terminal]` setting `settings_path` overrides this.
- `check` skips the plugin when no `settings.json` is found. It warns with
  the exact line when a `settings.json` does not use the scheme `themectl`.
- `reset` removes the fragment file.
- The README documents a one-time theme for `settings.json` that makes the
  title bar follow the scheme background.
- Update `AGENTS.md`: the title bar decision changes from `theme = "system"`
  to that one-time theme.

Not in this change:

- Editing `settings.json`. The user sets the scheme and the theme once.
- Writing title bar or tab colors. Fragments support only profiles and
  schemes, so the title bar uses `terminalBackground` in the user's theme.
- A separate shade for the tab row. Tab and tab row share the scheme
  background.
- `theme_url`. The key is no longer used.
- Removing the old fragment file `scheme.json` of the Go version. The user
  deletes it once by hand.
- The edits in the themes repo (remove `theme_url`). That is a separate
  change there.

## Capabilities

### New capabilities

- `windows-terminal-scheme`: how the plugin turns the current themectl theme
  into the `themectl` color scheme of Windows Terminal, including the theme
  section, the palette fallback, the reload, the health check and the reset.

### Modified capabilities

None.

## Impact

- New files at the repo root: `plugin.toml`, `index.js`, `scheme.js`,
  `theme.schema.json`, `settings.schema.json`, `README.md`, a test file.
- `mise.toml` gets Node for the tests. The plugin itself has no dependencies.
- `AGENTS.md` decisions are updated.
- On the user's machine: one file in the Fragments folder, and a new modified
  time on `settings.json`. Network is used once per `scheme_url`; themectl
  caches the download.
- Themes in the themes repo work as they are. Sections that still have
  `theme_url` are flagged by editors until that key is removed there.
