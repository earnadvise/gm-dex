"use client";

import { useState, useEffect, useRef } from "react";
import { useAccount, useConnect, useDisconnect, useSendTransaction, useReadContract, useWriteContract, useSwitchChain, useBalance, usePublicClient } from "wagmi";
import { encodeFunctionData, Hex } from "viem";
import { appendBuilderCode, BUILDER_CODE } from "@/lib/builderCode";
import { SUPPORTED_TOKENS, type Token } from "@/lib/tokens";
import { TokenIcon } from "@/components/TokenIcon";
import { AIAgentCopilot } from "@/components/AIAgentCopilot";
import { AIAgentTerminal } from "@/components/AIAgentTerminal";

import { useTokenPrices } from "@/lib/useTokenPrices";
import { usePoolStats, formatUsd, formatShare } from "@/lib/usePoolStats";
import { usePortfolio } from "@/lib/usePortfolio";
import { parseAmt, fmtAmt } from "@/lib/amounts";
import { useTxHistory } from "@/lib/useTxHistory";
import { SwapDetails } from "@/components/SwapDetails";
import { TxHistory } from "@/components/TxHistory";
import { PriceChart } from "@/components/PriceChart";
import { HomeTab } from "@/components/tabs/HomeTab";
import { BridgeTab } from "@/components/tabs/BridgeTab";
import { PortfolioTab } from "@/components/tabs/PortfolioTab";
import {
  ArrowRightLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Sun,
  User,
  Wallet,
  X,
  Check,
  AlertCircle,
  Loader2,
  TrendingUp,
  BarChart3,
  Layers,
  Zap,
  Droplet,
  ShieldCheck,
  Settings,
  Search,
  Plus,
  Trash2,
  Bot,
  Terminal,
  History,
} from "lucide-react";

// ─── Wallet Button ───────────────────────────────────────────────────────────
function WalletButton({ onConnectClick }: { onConnectClick: () => void }) {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const short = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";

  if (isConnected) {
    return (
      <div className="relative" ref={dropRef}>
        <button
          onClick={() => setShowDropdown((v) => !v)}
          className="flex items-center gap-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-white font-medium rounded-full pl-1.5 pr-4 h-10 transition-colors duration-200 cursor-pointer"
        >
          <div className="h-7 w-7 rounded-full bg-[#01C38E] flex items-center justify-center">
            <User className="h-3.5 w-3.5 text-[#03150f]" />
          </div>
          <span className="text-sm font-mono tracking-tight">{short}</span>
        </button>
        {showDropdown && (
          <div className="card absolute right-0 mt-2 w-52 rounded-2xl z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10">
              <p className="text-xs text-zinc-500">Connected</p>
              <p className="text-sm text-white font-mono mt-0.5">{short}</p>
            </div>
            <button
              onClick={() => { disconnect(); setShowDropdown(false); }}
              className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-white/5 transition-colors"
            >
              Disconnect
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={onConnectClick}
      className="btn-primary flex items-center gap-2 rounded-full px-5 h-10 text-sm cursor-pointer active:scale-[0.98]"
    >
      <Wallet className="h-4 w-4" />
      Connect Wallet
    </button>
  );
}

const WETH = "0x4200000000000000000000000000000000000006";
const UNISWAP_V2_ROUTER = "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24" as `0x${string}`;
const GM_DEX_ROUTER = "0x9dc3BBdB8817309ba42b79cc357EC6Be47030B70" as `0x${string}`;
const GM_DEX_LIQUIDITY = "0x379bB6CBd151c8A9C3da6e534E46356e17b14572" as `0x${string}`;
const AERO_ROUTER = "0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43" as `0x${string}`;
const AERO_FACTORY = "0x420DD381b31aEf6683db6B902084cB0FFECe40Da" as `0x${string}`;
const SWAP_ROUTER_02 = "0x2626664c2603336E57B271c5C0b26F421741e481" as `0x${string}`;
const QUOTER_V2 = "0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a" as `0x${string}`;

const QUOTER_V2_ABI = [
  {
    inputs: [
      {
        components: [
          { name: "tokenIn", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "amountIn", type: "uint256" },
          { name: "fee", type: "uint24" },
          { name: "sqrtPriceLimitX96", type: "uint160" },
        ],
        name: "params",
        type: "tuple",
      },
    ],
    name: "quoteExactInputSingle",
    outputs: [
      { name: "amountOut", type: "uint256" },
      { name: "sqrtPriceX96After", type: "uint160" },
      { name: "initializedTicksCrossed", type: "uint32" },
      { name: "gasEstimate", type: "uint256" },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;

const SWAP_ROUTER_02_ABI = [
  {
    inputs: [
      {
        components: [
          { name: "tokenIn", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "fee", type: "uint24" },
          { name: "recipient", type: "address" },
          { name: "amountIn", type: "uint256" },
          { name: "amountOutMinimum", type: "uint256" },
          { name: "sqrtPriceLimitX96", type: "uint160" },
        ],
        name: "params",
        type: "tuple",
      },
    ],
    name: "exactInputSingle",
    outputs: [{ name: "amountOut", type: "uint256" }],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [
      { name: "amountMinimum", type: "uint256" },
      { name: "recipient", type: "address" },
    ],
    name: "unwrapWETH9",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ name: "data", type: "bytes[]" }],
    name: "multicall",
    outputs: [{ name: "results", type: "bytes[]" }],
    stateMutability: "payable",
    type: "function",
  },
] as const;

const AERO_ROUTER_ABI = [
  {
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      {
        components: [
          { name: "from", type: "address" },
          { name: "to", type: "address" },
          { name: "stable", type: "bool" },
          { name: "factory", type: "address" },
        ],
        name: "routes",
        type: "tuple[]",
      },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "swapExactTokensForTokens",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "amountOutMin", type: "uint256" },
      {
        components: [
          { name: "from", type: "address" },
          { name: "to", type: "address" },
          { name: "stable", type: "bool" },
          { name: "factory", type: "address" },
        ],
        name: "routes",
        type: "tuple[]",
      },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "swapExactETHForTokens",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      {
        components: [
          { name: "from", type: "address" },
          { name: "to", type: "address" },
          { name: "stable", type: "bool" },
          { name: "factory", type: "address" },
        ],
        name: "routes",
        type: "tuple[]",
      },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "swapExactTokensForETH",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "amountIn", type: "uint256" },
      {
        components: [
          { name: "from", type: "address" },
          { name: "to", type: "address" },
          { name: "stable", type: "bool" },
          { name: "factory", type: "address" },
        ],
        name: "routes",
        type: "tuple[]",
      },
    ],
    name: "getAmountsOut",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { name: "tokenA", type: "address" },
      { name: "tokenB", type: "address" },
      { name: "stable", type: "bool" },
      { name: "amountADesired", type: "uint256" },
      { name: "amountBDesired", type: "uint256" },
      { name: "amountAMin", type: "uint256" },
      { name: "amountBMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "addLiquidity",
    outputs: [
      { name: "amountA", type: "uint256" },
      { name: "amountB", type: "uint256" },
      { name: "liquidity", type: "uint256" },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "token", type: "address" },
      { name: "stable", type: "bool" },
      { name: "amountTokenDesired", type: "uint256" },
      { name: "amountTokenMin", type: "uint256" },
      { name: "amountETHMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "addLiquidityETH",
    outputs: [
      { name: "amountToken", type: "uint256" },
      { name: "amountETH", type: "uint256" },
      { name: "liquidity", type: "uint256" },
    ],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [
      { name: "tokenA", type: "address" },
      { name: "tokenB", type: "address" },
      { name: "stable", type: "bool" },
      { name: "liquidity", type: "uint256" },
      { name: "amountAMin", type: "uint256" },
      { name: "amountBMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "removeLiquidity",
    outputs: [
      { name: "amountA", type: "uint256" },
      { name: "amountB", type: "uint256" },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "token", type: "address" },
      { name: "stable", type: "bool" },
      { name: "liquidity", type: "uint256" },
      { name: "amountTokenMin", type: "uint256" },
      { name: "amountETHMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "removeLiquidityETH",
    outputs: [
      { name: "amountToken", type: "uint256" },
      { name: "amountETH", type: "uint256" },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;

const ERC20_ABI = [
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }],
    name: "approve",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }],
    name: "allowance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "symbol",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "name",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "decimals",
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

const ROUTER_ABI = [
  {
    inputs: [{ name: "amountIn", type: "uint256" }, { name: "path", type: "address[]" }],
    name: "getAmountsOut",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "swapExactETHForTokens",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "swapExactTokensForETH",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "swapExactTokensForTokens",
    outputs: [{ name: "amounts", type: "uint256[]" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "tokenA", type: "address" },
      { name: "tokenB", type: "address" },
      { name: "amountADesired", type: "uint256" },
      { name: "amountBDesired", type: "uint256" },
      { name: "amountAMin", type: "uint256" },
      { name: "amountBMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "addLiquidity",
    outputs: [
      { name: "amountA", type: "uint256" },
      { name: "amountB", type: "uint256" },
      { name: "liquidity", type: "uint256" },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "token", type: "address" },
      { name: "amountTokenDesired", type: "uint256" },
      { name: "amountTokenMin", type: "uint256" },
      { name: "amountETHMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    name: "addLiquidityETH",
    outputs: [
      { name: "amountToken", type: "uint256" },
      { name: "amountETH", type: "uint256" },
      { name: "liquidity", type: "uint256" },
    ],
    stateMutability: "payable",
    type: "function",
  },
] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const ALLOWED_WALLETS = ["coinbase", "metamask", "rabby", "injected"];

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Home() {
  const { address, isConnected, chain } = useAccount();
  const { switchChain } = useSwitchChain();
  const { connectors, connect, isPending: isConnectPending } = useConnect();

  // Connect Modal state
  const [showConnectModal, setShowConnectModal] = useState(false);

  // Filter connectors to clean Coinbase, MetaMask, and Injected (only if window.ethereum exists)
  const filteredConnectors = connectors.filter((c) => {
    const id = c.id.toLowerCase();
    const name = c.name.toLowerCase();
    const isCoinbase = id.includes("coinbase") || name.includes("coinbase");
    const isMetaMask = id.includes("metamask") || name.includes("metamask");
    const isInjected = id.includes("injected") || id.includes("rabby") || name.includes("injected") || name.includes("rabby");

    if (isCoinbase || isMetaMask) return true;
    if (isInjected) {
      return typeof window !== "undefined" && typeof (window as unknown as Record<string, unknown>).ethereum !== "undefined";
    }
    return false;
  });

  // Dedupe by normalized category
  const seen = new Set<string>();
  const uniqueConnectors = filteredConnectors.filter((c) => {
    const id = c.id.toLowerCase();
    const name = c.name.toLowerCase();
    
    const key = (id.includes("coinbase") || name.includes("coinbase")) ? "coinbase" :
                (id.includes("metamask") || name.includes("metamask")) ? "metamask" : "injected";

    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Tabs: 'home', 'swap', 'liquidity', 'bridge', 'portfolio', or 'ai-agent'
  const [activeTab, setActiveTab] = useState<"home" | "swap" | "liquidity" | "bridge" | "portfolio" | "ai-agent">("home");

  // Slippage & Settings State (Option 4)
  const [slippage, setSlippage] = useState<number>(0.5); // Default 0.5%
  const [customSlippage, setCustomSlippage] = useState("");
  const [deadlineMinutes, setDeadlineMinutes] = useState<number>(20); // Default 20 mins
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Price Chart State (Option 1)
  const [showChart, setShowChart] = useState(true);

  const getChartEmbedUrl = () => {
    const targetToken = outputToken.address ? outputToken : inputToken.address ? inputToken : SUPPORTED_TOKENS[1];
    const tokenAddr = targetToken.address || "0x4200000000000000000000000000000000000006";
    return `https://dexscreener.com/base/${tokenAddr}?embed=1&theme=dark&trades=0&info=0`;
  };

  // Custom Token & Token Modal State (Option 3)
  const [tokenSearchQuery, setTokenSearchQuery] = useState("");
  const [customTokens, setCustomTokens] = useState<Token[]>([]);
  const [tokenModalTarget, setTokenModalTarget] = useState<"input" | "output" | "poolA" | "poolB" | null>(null);

  // Load custom tokens from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("gm_dex_custom_tokens");
      if (saved) {
        setCustomTokens(JSON.parse(saved));
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const allTokens = [...SUPPORTED_TOKENS, ...customTokens.filter(ct => !SUPPORTED_TOKENS.some(st => st.address.toLowerCase() === ct.address.toLowerCase()))];

  // Custom Token Address Lookup Hooks (Option 3)
  const isAddressSearch = tokenSearchQuery.startsWith("0x") && tokenSearchQuery.length === 42;
  const searchAddr = isAddressSearch ? (tokenSearchQuery as `0x${string}`) : undefined;

  const { data: customSymbol } = useReadContract({
    address: searchAddr,
    abi: ERC20_ABI,
    functionName: "symbol",
    query: { enabled: !!searchAddr },
  });

  const { data: customName } = useReadContract({
    address: searchAddr,
    abi: ERC20_ABI,
    functionName: "name",
    query: { enabled: !!searchAddr },
  });

  const { data: customDecimals } = useReadContract({
    address: searchAddr,
    abi: ERC20_ABI,
    functionName: "decimals",
    query: { enabled: !!searchAddr },
  });

  const handleImportToken = (newTok: Token) => {
    const updated = [...customTokens, newTok];
    setCustomTokens(updated);
    try {
      localStorage.setItem("gm_dex_custom_tokens", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    if (newTok.address) {
      fetchCustomTokenPrice(newTok.address);
    }
    if (tokenModalTarget === "input") setInputToken(newTok);
    if (tokenModalTarget === "output") setOutputToken(newTok);
    if (tokenModalTarget === "poolA") setPoolTokenA(newTok);
    if (tokenModalTarget === "poolB") setPoolTokenB(newTok);
    setTokenModalTarget(null);
    setTokenSearchQuery("");
  };

  const handleRemoveCustomToken = (tokAddress: string) => {
    const updated = customTokens.filter(t => t.address.toLowerCase() !== tokAddress.toLowerCase());
    setCustomTokens(updated);
    try {
      localStorage.setItem("gm_dex_custom_tokens", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Swap state
  const [amount, setAmount] = useState("");
  const [inputToken, setInputToken] = useState(SUPPORTED_TOKENS[0]); // ETH
  const [outputToken, setOutputToken] = useState(SUPPORTED_TOKENS[1]); // USDC
  const [showInputDD, setShowInputDD] = useState(false);
  const [showOutputDD, setShowOutputDD] = useState(false);
  const [error, setError] = useState("");
  const [txHash, setTxHash] = useState("");

  // Pool state
  const [poolAmountA, setPoolAmountA] = useState("");
  const [poolAmountB, setPoolAmountB] = useState("");
  const [poolTokenA, setPoolTokenA] = useState(SUPPORTED_TOKENS[0]); // ETH
  const [poolTokenB, setPoolTokenB] = useState(SUPPORTED_TOKENS[1]); // USDC
  const [showPoolADD, setShowPoolADD] = useState(false);
  const [showPoolBDD, setShowPoolBDD] = useState(false);
  const [activeInput, setActiveInput] = useState<"A" | "B" | null>(null);
  const [liquidityMode, setLiquidityMode] = useState<"add" | "remove">("add");
  const [removeLpAmount, setRemoveLpAmount] = useState("");
  const [showPoolModal, setShowPoolModal] = useState(false);

  // Bridge state
  const [bridgeFromChain, setBridgeFromChain] = useState("1"); // Ethereum Mainnet
  const [bridgeToken, setBridgeToken] = useState("ETH");
  const [bridgeAmount, setBridgeAmount] = useState("");

  // User Balance (Swap)
  const { data: balanceData, refetch: refetchBalance } = useBalance({
    address: address,
    token: inputToken.address ? (inputToken.address as `0x${string}`) : undefined,
    query: { refetchInterval: 2000 },
  });

  const handleMax = () => {
    if (!balanceData) return;
    setError("");
    setTxHash("");
    if (!inputToken.address) {
      // ETH: Reserve 0.0005 ETH for gas, or 90% of balance if balance is small
      const gasBuffer = 500000000000000n; // 0.0005 ETH
      let maxVal = 0n;
      if (balanceData.value > gasBuffer * 2n) {
        maxVal = balanceData.value - gasBuffer;
      } else {
        maxVal = (balanceData.value * 9n) / 10n;
      }
      setAmount(fmtAmt(maxVal, inputToken.decimals));
    } else {
      // ERC20: Set full balance
      setAmount(fmtAmt(balanceData.value, inputToken.decimals));
    }
  };

  // User Balances (Pool)
  const { data: balanceDataA, refetch: refetchBalanceA } = useBalance({
    address: address,
    token: poolTokenA.address ? (poolTokenA.address as `0x${string}`) : undefined,
    query: { refetchInterval: 2000 },
  });

  const { data: balanceDataB, refetch: refetchBalanceB } = useBalance({
    address: address,
    token: poolTokenB.address ? (poolTokenB.address as `0x${string}`) : undefined,
    query: { refetchInterval: 2000 },
  });

  const handleMaxPoolA = () => {
    if (!balanceDataA) return;
    setActiveInput("A");
    let valStr = "";
    if (!poolTokenA.address) {
      const reserve = 5000000000000000n; // 0.005 ETH gas buffer
      const maxVal = balanceDataA.value > reserve ? balanceDataA.value - reserve : 0n;
      valStr = fmtAmt(maxVal, poolTokenA.decimals);
    } else {
      valStr = fmtAmt(balanceDataA.value, poolTokenA.decimals);
    }
    setPoolAmountA(valStr);

    if (poolReserves && poolReserves[0] > 0n && poolReserves[1] > 0n) {
      const [reserveA, reserveB] = poolReserves;
      const amtAWei = parseAmt(valStr, poolTokenA.decimals);
      const amtBWei = (amtAWei * reserveB) / reserveA;
      setPoolAmountB(fmtAmt(amtBWei, poolTokenB.decimals));
    }
  };

  const handleMaxPoolB = () => {
    if (!balanceDataB) return;
    setActiveInput("B");
    let valStr = "";
    if (!poolTokenB.address) {
      const reserve = 5000000000000000n; // 0.005 ETH gas buffer
      const maxVal = balanceDataB.value > reserve ? balanceDataB.value - reserve : 0n;
      valStr = fmtAmt(maxVal, poolTokenB.decimals);
    } else {
      valStr = fmtAmt(balanceDataB.value, poolTokenB.decimals);
    }
    setPoolAmountB(valStr);

    if (poolReserves && poolReserves[0] > 0n && poolReserves[1] > 0n) {
      const [reserveA, reserveB] = poolReserves;
      const amtBWei = parseAmt(valStr, poolTokenB.decimals);
      const amtAWei = (amtBWei * reserveA) / reserveB;
      setPoolAmountA(fmtAmt(amtAWei, poolTokenA.decimals));
    }
  };

  // Close dropdowns on outside click
  const inputDDRef = useRef<HTMLDivElement>(null);
  const outputDDRef = useRef<HTMLDivElement>(null);
  const poolADDRef = useRef<HTMLDivElement>(null);
  const poolBDDRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (inputDDRef.current && !inputDDRef.current.contains(e.target as Node)) setShowInputDD(false);
      if (outputDDRef.current && !outputDDRef.current.contains(e.target as Node)) setShowOutputDD(false);
      if (poolADDRef.current && !poolADDRef.current.contains(e.target as Node)) setShowPoolADD(false);
      if (poolBDDRef.current && !poolBDDRef.current.contains(e.target as Node)) setShowPoolBDD(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const amountWei = parseAmt(amount, inputToken.decimals);
  const USDC_ADDR = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as `0x${string}`;

  // Candidate paths for Base L2 liquidity routing
  const pathDirect: `0x${string}`[] = [
    (inputToken.address || WETH) as `0x${string}`,
    (outputToken.address || WETH) as `0x${string}`,
  ];
  const pathUSDC: `0x${string}`[] = [
    (inputToken.address || WETH) as `0x${string}`,
    USDC_ADDR,
    (outputToken.address || WETH) as `0x${string}`,
  ];
  const pathWETH: `0x${string}`[] = [
    (inputToken.address || WETH) as `0x${string}`,
    WETH as `0x${string}`,
    (outputToken.address || WETH) as `0x${string}`,
  ];

  // Aerodrome Route builder
  const getAeroRoutes = (pathAddresses: `0x${string}`[]) => {
    const routes = [];
    for (let i = 0; i < pathAddresses.length - 1; i++) {
      const from = pathAddresses[i];
      const to = pathAddresses[i + 1];
      const fromSym = [inputToken, outputToken].find(t => (t.address || WETH).toLowerCase() === from.toLowerCase())?.symbol;
      const toSym = [inputToken, outputToken].find(t => (t.address || WETH).toLowerCase() === to.toLowerCase())?.symbol;
      const isStablePair = (fromSym === "USDC" && toSym === "EURC") || (fromSym === "EURC" && toSym === "USDC") ||
                           (fromSym === "USDC" && toSym === "USDT") || (fromSym === "USDT" && toSym === "USDC");
      routes.push({
        from,
        to,
        stable: isStablePair,
        factory: AERO_FACTORY,
      });
    }
    return routes;
  };

  const aeroRoutesDirect = getAeroRoutes(pathDirect);
  const aeroRoutesUSDC = getAeroRoutes(pathUSDC);
  const aeroRoutesWETH = getAeroRoutes(pathWETH);

  // Aerodrome Router Quotes (Direct, USDC-hop, WETH-hop)
  const { data: amountsOutAeroDirect, isLoading: isQuoteLoadingAeroDirect } = useReadContract({
    address: AERO_ROUTER,
    abi: AERO_ROUTER_ABI,
    functionName: "getAmountsOut",
    args: amountWei > 0n ? [amountWei, aeroRoutesDirect] : undefined,
    query: { enabled: amountWei > 0n },
  });

  const { data: amountsOutAeroUSDC, isLoading: isQuoteLoadingAeroUSDC } = useReadContract({
    address: AERO_ROUTER,
    abi: AERO_ROUTER_ABI,
    functionName: "getAmountsOut",
    args: amountWei > 0n && !!inputToken.address && !!outputToken.address ? [amountWei, aeroRoutesUSDC] : undefined,
    query: { enabled: amountWei > 0n && !!inputToken.address && !!outputToken.address },
  });

  const { data: amountsOutAeroWETH, isLoading: isQuoteLoadingAeroWETH } = useReadContract({
    address: AERO_ROUTER,
    abi: AERO_ROUTER_ABI,
    functionName: "getAmountsOut",
    args: amountWei > 0n && !!inputToken.address && !!outputToken.address ? [amountWei, aeroRoutesWETH] : undefined,
    query: { enabled: amountWei > 0n && !!inputToken.address && !!outputToken.address },
  });

  // Check if swapping standard grant-supported tokens (ETH, WETH, USDC, USDT, EURC, cbBTC)
  const GRANT_TOKENS = ["ETH", "WETH", "USDC", "USDT", "EURC", "CBBTC"];
  const isGrantSwap = GRANT_TOKENS.includes(inputToken.symbol.toUpperCase()) &&
                      GRANT_TOKENS.includes(outputToken.symbol.toUpperCase());

  // Uniswap V2 Router Quotes (Input after 0.1% GM_DEX_ROUTER fee)
  const uniInputWei = (amountWei * 9990n) / 10000n;
  const { data: amountsOutUniDirect, isLoading: isQuoteLoadingUni } = useReadContract({
    address: UNISWAP_V2_ROUTER,
    abi: ROUTER_ABI,
    functionName: "getAmountsOut",
    args: uniInputWei > 0n && isGrantSwap ? [uniInputWei, pathDirect] : undefined,
    query: { enabled: uniInputWei > 0n && isGrantSwap },
  });

  // Uniswap V3 Router Quotes via QuoterV2 (Fee 500 = 0.05%, Fee 3000 = 0.3%)
  const v3InAddr = (inputToken.address || WETH) as `0x${string}`;
  const v3OutAddr = (outputToken.address || WETH) as `0x${string}`;

  const { data: quoteV3_500, isLoading: isQuoteLoadingV3_500 } = useReadContract({
    address: QUOTER_V2,
    abi: QUOTER_V2_ABI,
    functionName: "quoteExactInputSingle",
    args: amountWei > 0n && v3InAddr.toLowerCase() !== v3OutAddr.toLowerCase() ? [{
      tokenIn: v3InAddr,
      tokenOut: v3OutAddr,
      amountIn: amountWei,
      fee: 500,
      sqrtPriceLimitX96: 0n,
    }] : undefined,
    query: { enabled: amountWei > 0n && v3InAddr.toLowerCase() !== v3OutAddr.toLowerCase() },
  });

  const { data: quoteV3_3000, isLoading: isQuoteLoadingV3_3000 } = useReadContract({
    address: QUOTER_V2,
    abi: QUOTER_V2_ABI,
    functionName: "quoteExactInputSingle",
    args: amountWei > 0n && v3InAddr.toLowerCase() !== v3OutAddr.toLowerCase() ? [{
      tokenIn: v3InAddr,
      tokenOut: v3OutAddr,
      amountIn: amountWei,
      fee: 3000,
      sqrtPriceLimitX96: 0n,
    }] : undefined,
    query: { enabled: amountWei > 0n && v3InAddr.toLowerCase() !== v3OutAddr.toLowerCase() },
  });

  const outV3_500 = quoteV3_500 ? (quoteV3_500 as [bigint])[0] : 0n;
  const outV3_3000 = quoteV3_3000 ? (quoteV3_3000 as [bigint])[0] : 0n;
  const bestV3Fee: 500 | 3000 = outV3_500 >= outV3_3000 ? 500 : 3000;
  const outUniV3 = outV3_500 >= outV3_3000 ? outV3_500 : outV3_3000;

  const outAeroDirect = amountsOutAeroDirect ? (amountsOutAeroDirect as bigint[])[amountsOutAeroDirect.length - 1] : 0n;
  const outAeroUSDC = amountsOutAeroUSDC ? (amountsOutAeroUSDC as bigint[])[amountsOutAeroUSDC.length - 1] : 0n;
  const outAeroWETH = amountsOutAeroWETH ? (amountsOutAeroWETH as bigint[])[amountsOutAeroWETH.length - 1] : 0n;
  const outUniDirect = amountsOutUniDirect ? (amountsOutUniDirect as bigint[])[amountsOutUniDirect.length - 1] : 0n;

  // Determine best Aerodrome path & output
  let bestAeroVal = 0n;
  let bestAeroRoutes = aeroRoutesDirect;
  let bestAeroPath = pathDirect;

  if (outAeroDirect > bestAeroVal) {
    bestAeroVal = outAeroDirect;
    bestAeroRoutes = aeroRoutesDirect;
    bestAeroPath = pathDirect;
  }
  if (outAeroUSDC > bestAeroVal) {
    bestAeroVal = outAeroUSDC;
    bestAeroRoutes = aeroRoutesUSDC;
    bestAeroPath = pathUSDC;
  }
  if (outAeroWETH > bestAeroVal) {
    bestAeroVal = outAeroWETH;
    bestAeroRoutes = aeroRoutesWETH;
    bestAeroPath = pathWETH;
  }
  if (bestAeroVal === 0n) {
    const inIsUsdc = inputToken.address?.toLowerCase() === USDC_ADDR.toLowerCase();
    const outIsUsdc = outputToken.address?.toLowerCase() === USDC_ADDR.toLowerCase();
    bestAeroPath = inIsUsdc || outIsUsdc ? pathDirect : pathUSDC;
    bestAeroRoutes = inIsUsdc || outIsUsdc ? aeroRoutesDirect : aeroRoutesUSDC;
  }

  // Tri-DEX Smart-Routing decision:
  // 1. Grant tokens with on-chain Uniswap V2 liquidity -> GM_DEX_ROUTER (grant compliance + 0.1% treasury fee)
  // 2. Aerodrome V2 if it has best liquidity -> AERO_ROUTER
  // 3. Uniswap V3 if it has best liquidity (e.g. AXIS, meme tokens) -> SWAP_ROUTER_02
  let targetRouter: `0x${string}`;
  let outWei: bigint = 0n;
  let activeRouterType: "GRANT" | "AERO" | "UNIV3" = "AERO";

  if (isGrantSwap && outUniDirect > 0n) {
    activeRouterType = "GRANT";
    targetRouter = GM_DEX_ROUTER;
    outWei = outUniDirect;
  } else if (bestAeroVal >= outUniV3 && bestAeroVal > 0n) {
    activeRouterType = "AERO";
    targetRouter = AERO_ROUTER;
    outWei = bestAeroVal;
  } else if (outUniV3 > 0n) {
    activeRouterType = "UNIV3";
    targetRouter = SWAP_ROUTER_02;
    outWei = outUniV3;
  } else {
    activeRouterType = "AERO";
    targetRouter = AERO_ROUTER;
    outWei = 0n;
  }

  const path = activeRouterType === "GRANT" ? pathDirect : bestAeroPath;
  const isQuoteLoading = isQuoteLoadingUni || isQuoteLoadingAeroDirect || isQuoteLoadingV3_500;

  const { prices: livePrices, isLive: pricesAreLive, fetchCustomTokenPrice } = useTokenPrices();
  const { records: txRecords, addRecord: addTxRecord, clear: clearTxRecords } = useTxHistory(address);
  const portfolio = usePortfolio(isConnected ? address : undefined, allTokens, balanceData?.formatted, livePrices, pricesAreLive);

  // Auto-fetch real-time USD price from DexScreener for any imported/custom token
  useEffect(() => {
    if (inputToken.address && !livePrices[inputToken.address.toLowerCase()]) {
      fetchCustomTokenPrice(inputToken.address);
    }
    if (outputToken.address && !livePrices[outputToken.address.toLowerCase()]) {
      fetchCustomTokenPrice(outputToken.address);
    }
  }, [inputToken.address, outputToken.address, livePrices, fetchCustomTokenPrice]);

  const getEstimatedQuote = (): bigint => {
    if (outWei > 0n) return outWei;
    if (amountWei === 0n) return 0n;

    const inAddr = inputToken.address ? inputToken.address.toLowerCase() : "";
    const outAddr = outputToken.address ? outputToken.address.toLowerCase() : "";
    const inSym = inputToken.symbol.toUpperCase();
    const outSym = outputToken.symbol.toUpperCase();

    const rateInUsd = (inAddr && livePrices[inAddr]) || livePrices[inSym] || livePrices[inSym === "WETH" ? "ETH" : inSym] || (inputToken.symbol === "ETH" ? 1885 : 0);
    const rateOutUsd = (outAddr && livePrices[outAddr]) || livePrices[outSym] || livePrices[outSym === "WETH" ? "ETH" : outSym] || (outputToken.symbol === "ETH" ? 1885 : 0);

    // If real USD price is missing for either token, return 0n (NEVER default to 1.0 = 1.0)
    if (!rateInUsd || !rateOutUsd || rateInUsd <= 0 || rateOutUsd <= 0) return 0n;

    const inAmtNumber = Number(amountWei) / (10 ** inputToken.decimals);
    const outAmtNumber = (inAmtNumber * rateInUsd) / rateOutUsd;

    return parseAmt(outAmtNumber.toFixed(outputToken.decimals), outputToken.decimals);
  };

  const finalOutWei = outWei > 0n ? outWei : getEstimatedQuote();
  const rawDisplayOut = finalOutWei > 0n ? fmtAmt(finalOutWei, outputToken.decimals) : "";
  const displayOut = rawDisplayOut ? parseFloat(rawDisplayOut).toFixed(6).replace(/\.?0+$/, "") : "";

  // Cost breakdown shown under the swap card. Display only: it never feeds the transaction.
  const detailSlippage = customSlippage && !isNaN(Number(customSlippage)) ? Number(customSlippage) : slippage;
  const hasOnchainQuote = outWei > 0n;
  const fmtNum = (n: number) => (n >= 1000 ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : Number(n.toPrecision(6)).toString());
  const livePriceOf = (t: { address: string; symbol: string }): number | undefined => {
    if (!pricesAreLive) return undefined;
    const sym = t.symbol.toUpperCase();
    return (t.address && livePrices[t.address.toLowerCase()]) || livePrices[sym] || livePrices[sym === "WETH" ? "ETH" : sym] || undefined;
  };
  const inAmtNum = amountWei > 0n ? Number(fmtAmt(amountWei, inputToken.decimals)) : 0;
  const outAmtNum = finalOutWei > 0n ? Number(fmtAmt(finalOutWei, outputToken.decimals)) : 0;
  const detailInPrice = livePriceOf(inputToken);
  const detailOutPrice = livePriceOf(outputToken);
  const marketOutNum = detailInPrice && detailOutPrice ? (inAmtNum * detailInPrice) / detailOutPrice : 0;
  const belowMarketPct = marketOutNum > 0 && outAmtNum > 0 ? ((marketOutNum - outAmtNum) / marketOutNum) * 100 : null;
  const detailMinBps = BigInt(Math.max(1, Math.floor((100 - detailSlippage) * 100)));
  const minReceivedLabel = hasOnchainQuote
    ? `${fmtNum(Number(fmtAmt((outWei * detailMinBps) / 10000n, outputToken.decimals)))} ${outputToken.symbol}`
    : null;
  const rateLabel = inAmtNum > 0 && outAmtNum > 0 ? `1 ${inputToken.symbol} = ${fmtNum(outAmtNum / inAmtNum)} ${outputToken.symbol}` : null;
  const routeLabel = activeRouterType === "GRANT" ? "GMDEX Router" : activeRouterType === "UNIV3" ? "Uniswap V3" : "Aerodrome V2";
  const protocolFeeLabel = activeRouterType === "GRANT" ? "0.1%" : "None";

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: inputToken.address as `0x${string}`,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address && inputToken.address ? [address, targetRouter] : undefined,
    query: { enabled: isConnected && !!address && !!inputToken.address, refetchInterval: 1500, staleTime: 0 },
  });

  const isApproved = !inputToken.address || (allowance !== undefined && allowance >= amountWei);

  const publicClient = usePublicClient();
  const { writeContractAsync: approveToken, isPending: isApproving } = useWriteContract();
  const { sendTransactionAsync: sendSwap, isPending: isSwapping } = useSendTransaction();

  const handleApprove = async () => {
    try {
      setError("");
      setTxHash("");
      if (!address || !inputToken.address) return;
      const approveHash = await approveToken({
        address: inputToken.address as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "approve",
        // Approve only the amount for this swap, not unlimited spending.
        args: [targetRouter, amountWei],
      });

      if (publicClient && approveHash) {
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }
      await refetchAllowance();
    } catch (eRaw: unknown) {
      const e = eRaw as { shortMessage?: string; message?: string };
      setError(e?.shortMessage || e?.message || "Approval failed.");
    }
  };

  const handleSwap = async () => {
    try {
      setError("");
      setTxHash("");
      if (!address) return;

      if (inputToken.address && !isApproved) {
        setError(`Please approve ${inputToken.symbol} first before swapping.`);
        return;
      }

      const activeSlippage = customSlippage && !isNaN(Number(customSlippage)) ? Number(customSlippage) : slippage;
      const minSlippageBps = BigInt(Math.max(1, Math.floor((100 - activeSlippage) * 100)));
      const amountIn = amountWei;

      if (outWei === 0n && finalOutWei === 0n) {
        setError("Unable to find on-chain liquidity for this pair on Base. Please try another pair.");
        return;
      }

      // Never send a swap that is only backed by a market-price estimate.
      if (outWei === 0n) {
        setError("No onchain quote was found for this pair, so the swap was not sent.");
        return;
      }

      // Safe slippage threshold applied to real on-chain quote
      const amountOutMin = outWei > 0n 
        ? (outWei * minSlippageBps) / 10000n 
        : (finalOutWei * 8500n) / 10000n;

      const deadline = BigInt(Math.floor(Date.now() / 1000) + (deadlineMinutes || 20) * 60);

      let rawData: Hex;
      let value = 0n;

      if (activeRouterType === "GRANT") {
        // Execute through Grant Contract (GM_DEX_ROUTER) for Grant evaluators & 0.1% Treasury Fee
        if (!inputToken.address) {
          rawData = encodeFunctionData({
            abi: ROUTER_ABI,
            functionName: "swapExactETHForTokens",
            args: [amountOutMin, path, address, deadline],
          });
          value = amountIn;
        } else if (!outputToken.address) {
          rawData = encodeFunctionData({
            abi: ROUTER_ABI,
            functionName: "swapExactTokensForETH",
            args: [amountIn, amountOutMin, path, address, deadline],
          });
        } else {
          rawData = encodeFunctionData({
            abi: ROUTER_ABI,
            functionName: "swapExactTokensForTokens",
            args: [amountIn, amountOutMin, path, address, deadline],
          });
        }
      } else if (activeRouterType === "UNIV3") {
        // Execute through Uniswap V3 (SwapRouter02) for high-liquidity Base pairs (e.g. AXIS, memes)
        if (!inputToken.address) {
          // Native ETH -> Token
          rawData = encodeFunctionData({
            abi: SWAP_ROUTER_02_ABI,
            functionName: "exactInputSingle",
            args: [{
              tokenIn: WETH as `0x${string}`,
              tokenOut: outputToken.address as `0x${string}`,
              fee: bestV3Fee,
              recipient: address,
              amountIn: amountWei,
              amountOutMinimum: amountOutMin,
              sqrtPriceLimitX96: 0n,
            }],
          });
          value = amountWei;
        } else if (!outputToken.address) {
          // Token -> Native ETH (multicall exactInputSingle + unwrapWETH9)
          const swapCall = encodeFunctionData({
            abi: SWAP_ROUTER_02_ABI,
            functionName: "exactInputSingle",
            args: [{
              tokenIn: inputToken.address as `0x${string}`,
              tokenOut: WETH as `0x${string}`,
              fee: bestV3Fee,
              recipient: SWAP_ROUTER_02,
              amountIn: amountWei,
              amountOutMinimum: amountOutMin,
              sqrtPriceLimitX96: 0n,
            }],
          });
          const unwrapCall = encodeFunctionData({
            abi: SWAP_ROUTER_02_ABI,
            functionName: "unwrapWETH9",
            args: [amountOutMin, address],
          });
          rawData = encodeFunctionData({
            abi: SWAP_ROUTER_02_ABI,
            functionName: "multicall",
            args: [[swapCall, unwrapCall]],
          });
        } else {
          // Token -> Token (e.g. AXIS -> USDC)
          rawData = encodeFunctionData({
            abi: SWAP_ROUTER_02_ABI,
            functionName: "exactInputSingle",
            args: [{
              tokenIn: inputToken.address as `0x${string}`,
              tokenOut: outputToken.address as `0x${string}`,
              fee: bestV3Fee,
              recipient: address,
              amountIn: amountWei,
              amountOutMinimum: amountOutMin,
              sqrtPriceLimitX96: 0n,
            }],
          });
        }
      } else {
        // Execute through Aerodrome V2 Router for deep liquidity on Base
        if (!inputToken.address) {
          rawData = encodeFunctionData({
            abi: AERO_ROUTER_ABI,
            functionName: "swapExactETHForTokens",
            args: [amountOutMin, bestAeroRoutes, address, deadline],
          });
          value = amountIn;
        } else if (!outputToken.address) {
          rawData = encodeFunctionData({
            abi: AERO_ROUTER_ABI,
            functionName: "swapExactTokensForETH",
            args: [amountIn, amountOutMin, bestAeroRoutes, address, deadline],
          });
        } else {
          rawData = encodeFunctionData({
            abi: AERO_ROUTER_ABI,
            functionName: "swapExactTokensForTokens",
            args: [amountIn, amountOutMin, bestAeroRoutes, address, deadline],
          });
        }
      }

      // ✅ Append Builder Code for attribution tracking!
      const dataWithBuilder = appendBuilderCode(rawData);

      const tx = await sendSwap({
        to: targetRouter,
        data: dataWithBuilder as Hex,
        value,
      });

      setTxHash(tx);
      addTxRecord({ hash: tx, kind: "Swap", summary: `${amount} ${inputToken.symbol} to ${outputToken.symbol}` });
      setAmount("");
    } catch (eRaw: unknown) {
      const e = eRaw as { shortMessage?: string; message?: string };
      setError(e?.shortMessage || e?.message || "Swap failed.");
    }
  };
  // Pool calculations
  const poolAmountAWei = parseAmt(poolAmountA, poolTokenA.decimals);
  const poolAmountBWei = parseAmt(poolAmountB, poolTokenB.decimals);

  // Allowance A
  const { data: allowanceA, refetch: refetchAllowanceA } = useReadContract({
    address: poolTokenA.address as `0x${string}`,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address && poolTokenA.address ? [address, GM_DEX_LIQUIDITY] : undefined,
    query: { enabled: isConnected && !!address && !!poolTokenA.address, refetchInterval: 2000 },
  });

  // Allowance B
  const { data: allowanceB, refetch: refetchAllowanceB } = useReadContract({
    address: poolTokenB.address as `0x${string}`,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address && poolTokenB.address ? [address, GM_DEX_LIQUIDITY] : undefined,
    query: { enabled: isConnected && !!address && !!poolTokenB.address, refetchInterval: 2000 },
  });

  // Check if this pair should be a stable pool on Aerodrome (e.g. USDC/EURC)
  const isStable = 
    (poolTokenA.symbol === "USDC" && poolTokenB.symbol === "EURC") ||
    (poolTokenA.symbol === "EURC" && poolTokenB.symbol === "USDC");

  // Query pool reserves from Aerodrome Router
  const { data: poolReserves } = useReadContract({
    address: AERO_ROUTER,
    abi: [
      {
        inputs: [
          { name: "tokenA", type: "address" },
          { name: "tokenB", type: "address" },
          { name: "stable", type: "bool" },
          { name: "factory", type: "address" }
        ],
        name: "getReserves",
        outputs: [
          { name: "reserveA", type: "uint256" },
          { name: "reserveB", type: "uint256" }
        ],
        stateMutability: "view",
        type: "function"
      }
    ] as const,
    functionName: "getReserves",
    args: poolTokenA && poolTokenB ? [
      (poolTokenA.address || WETH) as `0x${string}`,
      (poolTokenB.address || WETH) as `0x${string}`,
      isStable,
      AERO_FACTORY
    ] : undefined,
    query: { enabled: isConnected && !!poolTokenA && !!poolTokenB }
  });

  // Automatically calculate paired token amount on inputs
  useEffect(() => {
    if (!poolReserves) return;
    const [reserveA, reserveB] = poolReserves;
    if (reserveA === 0n || reserveB === 0n) return;

    if (activeInput === "A") {
      if (!poolAmountA || isNaN(Number(poolAmountA)) || Number(poolAmountA) === 0) {
        setPoolAmountB("");
        return;
      }
      try {
        const amtAWei = parseAmt(poolAmountA, poolTokenA.decimals);
        const amtBWei = (amtAWei * reserveB) / reserveA;
        const formatted = (Number(amtBWei) / (10 ** poolTokenB.decimals)).toFixed(poolTokenB.decimals);
        setPoolAmountB(parseFloat(formatted).toString());
      } catch (err) {
        console.error(err);
      }
    } else if (activeInput === "B") {
      if (!poolAmountB || isNaN(Number(poolAmountB)) || Number(poolAmountB) === 0) {
        setPoolAmountA("");
        return;
      }
      try {
        const amtBWei = parseAmt(poolAmountB, poolTokenB.decimals);
        const amtAWei = (amtBWei * reserveA) / reserveB;
        const formatted = (Number(amtAWei) / (10 ** poolTokenA.decimals)).toFixed(poolTokenA.decimals);
        setPoolAmountA(parseFloat(formatted).toString());
      } catch (err) {
        console.error(err);
      }
    }
  }, [poolAmountA, poolAmountB, poolReserves, activeInput, poolTokenA, poolTokenB]);

  // Query LP Pool Address from Aerodrome Factory
  const { data: poolAddress } = useReadContract({
    address: AERO_FACTORY,
    abi: [
      {
        inputs: [
          { name: "tokenA", type: "address" },
          { name: "tokenB", type: "address" },
          { name: "stable", type: "bool" }
        ],
        name: "getPool",
        outputs: [{ name: "", type: "address" }],
        stateMutability: "view",
        type: "function"
      }
    ] as const,
    functionName: "getPool",
    args: poolTokenA && poolTokenB ? [
      (poolTokenA.address || WETH) as `0x${string}`,
      (poolTokenB.address || WETH) as `0x${string}`,
      isStable
    ] : undefined,
    query: { enabled: !!poolTokenA && !!poolTokenB }
  });

  // Query 3 Pools for All Pools Table & LP Positions Count
  const usdcToken = SUPPORTED_TOKENS.find((t) => t.symbol === "USDC")!;
  const eurcToken = SUPPORTED_TOKENS.find((t) => t.symbol === "EURC")!;
  const ethToken = SUPPORTED_TOKENS.find((t) => t.symbol === "ETH")!;

  const { data: poolAddrUsdcEurc } = useReadContract({
    address: AERO_FACTORY,
    abi: [{ inputs: [{ name: "tokenA", type: "address" }, { name: "tokenB", type: "address" }, { name: "stable", type: "bool" }], name: "getPool", outputs: [{ name: "", type: "address" }], stateMutability: "view", type: "function" }] as const,
    functionName: "getPool",
    args: [usdcToken.address as `0x${string}`, eurcToken.address as `0x${string}`, true],
  });

  const { data: poolAddrEthUsdc } = useReadContract({
    address: AERO_FACTORY,
    abi: [{ inputs: [{ name: "tokenA", type: "address" }, { name: "tokenB", type: "address" }, { name: "stable", type: "bool" }], name: "getPool", outputs: [{ name: "", type: "address" }], stateMutability: "view", type: "function" }] as const,
    functionName: "getPool",
    args: [WETH as `0x${string}`, usdcToken.address as `0x${string}`, false],
  });

  const { data: poolAddrEthEurc } = useReadContract({
    address: AERO_FACTORY,
    abi: [{ inputs: [{ name: "tokenA", type: "address" }, { name: "tokenB", type: "address" }, { name: "stable", type: "bool" }], name: "getPool", outputs: [{ name: "", type: "address" }], stateMutability: "view", type: "function" }] as const,
    functionName: "getPool",
    args: [WETH as `0x${string}`, eurcToken.address as `0x${string}`, false],
  });

  const { data: lpBalUsdcEurc, refetch: refetchUsdcEurc } = useReadContract({
    address: poolAddrUsdcEurc && poolAddrUsdcEurc !== "0x0000000000000000000000000000000000000000" ? (poolAddrUsdcEurc as `0x${string}`) : undefined,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address && !!poolAddrUsdcEurc && poolAddrUsdcEurc !== "0x0000000000000000000000000000000000000000",
      refetchInterval: 2000,
    }
  });

  const { data: lpBalEthUsdc, refetch: refetchEthUsdc } = useReadContract({
    address: poolAddrEthUsdc && poolAddrEthUsdc !== "0x0000000000000000000000000000000000000000" ? (poolAddrEthUsdc as `0x${string}`) : undefined,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address && !!poolAddrEthUsdc && poolAddrEthUsdc !== "0x0000000000000000000000000000000000000000",
      refetchInterval: 2000,
    }
  });

  const { data: lpBalEthEurc, refetch: refetchEthEurc } = useReadContract({
    address: poolAddrEthEurc && poolAddrEthEurc !== "0x0000000000000000000000000000000000000000" ? (poolAddrEthEurc as `0x${string}`) : undefined,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address && !!poolAddrEthEurc && poolAddrEthEurc !== "0x0000000000000000000000000000000000000000",
      refetchInterval: 2000,
    }
  });

  const lpPositionsCount = [lpBalUsdcEurc, lpBalEthUsdc, lpBalEthEurc].filter(b => b !== undefined && (b as bigint) > 0n).length;

  const { stats: poolStats, totalTvlUsd } = usePoolStats(
    [
      { id: "usdc-eurc", address: poolAddrUsdcEurc as string | undefined },
      { id: "eth-usdc", address: poolAddrEthUsdc as string | undefined },
      { id: "eth-eurc", address: poolAddrEthEurc as string | undefined },
    ],
    livePrices,
    pricesAreLive
  );

  const POOLS_LIST = [
    {
      id: "usdc-eurc",
      name: "USDC / EURC",
      tokenA: usdcToken,
      tokenB: eurcToken,
      isStable: true,
      type: "StableSwap",
      tvl: formatUsd(poolStats["usdc-eurc"]?.tvlUsd ?? null),
      userLpFormatted: lpBalUsdcEurc && (lpBalUsdcEurc as bigint) > 0n ? `${parseFloat(fmtAmt(lpBalUsdcEurc as bigint, 18)).toFixed(4)} LP` : "0.0000 LP",
      userShareFormatted: formatShare(lpBalUsdcEurc as bigint | undefined, poolStats["usdc-eurc"]?.totalSupply ?? null),
    },
    {
      id: "eth-usdc",
      name: "ETH / USDC",
      tokenA: ethToken,
      tokenB: usdcToken,
      isStable: false,
      type: "Volatile vAMM",
      tvl: formatUsd(poolStats["eth-usdc"]?.tvlUsd ?? null),
      userLpFormatted: lpBalEthUsdc && (lpBalEthUsdc as bigint) > 0n ? `${parseFloat(fmtAmt(lpBalEthUsdc as bigint, 18)).toFixed(4)} LP` : "0.0000 LP",
      userShareFormatted: formatShare(lpBalEthUsdc as bigint | undefined, poolStats["eth-usdc"]?.totalSupply ?? null),
    },
    {
      id: "eth-eurc",
      name: "ETH / EURC",
      tokenA: ethToken,
      tokenB: eurcToken,
      isStable: false,
      type: "Volatile vAMM",
      tvl: formatUsd(poolStats["eth-eurc"]?.tvlUsd ?? null),
      userLpFormatted: lpBalEthEurc && (lpBalEthEurc as bigint) > 0n ? `${parseFloat(fmtAmt(lpBalEthEurc as bigint, 18)).toFixed(4)} LP` : "0.0000 LP",
      userShareFormatted: formatShare(lpBalEthEurc as bigint | undefined, poolStats["eth-eurc"]?.totalSupply ?? null),
    },
  ];

  const largestPool = POOLS_LIST.reduce<{ name: string; tvl: number } | null>((best, pool) => {
    const v = poolStats[pool.id]?.tvlUsd;
    return typeof v === "number" && (!best || v > best.tvl) ? { name: pool.name, tvl: v } : best;
  }, null);

  // Query User LP Balance
  const { data: lpBalanceData, refetch: refetchLpBalance } = useReadContract({
    address: poolAddress && poolAddress !== "0x0000000000000000000000000000000000000000" ? (poolAddress as `0x${string}`) : undefined,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address && !!poolAddress && poolAddress !== "0x0000000000000000000000000000000000000000",
      refetchInterval: 2000,
    }
  });

  // Query User LP Allowance for Aerodrome Router
  const { data: lpAllowance, refetch: refetchLpAllowance } = useReadContract({
    address: poolAddress && poolAddress !== "0x0000000000000000000000000000000000000000" ? (poolAddress as `0x${string}`) : undefined,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address && poolAddress ? [address, AERO_ROUTER as `0x${string}`] : undefined,
    query: {
      enabled: isConnected && !!address && !!poolAddress && poolAddress !== "0x0000000000000000000000000000000000000000",
      refetchInterval: 2000,
    }
  });

  const removeLpWei = parseAmt(removeLpAmount, 18);
  const isLpApproved = lpAllowance !== undefined && lpAllowance >= removeLpWei;

  const handleApproveLP = async () => {
    try {
      setError("");
      setTxHash("");
      if (!address || !poolAddress) return;
      const approveHash = await approveToken({
        address: poolAddress as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "approve",
        // Approve only the LP amount being withdrawn, not unlimited spending.
        args: [AERO_ROUTER, removeLpWei],
      });
      if (publicClient && approveHash) {
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }
      await refetchLpAllowance();
    } catch (eRaw: unknown) {
      const e = eRaw as { shortMessage?: string; message?: string };
      setError(e?.shortMessage || e?.message || "LP Approval failed.");
    }
  };

  const handleRemoveLiquidity = async () => {
    try {
      setError("");
      setTxHash("");
      if (!address || !poolAddress) return;

      const deadline = BigInt(Math.floor(Date.now() / 1000) + 1200);

      let rawData: Hex;

      if (!poolTokenA.address) {
        // ETH + Token B
        rawData = encodeFunctionData({
          abi: AERO_ROUTER_ABI,
          functionName: "removeLiquidityETH",
          args: [poolTokenB.address as `0x${string}`, isStable, removeLpWei, 0n, 0n, address, deadline],
        });
      } else if (!poolTokenB.address) {
        // Token A + ETH
        rawData = encodeFunctionData({
          abi: AERO_ROUTER_ABI,
          functionName: "removeLiquidityETH",
          args: [poolTokenA.address as `0x${string}`, isStable, removeLpWei, 0n, 0n, address, deadline],
        });
      } else {
        // Token A + Token B
        rawData = encodeFunctionData({
          abi: AERO_ROUTER_ABI,
          functionName: "removeLiquidity",
          args: [
            poolTokenA.address as `0x${string}`,
            poolTokenB.address as `0x${string}`,
            isStable,
            removeLpWei,
            0n,
            0n,
            address,
            deadline,
          ],
        });
      }

      const tx = await sendSwap({
        to: AERO_ROUTER,
        data: rawData as Hex,
        value: 0n,
      });

      setTxHash(tx);
      addTxRecord({ hash: tx, kind: "Withdraw", summary: `${poolTokenA.symbol} / ${poolTokenB.symbol} liquidity` });
      setRemoveLpAmount("");
      const fastRefetch = () => {
        refetchLpBalance();
        refetchLpAllowance();
        refetchBalanceA();
        refetchBalanceB();
        refetchUsdcEurc();
        refetchEthUsdc();
        refetchEthEurc();
      };
      setTimeout(fastRefetch, 1000);
      setTimeout(fastRefetch, 2500);
      setTimeout(fastRefetch, 5000);
    } catch (eRaw: unknown) {
      const e = eRaw as { shortMessage?: string; message?: string };
      setError(e?.shortMessage || e?.message || "Remove Liquidity failed.");
    }
  };

  const isApprovedA = !poolTokenA.address || (allowanceA !== undefined && allowanceA >= poolAmountAWei);
  const isApprovedB = !poolTokenB.address || (allowanceB !== undefined && allowanceB >= poolAmountBWei);

  const handleApproveA = async () => {
    try {
      setError("");
      setTxHash("");
      if (!address || !poolTokenA.address) return;
      const approveHash = await approveToken({
        address: poolTokenA.address as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "approve",
        // Approve only the amount being deposited, not unlimited spending.
        args: [GM_DEX_LIQUIDITY, poolAmountAWei],
      });
      if (publicClient && approveHash) {
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }
      await refetchAllowanceA();
    } catch (eRaw: unknown) {
      const e = eRaw as { shortMessage?: string; message?: string };
      setError(e?.shortMessage || e?.message || "Token A approval failed.");
    }
  };

  const handleApproveB = async () => {
    try {
      setError("");
      setTxHash("");
      if (!address || !poolTokenB.address) return;
      const approveHash = await approveToken({
        address: poolTokenB.address as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "approve",
        // Approve only the amount being deposited, not unlimited spending.
        args: [GM_DEX_LIQUIDITY, poolAmountBWei],
      });
      if (publicClient && approveHash) {
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }
      await refetchAllowanceB();
    } catch (eRaw: unknown) {
      const e = eRaw as { shortMessage?: string; message?: string };
      setError(e?.shortMessage || e?.message || "Token B approval failed.");
    }
  };

  const handleAddLiquidity = async () => {
    try {
      setError("");
      setTxHash("");
      if (!address) return;

      const deadline = BigInt(Math.floor(Date.now() / 1000) + 1200);
      const minA = poolAmountAWei * 95n / 100n; // 5% slippage
      const minB = poolAmountBWei * 95n / 100n;

      let rawData: Hex;
      let value = 0n;

      if (!poolTokenA.address) {
        // ETH + Token B
        rawData = encodeFunctionData({
          abi: AERO_ROUTER_ABI,
          functionName: "addLiquidityETH",
          args: [poolTokenB.address as `0x${string}`, isStable, poolAmountBWei, minB, minA, address, deadline],
        });
        value = poolAmountAWei;
      } else if (!poolTokenB.address) {
        // Token A + ETH
        rawData = encodeFunctionData({
          abi: AERO_ROUTER_ABI,
          functionName: "addLiquidityETH",
          args: [poolTokenA.address as `0x${string}`, isStable, poolAmountAWei, minA, minB, address, deadline],
        });
        value = poolAmountBWei;
      } else {
        // Token A + Token B
        rawData = encodeFunctionData({
          abi: AERO_ROUTER_ABI,
          functionName: "addLiquidity",
          args: [
            poolTokenA.address as `0x${string}`,
            poolTokenB.address as `0x${string}`,
            isStable,
            poolAmountAWei,
            poolAmountBWei,
            minA,
            minB,
            address,
            deadline,
          ],
        });
      }

      // ✅ Append Builder Code for attribution tracking!
      const dataWithBuilder = appendBuilderCode(rawData);

      const tx = await sendSwap({
        to: GM_DEX_LIQUIDITY,
        data: dataWithBuilder as Hex,
        value,
      });

      setTxHash(tx);
      addTxRecord({ hash: tx, kind: "Liquidity", summary: `${poolTokenA.symbol} / ${poolTokenB.symbol} deposit` });
      setPoolAmountA("");
      setPoolAmountB("");
      const fastRefetch = () => {
        refetchLpBalance();
        refetchBalanceA();
        refetchBalanceB();
        refetchUsdcEurc();
        refetchEthUsdc();
        refetchEthEurc();
      };
      setTimeout(fastRefetch, 1000);
      setTimeout(fastRefetch, 2500);
      setTimeout(fastRefetch, 5000);
    } catch (eRaw: unknown) {
      const e = eRaw as { shortMessage?: string; message?: string };
      setError(e?.shortMessage || e?.message || "Add Liquidity failed.");
    }
  };

  const selectPoolA = (t: typeof SUPPORTED_TOKENS[0]) => {
    setPoolTokenA(t);
    setShowPoolADD(false);
    setError("");
    setTxHash("");
    if (t.symbol === poolTokenB.symbol) setPoolTokenB(poolTokenA);
  };

  const selectPoolB = (t: typeof SUPPORTED_TOKENS[0]) => {
    setPoolTokenB(t);
    setShowPoolBDD(false);
    setError("");
    setTxHash("");
    if (t.symbol === poolTokenA.symbol) setPoolTokenA(poolTokenB);
  };
  const flipTokens = () => {
    setInputToken(outputToken);
    setOutputToken(inputToken);
    setError("");
    setTxHash("");
  };

  const selectInput = (t: typeof SUPPORTED_TOKENS[0]) => {
    setInputToken(t);
    setShowInputDD(false);
    setError("");
    setTxHash("");
    if (t.symbol === outputToken.symbol) setOutputToken(inputToken);
  };

  const selectOutput = (t: typeof SUPPORTED_TOKENS[0]) => {
    setOutputToken(t);
    setShowOutputDD(false);
    setError("");
    setTxHash("");
    if (t.symbol === inputToken.symbol) setInputToken(outputToken);
  };

  const handleAutoFillSwap = (inSym: string, outSym: string, amt: string) => {
    const foundIn = allTokens.find(t => t.symbol.toUpperCase() === inSym.toUpperCase());
    const foundOut = allTokens.find(t => t.symbol.toUpperCase() === outSym.toUpperCase());
    if (foundIn) setInputToken(foundIn);
    if (foundOut) setOutputToken(foundOut);
    if (amt) setAmount(amt);
    setActiveTab("swap");
    setError("");
    setTxHash("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#080d12] text-[#f4f6fa] relative overflow-hidden font-sans">
      {/* Background glow */}
      <div className="aurora absolute inset-0 pointer-events-none" aria-hidden="true" />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/[0.06] bg-[#080d12]/70 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8 min-w-0">
            <button type="button" className="flex items-center gap-2.5 cursor-pointer shrink-0" onClick={() => setActiveTab("swap")} aria-label="GMDEXAI swap">
              <span className="h-8 w-8 rounded-lg bg-[#01C38E]/10 border border-[#01C38E]/25 flex items-center justify-center">
                <Sun className="h-4 w-4 text-[#01C38E]" />
              </span>
              <span className="font-semibold text-[17px] tracking-tight text-white">
                GMDEX<span className="text-[#01C38E]">AI</span>
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-medium tracking-wide bg-white/[0.04] border border-white/[0.08] rounded-full text-zinc-400">
                Base
              </span>
            </button>

            {/* Desktop navigation */}
            <nav className="hidden md:flex items-center gap-0.5" aria-label="Primary">
              {([
                ["home", "Home"],
                ["swap", "Swap"],
                ["liquidity", "Pools"],
                ["bridge", "Bridge"],
                ["portfolio", "Portfolio"],
                ["ai-agent", "AI Agent"],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => { setActiveTab(id); setError(""); setTxHash(""); }}
                  aria-current={activeTab === id ? "page" : undefined}
                  className={`relative px-3.5 h-9 text-[13px] font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === id ? "text-white bg-white/[0.07]" : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  {id === "ai-agent" && <Bot className="h-3.5 w-3.5 text-[#01C38E]" />}
                  {label}
                  {id === "bridge" && (
                    <span className="px-1.5 py-px text-[9px] font-medium tracking-wider uppercase rounded bg-[#01C38E]/12 text-[#01C38E]">
                      Official
                    </span>
                  )}
                  {id === "ai-agent" && <span className="w-1.5 h-1.5 rounded-full bg-[#01C38E]" />}
                  {activeTab === id && <span className="absolute left-3.5 right-3.5 -bottom-[14px] h-px bg-[#01C38E]" />}
                </button>
              ))}
            </nav>
          </div>
          <WalletButton onConnectClick={() => setShowConnectModal(true)} />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-3.5 py-4 sm:py-10 pb-24 md:pb-10">
        {activeTab === "home" ? (
          <HomeTab setActiveTab={setActiveTab} totalTvlUsd={totalTvlUsd} poolCount={POOLS_LIST.length} />
        ) : activeTab === "swap" ? (
          /* Swap Landing View */
          <div className="w-full max-w-5xl flex flex-col gap-10 py-2">
            {/* Hero Section */}
            <div className="text-center flex flex-col items-center gap-3 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#01C38E]/10 border border-[#01C38E]/20 text-[#01C38E] text-xs font-semibold">
                <Zap className="h-3.5 w-3.5" /> Instant Token Swaps on Base
              </div>
              <h1 className="text-4xl sm:text-5xl font-semibold text-white tracking-[-0.035em]">
                Swap Any Token
              </h1>
              <h2 className="text-2xl sm:text-3xl font-medium bg-gradient-to-r from-[#8af5d3] to-[#01C38E] bg-clip-text text-transparent tracking-[-0.025em]">
                Best Execution & Deep Liquidity
              </h2>
              <p className="text-zinc-400 text-sm sm:text-base mt-1">
                Compares onchain quotes from Aerodrome V2, Uniswap V3 and GMDEX, then routes your swap to the best one.
              </p>
            </div>

            {/* Main Swap Grid: Highlights Left + Swap Box Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Feature Highlights & Stats (5 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-4 order-2 lg:order-1">
                <PriceChart symbol={inputToken.symbol} address={inputToken.address} />

                {/* Feature 1 */}
                <div className="card rounded-2xl p-5  card-hover transition-all flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-[#01C38E]/10 text-[#01C38E] shrink-0">
                    <Zap className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white text-base">Fast Confirmations</h3>
                    <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                      Powered by Base Layer 2 for ultra-fast confirmation times and minimal gas fees.
                    </p>
                  </div>
                </div>

                {/* Feature 2 */}
                <div className="card rounded-2xl p-5  card-hover transition-all flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-[#01C38E]/10 text-[#01C38E] shrink-0">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white text-base">Low Slippage Curve</h3>
                    <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                      Automatically queries Aerodrome Router for optimum swap path across volatile and stable pools.
                    </p>
                  </div>
                </div>

                {/* Feature 3 */}
                <div className="card rounded-2xl p-5  card-hover transition-all flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-[#01C38E]/10 text-[#01C38E] shrink-0">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white text-base">100% Non-Custodial</h3>
                    <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                      Direct peer-to-peer execution. You always maintain full control of your private keys and assets.
                    </p>
                  </div>
                </div>

                {/* Live Protocol Stats Box */}
                <div className="bg-gradient-to-br from-[#01C38E]/10 to-[#0A786A]/10 border border-[#01C38E]/20 rounded-2xl p-5 backdrop-blur-xl">
                  <div className="flex justify-between items-center text-xs font-semibold text-zinc-300 mb-2.5">
                    <span>Protocol Fee</span>
                    <span className="text-[#01C38E] font-semibold">0.1%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-semibold text-zinc-300 mb-2.5">
                    <span>Gas Network</span>
                    <span className="text-white font-semibold">Base Mainnet</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-semibold text-zinc-300">
                    <span>Routing Engine</span>
                    <span className="text-[#01C38E] font-semibold">
                      {activeRouterType === "GRANT" ? "GMDEX Router (0.1% Fee)" : activeRouterType === "UNIV3" ? "Uniswap V3 (Best Price)" : "Aerodrome V2"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Swap Widget Box (7 cols) */}
              <div className="lg:col-span-7 flex justify-center order-1 lg:order-2">
                <div className="w-full max-w-[460px] card rounded-[28px] p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-white font-semibold text-lg tracking-tight">
                      Swap
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setActiveTab("ai-agent")}
                        className="h-8 px-2.5 rounded-full bg-[#01C38E]/[0.08] hover:bg-[#01C38E]/[0.14] border border-[#01C38E]/20 text-[#01C38E] text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                        title="Open GM AI Agent"
                      >
                        <Bot className="h-3.5 w-3.5" /> Ask AI
                      </button>
                      <span className="text-[11px] font-medium px-2.5 h-8 inline-flex items-center rounded-full bg-white/[0.04] border border-white/[0.08] text-zinc-300">
                        {customSlippage ? `${customSlippage}%` : `${slippage}%`} Slippage
                      </span>
                      <button
                        aria-label="Swap settings"
                        onClick={() => setShowSettingsModal(true)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                        title="Swap Settings"
                      >
                        <Settings className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Input */}
                  <div className="field rounded-2xl p-4 sm:p-5">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-xs text-zinc-400 font-medium">You sell</label>
                      {isConnected && balanceData && (
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                          <span>
                            Balance: {parseFloat(balanceData.formatted || "0").toLocaleString(undefined, {
                              maximumFractionDigits: 6,
                            })}
                          </span>
                          <button
                            onClick={handleMax}
                            className="text-[#01C38E] hover:text-[#12d9a3] font-medium uppercase tracking-wider text-[10px] bg-[#01C38E]/10 hover:bg-[#01C38E]/20 px-2 py-0.5 rounded-full transition-colors cursor-pointer"
                          >
                            Max
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        inputMode="decimal"
                        placeholder="0"
                        value={amount}
                        onChange={(e) => { setAmount(e.target.value); setError(""); setTxHash(""); }}
                        className="bg-transparent text-[32px] leading-none font-medium tracking-tight text-white outline-none w-full placeholder-zinc-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        onClick={() => { setTokenModalTarget("input"); setTokenSearchQuery(""); }}
                        className="flex items-center gap-2 bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] pl-2 pr-3 h-10 rounded-full transition-colors shrink-0 cursor-pointer"
                      >
                        {inputToken.image && <img src={inputToken.image} alt="" className="w-6 h-6 rounded-full" />}
                        <span className="font-semibold text-sm">{inputToken.symbol}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                      </button>
                    </div>
                  </div>

                  {/* Flip */}
                  <div className="flex justify-center -my-3 relative z-10">
                    <button
                      onClick={flipTokens}
                      aria-label="Flip tokens"
                      className="w-10 h-10 rounded-full bg-[#121b24] border-4 border-[#0d141b] hover:bg-[#182430] flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                    >
                      <ArrowRightLeft className="h-4 w-4 text-zinc-300 rotate-90" />
                    </button>
                  </div>

                  {/* Output */}
                  <div className="field rounded-2xl p-4 sm:p-5 mt-1">
                    <label className="text-xs text-zinc-400 font-medium mb-2 block">You buy</label>
                    <div className="flex items-center gap-3">
                      <div className="text-[32px] leading-none font-medium tracking-tight text-white flex-1 min-h-[42px] flex items-center">
                        {displayOut || <span className="text-zinc-700">0</span>}
                      </div>
                      <button
                        onClick={() => { setTokenModalTarget("output"); setTokenSearchQuery(""); }}
                        className="flex items-center gap-2 bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] pl-2 pr-3 h-10 rounded-full transition-colors shrink-0 cursor-pointer"
                      >
                        {outputToken.image && <img src={outputToken.image} alt="" className="w-6 h-6 rounded-full" />}
                        <span className="font-semibold text-sm">{outputToken.symbol}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                      </button>
                    </div>
                  </div>

                  {/* Cost breakdown */}
                  {amountWei > 0n && finalOutWei > 0n && !isQuoteLoading && (
                    <SwapDetails
                      rate={rateLabel}
                      minReceived={minReceivedLabel}
                      slippagePct={detailSlippage}
                      belowMarketPct={belowMarketPct}
                      route={routeLabel}
                      protocolFee={protocolFeeLabel}
                      hasOnchainQuote={hasOnchainQuote}
                    />
                  )}

                  {/* Error */}
                  {error && (
                    <div className="mt-3 flex items-start gap-2 text-xs text-red-300 bg-red-500/[0.08] border border-red-500/20 p-3 rounded-xl">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span className="break-words">{error.length > 200 ? error.slice(0, 200) + "..." : error}</span>
                    </div>
                  )}

                  {/* Success */}
                  {txHash && (
                    <div className="mt-3 flex items-start gap-2 text-xs text-emerald-300 bg-emerald-500/[0.08] border border-emerald-500/20 p-3 rounded-xl">
                      <Check className="h-4 w-4 shrink-0 mt-0.5" />
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold">Swap Submitted!</span>
                        <a
                          href={`https://basescan.org/tx/${txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 underline hover:text-green-300"
                        >
                          View on Basescan <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-4">
                    {!isConnected ? (
                      <button
                        onClick={() => setShowConnectModal(true)}
                        className="w-full btn-primary h-14 rounded-2xl text-[15px] flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
                      >
                        <Wallet className="h-4 w-4" />
                        Connect Wallet
                      </button>
                    ) : chain?.id !== 8453 ? (
                      <button
                        onClick={() => switchChain({ chainId: 8453 })}
                        className="w-full bg-amber-400 hover:bg-amber-300 text-[#1a1203] font-semibold h-14 rounded-2xl transition-colors text-[15px] active:scale-[0.99] cursor-pointer"
                      >
                        Switch Network to Base
                      </button>
                    ) : !amount || Number(amount) <= 0 ? (
                      <button disabled className="w-full bg-white/[0.04] border border-white/[0.07] text-zinc-500 font-medium h-14 rounded-2xl cursor-not-allowed text-[15px]">
                        Enter an amount
                      </button>
                    ) : isQuoteLoading ? (
                      <button disabled className="w-full bg-white/[0.04] border border-white/[0.07] text-zinc-400 font-medium h-14 rounded-2xl cursor-not-allowed text-[15px] flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
                        Fetching best price...
                      </button>
                    ) : balanceData && amountWei > balanceData.value ? (
                      <button disabled className="w-full bg-white/[0.04] border border-white/[0.07] text-red-400 font-medium h-14 rounded-2xl cursor-not-allowed text-[15px]">
                        Insufficient {inputToken.symbol} balance
                      </button>
                    ) : finalOutWei === 0n ? (
                      <button disabled className="w-full bg-white/[0.04] border border-white/[0.07] text-red-400 font-medium h-14 rounded-2xl cursor-not-allowed text-[15px]">
                        Insufficient liquidity
                      </button>
                    ) : !hasOnchainQuote ? (
                      <button disabled className="w-full bg-white/[0.04] border border-white/[0.07] text-amber-300 font-medium h-14 rounded-2xl cursor-not-allowed text-[15px]">
                        No onchain quote for this pair
                      </button>
                    ) : !isApproved ? (
                      <button
                        onClick={handleApprove}
                        disabled={isApproving}
                        className="w-full btn-primary h-14 rounded-2xl text-[15px] flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                      >
                        {isApproving ? <><Loader2 className="h-4 w-4 animate-spin" /> Approving...</> : `Approve ${amount} ${inputToken.symbol}`}
                      </button>
                    ) : (
                      <button
                        onClick={handleSwap}
                        disabled={isSwapping}
                        className="w-full btn-primary h-14 rounded-2xl text-[15px] flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                      >
                        {isSwapping ? <><Loader2 className="h-4 w-4 animate-spin" /> Swapping...</> : "Swap"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === "liquidity" ? (
          /* Pools Landing Dashboard */
          <div className="w-full max-w-5xl flex flex-col gap-8 py-2">
            {/* Hero Banner */}
            <div className="text-center flex flex-col items-center gap-2 max-w-2xl mx-auto">
              <h1 className="text-4xl sm:text-5xl font-semibold text-white tracking-[-0.035em]">
                Provide Liquidity
              </h1>
              <h2 className="text-2xl sm:text-3xl font-medium bg-gradient-to-r from-[#8af5d3] to-[#01C38E] bg-clip-text text-transparent tracking-[-0.025em]">
                Earn Passive Income
              </h2>
              <p className="text-zinc-400 text-sm sm:text-base mt-1">
                Earn <span className="text-[#01C38E] font-semibold">0.04% fees</span> on every swap. StableSwap curve minimizes impermanent loss.
              </p>
            </div>

            {/* 4 Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Stat 1: Total Value Locked */}
              <div className="card rounded-2xl p-5  relative overflow-hidden group card-hover transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Total Value Locked</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-white">{formatUsd(totalTvlUsd)}</div>
                <span className="text-[11px] text-zinc-500 block mt-1">Read from the pool contracts</span>
              </div>

              {/* Stat 2: 24h Volume */}
              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Largest Pool</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-white">{largestPool ? largestPool.name : "--"}</div>
                <span className="text-[11px] text-zinc-500 font-medium block mt-1">{largestPool ? formatUsd(largestPool.tvl) : "Waiting for pool data"}</span>
              </div>

              {/* Stat 3: Your LP Positions */}
              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-xl bg-[#01C38E]/10 text-[#01C38E]">
                    <Layers className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Your LP Positions</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-white">
                  {isConnected ? lpPositionsCount : "0"}
                </div>
                <span className="text-[11px] text-zinc-500 block mt-1">Active pool positions</span>
              </div>

              {/* Stat 4: Active Pools */}
              <div className="card rounded-2xl p-5  group card-hover transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-xl bg-orange-500/10 text-orange-400">
                    <Zap className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-400">Active Pools</span>
                </div>
                <div className="text-2xl font-semibold tracking-tight text-white">{POOLS_LIST.length}</div>
                <span className="text-[11px] text-zinc-500 block mt-1">Base Mainnet</span>
              </div>
            </div>

            {/* All Pools Table */}
            <div className="card rounded-3xl p-6  shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-white">All Pools</h3>
                <span className="text-xs text-zinc-400">Base Mainnet Aerodrome Pools</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-xs text-zinc-400 font-semibold uppercase tracking-wider">
                      <th className="pb-3 px-3">Pool</th>
                      <th className="pb-3 px-3">TVL</th>
                      <th className="pb-3 px-3">Your LP</th>
                      <th className="pb-3 px-3">Your Share</th>
                      <th className="pb-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {POOLS_LIST.map((pool) => (
                      <tr key={pool.id} className="hover:bg-white/[0.02] transition-colors">
                        {/* Pair Info */}
                        <td className="py-4 px-3">
                          <div className="flex items-center gap-3">
                            <div className="flex -space-x-2">
                              {pool.tokenA.image && <img src={pool.tokenA.image} className="w-7 h-7 rounded-full border-2 border-[#080d12]" />}
                              {pool.tokenB.image && <img src={pool.tokenB.image} className="w-7 h-7 rounded-full border-2 border-[#080d12]" />}
                            </div>
                            <div>
                              <div className="font-semibold text-white flex items-center gap-2">
                                {pool.name}
                              </div>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-400">
                                {pool.type}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* TVL */}
                        <td className="py-4 px-3 font-semibold text-white">{pool.tvl}</td>

                        {/* Your LP */}
                        <td className="py-4 px-3 font-semibold text-white">
                          {isConnected ? pool.userLpFormatted : "0.0000 LP"}
                        </td>

                        {/* Your Share */}
                        <td className="py-4 px-3 font-semibold text-zinc-400">
                          {isConnected ? pool.userShareFormatted : "0.00%"}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setPoolTokenA(pool.tokenA);
                                setPoolTokenB(pool.tokenB);
                                setLiquidityMode("add");
                                setError("");
                                setTxHash("");
                                setShowPoolModal(true);
                              }}
                              className="btn-primary text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-none active:scale-95"
                            >
                              + Add
                            </button>
                            <button
                              onClick={() => {
                                setPoolTokenA(pool.tokenA);
                                setPoolTokenB(pool.tokenB);
                                setLiquidityMode("remove");
                                setError("");
                                setTxHash("");
                                setShowPoolModal(true);
                              }}
                              className="bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all active:scale-95"
                            >
                              - Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : activeTab === "bridge" ? (
          <BridgeTab />
        ) : activeTab === "portfolio" ? (
          <PortfolioTab
            isConnected={isConnected}
            address={address}
            portfolio={portfolio}
            pricesAreLive={pricesAreLive}
            allTokens={allTokens}
            txRecords={txRecords}
            onClearTx={clearTxRecords}
            onConnect={() => setShowConnectModal(true)}
            onGoSwap={() => setActiveTab("swap")}
          />
        ) : (
          /* Dedicated AI Agent Direct EVM Terminal Screen */
          <AIAgentTerminal />
        )}
      </main>

      {/* Deposit / Remove Liquidity Modal */}
      {showPoolModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#03070b]/75 backdrop-blur-md" onClick={() => setShowPoolModal(false)} />
          <div className="relative card rounded-[28px] w-full max-w-[460px] p-6 z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {poolTokenA.image && <img src={poolTokenA.image} className="w-6 h-6 rounded-full border border-black" />}
                  {poolTokenB.image && <img src={poolTokenB.image} className="w-6 h-6 rounded-full border border-black" />}
                </div>
                <span className="font-semibold text-lg text-white">{poolTokenA.symbol} / {poolTokenB.symbol} Pool</span>
              </div>
              <button onClick={() => setShowPoolModal(false)} className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-all">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sub-Toggle Mode */}
            <div className="flex bg-white/[0.03] p-1 rounded-xl mb-4 border border-white/[0.06]">
              <button
                onClick={() => { setLiquidityMode("add"); setError(""); setTxHash(""); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  liquidityMode === "add" ? "bg-[#01C38E] text-[#03150f] shadow-none" : "text-zinc-400 hover:text-white"
                }`}
              >
                + Deposit Liquidity
              </button>
              <button
                onClick={() => { setLiquidityMode("remove"); setError(""); setTxHash(""); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  liquidityMode === "remove" ? "bg-red-500/80 text-white shadow-md shadow-red-500/20" : "text-zinc-400 hover:text-white"
                }`}
              >
                - Remove Liquidity
              </button>
            </div>

            {liquidityMode === "add" ? (
              <>
                {/* Deposit Token A */}
                <div className="field rounded-2xl p-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs text-zinc-500 font-medium">Deposit {poolTokenA.symbol}</label>
                    {isConnected && balanceDataA && (
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                        <span>
                          Balance: {parseFloat(balanceDataA.formatted || "0").toLocaleString(undefined, { maximumFractionDigits: 6 })}
                        </span>
                        <button
                          onClick={handleMaxPoolA}
                          className="text-[#01C38E] hover:text-[#12d9a3] font-semibold tracking-tight uppercase text-[10px] bg-[#01C38E]/10 hover:bg-[#01C38E]/20 px-1.5 py-0.5 rounded transition-all"
                        >
                          Max
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0"
                      value={poolAmountA}
                      onFocus={() => setActiveInput("A")}
                      onChange={(e) => { setPoolAmountA(e.target.value); setError(""); setTxHash(""); }}
                      className="bg-transparent text-[24px] font-semibold text-white outline-none w-full placeholder-zinc-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <div className="relative" ref={poolADDRef}>
                      <button
                        onClick={() => { setShowPoolADD(!showPoolADD); setShowPoolBDD(false); }}
                        className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 pl-2 pr-2.5 py-1.5 rounded-full transition-colors shrink-0"
                      >
                        {poolTokenA.image && <img src={poolTokenA.image} alt="" className="w-5 h-5 rounded-full" />}
                        <span className="font-semibold text-sm">{poolTokenA.symbol}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                      </button>
                      {showPoolADD && (
                        <div className="absolute right-0 mt-2 w-44 card rounded-2xl z-50 overflow-hidden py-1">
                          {SUPPORTED_TOKENS.map((t) => (
                            <button key={`pa-${t.symbol}`} onClick={() => selectPoolA(t)}
                              className="flex items-center gap-2.5 w-full px-3 py-2.5 hover:bg-white/5 text-left text-sm">
                              {t.image && <img src={t.image} alt="" className="w-5 h-5 rounded-full" />}
                              <span className="font-semibold">{t.symbol}</span>
                              {t.symbol === poolTokenA.symbol && <Check className="h-3.5 w-3.5 text-[#01C38E] ml-auto" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Plus Icon */}
                <div className="flex justify-center -my-3 relative z-10">
                  <div className="w-9 h-9 rounded-full bg-[#121b24] border-4 border-[#0d141b] flex items-center justify-center">
                    <span className="text-zinc-400 font-semibold text-sm">+</span>
                  </div>
                </div>

                {/* Deposit Token B */}
                <div className="field rounded-2xl p-4 mt-1">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs text-zinc-500 font-medium">Deposit {poolTokenB.symbol}</label>
                    {isConnected && balanceDataB && (
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                        <span>
                          Balance: {parseFloat(balanceDataB.formatted || "0").toLocaleString(undefined, { maximumFractionDigits: 6 })}
                        </span>
                        <button
                          onClick={handleMaxPoolB}
                          className="text-[#01C38E] hover:text-[#12d9a3] font-semibold tracking-tight uppercase text-[10px] bg-[#01C38E]/10 hover:bg-[#01C38E]/20 px-1.5 py-0.5 rounded transition-all"
                        >
                          Max
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0"
                      value={poolAmountB}
                      onFocus={() => setActiveInput("B")}
                      onChange={(e) => { setPoolAmountB(e.target.value); setError(""); setTxHash(""); }}
                      className="bg-transparent text-[24px] font-semibold text-white outline-none w-full placeholder-zinc-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <div className="relative" ref={poolBDDRef}>
                      <button
                        onClick={() => { setShowPoolBDD(!showPoolBDD); setShowPoolADD(false); }}
                        className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 pl-2 pr-2.5 py-1.5 rounded-full transition-colors shrink-0"
                      >
                        {poolTokenB.image && <img src={poolTokenB.image} alt="" className="w-5 h-5 rounded-full" />}
                        <span className="font-semibold text-sm">{poolTokenB.symbol}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                      </button>
                      {showPoolBDD && (
                        <div className="absolute right-0 mt-2 w-44 card rounded-2xl z-50 overflow-hidden py-1">
                          {SUPPORTED_TOKENS.map((t) => (
                            <button key={`pb-${t.symbol}`} onClick={() => selectPoolB(t)}
                              className="flex items-center gap-2.5 w-full px-3 py-2.5 hover:bg-white/5 text-left text-sm">
                              {t.image && <img src={t.image} alt="" className="w-5 h-5 rounded-full" />}
                              <span className="font-semibold">{t.symbol}</span>
                              {t.symbol === poolTokenB.symbol && <Check className="h-3.5 w-3.5 text-[#01C38E] ml-auto" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* Remove Liquidity Form */
              <div className="field rounded-2xl p-4">
                <div className="flex justify-between items-center mb-3">
                  <label className="text-xs text-zinc-400 font-medium">Pool LP Balance</label>
                  {isConnected && lpBalanceData !== undefined && (
                    <div className="text-[11px] text-zinc-400">
                      Your Balance: <span className="font-semibold text-[#01C38E]">{parseFloat(fmtAmt(lpBalanceData as bigint, 18)).toFixed(6)} LP</span>
                    </div>
                  )}
                </div>

                <label className="text-xs text-zinc-500 font-medium mb-1 block">LP Tokens to Withdraw</label>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="0.0"
                  value={removeLpAmount}
                  onChange={(e) => { setRemoveLpAmount(e.target.value); setError(""); setTxHash(""); }}
                  className="bg-transparent text-[24px] font-semibold text-white outline-none w-full placeholder-zinc-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none mb-3"
                />

                {/* Percentage Shortcuts */}
                <div className="grid grid-cols-4 gap-2">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      onClick={() => {
                        if (!lpBalanceData) return;
                        const val = (lpBalanceData as bigint * BigInt(pct)) / 100n;
                        setRemoveLpAmount(fmtAmt(val, 18));
                      }}
                      className="bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold py-1.5 rounded-lg transition-all text-zinc-300 hover:text-white"
                    >
                      {pct === 100 ? "MAX" : `${pct}%`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mt-3 flex items-start gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/15 p-3 rounded-xl">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="break-words">{error.length > 200 ? error.slice(0, 200) + "..." : error}</span>
              </div>
            )}

            {/* Success */}
            {txHash && (
              <div className="mt-3 flex items-start gap-2 text-xs text-green-400 bg-green-500/10 border border-green-500/15 p-3 rounded-xl">
                <Check className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="font-semibold">Transaction Submitted!</span>
                  <a
                    href={`https://basescan.org/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 underline hover:text-green-300"
                  >
                    View on Basescan <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}

            {/* Modal Action Buttons */}
            <div className="mt-4">
              {!isConnected ? (
                <button
                  onClick={() => setShowConnectModal(true)}
                  className="w-full btn-primary font-semibold py-4 rounded-2xl transition-all text-sm flex items-center justify-center gap-2 shadow-none active:scale-[0.98]"
                >
                  <Wallet className="h-4 w-4" />
                  Connect Wallet
                </button>
              ) : chain?.id !== 8453 ? (
                <button
                  onClick={() => switchChain({ chainId: 8453 })}
                  className="w-full bg-yellow-600 hover:bg-yellow-500 text-white font-semibold py-4 rounded-2xl transition-all text-sm shadow-none active:scale-[0.98]"
                >
                  Switch Network to Base
                </button>
              ) : liquidityMode === "add" ? (
                !poolAmountA || Number(poolAmountA) <= 0 || !poolAmountB || Number(poolAmountB) <= 0 ? (
                  <button disabled className="w-full bg-white/[0.04] border border-white/[0.07] text-zinc-500 font-medium h-14 rounded-2xl cursor-not-allowed text-[15px]">
                    Enter amounts
                  </button>
                ) : !isApprovedA ? (
                  <button
                    onClick={handleApproveA}
                    disabled={isApproving}
                    className="w-full btn-primary h-14 rounded-2xl text-[15px] flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isApproving ? <><Loader2 className="h-4 w-4 animate-spin" /> Approving...</> : `Approve ${poolTokenA.symbol}`}
                  </button>
                ) : !isApprovedB ? (
                  <button
                    onClick={handleApproveB}
                    disabled={isApproving}
                    className="w-full btn-primary h-14 rounded-2xl text-[15px] flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isApproving ? <><Loader2 className="h-4 w-4 animate-spin" /> Approving...</> : `Approve ${poolTokenB.symbol}`}
                  </button>
                ) : (
                  <button
                    onClick={handleAddLiquidity}
                    disabled={isSwapping}
                    className="w-full btn-primary h-14 rounded-2xl text-[15px] flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isSwapping ? <><Loader2 className="h-4 w-4 animate-spin" /> Depositing...</> : "Add Liquidity"}
                  </button>
                )
              ) : (
                !removeLpAmount || Number(removeLpAmount) <= 0 ? (
                  <button disabled className="w-full bg-white/[0.04] border border-white/[0.07] text-zinc-500 font-medium h-14 rounded-2xl cursor-not-allowed text-[15px]">
                    Enter LP amount
                  </button>
                ) : !isLpApproved ? (
                  <button
                    onClick={handleApproveLP}
                    disabled={isApproving}
                    className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 text-sm shadow-lg shadow-red-500/30 active:scale-[0.98] disabled:opacity-60"
                  >
                    {isApproving ? <><Loader2 className="h-4 w-4 animate-spin" /> Approving LP...</> : "Approve LP Token"}
                  </button>
                ) : (
                  <button
                    onClick={handleRemoveLiquidity}
                    disabled={isSwapping}
                    className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 text-sm shadow-lg shadow-red-500/30 active:scale-[0.98] disabled:opacity-60"
                  >
                    {isSwapping ? <><Loader2 className="h-4 w-4 animate-spin" /> Withdrawing...</> : "Remove Liquidity"}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#080d12]/90 border-t border-white/[0.06] backdrop-blur-xl px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] flex items-center justify-around"
      >
        {([
          ["home", "Home", Sun],
          ["swap", "Swap", ArrowRightLeft],
          ["liquidity", "Pools", Droplet],
          ["bridge", "Bridge", Layers],
          ["portfolio", "Portfolio", Wallet],
          ["ai-agent", "AI Agent", Bot],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => { setActiveTab(id); setError(""); setTxHash(""); }}
            aria-current={activeTab === id ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] min-w-[52px] px-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === id ? "text-[#01C38E]" : "text-zinc-500 hover:text-zinc-200"
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        ))}
      </nav>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-5 pb-24 md:pb-5">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-zinc-500">
          © 2026 GMDEXAI · Powered by Base & Aerodrome V2
        </div>
      </footer>

      {/* Bottom-Left X (Twitter) Button */}
      <a
        href="https://x.com/earnadvise"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-20 sm:bottom-4 left-4 z-40 w-9 h-9 rounded-lg bg-[#0d141b]/90 hover:bg-[#151e33] border border-white/10 hover:border-white/25 flex items-center justify-center text-zinc-400 hover:text-white shadow-xl backdrop-blur-md transition-all group cursor-pointer"
        title="Follow on X (@earnadvise)"
      >
        <svg className="w-4 h-4 fill-current transition-transform duration-200 group-hover:scale-110" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </a>

      {/* Connect Modal (Rendered at root level to prevent clipping by header backdrop-blur spec) */}
      {showConnectModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#03070b]/70 backdrop-blur-sm" onClick={() => setShowConnectModal(false)} />
          <div className="relative card rounded-[28px] w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-white">Connect Wallet</h2>
                <p className="text-sm text-zinc-500">Choose your wallet</p>
              </div>
              <button onClick={() => setShowConnectModal(false)} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                <X className="h-5 w-5 text-zinc-400" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5 max-h-[70vh] overflow-y-auto pr-1">
              {/* Coinbase Smart Wallet / Passkey */}
              <button
                disabled={isConnectPending}
                onClick={() => {
                  const isMobile = typeof window !== "undefined" && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
                  const isAndroid = typeof window !== "undefined" && /android/i.test(navigator.userAgent);
                  const hasInjected = typeof window !== "undefined" && typeof (window as unknown as Record<string, unknown>).ethereum !== "undefined";
                  const cbConn = connectors.find(c => c.id.toLowerCase().includes("coinbase") || c.name.toLowerCase().includes("coinbase"));
                  
                  if (cbConn && !isMobile) {
                    connect({ connector: cbConn }, { onSuccess: () => setShowConnectModal(false) });
                    return;
                  }
                  if (isMobile && !hasInjected) {
                    setShowConnectModal(false);
                    if (isAndroid) {
                      const link = document.createElement("a");
                      link.href = "intent://dapp?url=https%3A%2F%2Fwww.gmdexai.xyz#Intent;scheme=cbwallet;package=org.toshi;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end;";
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } else {
                      window.location.href = "https://go.cb-w.com/dapp?cb_url=https%3A%2F%2Fwww.gmdexai.xyz";
                    }
                    return;
                  }
                  if (cbConn) connect({ connector: cbConn }, { onSuccess: () => setShowConnectModal(false) });
                  else connect({ connector: connectors[0] }, { onSuccess: () => setShowConnectModal(false) });
                }}
                className="flex items-center gap-3.5 w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 card-hover rounded-2xl transition-all duration-200 group cursor-pointer text-left"
              >
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0 text-xl">
                  🔵
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm flex items-center gap-1.5">
                    Coinbase Wallet
                    <span className="text-[10px] bg-[#01C38E]/20 text-[#01C38E] font-semibold px-2 py-0.5 rounded-full">Passkey</span>
                  </p>
                  <p className="text-zinc-400 text-xs">Instant FaceID & Smart Wallet</p>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>

              {/* MetaMask */}
              <button
                disabled={isConnectPending}
                onClick={() => {
                  const isMobile = typeof window !== "undefined" && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
                  const isAndroid = typeof window !== "undefined" && /android/i.test(navigator.userAgent);
                  const hasInjected = typeof window !== "undefined" && typeof (window as unknown as Record<string, unknown>).ethereum !== "undefined";
                  const mmConn = connectors.find(c => c.id.toLowerCase().includes("metamask") || c.name.toLowerCase().includes("metamask")) || connectors.find(c => c.id.toLowerCase().includes("injected"));
                  
                  if (isMobile && !hasInjected) {
                    setShowConnectModal(false);
                    if (isAndroid) {
                      const link = document.createElement("a");
                      link.href = "intent://dapp/www.gmdexai.xyz#Intent;scheme=dapp;package=io.metamask;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end;";
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } else {
                      window.location.href = "dapp://www.gmdexai.xyz";
                    }
                    return;
                  }
                  if (mmConn) connect({ connector: mmConn }, { onSuccess: () => setShowConnectModal(false) });
                  else connect({ connector: connectors[0] }, { onSuccess: () => setShowConnectModal(false) });
                }}
                className="flex items-center gap-3.5 w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-orange-500/40 rounded-2xl transition-all duration-200 group cursor-pointer text-left"
              >
                <div className="h-10 w-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center flex-shrink-0 text-xl">
                  🦊
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm">MetaMask</p>
                  <p className="text-zinc-400 text-xs">Mobile App & Browser Extension</p>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>

              {/* Bitget Wallet */}
              <button
                disabled={isConnectPending}
                onClick={() => {
                  const isMobile = typeof window !== "undefined" && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
                  const isAndroid = typeof window !== "undefined" && /android/i.test(navigator.userAgent);
                  const hasInjected = typeof window !== "undefined" && (typeof (window as unknown as Record<string, unknown>).ethereum !== "undefined" || typeof (window as unknown as Record<string, unknown>).bitkeep !== "undefined");
                  const injConn = connectors.find(c => c.id.toLowerCase().includes("injected")) || connectors[0];
                  
                  if (isMobile && !hasInjected) {
                    setShowConnectModal(false);
                    if (isAndroid) {
                      const link = document.createElement("a");
                      link.href = "intent://bkconnect?action=dapp&url=https%3A%2F%2Fwww.gmdexai.xyz#Intent;scheme=bitkeep;package=com.bitkeep.wallet;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end;";
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } else {
                      window.location.href = "bitkeep://bkconnect?action=dapp&url=https%3A%2F%2Fwww.gmdexai.xyz";
                    }
                    return;
                  }
                  if (injConn) connect({ connector: injConn }, { onSuccess: () => setShowConnectModal(false) });
                }}
                className="flex items-center gap-3.5 w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/40 rounded-2xl transition-all duration-200 group cursor-pointer text-left"
              >
                <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0 text-xl font-semibold tracking-tight text-cyan-400">
                  💠
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm flex items-center gap-1.5">
                    Bitget Wallet
                    <span className="text-[10px] bg-cyan-500/20 text-cyan-400 font-semibold px-1.5 py-0.5 rounded">Direct App</span>
                  </p>
                  <p className="text-zinc-400 text-xs">Opens Bitget Wallet app directly</p>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>

              {/* Trust Wallet */}
              <button
                disabled={isConnectPending}
                onClick={() => {
                  const isMobile = typeof window !== "undefined" && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
                  const isAndroid = typeof window !== "undefined" && /android/i.test(navigator.userAgent);
                  const hasInjected = typeof window !== "undefined" && (typeof (window as unknown as Record<string, unknown>).ethereum !== "undefined" || typeof (window as unknown as Record<string, unknown>).trustwallet !== "undefined");
                  const injConn = connectors.find(c => c.id.toLowerCase().includes("injected")) || connectors[0];
                  
                  if (isMobile && !hasInjected) {
                    setShowConnectModal(false);
                    if (isAndroid) {
                      const link = document.createElement("a");
                      link.href = "intent://open_url?coin_id=60&url=https%3A%2F%2Fwww.gmdexai.xyz#Intent;scheme=trust;package=com.wallet.crypto.trustapp;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end;";
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } else {
                      window.location.href = "trust://open_url?coin_id=60&url=https%3A%2F%2Fwww.gmdexai.xyz";
                    }
                    return;
                  }
                  if (injConn) connect({ connector: injConn }, { onSuccess: () => setShowConnectModal(false) });
                }}
                className="flex items-center gap-3.5 w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-500/40 rounded-2xl transition-all duration-200 group cursor-pointer text-left"
              >
                <div className="h-10 w-10 rounded-xl bg-blue-600/10 border border-blue-600/20 flex items-center justify-center flex-shrink-0 text-xl text-blue-400">
                  🛡️
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm">Trust Wallet</p>
                  <p className="text-zinc-400 text-xs">Opens Trust Wallet app directly</p>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>

              {/* OKX Wallet */}
              <button
                disabled={isConnectPending}
                onClick={() => {
                  const isMobile = typeof window !== "undefined" && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
                  const isAndroid = typeof window !== "undefined" && /android/i.test(navigator.userAgent);
                  const hasInjected = typeof window !== "undefined" && (typeof (window as unknown as Record<string, unknown>).ethereum !== "undefined" || typeof (window as unknown as Record<string, unknown>).okxwallet !== "undefined");
                  const injConn = connectors.find(c => c.id.toLowerCase().includes("injected")) || connectors[0];
                  
                  if (isMobile && !hasInjected) {
                    setShowConnectModal(false);
                    if (isAndroid) {
                      const link = document.createElement("a");
                      link.href = "intent://wallet/dapp/url?dappUrl=https%3A%2F%2Fwww.gmdexai.xyz#Intent;scheme=okx;package=com.okinc.okex.gp;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end;";
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } else {
                      window.location.href = "okx://wallet/dapp/url?dappUrl=https%3A%2F%2Fwww.gmdexai.xyz";
                    }
                    return;
                  }
                  if (injConn) connect({ connector: injConn }, { onSuccess: () => setShowConnectModal(false) });
                }}
                className="flex items-center gap-3.5 w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 rounded-2xl transition-all duration-200 group cursor-pointer text-left"
              >
                <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0 text-xl font-semibold text-white">
                  ⬛
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm">OKX Wallet</p>
                  <p className="text-zinc-400 text-xs">Opens OKX Wallet app directly</p>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>

              {/* Rabby / Browser Extension (Injected) */}
              <button
                disabled={isConnectPending}
                onClick={() => {
                  const injConn = connectors.find(c => c.id.toLowerCase().includes("injected")) || connectors[0];
                  if (injConn) connect({ connector: injConn }, { onSuccess: () => setShowConnectModal(false) });
                }}
                className="flex items-center gap-3.5 w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 card-hover rounded-2xl transition-all duration-200 group cursor-pointer text-left"
              >
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0 text-xl">
                  🐰
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm">Rabby / Injected Provider</p>
                  <p className="text-zinc-400 text-xs">Browser extension or in-app Web3</p>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Slippage & Transaction Settings Modal (Option 4) ─── */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#03070b]/70 backdrop-blur-sm" onClick={() => setShowSettingsModal(false)} />
          <div className="relative card rounded-[28px] w-full max-w-sm p-6 text-white">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-[#01C38E]" />
                <h2 className="text-lg font-semibold">Swap Settings</h2>
              </div>
              <button onClick={() => setShowSettingsModal(false)} className="p-1 hover:bg-white/10 rounded-lg transition-colors cursor-pointer">
                <X className="h-5 w-5 text-zinc-400" />
              </button>
            </div>

            {/* Slippage Tolerance */}
            <div className="mb-5">
              <label className="text-xs text-zinc-400 font-semibold mb-2.5 block">Slippage Tolerance</label>
              <div className="grid grid-cols-4 gap-2">
                {[0.1, 0.5, 1.0].map((val) => (
                  <button
                    key={val}
                    onClick={() => { setSlippage(val); setCustomSlippage(""); }}
                    className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                      slippage === val && !customSlippage
                        ? "bg-[#01C38E] border-[#01C38E] text-white shadow-none"
                        : "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {val}%
                  </button>
                ))}
                <div className="relative">
                  <input
                    type="number"
                    placeholder="Custom"
                    value={customSlippage}
                    onChange={(e) => { setCustomSlippage(e.target.value); }}
                    className={`w-full py-2 px-2.5 rounded-xl text-xs font-semibold bg-white/5 border text-center outline-none transition-all ${
                      customSlippage ? "border-[#01C38E] text-[#01C38E]" : "border-white/10 text-white placeholder-zinc-500"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Transaction Deadline */}
            <div className="mb-5">
              <label className="text-xs text-zinc-400 font-semibold mb-2 block">Transaction Deadline</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={deadlineMinutes}
                  onChange={(e) => setDeadlineMinutes(Number(e.target.value) || 20)}
                  className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm font-semibold text-white outline-none w-24 text-center"
                />
                <span className="text-xs text-zinc-400">minutes</span>
              </div>
            </div>

            {/* Router info */}
            <div className="field rounded-2xl p-4 text-xs space-y-2">
              <div className="flex justify-between text-zinc-400">
                <span>Protocol Treasury Fee</span>
                <span className="text-[#01C38E] font-semibold">0.1%</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Base Builder Attribution</span>
                <span className="text-white font-mono font-semibold">ERC-8021</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Token Selector & Custom Token Import Modal (Option 3) ─── */}
      {tokenModalTarget !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Select token"
          onKeyDown={(e) => { if (e.key === "Escape") setTokenModalTarget(null); }}
        >
          <div className="absolute inset-0 bg-[#03070b]/70 backdrop-blur-sm" onClick={() => setTokenModalTarget(null)} />
          <div className="relative card rounded-[28px] w-full max-w-md p-6 text-white max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <h2 className="text-lg font-semibold">Select Token</h2>
              <button onClick={() => setTokenModalTarget(null)} className="p-1 hover:bg-white/10 rounded-lg transition-colors cursor-pointer">
                <X className="h-5 w-5 text-zinc-400" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative mb-4">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                autoFocus
                placeholder="Search name, symbol or paste address 0x..."
                value={tokenSearchQuery}
                onChange={(e) => setTokenSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 focus:border-[#01C38E] rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white outline-none placeholder-zinc-500 transition-all font-mono"
              />
            </div>

            {/* Quick Pills */}
            <div className="flex flex-wrap gap-1.5 mb-4 pb-3 border-b border-white/5">
              {allTokens.slice(0, 7).map((t) => (
                <button
                  key={`pill-${t.symbol}`}
                  onClick={() => {
                    if (tokenModalTarget === "input") setInputToken(t);
                    if (tokenModalTarget === "output") setOutputToken(t);
                    if (tokenModalTarget === "poolA") setPoolTokenA(t);
                    if (tokenModalTarget === "poolB") setPoolTokenB(t);
                    setTokenModalTarget(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold transition-all cursor-pointer"
                >
                  <TokenIcon symbol={t.symbol} image={t.image} className="w-4 h-4 rounded-full" />
                  <span>{t.symbol}</span>
                </button>
              ))}
            </div>

            {/* Address Search On-Chain Import Card */}
            {isAddressSearch && customSymbol && (
              <div className="bg-gradient-to-r from-[#01C38E]/10 to-transparent border border-[#01C38E]/30 rounded-2xl p-4 flex items-center justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-sm">{String(customSymbol)}</span>
                    <span className="text-[10px] bg-[#01C38E]/20 text-[#01C38E] font-semibold px-2 py-0.5 rounded">Custom Token</span>
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">{String(customName || "ERC20 Token")} • {Number(customDecimals || 18)} Decimals</div>
                  <div className="text-[11px] text-amber-300 mt-1">
                    Anyone can create a token with any name. Check the address on{" "}
                    <a href={`https://basescan.org/token/${tokenSearchQuery}`} target="_blank" rel="noopener noreferrer" className="underline">Basescan</a>{" "}
                    before you import it.
                  </div>
                </div>
                <button
                  onClick={() => handleImportToken({
                    address: tokenSearchQuery,
                    chainId: 8453,
                    decimals: Number(customDecimals || 18),
                    name: String(customName || customSymbol),
                    symbol: String(customSymbol),
                    image: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/info/logo.png"
                  })}
                  className="px-3.5 py-1.5 btn-primary font-semibold text-xs rounded-xl transition-all shadow-none cursor-pointer"
                >
                  Import
                </button>
              </div>
            )}

            {/* Token List */}
            <div className="overflow-y-auto flex-1 space-y-1 pr-1">
              {allTokens
                .filter((t) => {
                  const q = tokenSearchQuery.toLowerCase();
                  return t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q) || t.address.toLowerCase() === q;
                })
                .sort((a, b) => {
                  // Tokens you hold come first, largest value first. Order is unchanged when no wallet is connected.
                  const rowA = portfolio.rows.find((r) => r.symbol === a.symbol);
                  const rowB = portfolio.rows.find((r) => r.symbol === b.symbol);
                  const heldA = rowA && rowA.amount > 0 ? 1 : 0;
                  const heldB = rowB && rowB.amount > 0 ? 1 : 0;
                  if (heldA !== heldB) return heldB - heldA;
                  return (rowB?.usd ?? 0) - (rowA?.usd ?? 0);
                })
                .map((t) => {
                  const held = portfolio.rows.find((r) => r.symbol === t.symbol);
                  const isCustom = customTokens.some(ct => ct.address.toLowerCase() === t.address.toLowerCase());
                  return (
                    <div
                      key={`tok-${t.symbol}-${t.address}`}
                      className="flex items-center justify-between p-3 rounded-2xl hover:bg-white/5 border border-transparent hover:border-white/5 transition-all group"
                    >
                      <button
                        onClick={() => {
                          if (tokenModalTarget === "input") setInputToken(t);
                          if (tokenModalTarget === "output") setOutputToken(t);
                          if (tokenModalTarget === "poolA") setPoolTokenA(t);
                          if (tokenModalTarget === "poolB") setPoolTokenB(t);
                          setTokenModalTarget(null);
                        }}
                        className="flex items-center gap-3 flex-1 text-left cursor-pointer"
                      >
                        <TokenIcon symbol={t.symbol} image={t.image} className="w-8 h-8 rounded-full" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white text-sm">{t.symbol}</span>
                            {isCustom && <span className="text-[9px] bg-white/10 text-zinc-400 font-semibold px-1.5 py-0.5 rounded">Custom</span>}
                          </div>
                          <p className="text-xs text-zinc-500">{t.name}</p>
                        </div>
                      </button>

                      {isConnected && held && held.amount > 0 && (
                        <div className="text-right mr-2">
                          <div className="text-sm font-medium text-white">{held.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</div>
                          {held.usd !== null && <div className="text-xs text-zinc-500">{formatUsd(held.usd)}</div>}
                        </div>
                      )}

                      {isCustom && (
                        <button
                          onClick={() => handleRemoveCustomToken(t.address)}
                          className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                          title="Remove custom token"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* GM AI Autonomous Trading Agent Copilot */}
      <AIAgentCopilot
        onAutoFillSwap={handleAutoFillSwap}
        onNavigateTab={(tab) => { setActiveTab(tab); setError(""); setTxHash(""); }}
        walletConnected={isConnected}
        walletBalance={balanceData ? parseFloat(balanceData.formatted || "0").toFixed(4) : "0.00"}
      />
    </div>
  );
}
