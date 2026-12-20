"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

interface ChartResponse {
  coins?: Record<string, { prices?: Array<{ timestamp: number; price: number }> }>;
}

interface PriceChartProps {
  symbol: string;
  /** Token contract on Base. Empty for native ETH. */
  address: string;
}

function coinId(symbol: string, address: string): string {
  if (!address || symbol.toUpperCase() === "ETH" || symbol.toUpperCase() === "WETH") return "coingecko:ethereum";
  return `base:${address}`;
}

async function fetchSeries(id: string): Promise<number[]> {
  const res = await fetch(`https://coins.llama.fi/chart/${id}?span=24&period=1h`);
  if (!res.ok) throw new Error("Chart request failed");
  const data = (await res.json()) as ChartResponse;
  const points = Object.values(data.coins ?? {})[0]?.prices ?? [];
  const series = points.map((p) => p.price).filter((n) => typeof n === "number" && n > 0);
  if (series.length < 2) throw new Error("Not enough chart data");
  return series;
}

const WIDTH = 320;
const HEIGHT = 96;

/** 24 hour price line for one token. Shows nothing if the price history can't be loaded. */
export function PriceChart({ symbol, address }: PriceChartProps) {
  const id = coinId(symbol, address);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["gmdex", "price-chart", id],
    queryFn: () => fetchSeries(id),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: 1,
  });

  const shape = useMemo(() => {
    if (!data) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const step = WIDTH / (data.length - 1);
    const points = data.map((v, i) => `${(i * step).toFixed(1)},${(HEIGHT - 6 - ((v - min) / span) * (HEIGHT - 12)).toFixed(1)}`);
    const first = data[0];
    const last = data[data.length - 1];
    return { line: points.join(" "), area: `0,${HEIGHT} ${points.join(" ")} ${WIDTH},${HEIGHT}`, last, change: ((last - first) / first) * 100 };
  }, [data]);

  if (isError) return null;

  const up = (shape?.change ?? 0) >= 0;
  const color = up ? "#01C38E" : "#ff5c5c";

  return (
    <div className="card rounded-2xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-xs font-medium text-zinc-400">{symbol} price, 24h</div>
          <div className="text-2xl font-semibold tracking-tight text-white">
            {shape ? `$${shape.last.toLocaleString(undefined, { maximumFractionDigits: shape.last < 1 ? 6 : 2 })}` : "--"}
          </div>
        </div>
        {shape && (
          <span className="text-xs font-medium px-2 py-1 rounded-full" style={{ color, background: `${color}1a` }}>
            {up ? "+" : ""}
            {shape.change.toFixed(2)}%
          </span>
        )}
      </div>

      {isLoading || !shape ? (
        <div className="h-24 rounded-xl bg-white/[0.03] animate-pulse" aria-label="Loading price chart" />
      ) : (
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full h-24" role="img" aria-label={`${symbol} price over the last 24 hours`}>
          <defs>
            <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.25" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={shape.area} fill="url(#chart-fill)" />
          <polyline points={shape.line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}
