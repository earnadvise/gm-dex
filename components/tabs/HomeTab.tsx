import { ArrowRight, ArrowRightLeft, Bot, Droplet, Layers, ShieldCheck, Sparkles, TrendingUp, Zap } from "lucide-react";
import { formatUsd } from "@/lib/usePoolStats";
import type { TabId } from "@/components/tabs/types";

interface HomeTabProps {
  setActiveTab: (tab: TabId) => void;
  totalTvlUsd: number | null;
  poolCount: number;
}

export function HomeTab({ setActiveTab, totalTvlUsd, poolCount }: HomeTabProps) {
  return (
    /* Home DEX Landing Overview */
          <div className="w-full max-w-5xl flex flex-col gap-12 py-4">
            {/* Hero Section */}
            <div className="text-center flex flex-col items-center gap-4 max-w-3xl mx-auto pt-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#01C38E]/[0.08] border border-[#01C38E]/20 text-[#01C38E] text-xs font-medium">
                <Sparkles className="h-4 w-4" /> Next-Gen Decentralized Exchange on Base Mainnet
              </div>
              <h1 className="text-[40px] sm:text-6xl font-semibold text-white tracking-[-0.035em] leading-[1.05] text-balance">
                Swap, Provide Liquidity & Build on <span className="bg-gradient-to-r from-[#8af5d3] to-[#01C38E] bg-clip-text text-transparent">Base L2</span>
              </h1>
              <p className="text-base sm:text-lg text-zinc-400 max-w-xl leading-relaxed">
                Powered by Aerodrome V2 liquidity routing, automated 0.1% protocol fee collection to Treasury, and standard Base Builder Code attribution.
              </p>
              
              <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
                <button
                  onClick={() => setActiveTab("swap")}
                  className="btn-primary px-7 h-12 rounded-full text-sm flex items-center gap-2 cursor-pointer active:scale-[0.98]"
                >
                  <ArrowRightLeft className="h-4 w-4" /> Launch Swap
                </button>
                <button
                  onClick={() => setActiveTab("liquidity")}
                  className="px-7 h-12 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-white font-medium text-sm transition-colors flex items-center gap-2 cursor-pointer active:scale-[0.98]"
                >
                  <Droplet className="h-4 w-4 text-[#01C38E]" /> Explore Pools
                </button>
                <button
                  onClick={() => setActiveTab("bridge")}
                  className="px-7 h-12 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-white font-medium text-sm transition-colors flex items-center gap-2 cursor-pointer active:scale-[0.98]"
                >
                  <Layers className="h-4 w-4 text-[#01C38E]" /> Cross-Chain Bridge
                </button>
              </div>
            </div>

            {/* 4 Protocol Stat Banner Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Pool Liquidity</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-white">{formatUsd(totalTvlUsd, { compact: true })}</div>
                <p className="text-[11px] text-zinc-500 mt-1">Across the {poolCount} pools listed here</p>
              </div>

              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <Zap className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Swap Execution Speed</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-[#01C38E]">~2 Seconds</div>
                <p className="text-[11px] text-zinc-500 mt-1">Base block time</p>
              </div>

              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Protocol Fee Rate</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-white">0.1% Fee</div>
                <p className="text-[11px] text-zinc-500 mt-1">Directly to Protocol Treasury</p>
              </div>

              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <Bot className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">AI Trading Copilot</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-white">GM AI v2.0</div>
                <p className="text-[11px] text-zinc-500 mt-1">Conversational Swaps & Audits</p>
              </div>
            </div>

            {/* 3 Core Ecosystem Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card rounded-3xl p-6  flex flex-col justify-between card-hover transition-all">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#01C38E]/10 border border-[#01C38E]/20 flex items-center justify-center text-[#01C38E] mb-4">
                    <ArrowRightLeft className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">Token Swaps</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                    Trade ETH, USDC, EURC, and WETH with onchain quotes and slippage protection. Direct routing through verified fee smart contract with 0.1% treasury collection.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("swap")}
                  className="w-full py-3 rounded-xl bg-white/5 hover:bg-[#01C38E]/10 text-[#01C38E] font-semibold text-xs border border-white/10 card-hover transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  Start Swapping <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="card rounded-3xl p-6  flex flex-col justify-between card-hover transition-all">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#01C38E]/10 border border-[#01C38E]/20 flex items-center justify-center text-[#01C38E] mb-4">
                    <Droplet className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">Liquidity Pools</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                    Deposit paired tokens into Aerodrome vAMM & sAMM pools. Track real-time LP token holdings, pool share %, and withdraw liquidity anytime.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("liquidity")}
                  className="w-full py-3 rounded-xl bg-white/5 hover:bg-[#01C38E]/10 text-[#01C38E] font-semibold text-xs border border-white/10 card-hover transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  Deposit Liquidity <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="card rounded-3xl p-6  flex flex-col justify-between card-hover transition-all">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#01C38E]/10 border border-[#01C38E]/20 flex items-center justify-center text-[#01C38E] mb-4">
                    <Layers className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">Cross-Chain Bridge</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                    Bridge assets between Base and Ethereum, Arbitrum, Optimism, Polygon and more, right inside the app.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("bridge")}
                  className="w-full py-3 rounded-xl bg-white/5 hover:bg-[#01C38E]/10 text-[#01C38E] font-semibold text-xs border border-white/10 card-hover transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  Bridge Tokens <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
  );
}
