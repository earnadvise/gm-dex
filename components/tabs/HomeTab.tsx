import { ArrowRight, ArrowRightLeft, Bot, Droplet, KeyRound, Layers, LineChart, ShieldCheck, Sparkles, TrendingUp, Wallet, Zap } from "lucide-react";
import { formatUsd } from "@/lib/usePoolStats";
import { SUPPORTED_TOKENS } from "@/lib/tokens";
import { useTokenPrices } from "@/lib/useTokenPrices";
import { TokenIcon } from "@/components/TokenIcon";
import type { TabId } from "@/components/tabs/types";

interface HomeTabProps {
  setActiveTab: (tab: TabId) => void;
  totalTvlUsd: number | null;
  poolCount: number;
}

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

const STEPS = [
  { icon: Wallet, title: "Connect your wallet", text: "Use Coinbase Wallet, MetaMask or Rabby. Your tokens never leave your wallet until you approve." },
  { icon: LineChart, title: "Compare live quotes", text: "We read prices straight from Aerodrome and Uniswap pools and pick the best route for your swap." },
  { icon: ShieldCheck, title: "Review and confirm", text: "See the minimum you receive, the route and the fee before you sign anything." },
];

const SAFETY = [
  { icon: KeyRound, title: "Exact approvals", text: "Approvals cover only the amount you are swapping, never unlimited spending." },
  { icon: LineChart, title: "Onchain quotes", text: "Amounts come from the pools themselves. No quote means no swap." },
  { icon: Layers, title: "Mainnet-only bridge", text: "Move assets between Base and other major chains without test networks in the way." },
  { icon: Bot, title: "Agent asks first", text: "The AI agent shows every swap and waits for your confirmation." },
];

export function HomeTab({ setActiveTab, totalTvlUsd, poolCount }: HomeTabProps) {
  const { prices, isLive } = useTokenPrices();
  const price = (symbol: string) => (isLive && prices[symbol] ? formatUsd(prices[symbol]) : "--");

  const ticker = [...SUPPORTED_TOKENS, ...SUPPORTED_TOKENS];

  return (
    <div className="w-full max-w-5xl flex flex-col gap-16 py-4">
      {/* Hero */}
      <section className="relative grid lg:grid-cols-[1.15fr_0.85fr] gap-10 items-center pt-2">
        <div className="hero-glow absolute -top-24 -left-24 w-[420px] h-[420px] pointer-events-none" aria-hidden="true" />

        <div className="relative flex flex-col items-center lg:items-start text-center lg:text-left gap-5">
          <div className="reveal inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#01C38E]/[0.08] border border-[#01C38E]/20 text-[#01C38E] text-xs font-medium">
            <Sparkles className="h-4 w-4" /> Next-Gen Decentralized Exchange on Base Mainnet
          </div>
          <h1 className="reveal text-[40px] sm:text-6xl font-semibold text-white tracking-[-0.035em] leading-[1.05] text-balance" style={delay(80)}>
            Swap, Provide Liquidity & Build on{" "}
            <span className="bg-gradient-to-r from-[#8af5d3] to-[#01C38E] bg-clip-text text-transparent">Base L2</span>
          </h1>
          <p className="reveal text-base sm:text-lg text-zinc-400 max-w-xl leading-relaxed" style={delay(160)}>
            Powered by Aerodrome V2 liquidity routing, automated 0.1% protocol fee collection to Treasury, and standard Base Builder Code attribution.
          </p>

          <div className="reveal flex flex-wrap items-center justify-center lg:justify-start gap-3 mt-2" style={delay(240)}>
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

        {/* Live market card: every number comes from the live price feed */}
        <div className="reveal relative float-soft" style={delay(200)}>
          <div className="card rounded-[28px] p-6">
            <div className="flex items-center justify-between mb-5">
              <span className="text-sm font-medium text-white">Live market</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-[#01C38E]" : "bg-zinc-600"}`} />
                {isLive ? "Updating every 15s" : "Waiting for prices"}
              </span>
            </div>
            <ul className="flex flex-col gap-2">
              {[
                { symbol: "ETH", key: "ETH" },
                { symbol: "cbBTC", key: "CBBTC" },
                { symbol: "AERO", key: "AERO" },
                { symbol: "EURC", key: "EURC" },
              ].map((row) => {
                const token = SUPPORTED_TOKENS.find((t) => t.symbol === row.symbol);
                return (
                  <li key={row.symbol} className="field rounded-2xl px-4 py-3 flex items-center justify-between">
                    <span className="flex items-center gap-3">
                      <TokenIcon symbol={row.symbol} image={token?.image} className="w-7 h-7 rounded-full" />
                      <span className="text-sm font-medium text-white">{row.symbol}</span>
                    </span>
                    <span className="text-sm text-zinc-200">{price(row.key)}</span>
                  </li>
                );
              })}
            </ul>
            <button
              onClick={() => setActiveTab("swap")}
              className="btn-primary w-full h-12 rounded-2xl text-sm mt-5 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
            >
              Swap now <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Supported tokens marquee */}
      <section aria-label="Supported tokens" className="marquee overflow-hidden -mx-3.5 sm:mx-0 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="marquee-track gap-3 py-1">
          {ticker.map((t, i) => (
            <div key={`${t.symbol}-${i}`} className="mr-3 flex items-center gap-2 px-4 h-11 rounded-full bg-white/[0.04] border border-white/[0.07]" aria-hidden={i >= SUPPORTED_TOKENS.length}>
              <TokenIcon symbol={t.symbol} image={t.image} className="w-5 h-5 rounded-full" />
              <span className="text-sm text-zinc-200 font-medium">{t.symbol}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Protocol stat cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card rounded-2xl p-5 group card-hover transition-all reveal">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="text-xs font-semibold text-zinc-400">Pool Liquidity</span>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">{formatUsd(totalTvlUsd, { compact: true })}</div>
          <p className="text-[11px] text-zinc-500 mt-1">Across the {poolCount} pools listed here</p>
        </div>

        <div className="card rounded-2xl p-5 group card-hover transition-all reveal" style={delay(80)}>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
              <Zap className="h-5 w-5" />
            </div>
            <span className="text-xs font-semibold text-zinc-400">Swap Execution Speed</span>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-[#01C38E]">~2 Seconds</div>
          <p className="text-[11px] text-zinc-500 mt-1">Base block time</p>
        </div>

        <div className="card rounded-2xl p-5 group card-hover transition-all reveal" style={delay(160)}>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-xs font-semibold text-zinc-400">Protocol Fee Rate</span>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">0.1% Fee</div>
          <p className="text-[11px] text-zinc-500 mt-1">Directly to Protocol Treasury</p>
        </div>

        <div className="card rounded-2xl p-5 group card-hover transition-all reveal" style={delay(240)}>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
              <Bot className="h-5 w-5" />
            </div>
            <span className="text-xs font-semibold text-zinc-400">AI Trading Copilot</span>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">GM AI v2.0</div>
          <p className="text-[11px] text-zinc-500 mt-1">Conversational Swaps & Audits</p>
        </div>
      </section>

      {/* How it works */}
      <section className="flex flex-col gap-8">
        <div className="text-center flex flex-col items-center gap-2">
          <span className="eyebrow">How it works</span>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white tracking-[-0.03em]">Three steps from wallet to swap</h2>
        </div>
        <ol className="grid md:grid-cols-3 gap-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="card rounded-3xl p-6 relative overflow-hidden">
              <span className="absolute -top-3 right-4 text-[88px] leading-none font-semibold text-white/[0.04] select-none" aria-hidden="true">
                {i + 1}
              </span>
              <div className="w-11 h-11 rounded-2xl bg-[#01C38E]/10 border border-[#01C38E]/20 flex items-center justify-center text-[#01C38E] mb-4">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-1.5">{step.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Core ecosystem feature cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card rounded-3xl p-6 flex flex-col justify-between card-hover transition-all">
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

        <div className="card rounded-3xl p-6 flex flex-col justify-between card-hover transition-all">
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

        <div className="card rounded-3xl p-6 flex flex-col justify-between card-hover transition-all">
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
      </section>

      {/* Safety */}
      <section className="flex flex-col gap-8">
        <div className="text-center flex flex-col items-center gap-2">
          <span className="eyebrow">Built to protect you</span>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white tracking-[-0.03em]">Clear numbers, careful defaults</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {SAFETY.map((item) => (
            <div key={item.title} className="field rounded-2xl p-5 flex gap-4 items-start">
              <div className="shrink-0 w-10 h-10 rounded-xl bg-[#01C38E]/10 text-[#01C38E] flex items-center justify-center">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed mt-1">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Closing call to action */}
      <section className="card rounded-[32px] p-8 sm:p-12 relative overflow-hidden text-center flex flex-col items-center gap-4">
        <div className="hero-glow absolute -bottom-40 left-1/2 -translate-x-1/2 w-[560px] h-[420px] pointer-events-none" aria-hidden="true" />
        <h2 className="relative text-3xl sm:text-4xl font-semibold text-white tracking-[-0.03em] text-balance">Ready to say GM to better swaps?</h2>
        <p className="relative text-zinc-400 max-w-md">Connect a wallet, compare live quotes and swap on Base in a few clicks.</p>
        <button
          onClick={() => setActiveTab("swap")}
          className="btn-primary relative px-8 h-12 rounded-full text-sm flex items-center gap-2 cursor-pointer active:scale-[0.98]"
        >
          <ArrowRightLeft className="h-4 w-4" /> Start swapping
        </button>
      </section>
    </div>
  );
}
