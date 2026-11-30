# Design

## Context

See `proposal.md` for the motivation and
`specs/windows-terminal-scheme/spec.md` for the behavior. Facts that shape
the design, checked against themectl 1.0.0, the Windows Terminal docs and a
local Store install on Windows 11:

- The plugin API has `fs.read/write/remove/exists/touch`, `asset`, `log` and
  `paths`. It cannot list folders and has no JSONC reader.
- `fs.write` creates missing parent folders and skips unchanged content. It
  does not report whether it wrote.
- `fs.touch` on Windows changes the modified time of a symlink itself, not
  of its target. A missing path is ignored. It is newer than the first API
  version.
- `paths.expand` resolves `%VAR%` on Windows and throws on an unset variable.
- `asset(url)` downloads once and caches without expiry. It throws when the
  download fails.
- A `check` hook that throws makes themectl skip `apply` for that plugin.
- themectl uses `theme.schema.json` for editors only. It does not validate
  sections at run time.
- Fragments support only profiles and schemes: the docs list only these two,
  and the comment on the fragment parser in the Terminal source says the
  same. The full parser body was not read.
- A fragment change alone does not reload a running terminal. A new modified
  time on `settings.json` does (tested, see `AGENTS.md`).
- The three scheme files checked (iTerm2-Color-Schemes `Nord.json`,
  catppuccin `frappe.json`, rose-pine `rose-pine.scheme.json`) are plain
  JSON objects with `name`, `background`, `foreground`, `cursorColor`,
  `selectionBackground` and the 16 colors.
- Theme colors in a Windows Terminal theme accept `terminalBackground`. The
  docs name it for `tab.*`; for `tabRow.*` it follows from the general rule.

## Goals / Non-goals

**Goals:**

- One file written. Settings files are touched, never edited.
- The plugin knows no theme names and no scheme URLs.
- Pure scheme logic that is testable without themectl.

**Non-goals:**

- Refreshing a cached `scheme_url`. `themectl cache` handles that.
- Handling `palette = "never"` inside the plugin. The core handles it when
  the theme has no section.
- Support for a portable install without `settings_path`.

## Decisions

### Two modules: `index.js` and `scheme.js`

`index.js` exports the hooks and does all I/O through the `themectl` module.
`scheme.js` has no imports and holds three pure functions:

- `fromSource(value)` returns the scheme renamed to `themectl`, or throws
  when `value` is not an object with string `background` and `foreground`.
- `fromPalette(palette)` returns the scheme built from the palette.
- `usesThemectl(text)` tests the text of a `settings.json`.

Why: Node cannot resolve the `themectl` import, so only a module without it
can be tested with `node --test`. This is the same split as in the zed
plugin (`../zed`).

### Apply flow

```
section?.scheme_url
   | no ----------------------------> fromPalette
   v
not an https:// string --------------> throw
   v
asset(url) --throws--> log.warn ----> fromPalette
   v
fs.read + JSON.parse --throws-------> throw (names the URL)
   v
fromSource(value) --not a scheme----> throw (names the URL)
   v
old = fragment content, or null
fs.write(fragment)
   v
old == new content ------------------> done
   v
fs.touch missing --------------------> log.warn "restart Windows Terminal"
   v
fs.touch(each settings.json)
```

- Only the download is inside the `try`, so a broken scheme file is not
  hidden by the fallback.
- `fs.write` comes after every step that can fail, so a failed apply leaves
  the old fragment.
- The plugin reads the old content itself, because `fs.write` does not say
  whether it wrote. Without this, every `themectl refresh` would reload all
  terminal windows.

Alternative: touch on every apply. Rejected: a reload redraws every open
window for no change.

### Fragment file

```json
{
  "schemes": [
    {
      "name": "themectl",
      "background": "#2e3440",
      "foreground": "#d8dee9"
    }
  ]
}
```

Written with two-space indentation and a final newline. For a source scheme,
all keys are copied as they are and `name` is replaced. The path is
`paths.expand` of
`%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\themectl\themectl.json`;
all three installs read this folder.

### Palette mapping

| Scheme key | Palette |
| --- | --- |
| `background`, `foreground` | same name |
| `black`, `red`, `green`, `yellow`, `blue`, `cyan`, `white` | same name |
| `purple` | `magenta` |
| `brightBlack` ... `brightWhite` | `bright_<name>` |
| `brightPurple` | `bright_magenta` |
| `cursorColor` | `cursor` |
| `selectionBackground` | `selection` |

Palette colors can be `#rrggbbaa`. The scheme gets the first seven
characters. Why: the Windows Terminal docs show scheme colors only as
`#rgb` and `#rrggbb`; whether eight digits are accepted was not tested.
Alternative: mix the color over the background with `color.mix`. Rejected
for now: more code for a case that may not occur.

### Settings files

One helper returns the list that `check` and `apply` use:

- `settings_path` set: only `paths.expand(settings_path)`.
- Otherwise each of these that exists:
  - `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json`
  - `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe\LocalState\settings.json`
  - `%LOCALAPPDATA%\Microsoft\Windows Terminal\settings.json`

Fixed paths instead of a search, because the API cannot list folders. The
package family names are fixed by Microsoft's publisher id.

### Check

- Throw `windows terminal settings.json not found` when the list is empty,
  or when `settings_path` is set and the file does not exist. This skips
  apply, which is right: the terminal is not set up.
- For each file, read it and test it with a regex for
  `"colorScheme": "themectl"`, or a `colorScheme` object whose `light` and
  `dark` are both `"themectl"`. If it does not match, `log.warn` the file and
  the line to add to `profiles.defaults`. Do not throw, or apply would be
  skipped.

A regex instead of a parser: `settings.json` is JSONC and the API has no
reader for it. The regex cannot tell `profiles.defaults` from a single
profile; a match anywhere counts. A wrong match only causes a missing or
extra hint.

### Reset

`fs.remove` of the fragment file, no touch. Why: a running terminal that
uses the scheme `themectl` would show a "scheme not found" warning at once.
Without the touch it keeps its colors until the next start. Reset runs only
when the user turned the palette fallback off, so this case is rare.

### Title bar

The plugin writes nothing for the title bar. The README gives this one-time
snippet for `settings.json`:

```jsonc
"theme": "themectl",
"themes": [
  {
    "name": "themectl",
    "tab": { "background": "terminalBackground" },
    "tabRow": { "background": "terminalBackground" },
    "window": { "applicationTheme": "system" }
  }
]
```

The tab row then takes the background of the active scheme. Alternatives:
write a theme into the fragment (not supported by fragments), or edit
`settings.json` (breaks the rule that the plugin never edits user config).

### Schemas and manifest

- `plugin.toml`: `name = "windows-terminal"`, `api = 1`, `description`,
  `version = "0.1.0"`, `platforms = ["windows"]`, `palette = true`.
- `theme.schema.json`: object with string property `scheme_url`,
  `additionalProperties: false`.
- `settings.schema.json`: object with string property `settings_path`,
  `additionalProperties: false`. The core adds its own `palette` key to the
  generated schema, so the strict form does not flag it.

### Tests and tooling

`test/scheme.test.js` runs with `node --test`. `mise.toml` gets `node` and a
`test` task, the same lines as in `../zed/mise.toml`. No package manager and
no dependencies.

## Risks / trade-offs

- [An old `Fragments\themectl\scheme.json` from the Go version also defines a
  scheme named `themectl`; which file wins is unknown] → The user deletes it
  by hand before the first test. A task checks that it is gone.
- [Only the Store install is on the test machine; the Preview and unpackaged
  paths are checked by reading only] → `settings_path` is the way out if a
  default is wrong.
- [Fragments not supporting themes is taken from the docs and a source
  comment, not from a test] → It only supports a non-goal. If fragments do
  take themes one day, that is a new change.
- [`terminalBackground` on `tabRow` is not named in the docs] → A task
  checks the README snippet in the real terminal.
- [Buttons and menus follow the OS mode, not the theme] → Accepted. They fit
  when the OS appearance matches the theme.
- [The theme URLs point at a branch, and `asset` caches without expiry, so a
  scheme changed upstream is not picked up] → `themectl cache` clears it.
- [A download that hangs can use up the 30 second hook limit, so the plugin
  fails instead of falling back; not tested] → Accepted. The old fragment
  stays and the next apply tries again.
- [A `settings.json` on a read-only or synced folder may refuse the touch] →
  `fs.touch` throws, apply fails with that message, and the fragment is
  already written, so a terminal restart shows the colors. The next apply
  of the same theme sees equal content and does not touch again.
- [`theme_url` in the themes repo is flagged by editors after this change] →
  Expected; the themes repo change follows this one.
