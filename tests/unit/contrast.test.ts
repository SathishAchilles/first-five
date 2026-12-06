import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS config
import config from "../../apps/web/tailwind.config.js";

const c = (config as { theme: { extend: { colors: Record<string, string | Record<string, string>> } } }).theme.extend.colors;
const tok = (path: string) => {
  const [k, sub = "DEFAULT"] = path.split(".");
  const v = c[k!];
  return typeof v === "string" ? v : v![sub]!;
};

function luminance(hex: string) {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

/** Every small-text pairing the landing page and app use. */
const SMALL_TEXT: [string, string][] = [
  ["ink", "ivory"],
  ["ink.soft", "ivory"],
  ["ink.muted", "ivory"],
  ["ink.muted", "surface"],
  ["forest", "ivory"],
  ["forest", "sage.soft"],
  ["growth.ink", "ivory"],
  ["growth.ink", "surface"],
  ["growth.ink", "mint"],
  ["amber.ink", "ivory"],
  ["amber.ink", "surface"],
  ["amber.ink", "amber.soft"],
  ["accent", "surface"],
  ["accent.ink", "accent.soft"],
  ["ivory", "forest"],
  ["ivory", "obsidian"],
  ["growth", "obsidian"],
  ["coral.ink", "ivory"],
  ["slate.ink", "ivory"],
  ["surface", "deep"],
  ["surface", "accent"],
];

describe("brand colour contrast (WCAG AA)", () => {
  it.each(SMALL_TEXT)("%s on %s is at least 4.5:1", (fg, bg) => {
    expect(contrast(tok(fg), tok(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it("documents that mint, slate and coral are not small-text colours on ivory", () => {
    expect(contrast(tok("growth"), tok("ivory"))).toBeLessThan(4.5);
    expect(contrast(tok("slate"), tok("ivory"))).toBeLessThan(4.5);
    expect(contrast(tok("coral"), tok("ivory"))).toBeLessThan(4.5);
  });
});
