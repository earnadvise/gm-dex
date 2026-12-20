import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import { formatUnits } from "viem";
import { SUPPORTED_TOKENS } from "@/lib/tokens";

const WETH = "0x4200000000000000000000000000000000000006";

const POOL_ABI = [
  { type: "function", name: "token0", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "address" }] },
  { type: "function", name: "token1", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "address" }] },
  { type: "function", name: "totalSupply", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  {
    type: "function",
    name: "getReserves",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "_reserve0", type: "uint256" },
      { name: "_reserve1", type: "uint256" },
      { name: "_blockTimestampLast", type: "uint256" },
    ],
  },
] as const;

export interface PoolRef {
  id: string;
  address?: string;
}

export interface PoolStat {
  /** Pool value in USD, or null when reserves or a live price are not available. */
  tvlUsd: number | null;
  totalSupply: bigint | null;
}

function tokenMeta(address: string): { symbol: string; decimals: number } | null {
  const lower = address.toLowerCase();
  if (lower === WETH.toLowerCase()) return { symbol: "ETH", decimals: 18 };
  const found = SUPPORTED_TOKENS.find((t) => t.address && t.address.toLowerCase() === lower);
  return found ? { symbol: found.symbol.toUpperCase(), decimals: found.decimals } : null;
}

const ZERO = "0x0000000000000000000000000000000000000000";

/**
 * Reads pool reserves straight from the pool contracts and values them with live prices.
 * Nothing is estimated: if a pool or a price is unavailable the value is null.
 */
export function usePoolStats(pools: PoolRef[], prices: Record<string, number>, pricesAreLive: boolean) {
  const valid = pools.filter((p) => p.address && p.address !== ZERO) as Required<PoolRef>[];

  const contracts = valid.flatMap((p) => {
    const address = p.address as `0x${string}`;
    return [
      { address, abi: POOL_ABI, functionName: "token0" },
      { address, abi: POOL_ABI, functionName: "token1" },
      { address, abi: POOL_ABI, functionName: "getReserves" },
      { address, abi: POOL_ABI, functionName: "totalSupply" },
    ] as const;
  });

  const { data, isLoading } = useReadContracts({
    contracts,
    query: { enabled: valid.length > 0, refetchInterval: 30000 },
  });

  const stats = useMemo(() => {
    const out: Record<string, PoolStat> = {};
    valid.forEach((pool, i) => {
      const base = i * 4;
      const t0 = data?.[base]?.result as string | undefined;
      const t1 = data?.[base + 1]?.result as string | undefined;
      const reserves = data?.[base + 2]?.result as readonly [bigint, bigint, bigint] | undefined;
      const supply = data?.[base + 3]?.result as bigint | undefined;

      let tvlUsd: number | null = null;
      if (pricesAreLive && t0 && t1 && reserves) {
        const m0 = tokenMeta(t0);
        const m1 = tokenMeta(t1);
        const p0 = m0 ? prices[m0.symbol] : undefined;
        const p1 = m1 ? prices[m1.symbol] : undefined;
        if (m0 && m1 && p0 && p1) {
          const a0 = Number(formatUnits(reserves[0], m0.decimals));
          const a1 = Number(formatUnits(reserves[1], m1.decimals));
          tvlUsd = a0 * p0 + a1 * p1;
        }
      }
      out[pool.id] = { tvlUsd, totalSupply: supply ?? null };
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, prices, pricesAreLive, valid.length]);

  const totalTvlUsd = useMemo(() => {
    const values = Object.values(stats).map((s) => s.tvlUsd);
    if (values.length === 0 || values.some((v) => v === null)) return null;
    return (values as number[]).reduce((a, b) => a + b, 0);
  }, [stats]);

  return { stats, totalTvlUsd, isLoading };
}

export function formatUsd(value: number | null, opts?: { compact?: boolean }): string {
  if (value === null || !Number.isFinite(value)) return "--";
  if (opts?.compact && Math.abs(value) >= 1000) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 }).format(value);
  }
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);
}

/** Share of a pool owned by a holder, as a display string. */
export function formatShare(balance: bigint | undefined, totalSupply: bigint | null): string {
  if (balance === undefined || balance === 0n) return "0.00%";
  if (!totalSupply || totalSupply === 0n) return "--";
  // Percent scaled by 1e6 so small shares are not truncated to zero.
  const micro = (balance * 100_000_000n) / totalSupply;
  const pct = Number(micro) / 1_000_000;
  if (pct < 0.01) return "< 0.01%";
  return `${pct.toFixed(2)}%`;
}
