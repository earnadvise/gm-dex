import { ExternalLink, History } from "lucide-react";
import type { TxRecord } from "@/lib/useTxHistory";

function timeAgo(timestamp: number): string {
  const seconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

export function TxHistory({ records, onClear }: { records: TxRecord[]; onClear: () => void }) {
  return (
    <div className="card rounded-3xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white text-base flex items-center gap-2">
          <History className="h-4 w-4 text-[#01C38E]" /> Recent Activity
        </h3>
        {records.length > 0 && (
          <button onClick={onClear} className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer">
            Clear
          </button>
        )}
      </div>

      {records.length === 0 ? (
        <p className="text-sm text-zinc-400">
          Your swaps and liquidity changes from this browser will show up here with a Basescan link.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {records.map((r) => (
            <li key={r.hash} className="field rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-white truncate">
                  {r.kind}: <span className="text-zinc-300 font-normal">{r.summary}</span>
                </div>
                <div className="text-xs text-zinc-500">{timeAgo(r.timestamp)}</div>
              </div>
              <a
                href={`https://basescan.org/tx/${r.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1 text-xs text-[#01C38E] hover:text-[#12d9a3] transition-colors"
              >
                Basescan <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
