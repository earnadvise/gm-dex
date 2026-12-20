import { AlertTriangle, Info } from "lucide-react";

export interface SwapDetailsProps {
  rate: string | null;
  minReceived: string | null;
  slippagePct: number;
  /** How much less you receive than the live market price implies, in percent. Null when no live price. */
  belowMarketPct: number | null;
  route: string;
  protocolFee: string;
  hasOnchainQuote: boolean;
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "warn" | "bad" }) {
  const color = tone === "bad" ? "text-red-300" : tone === "warn" ? "text-amber-300" : "text-white";
  return (
    <div className="flex items-center justify-between gap-4 text-xs">
      <span className="text-zinc-400">{label}</span>
      <span className={`font-medium text-right ${color}`}>{value}</span>
    </div>
  );
}

export function SwapDetails({ rate, minReceived, slippagePct, belowMarketPct, route, protocolFee, hasOnchainQuote }: SwapDetailsProps) {
  const tone = belowMarketPct === null ? undefined : belowMarketPct >= 5 ? "bad" : belowMarketPct >= 1 ? "warn" : undefined;

  return (
    <div className="mt-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 flex flex-col gap-2.5" aria-live="polite">
      {rate && <Row label="Rate" value={rate} />}
      <Row
        label="Below market price"
        value={belowMarketPct === null ? "Live price unavailable" : `${Math.max(0, belowMarketPct).toFixed(2)}%`}
        tone={tone}
      />
      <Row label={`Minimum received (${slippagePct}% slippage)`} value={minReceived ?? "Needs an onchain quote"} />
      <Row label="Route" value={route} />
      <Row label="Protocol fee" value={protocolFee} />
      <Row label="Network" value="Base" />

      {!hasOnchainQuote && (
        <div className="mt-1 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>No onchain quote was found for this pair. The amount shown is only a market-price estimate, so swapping is turned off.</span>
        </div>
      )}
      {hasOnchainQuote && tone === "bad" && (
        <div className="mt-1 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-3 text-xs text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>You would receive much less than the market price. This usually means low liquidity. Try a smaller amount.</span>
        </div>
      )}
      <p className="flex items-start gap-1.5 text-[11px] text-zinc-500">
        <Info className="h-3.5 w-3.5 shrink-0 mt-px" />
        Quotes come from the pools onchain and can change before your transaction confirms.
      </p>
    </div>
  );
}
