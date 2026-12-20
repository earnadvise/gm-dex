/** Converts a decimal string such as "1.25" to base units. Returns 0n for empty, negative or invalid input. */
export function parseAmt(amount: string, decimals: number): bigint {
  if (!amount || isNaN(Number(amount)) || Number(amount) < 0) return 0n;
  try {
    const [integer, frac = ""] = amount.split(".");
    const trimmed = frac.length > decimals ? frac.slice(0, decimals) : frac.padEnd(decimals, "0");
    return BigInt(integer + trimmed);
  } catch {
    return 0n;
  }
}

/** Converts base units to a decimal string without trailing zeros. */
export function fmtAmt(amount: bigint, decimals: number): string {
  try {
    if (decimals === 0) return amount.toString();
    const s = amount.toString().padStart(decimals + 1, "0");
    const integer = s.slice(0, -decimals);
    const fraction = s.slice(-decimals).replace(/0+$/, "");
    return fraction ? `${integer}.${fraction}` : integer;
  } catch {
    return "0";
  }
}
