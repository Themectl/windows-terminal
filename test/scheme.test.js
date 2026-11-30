import assert from "node:assert/strict";
import { test } from "node:test";

import { fromPalette, fromSource, usesThemectl } from "../scheme.js";

const ANSI = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];

const palette = Object.fromEntries(
  [
    "background",
    "foreground",
    "cursor",
    "selection",
    ...ANSI,
    ...ANSI.map((name) => `bright_${name}`),
  ].map((name, i) => [name, `#0000${String(i).padStart(2, "0")}`]),
);

test("fromSource renames the scheme and keeps the colors", () => {
  const source = { name: "Nord", background: "#2e3440", foreground: "#d8dee9", purple: "#b48ead" };
  assert.deepEqual(fromSource(source), { ...source, name: "themectl" });
});

test("fromSource rejects an array", () => {
  assert.throws(() => fromSource([{ background: "#000000", foreground: "#ffffff" }]), /not a windows terminal color scheme/);
});

test("fromSource rejects an object without background", () => {
  assert.throws(() => fromSource({ name: "x", foreground: "#ffffff" }), /not a windows terminal color scheme/);
});

test("fromSource rejects null and a background that is not a string", () => {
  assert.throws(() => fromSource(null), /not a windows terminal color scheme/);
  assert.throws(() => fromSource({ background: 1, foreground: "#ffffff" }), /not a windows terminal color scheme/);
});

test("fromPalette names the scheme themectl", () => {
  assert.equal(fromPalette(palette).name, "themectl");
});

test("fromPalette maps magenta to purple", () => {
  const scheme = fromPalette(palette);
  assert.equal(scheme.purple, palette.magenta);
  assert.equal(scheme.brightPurple, palette.bright_magenta);
  assert.equal(scheme.magenta, undefined);
});

test("fromPalette sets cursor, selection, background and foreground", () => {
  const scheme = fromPalette(palette);
  assert.equal(scheme.cursorColor, palette.cursor);
  assert.equal(scheme.selectionBackground, palette.selection);
  assert.equal(scheme.background, palette.background);
  assert.equal(scheme.foreground, palette.foreground);
});

test("fromPalette sets all 16 colors", () => {
  const scheme = fromPalette(palette);
  const keys = ["black", "red", "green", "yellow", "blue", "purple", "cyan", "white"];
  for (const key of keys) {
    assert.match(scheme[key], /^#[0-9a-f]{6}$/);
    assert.match(scheme[`bright${key[0].toUpperCase()}${key.slice(1)}`], /^#[0-9a-f]{6}$/);
  }
  assert.equal(Object.keys(scheme).length, 21);
});

test("fromPalette cuts the alpha part", () => {
  const scheme = fromPalette({ ...palette, selection: "#33445580" });
  assert.equal(scheme.selectionBackground, "#334455");
});

test("usesThemectl matches the scheme as a string", () => {
  assert.equal(usesThemectl('{ "defaults": { "colorScheme": "themectl" } }'), true);
});

test("usesThemectl matches a light and dark object", () => {
  assert.equal(usesThemectl('"colorScheme": { "light": "themectl", "dark": "themectl" }'), true);
  assert.equal(usesThemectl('"colorScheme": { "light": "One", "dark": "themectl" }'), false);
  assert.equal(usesThemectl('"colorScheme":\n{\n  "dark": "themectl",\n  "light": "themectl"\n}'), true);
});

test("usesThemectl does not match another scheme", () => {
  assert.equal(usesThemectl('"colorScheme": "Campbell"'), false);
});

test("usesThemectl does not match a theme named themectl", () => {
  assert.equal(usesThemectl('"theme": "themectl", "themes": [{ "name": "themectl" }]'), false);
});
