import dynamic from "next/dynamic";
import { ExternalLink, Layers, Sparkles, TrendingUp, Zap } from "lucide-react";

// The bridge widget is large and browser-only, so it loads when the Bridge tab opens.
const BridgeWidget = dynamic(() => import("@/components/BridgeWidget"), {
  ssr: false,
  loading: () => (
    <div className="w-full max-w-[480px] h-[420px] card rounded-[28px] flex items-center justify-center text-sm text-zinc-400">
      Loading bridge...
    </div>
  ),
});

export function BridgeTab() {
  return (
    /* Fee-Earning Bridge View */
          <div className="w-full max-w-5xl flex flex-col gap-8 py-2">
            {/* Hero Banner */}
            <div className="text-center flex flex-col items-center gap-3 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#01C38E]/10 border border-[#01C38E]/20 text-[#01C38E] text-xs font-semibold">
                <Layers className="h-3.5 w-3.5" /> Multi-Chain Asset Bridge
              </div>
              <h1 className="text-4xl sm:text-5xl font-semibold text-white tracking-[-0.035em]">
                Bridge To and From Base
              </h1>
              <h2 className="text-2xl sm:text-3xl font-medium bg-gradient-to-r from-[#8af5d3] to-[#01C38E] bg-clip-text text-transparent tracking-[-0.025em]">
                Cross-Chain Liquidity Routing
              </h2>
              <p className="text-zinc-400 text-sm sm:text-base mt-1">
                Move ETH, USDC and other tokens between Base and Ethereum, Arbitrum, Optimism, Polygon and more, without leaving GMDEXAI.
              </p>
            </div>

            {/* 4 Overview Bridge Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <Layers className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Supported Networks</span>
                </div>
                <div className="text-xl font-semibold text-white">Many Chains</div>
                <p className="text-[11px] text-zinc-500 mt-1">Pick any supported chain in the bridge</p>
              </div>

              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <Zap className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Avg. Transfer Time</span>
                </div>
                <div className="text-xl font-semibold text-white">Varies by Route</div>
                <p className="text-[11px] text-zinc-500 mt-1">The bridge shows the time before you confirm</p>
              </div>

              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Treasury Fee Share</span>
                </div>
                <div className="text-xl font-semibold text-[#01C38E]">0.1% Fee</div>
                <p className="text-[11px] text-zinc-500 mt-1">Directly paid to protocol treasury</p>
              </div>

              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Target Chain</span>
                </div>
                <div className="text-xl font-semibold text-white">Base Mainnet</div>
                <p className="text-[11px] text-zinc-500 mt-1">Chain ID: 8453 (Coinbase L2)</p>
              </div>
            </div>

            {/* In-app bridge */}
            <div className="w-full flex flex-col items-center gap-4">
              <BridgeWidget />
              <p className="text-[11px] text-zinc-500 text-center max-w-sm">
                Routes are quoted live by the bridge network. Check the destination chain, token and amount before you confirm in your wallet. Bridge transfers are irreversible once submitted.
              </p>
              <a
                href="https://superbridge.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1.5 transition-colors"
              >
                Prefer the native Base bridge? Open Superbridge <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
  );
}
