import { asset, fs, log, paths } from "themectl";
import { fromPalette, fromSource, usesThemectl } from "./scheme.js";

const FRAGMENT = "%LOCALAPPDATA%\\Microsoft\\Windows Terminal\\Fragments\\themectl\\themectl.json";

const SETTINGS = [
  "%LOCALAPPDATA%\\Packages\\Microsoft.WindowsTerminal_8wekyb3d8bbwe\\LocalState\\settings.json",
  "%LOCALAPPDATA%\\Packages\\Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe\\LocalState\\settings.json",
  "%LOCALAPPDATA%\\Microsoft\\Windows Terminal\\settings.json",
];

function settingsFiles(ctx) {
  const custom = ctx.settings.settings_path;
  return (custom ? [custom] : SETTINGS).map((file) => paths.expand(file)).filter((file) => fs.exists(file));
}

function build(ctx) {
  const url = ctx.section?.scheme_url;
  if (url === undefined) {
    log.debug("no scheme_url in the theme, used the palette");
    return fromPalette(ctx.palette);
  }
  if (typeof url !== "string" || !url.startsWith("https://")) {
    throw new Error('"scheme_url" must be an https:// URL');
  }

  let path;
  try {
    path = asset(url);
  } catch (e) {
    log.warn(`used the palette, could not load ${url}: ${e.message}`);
    return fromPalette(ctx.palette);
  }
  try {
    return fromSource(JSON.parse(fs.read(path)));
  } catch (e) {
    throw new Error(`${url}: ${e.message}`);
  }
}

export function check(ctx) {
  const files = settingsFiles(ctx);
  if (files.length === 0) {
    const custom = ctx.settings.settings_path;
    const where = custom ? `: ${paths.expand(custom)}` : "";
    throw new Error(`windows terminal settings.json not found${where}`);
  }

  for (const file of files) {
    if (!usesThemectl(fs.read(file))) {
      log.warn(`add "colorScheme": "themectl" to profiles.defaults in ${file}`);
    }
  }
}

export function apply(ctx) {
  const fragment = paths.expand(FRAGMENT);
  const content = JSON.stringify({ schemes: [build(ctx)] }, null, 2) + "\n";

  // A touch reloads every open terminal window, so skip it when nothing changed
  if (fs.exists(fragment) && fs.read(fragment) === content) return;
  fs.write(fragment, content);

  if (typeof fs.touch !== "function") {
    log.warn("restart Windows Terminal to see the new colors, this themectl cannot reload it");
    return;
  }
  for (const file of settingsFiles(ctx)) fs.touch(file);
}

export function reset() {
  fs.remove(paths.expand(FRAGMENT));
}
