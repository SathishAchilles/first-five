import { describe, expect, it } from "vitest";
import { parseResultCsv } from "@firstfive/shared";

describe("parseResultCsv", () => {
  it("reads original and variant rows, with or without a header", () => {
    expect(parseResultCsv("version,visitors,conversions\noriginal,12000,216\nvariant,12000,276")).toEqual({
      ok: true,
      original: { visitors: 12000, conversions: 216 },
      variant: { visitors: 12000, conversions: 276 },
    });
    expect(parseResultCsv("control,100,5\nchange,100,9").ok).toBe(true);
  });
  it.each([
    ["original,100,200\nvariant,100,5", "can't be more"],
    ["original,100,5", "one row for original and one for variant"],
    ["other,100,5\nvariant,100,5", "isn't original or variant"],
    ["original,-1,0\nvariant,100,5", "whole numbers"],
    ["original,100,5\noriginal,100,5", "appears twice"],
  ])("rejects %j", (csv, msg) => {
    const r = parseResultCsv(csv);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });
});
