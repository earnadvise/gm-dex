import { AlertTriangle, X } from "lucide-react";

export interface SwapConfirmProps {
  sellAmount: string;
  sellSymbol: string;
  buySymbol: string;
  /** Estimated amount received, or null when no live price is available. */
  estimatedOut: string | null;
  /** Lowest amount the transaction will accept, or null when no live price is available. */
  minimumOut: string | null;
  slippagePct: number;
  route: string;
  protocolFee: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-zinc-400">{label}</span>
      <span className="font-medium text-white text-right">{value}</span>
    </div>
  );
}

/** Asks for an explicit yes before the agent sends a swap from the user's wallet. */
export function SwapConfirm(props: SwapConfirmProps) {
  const canConfirm = props.estimatedOut !== null && props.minimumOut !== null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Confirm swap">
      <div className="absolute inset-0 bg-[#03070b]/75 backdrop-blur-md" onClick={props.onCancel} />
      <div className="relative card rounded-[28px] w-full max-w-sm p-6 z-10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Confirm swap</h3>
          <button onClick={props.onCancel} aria-label="Cancel" className="p-1 text-zinc-400 hover:text-white rounded-xl transition-colors cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="field rounded-2xl p-4 flex flex-col gap-3">
          <Row label="You sell" value={`${props.sellAmount} ${props.sellSymbol}`} />
          <Row label="You receive (estimate)" value={props.estimatedOut ? `${props.estimatedOut} ${props.buySymbol}` : "Unavailable"} />
          <Row label={`Minimum received (${props.slippagePct}% floor)`} value={props.minimumOut ? `${props.minimumOut} ${props.buySymbol}` : "Unavailable"} />
          <Row label="Route" value={props.route} />
          <Row label="Protocol fee" value={props.protocolFee} />
          <Row label="Network" value="Base" />
        </div>

        {props.slippagePct >= 10 && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              The agent accepts up to {props.slippagePct}% less than the estimate. For a better price protection, use the Swap tab where you set your own slippage.
            </span>
          </div>
        )}
        {!canConfirm && (
          <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-3 text-xs text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Live prices are unavailable right now, so this swap can&apos;t be sent safely. Try again in a moment.</span>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={props.onCancel}
            className="flex-1 h-12 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={props.onConfirm}
            disabled={!canConfirm}
            className="flex-1 h-12 rounded-2xl btn-primary text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Confirm in wallet
          </button>
        </div>
      </div>
    </div>
  );
}
