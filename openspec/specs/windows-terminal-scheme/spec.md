# windows-terminal-scheme Specification

## Purpose
Applies the current themectl theme to Windows Terminal by writing one color
scheme that the terminal loads, without changing the content of the user's
own settings file.

## Requirements

### Requirement: Fragment output

On apply, the plugin SHALL write exactly one file,
`%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\themectl\themectl.json`.
The file SHALL be a Windows Terminal fragment that holds exactly one color
scheme named `themectl` and no profiles. The plugin MUST NOT create any other
file and MUST NOT change the content of any other file.

#### Scenario: Theme is applied

- **WHEN** themectl applies a theme and a Windows Terminal `settings.json`
  exists
- **THEN** the fragment file holds a `schemes` list with one scheme named
  `themectl`

#### Scenario: Fragment has no profiles

- **WHEN** themectl applies a theme
- **THEN** the fragment file has no `profiles` key

#### Scenario: Settings content is untouched

- **WHEN** themectl applies a theme
- **THEN** the content of `settings.json` is the same as before

### Requirement: Scheme from a URL

When the theme section has `scheme_url`, the plugin SHALL load the Windows
Terminal color scheme from that `https://` URL and write it with the name
`themectl` and every other key unchanged.

#### Scenario: Section has a scheme URL

- **WHEN** the section is `{ scheme_url = "https://.../Nord.json" }` and the
  file is a scheme named `Nord`
- **THEN** the written scheme has the colors of `Nord` and the name
  `themectl`

#### Scenario: Old theme_url key is present

- **WHEN** the section has `scheme_url` and `theme_url`
- **THEN** the scheme from `scheme_url` is written and `theme_url` is ignored

### Requirement: Scheme from the palette

When the theme section is missing or has no `scheme_url`, the plugin SHALL
build the scheme from the palette: the 16 terminal colors, background,
foreground, cursor color and selection background. Every color SHALL be
written as `#rrggbb`.

#### Scenario: Theme has no windows-terminal section

- **WHEN** the current theme has no `windows-terminal` section
- **THEN** the written scheme uses the palette background, foreground and
  the 16 palette terminal colors

#### Scenario: Magenta maps to purple

- **WHEN** the scheme is built from the palette
- **THEN** `purple` is the palette `magenta` and `brightPurple` is the
  palette `bright_magenta`

#### Scenario: Palette color has an alpha part

- **WHEN** the palette `selection` is `#33445580`
- **THEN** `selectionBackground` is `#334455`

### Requirement: Source failures

If the download of `scheme_url` fails, the plugin SHALL build the scheme from
the palette and log a warning that names the URL. In every other failure
apply SHALL fail with a message that names the problem and SHALL NOT change
the fragment file: a `scheme_url` that is not an `https://` string, a file
that is not valid JSON, or a file that is not a color scheme.

#### Scenario: Download fails

- **WHEN** `scheme_url` was never downloaded and the network is down
- **THEN** the palette scheme is written and a warning names the URL

#### Scenario: File is not valid JSON

- **WHEN** the downloaded file cannot be parsed as JSON
- **THEN** apply fails, the message names the URL, and the existing fragment
  file is unchanged

#### Scenario: File is not a scheme

- **WHEN** the downloaded file is valid JSON without `background` and
  `foreground` colors
- **THEN** apply fails, the message names the URL, and the existing fragment
  file is unchanged

#### Scenario: URL is not https

- **WHEN** `scheme_url` is `scheme.json`
- **THEN** apply fails with a message that asks for an `https://` URL

### Requirement: Reload

When apply changed the content of the fragment file, the plugin SHALL give
each Windows Terminal `settings.json` it uses a new modified time, so a
running terminal reloads. When the fragment content did not change, the
plugin SHALL leave the modified time as it is.

#### Scenario: Scheme changed

- **WHEN** themectl applies a theme with other colors than the current one
- **THEN** `settings.json` has a new modified time and the same content, and
  an open Windows Terminal window shows the new colors

#### Scenario: Scheme did not change

- **WHEN** themectl applies the same theme again
- **THEN** the modified time of `settings.json` is unchanged

#### Scenario: Settings file is a symlink

- **WHEN** `settings.json` is a symlink into a dotfiles folder
- **THEN** the terminal reloads and the target file content is unchanged

#### Scenario: themectl cannot touch files

- **WHEN** the installed themectl has no `fs.touch`
- **THEN** the fragment is still written and a warning says that Windows
  Terminal needs a restart

### Requirement: Settings file location

The plugin SHALL use every `settings.json` that exists at the default place
of the Store install, the Preview install and the unpackaged install. When
the `[windows-terminal]` setting `settings_path` is set, the plugin SHALL use
only that file, for check and reload.

#### Scenario: Store install

- **WHEN** `settings_path` is not set and only the Store install has a
  `settings.json`
- **THEN** that file is checked and reloaded

#### Scenario: Two installs

- **WHEN** the Store install and the Preview install both have a
  `settings.json`
- **THEN** both files are checked and reloaded

#### Scenario: Custom path

- **WHEN** `settings_path = "~/other/settings.json"` is set
- **THEN** only that file is checked and reloaded

### Requirement: Health check

The check SHALL skip the plugin with a message when no `settings.json` is
found. When a `settings.json` does not use the color scheme `themectl`, the
check SHALL warn with the file and the exact line to add,
`"colorScheme": "themectl"`, and the plugin SHALL still apply. The check
SHALL NOT warn about the `theme` setting.

#### Scenario: Windows Terminal is not set up

- **WHEN** no `settings.json` exists at any used place
- **THEN** the plugin is skipped with a message and no file is written

#### Scenario: Settings do not use the scheme

- **WHEN** `settings.json` has `"colorScheme": "Campbell"` only
- **THEN** a warning shows the file and the line `"colorScheme": "themectl"`,
  and the fragment is still written

#### Scenario: Settings use the scheme

- **WHEN** `settings.json` has `"colorScheme": "themectl"`, or a
  `colorScheme` object whose `light` and `dark` are both `themectl`
- **THEN** no warning is shown

#### Scenario: Theme setting is something else

- **WHEN** `settings.json` uses the scheme and has `"theme": "dark"`
- **THEN** no warning is shown

### Requirement: Reset

On reset, the plugin SHALL remove the fragment file and nothing else. A
missing file SHALL NOT be an error.

#### Scenario: Plugin is no longer supported

- **WHEN** themectl resets the plugin and the fragment file exists
- **THEN** the file is removed and the content of `settings.json` is
  unchanged

#### Scenario: Nothing to remove

- **WHEN** themectl resets the plugin and the fragment file does not exist
- **THEN** reset succeeds

### Requirement: Theme section schema

The plugin SHALL ship a schema for the `windows-terminal` theme section that
allows only the string key `scheme_url`, so editors flag any other key.

#### Scenario: Old key in the section

- **WHEN** a theme file has
  `windows-terminal = { scheme_url = "X", theme_url = "Y" }` and the editor
  uses the generated themectl schema
- **THEN** the editor flags `theme_url`
