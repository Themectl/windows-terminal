const ANSI = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];

const USED =
  /"colorScheme"\s*:\s*(?:"themectl"|\{(?=[^}]*"light"\s*:\s*"themectl")(?=[^}]*"dark"\s*:\s*"themectl"))/;

export function usesThemectl(settings) {
  return USED.test(settings);
}

export function fromSource(value) {
  if (typeof value?.background !== "string" || typeof value.foreground !== "string") {
    throw new Error("not a windows terminal color scheme");
  }
  return { ...value, name: "themectl" };
}

export function fromPalette(p) {
  // Windows Terminal documents scheme colors only as #rgb and #rrggbb
  const rgb = (value) => value.slice(0, 7);

  const scheme = {
    name: "themectl",
    background: rgb(p.background),
    foreground: rgb(p.foreground),
    cursorColor: rgb(p.cursor),
    selectionBackground: rgb(p.selection),
  };
  for (const name of ANSI) {
    const key = name === "magenta" ? "purple" : name;
    scheme[key] = rgb(p[name]);
    scheme[`bright${key[0].toUpperCase()}${key.slice(1)}`] = rgb(p[`bright_${name}`]);
  }
  return scheme;
}
