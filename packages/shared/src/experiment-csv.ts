/**
 * Parses experiment result counts pasted or exported as CSV:
 *   version,visitors,conversions
 *   original,12000,216
 *   variant,12000,276
 * "change", "test", "b" are accepted for the variant and "control", "a" for the original.
 */
export type ResultCsv = { ok: true; original: { visitors: number; conversions: number }; variant: { visitors: number; conversions: number } } | { ok: false; error: string };

const ORIGINAL = new Set(["original", "control", "a"]);
const VARIANT = new Set(["variant", "change", "with the change", "test", "b"]);

export function parseResultCsv(text: string): ResultCsv {
  const rows = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")))
    .filter((r) => r.some((c) => c !== ""));
  if (rows[0] && /^version$/i.test(rows[0][0] ?? "")) rows.shift();
  const out: Partial<Record<"original" | "variant", { visitors: number; conversions: number }>> = {};
  for (const [i, r] of rows.entries()) {
    const line = i + 1;
    if (r.length < 3) return { ok: false, error: `Row ${line}: expected version, visitors, conversions.` };
    const name = (r[0] ?? "").toLowerCase();
    const key = ORIGINAL.has(name) ? "original" : VARIANT.has(name) ? "variant" : null;
    if (!key) return { ok: false, error: `Row ${line}: "${r[0]}" isn't original or variant.` };
    const visitors = Number((r[1] ?? "").replace(/[,\s]/g, ""));
    const conversions = Number((r[2] ?? "").replace(/[,\s]/g, ""));
    if (!Number.isInteger(visitors) || visitors < 0 || !Number.isInteger(conversions) || conversions < 0) return { ok: false, error: `Row ${line}: counts must be whole numbers of 0 or more.` };
    if (conversions > visitors) return { ok: false, error: `Row ${line}: conversions can't be more than visitors.` };
    if (out[key]) return { ok: false, error: `Row ${line}: ${key} appears twice.` };
    out[key] = { visitors, conversions };
  }
  if (!out.original || !out.variant) return { ok: false, error: "Include one row for original and one for variant." };
  return { ok: true, original: out.original, variant: out.variant };
}
