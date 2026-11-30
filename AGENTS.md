# themectl plugin: Windows Terminal

A [themectl](https://github.com/Nico-Mayer/themectl) plugin that applies the
current theme to Windows Terminal. Built after the themectl core (Rust rewrite) is
finished; the plugin contract is in themectl's `docs/plugins.md` and
`themectl.d.ts`.

## Setup

`mise install` installs the tools, then runs `mise run setup`: it syncs
agent skills and installs the hk git hooks.

## Workflow

Changes go through OpenSpec: `/opsx:propose`, `/opsx:apply`,
`/opsx:archive`.

## Plugin contract (summary)

- Files: `plugin.toml` (`name = "windows-terminal"`, `api = 1`, `description`,
  optional `version`, `platforms`, `palette = true`), `index.js` (exports
  `apply`, optional `check`, `supports`, `reset`), optional
  `theme.schema.json` and `settings.schema.json`.
- `ctx`: `theme` (family, variant, appearance), `section` (this plugin's
  merged theme section or null), `palette` (always full), `settings` (the
  `[windows-terminal]` table in `themectl.toml`), `wallpaper`, `platform`.
- API from `import { ... } from 'themectl'`: `paths`, `fs`, `edit`,
  `exec`, `which`, `asset`, `color`, `log`.
- Use `ctx.section` when the theme has one; otherwise build the theme from
  `ctx.palette`.
- Check it with `themectl plugin check .`; develop with
  `themectl install ./` and `themectl refresh`.

## Decided

- Never edit the user's config: it lives in dotfiles. Write only files
  named `themectl`; the user points the config at them once. `check`
  warns with the exact line when it is missing.
- `reset` removes the `themectl` files.
- Platforms: Windows.
- Writes a fragment
  `%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\themectl\themectl.json`
  that holds only a scheme named `themectl`. No profiles in the fragment:
  Windows Terminal copies fragment profiles into `settings.json`.
- The user sets once in `settings.json`: `profiles.defaults.colorScheme =
  "themectl"`. `check` warns only about this line.
- Title bar: the plugin writes nothing for it, because fragments take only
  profiles and schemes. The README has a one-time theme named `themectl`
  whose `tab` and `tabRow` background is `terminalBackground`, so both
  follow the scheme. The Go version's custom tab colors are dropped.
- Reload: touch `settings.json` with `fs.touch` (new modified time, same
  content), only when the fragment content changed. Tested on Windows 11:
  a fragment change alone does not reload; touching `settings.json` does
  and leaves its content unchanged, also when it is a symlink.
  Feature-detect `fs.touch`.
- Settings files: each existing `settings.json` of the Store, Preview and
  unpackaged install. The `settings_path` setting replaces all three.
- `reset` does not touch `settings.json`.
- Theme section: `windows-terminal = { scheme_url = "<scheme json url>" }`,
  fetched with `asset(url)`. Without a section, build the scheme from the
  palette. The old `theme_url` (tab colors) is no longer used.
- Test with a sandbox: set `THEMECTL_CONFIG_DIR`, `THEMECTL_DATA_DIR` and
  `THEMECTL_CACHE_DIR` to a temporary folder, so the real themectl config
  stays as it is.
