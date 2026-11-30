# Tasks

## 1. Scaffold

- [x] 1.1 Add `plugin.toml` (`name = "windows-terminal"`, `api = 1`, `description`, `version = "0.1.0"`, `platforms = ["windows"]`, `palette = true`) and an `index.js` with an empty `apply`; verify `themectl plugin check .` passes
- [x] 1.2 Add `node` to `mise.toml` and a `test` task that runs `node --test` (same lines as `../zed/mise.toml`); verify `mise run test` runs and reports zero tests
- [x] 1.3 Add `theme.schema.json` (only `scheme_url`, strict) and `settings.schema.json` (only `settings_path`, strict); verify `themectl plugin check .` still passes

## 2. Scheme logic (`scheme.js`)

- [x] 2.1 Implement `fromSource(value)`: returns a copy with `name` set to `themectl` and all other keys unchanged; throws when `value` is not an object with string `background` and `foreground`. Add tests in `test/scheme.test.js` for a full scheme (name replaced, colors kept), an array, and an object without `background`; verify `mise run test` passes
- [x] 2.2 Implement `fromPalette(palette)` with the mapping from `design.md`. Add tests: name is `themectl`, `purple` and `brightPurple` come from `magenta` and `bright_magenta`, `cursorColor` and `selectionBackground` are set, all 16 colors are set, a `#rrggbbaa` color is cut to `#rrggbb`; verify `mise run test` passes
- [x] 2.3 Implement `usesThemectl(text)`. Add tests: `"colorScheme": "themectl"` matches, a `colorScheme` object with `light` and `dark` both `themectl` matches, `"colorScheme": "Campbell"` does not, a `themes` entry named `themectl` alone does not; verify `mise run test` passes

## 3. Hooks (`index.js`)

- [x] 3.1 Add the settings files helper (`settings_path` setting, else each of the three default files that exists) and `check`: throw when no file is found, warn per file with the line `"colorScheme": "themectl"` when it is missing. Verify with `themectl install ./` and `themectl doctor` for three cases, using `settings_path` on temporary files: path does not exist (skipped with message), file with another scheme (warning names the file), file with `"colorScheme": "themectl"` (no warning)
- [x] 3.2 Before testing apply, check that `%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\themectl\scheme.json` is gone; if it exists, ask the user to delete it and wait. Verify with `Test-Path` that it returns false
- [x] 3.3 Create a local test theme family outside this repo (format in `../../cli/docs/themes.md`) with four variants: no `windows-terminal` section, a `scheme_url` that returns 404, a `scheme_url` to JSON without `background` (for example catppuccin `frappeTheme.json`), and `scheme_url = "scheme.json"`. Verify `themectl list` shows the four variants
- [x] 3.4 Implement `apply` as in the design flow: palette without `scheme_url`, fail when it is not an `https://` string, palette plus warning when `asset` throws, fail on bad JSON or a file that is not a scheme, write the fragment last. Verify by `themectl set` for five cases and read the fragment file after each: the test variant without a section (palette colors), a real theme with `scheme_url` (source colors, name `themectl`), the 404 variant (warning and palette scheme), the non-scheme variant (plugin fails, fragment unchanged), and the `scheme.json` variant (plugin fails, fragment unchanged)
- [x] 3.5 Add the reload to `apply`: read the old fragment content first, touch every settings file only when the content changed, warn when `fs.touch` is missing (checked by reading the code; themectl 1.0.0 has `fs.touch`). Verify with `(Get-Item <settings.json>).LastWriteTime` and `Get-FileHash`: a `themectl set` to another theme gives a new time and the same hash, a `themectl refresh` right after leaves the time unchanged, and `git status` in the dotfiles repo shows no change
- [x] 3.6 Implement `reset`: remove the fragment file, no touch. Verify by setting `palette = "never"` in `[windows-terminal]` and applying the test variant without a section, then checking that the file is gone and a second run does not fail; remove the setting and the test theme family again
- [x] 3.7 Add a `README.md`: install command, the one-time line `"colorScheme": "themectl"` in `profiles.defaults`, the `windows-terminal = { scheme_url }` section with one example, the `settings_path` setting, and the note to delete an old `Fragments\themectl\scheme.json`; verify the local commands in it (`themectl install ./`, `themectl plugin check .`) run as written

## 4. Verify in Windows Terminal

- [x] 4.1 Ask the user to set `"colorScheme": "themectl"` in `profiles.defaults` of their `settings.json`. Then run `themectl set` for a palette theme and a `scheme_url` theme while Windows Terminal is open; verify the colors change without a restart and `themectl doctor` shows no warning for the plugin. If the colors do not change, stop and report before going on
- [x] 4.2 Add the title bar snippet from `design.md` to the README (the `themectl` theme with `terminalBackground` and `"theme": "themectl"`). Ask the user to add it to their `settings.json`; verify for one dark and one light theme that tab and tab row take the scheme background. If `tabRow` does not accept `terminalBackground`, stop and report
- [x] 4.3 Update the "Decided" list in `AGENTS.md`: replace the `theme = "system"` line with the one-time `themectl` theme, add the three settings file places and `settings_path`, add that the reload happens only when the fragment changed, and drop "Needs `fs.touch` in the themectl core" (it exists); verify no line there contradicts `specs/windows-terminal-scheme/spec.md`

## Workflow follow-up

- Themes repo, separate change: remove `theme_url` from the `windows-terminal` sections (catppuccin, rose-pine) and fix the README lines that mention bundled tab colors.
- Archive this change after the code review.
