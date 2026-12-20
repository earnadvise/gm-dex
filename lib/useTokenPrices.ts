import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

export const DEFAULT_TOKEN_PRICES: Record<string, number> = {
  ETH: 1885.0,
  WETH: 1885.0,
  USDC: 1.0,
  USDT: 1.0,
  EURC: 1.15,
  CBBTC: 64150.0,
  DEGEN: 0.00123,
  BRETT: 0.045,
  TOSHI: 0.000103,
  AERO: 0.42,
  VIRTUAL: 0.55,
};

const COIN_LLAMA_IDS = [
  "coingecko:ethereum",
  "coingecko:usd-coin",
  "coingecko:tether",
  "coingecko:euro-coin",
  "coingecko:coinbase-wrapped-btc",
  "coingecko:degen-base",
  "coingecko:brett",
  "coingecko:toshi",
  "coingecko:aerodrome-finance",
  "coingecko:virtual-protocol",
].join(",");

interface LlamaResponse {
  coins?: Record<string, { symbol?: string; price?: number }>;
}

interface DexScreenerResponse {
  pairs?: Array<{ priceUsd?: string; baseToken?: { symbol?: string } }>;
}

async function fetchLivePrices(): Promise<Record<string, number>> {
  const res = await fetch(`https://coins.llama.fi/prices/current/${COIN_LLAMA_IDS}`);
  if (!res.ok) throw new Error("Price fetch failed");
  const data = (await res.json()) as LlamaResponse;
  const next: Record<string, number> = {};
  Object.values(data.coins ?? {}).forEach((coin) => {
    if (coin.symbol && typeof coin.price === "number") {
      const sym = coin.symbol.toUpperCase();
      next[sym] = coin.price;
      if (sym === "ETH") next["WETH"] = coin.price;
    }
  });
  if (Object.keys(next).length === 0) throw new Error("Price response was empty");
  return next;
}

export function useTokenPrices() {
  const query = useQuery({
    queryKey: ["gmdex", "token-prices"],
    queryFn: fetchLivePrices,
    refetchInterval: 15000,
    staleTime: 10000,
    retry: 1,
  });
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});

  const prices = useMemo(
    () => ({ ...DEFAULT_TOKEN_PRICES, ...(query.data ?? {}), ...customPrices }),
    [query.data, customPrices]
  );

  // True only after a real price response. Until then the numbers above are placeholders and must not be shown as money.
  const isLive = query.data !== undefined;

  const refetchPrices = useCallback(async () => {
    await query.refetch();
  }, [query]);

  const fetchCustomTokenPrice = useCallback(async (tokenAddress: string): Promise<number | null> => {
    if (!tokenAddress || !tokenAddress.startsWith("0x")) return null;
    const cleanAddr = tokenAddress.toLowerCase();
    try {
      const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${cleanAddr}`);
      if (!res.ok) return null;
      const data = (await res.json()) as DexScreenerResponse;
      const pairs = data.pairs ?? [];
      // Prefer the first pair that has a usable USD price
      const validPair = pairs.find((p) => p.priceUsd && Number(p.priceUsd) > 0) || pairs[0];
      if (validPair?.priceUsd) {
        const numPrice = parseFloat(validPair.priceUsd);
        if (!isNaN(numPrice) && numPrice > 0) {
          const sym = validPair.baseToken?.symbol?.toUpperCase();
          setCustomPrices((prev) => {
            const updated = { ...prev, [cleanAddr]: numPrice };
            if (sym) updated[sym] = numPrice;
            return updated;
          });
          return numPrice;
        }
      }
    } catch (e) {
      console.warn(`DexScreener price fetch failed for ${tokenAddress}:`, e);
    }
    return null;
  }, []);

  return { prices, isLive, isLoading: query.isFetching, refetchPrices, fetchCustomTokenPrice };
}
