import { describe, expect, it } from "vitest";
import { fmtAmt, parseAmt } from "../lib/amounts";
import { formatShare, formatUsd } from "../lib/usePoolStats";

describe("parseAmt", () => {
  it("converts decimals to base units", () => {
    expect(parseAmt("1", 6)).toBe(1_000_000n);
    expect(parseAmt("1.25", 6)).toBe(1_250_000n);
    expect(parseAmt("0.000001", 6)).toBe(1n);
    expect(parseAmt("2.5", 18)).toBe(2_500_000_000_000_000_000n);
  });

  it("drops digits beyond the token precision instead of rounding up", () => {
    expect(parseAmt("1.2345678", 6)).toBe(1_234_567n);
  });

  it("accepts a leading dot", () => {
    expect(parseAmt(".5", 6)).toBe(500_000n);
  });

  it("returns 0 for empty, negative or invalid input", () => {
    expect(parseAmt("", 6)).toBe(0n);
    expect(parseAmt("abc", 6)).toBe(0n);
    expect(parseAmt("-1", 6)).toBe(0n);
    expect(parseAmt("1e-7", 6)).toBe(0n);
  });
});

describe("fmtAmt", () => {
  it("formats base units without trailing zeros", () => {
    expect(fmtAmt(1_000_000n, 6)).toBe("1");
    expect(fmtAmt(1_250_000n, 6)).toBe("1.25");
    expect(fmtAmt(1n, 6)).toBe("0.000001");
    expect(fmtAmt(0n, 18)).toBe("0");
  });

  it("round-trips with parseAmt", () => {
    for (const value of ["0.1", "123.456789", "1000000", "0.000001"]) {
      expect(fmtAmt(parseAmt(value, 6), 6)).toBe(value);
    }
  });

  it("handles tokens with zero decimals", () => {
    expect(fmtAmt(42n, 0)).toBe("42");
  });
});

describe("formatUsd", () => {
  it("shows a placeholder when there is no value", () => {
    expect(formatUsd(null)).toBe("--");
    expect(formatUsd(Number.NaN)).toBe("--");
  });

  it("formats dollars and compact dollars", () => {
    expect(formatUsd(1234.5)).toBe("$1,234.50");
    expect(formatUsd(1_240_000, { compact: true })).toBe("$1.24M");
  });
});

describe("formatShare", () => {
  it("is zero when the wallet holds no LP tokens", () => {
    expect(formatShare(undefined, 1000n)).toBe("0.00%");
    expect(formatShare(0n, 1000n)).toBe("0.00%");
  });

  it("computes the share of total supply", () => {
    expect(formatShare(250n, 1000n)).toBe("25.00%");
    expect(formatShare(1000n, 1000n)).toBe("100.00%");
  });

  it("flags tiny shares and unknown supply", () => {
    expect(formatShare(1n, 1_000_000_000n)).toBe("< 0.01%");
    expect(formatShare(5n, null)).toBe("--");
  });
});
