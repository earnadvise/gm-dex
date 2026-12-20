import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import { formatUnits } from "viem";

const BALANCE_OF_ABI = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

interface PortfolioToken {
  symbol: string;
  address: string;
  decimals: number;
}

export interface PortfolioRow {
  symbol: string;
  amount: number;
  /** USD value, or null when no live price is available. */
  usd: number | null;
}

/**
 * Real wallet balances for every tracked token. ERC-20 balances are read onchain,
 * the native ETH balance is passed in from the existing balance query.
 */
export function usePortfolio(
  owner: string | undefined,
  tokens: PortfolioToken[],
  nativeEthFormatted: string | undefined,
  prices: Record<string, number>,
  pricesAreLive: boolean
) {
  const erc20 = tokens.filter((t) => t.address);

  const { data, isLoading } = useReadContracts({
    contracts: erc20.map((t) => ({
      address: t.address as `0x${string}`,
      abi: BALANCE_OF_ABI,
      functionName: "balanceOf" as const,
      args: [owner as `0x${string}`] as const,
    })),
    query: { enabled: !!owner && erc20.length > 0, refetchInterval: 15000 },
  });

  const rows = useMemo<PortfolioRow[]>(() => {
    return tokens.map((t) => {
      let amount = 0;
      if (!t.address) {
        amount = parseFloat(nativeEthFormatted || "0") || 0;
      } else {
        const idx = erc20.findIndex((e) => e.address.toLowerCase() === t.address.toLowerCase());
        const raw = idx >= 0 ? (data?.[idx]?.result as bigint | undefined) : undefined;
        amount = raw !== undefined ? Number(formatUnits(raw, t.decimals)) : 0;
      }
      const price = pricesAreLive ? prices[t.symbol.toUpperCase()] ?? prices[t.address?.toLowerCase()] : undefined;
      return { symbol: t.symbol, amount, usd: price ? amount * price : null };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens.length, data, nativeEthFormatted, prices, pricesAreLive]);

  const totalUsd = useMemo(() => {
    if (!pricesAreLive) return null;
    return rows.reduce((sum, r) => sum + (r.usd ?? 0), 0);
  }, [rows, pricesAreLive]);

  return { rows, totalUsd, isLoading };
}
