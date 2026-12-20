import { ArrowRightLeft, ShieldCheck, TrendingUp, Wallet, Zap } from "lucide-react";
import { TokenIcon } from "@/components/TokenIcon";
import { TxHistory } from "@/components/TxHistory";
import { formatUsd } from "@/lib/usePoolStats";
import type { PortfolioRow } from "@/lib/usePortfolio";
import type { Token } from "@/lib/tokens";
import type { TxRecord } from "@/lib/useTxHistory";

interface PortfolioTabProps {
  isConnected: boolean;
  address?: string;
  portfolio: { rows: PortfolioRow[]; totalUsd: number | null };
  pricesAreLive: boolean;
  allTokens: Token[];
  txRecords: TxRecord[];
  onClearTx: () => void;
  onConnect: () => void;
  onGoSwap: () => void;
}

export function PortfolioTab({ isConnected, address, portfolio, pricesAreLive, allTokens, txRecords, onClearTx, onConnect, onGoSwap }: PortfolioTabProps) {
  return (
    /* Portfolio Tab */
          <div className="w-full max-w-4xl mx-auto flex flex-col gap-6">
            {/* Header / Net Worth Banner */}
            <div className="bg-gradient-to-r from-[#080d12] via-[#131c31] to-[#080d12] border border-white/[0.08] rounded-3xl p-6 sm:p-8 backdrop-blur-2xl shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#01C38E]/10 rounded-full blur-3xl pointer-events-none" />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Total Portfolio Value</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#01C38E]/20 text-[#01C38E] border border-[#01C38E]/30">
                    {pricesAreLive ? "Live prices" : "Prices unavailable"}
                  </span>
                </div>
                <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-white tracking-tight">
                  {isConnected ? formatUsd(portfolio.totalUsd) : "$0.00"}
                </div>
                <div className="text-xs text-zinc-500 mt-1 font-mono">
                  {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "Connect Wallet to View Assets"} • Base Mainnet (8453)
                </div>
              </div>

              {!isConnected ? (
                <button
                  onClick={() => onConnect()}
                  className="px-6 py-3 rounded-2xl btn-primary font-semibold text-xs transition-all shadow-none flex items-center gap-2 cursor-pointer"
                >
                  <Wallet className="h-4 w-4" /> Connect Wallet
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onGoSwap()}
                    className="px-5 py-2.5 rounded-2xl btn-primary font-semibold text-xs transition-all shadow-none flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" /> Swap
                  </button>
                </div>
              )}
            </div>

            {/* Portfolio Insights Card */}
            <div className="bg-gradient-to-br from-[#01C38E]/10 via-[#0c1322] to-[#080d12] border border-[#01C38E]/30 rounded-3xl p-6 backdrop-blur-2xl shadow-xl flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-[#01C38E]/20 text-[#01C38E]">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white text-base">Portfolio Insights</h3>
                    <p className="text-xs text-zinc-400">Your wallet at a glance</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl field flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#01C38E]">
                    <TrendingUp className="h-3.5 w-3.5" /> Yield Opportunity
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Deploy unpooled USDC/EURC into Aerodrome StableSwap to earn automated 0.1% deposit yield.
                  </p>
                </div>
                <div className="p-4 rounded-2xl field flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#01C38E]" /> Self-Custody
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Your tokens stay in your wallet. Nothing moves until you approve a transaction, so review each one before you confirm.
                  </p>
                </div>
                <div className="p-4 rounded-2xl field flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Zap className="h-3.5 w-3.5 text-[#01C38E]" /> Speed &amp; Fees
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Base confirms blocks in about 2 seconds, and your wallet shows the exact network fee before you confirm.
                  </p>
                </div>
              </div>
            </div>

            {/* Token Asset Balances Table */}
            <div className="card rounded-3xl p-6 backdrop-blur-2xl shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white text-base">Token Balances</h3>
                <span className="text-xs text-zinc-500">{allTokens.length} Tokens Tracked</span>
              </div>

              <div className="space-y-2">
                {allTokens.map((t) => (
                  <div key={`port-${t.symbol}`} className="flex items-center justify-between p-3.5 rounded-2xl field hover:border-white/10 transition-all">
                    <div className="flex items-center gap-3">
                      <TokenIcon symbol={t.symbol} image={t.image} className="w-8 h-8 rounded-full" />
                      <div>
                        <div className="font-semibold text-white text-sm">{t.symbol}</div>
                        <div className="text-xs text-zinc-500">{t.name}</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-semibold text-white text-sm">
                        {isConnected
                          ? (portfolio.rows.find((r) => r.symbol === t.symbol)?.amount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 4 })
                          : "0"} {t.symbol}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {isConnected ? formatUsd(portfolio.rows.find((r) => r.symbol === t.symbol)?.usd ?? null) : "$0.00"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {isConnected && <TxHistory records={txRecords} onClear={onClearTx} />}
          </div>
  );
}
