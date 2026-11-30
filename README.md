# themectl plugin: Windows Terminal

Applies the current [themectl](https://github.com/Nico-Mayer/themectl) theme
to [Windows Terminal](https://github.com/microsoft/terminal).

## Install

```sh
themectl install https://github.com/themectl/windows-terminal
```

Then select the color scheme once in Windows Terminal's `settings.json`:

```jsonc
"profiles": {
  "defaults": {
    "colorScheme": "themectl"
  }
}
```

The plugin never edits `settings.json`. It writes one file,
`%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\themectl\themectl.json`,
with one color scheme named `themectl`. `themectl set` warns when the line
above is missing.

When the scheme changed, the plugin gives `settings.json` a new modified
time, so open terminal windows reload. The content stays the same.

If an older themectl left a `scheme.json` in the same `Fragments\themectl`
folder, delete it.

## Title bar

To let the tab row follow the theme, add this once to `settings.json`:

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

Tabs and the tab row then use the background of the color scheme. Buttons
and menus follow the light or dark mode of Windows.

## Theme section

A theme gives the plugin the URL of a Windows Terminal color scheme:

```toml
[variants.dark]
windows-terminal = { scheme_url = "https://raw.githubusercontent.com/mbadolato/iTerm2-Color-Schemes/refs/heads/master/windowsterminal/Nord.json" }
```

- The URL is downloaded once and cached.
- Without `scheme_url`, the plugin builds the scheme from the palette.
- If the download fails, the plugin uses the palette and warns.
- A file that is not a color scheme fails the plugin.

## Settings

In `themectl.toml`:

```toml
[windows-terminal]
settings_path = "~/other/settings.json"
```

`settings_path` is Windows Terminal's `settings.json`. By default the plugin
uses each of these that exists:

- `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json`
- `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe\LocalState\settings.json`
- `%LOCALAPPDATA%\Microsoft\Windows Terminal\settings.json`

## Development

```sh
mise install
themectl install ./
themectl plugin check .
mise run test
```
