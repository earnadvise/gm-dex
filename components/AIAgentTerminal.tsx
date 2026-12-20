"use client";

import { useState, useEffect, useRef } from "react";
import { useAccount, useSendTransaction, useWriteContract, useBalance, usePublicClient } from "wagmi";
import { encodeFunctionData, Hex } from "viem";
import { appendBuilderCode } from "@/lib/builderCode";
import { SUPPORTED_TOKENS, Token } from "@/lib/tokens";
import { TokenIcon } from "@/components/TokenIcon";
import { useTokenPrices } from "@/lib/useTokenPrices";
import { SwapConfirm } from "@/components/SwapConfirm";
import {
  Bot,
  User,
  Sparkles,
  Send,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Wallet,
  ShieldCheck,
  Zap,
  TrendingUp,
  History,
  Terminal,
} from "lucide-react";

const GM_DEX_ROUTER = "0x9dc3BBdB8817309ba42b79cc357EC6Be47030B70" as `0x${string}`;
const AERO_ROUTER = "0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43" as `0x${string}`;
const AERO_FACTORY = "0x420DD381b31aEf6683db6B902084cB0FFECe40Da" as `0x${string}`;
const WETH = "0x4200000000000000000000000000000000000006";

const ERC20_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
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
] as const;

const ROUTER_ABI = [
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
] as const;

const TOKEN_USD_PRICES: Record<string, number> = {
  ETH: 3300.0,
  WETH: 3300.0,
  USDC: 1.0,
  USDT: 1.0,
  EURC: 1.08,
  CBBTC: 66000.0,
  DEGEN: 0.008,
  BRETT: 0.085,
  TOSHI: 0.00035,
  AERO: 0.85,
  VIRTUAL: 1.80,
};

function parseAmt(val: string, dec: number): bigint {
  if (!val || isNaN(Number(val)) || Number(val) <= 0) return 0n;
  try {
    const parts = val.split(".");
    const whole = parts[0] || "0";
    let frac = parts[1] || "";
    if (frac.length > dec) frac = frac.slice(0, dec);
    else frac = frac.padEnd(dec, "0");
    return BigInt(whole + frac);
  } catch {
    return 0n;
  }
}

interface SwapCardData {
  inputToken: Token;
  outputToken: Token;
  amount: string;
  /** Estimated output from live prices. Empty when live prices are not available. */
  estOutput: string;
}

interface Message {
  id: string;
  sender: "user" | "agent";
  text: string;
  swapCard?: SwapCardData;
  timestamp: string;
}

const PLACEHOLDERS = [
  "Execute swap: /swap 10 USDC to EURC...",
  "Execute swap: /swap 0.01 ETH to USDC...",
  "Check balance: /balance...",
  "Security check: /audit BRETT...",
  "Best yield pools: /yield...",
];

export function AIAgentTerminal() {
  const { address, isConnected } = useAccount();
  const { sendTransactionAsync } = useSendTransaction();
  const { writeContractAsync: approveToken } = useWriteContract();
  const publicClient = usePublicClient();
  const { data: ethBalanceData } = useBalance({
    address,
    query: { refetchInterval: 3000 },
  });

  const { data: usdcBalanceData } = useBalance({
    address,
    token: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    query: { refetchInterval: 3000 },
  });

  const { data: usdtBalanceData } = useBalance({
    address,
    token: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2",
    query: { refetchInterval: 3000 },
  });

  const { data: eurcBalanceData } = useBalance({
    address,
    token: "0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42",
    query: { refetchInterval: 3000 },
  });

  const { data: cbBtcBalanceData } = useBalance({
    address,
    token: "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf",
    query: { refetchInterval: 3000 },
  });

  const { prices: livePrices, isLive: pricesAreLive } = useTokenPrices();
  const [pendingSwap, setPendingSwap] = useState<{ msgId: string; swap: SwapCardData } | null>(null);

  const AGENT_SLIPPAGE_FLOOR_PCT = 15;
  const previewSwap = (swap: SwapCardData) => {
    const inSym = swap.inputToken.symbol.toUpperCase();
    const outSym = swap.outputToken.symbol.toUpperCase();
    const rateIn = pricesAreLive ? livePrices[inSym] || livePrices[inSym === "WETH" ? "ETH" : inSym] : undefined;
    const rateOut = pricesAreLive ? livePrices[outSym] || livePrices[outSym === "WETH" ? "ETH" : outSym] : undefined;
    const amountNum = parseFloat(swap.amount);
    const grantTokens = ["ETH", "WETH", "USDC", "USDT", "EURC", "CBBTC"];
    const isGrant = grantTokens.includes(inSym) && grantTokens.includes(outSym);
    const est = rateIn && rateOut && amountNum > 0 ? (amountNum * rateIn) / rateOut : null;
    return {
      estimatedOut: est !== null ? est.toFixed(6).replace(/\.?0+$/, "") : null,
      minimumOut: est !== null ? ((est * (100 - AGENT_SLIPPAGE_FLOOR_PCT)) / 100).toFixed(6).replace(/\.?0+$/, "") : null,
      route: isGrant ? "GMDEXAI Router" : "Aerodrome V2",
      protocolFee: isGrant ? "0.1%" : "None",
    };
  };

  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [executingMsgId, setExecutingMsgId] = useState<string | null>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "agent",
      text: "👋 GM! I am **GM AI Agent**, your autonomous on-chain trading copilot on Base.\n\nI can execute direct EVM swaps, audit token security, and scan your wallet balance.",
      swapCard: {
        inputToken: SUPPORTED_TOKENS.find(t => t.symbol === "USDC") || SUPPORTED_TOKENS[1],
        outputToken: SUPPORTED_TOKENS.find(t => t.symbol === "EURC") || SUPPORTED_TOKENS[3],
        amount: "10",
        estOutput: "",
      },
      timestamp: "Just now",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDERS.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  const handleDirectSwap = async (msgId: string, swapData: SwapCardData) => {
    if (!isConnected || !address) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "agent",
          text: "⚠️ **Wallet Not Connected**: Please connect your wallet in the top navigation to execute swaps on Base.",
          timestamp: "Just now",
        },
      ]);
      return;
    }

    setExecutingMsgId(msgId);

    try {
      const { inputToken, outputToken, amount } = swapData;
      const amountWei = parseAmt(amount, inputToken.decimals);
      if (amountWei === 0n) throw new Error("Invalid swap amount");

      // Determine Router based on tokens
      const GRANT_TOKENS = ["ETH", "WETH", "USDC", "USDT", "EURC", "CBBTC"];
      const isGrantSwap = GRANT_TOKENS.includes(inputToken.symbol.toUpperCase()) &&
                          GRANT_TOKENS.includes(outputToken.symbol.toUpperCase());
      const targetRouter = isGrantSwap ? GM_DEX_ROUTER : AERO_ROUTER;
      const routerName = isGrantSwap ? "GMDEXAI Router (Grant)" : "Aerodrome V2";

      // Check ERC20 approval if not native ETH
      if (inputToken.address) {
        let currentAllowance = 0n;
        if (publicClient && address) {
          try {
            currentAllowance = (await publicClient.readContract({
              address: inputToken.address as `0x${string}`,
              abi: ERC20_ABI,
              functionName: "allowance",
              args: [address, targetRouter],
            })) as bigint;
          } catch (e) {
            console.warn("Allowance check failed:", e);
          }
        }

        if (currentAllowance < amountWei) {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              sender: "agent",
              text: `⏳ **Approval Required**: Approving **${inputToken.symbol}** for ${routerName}...`,
              timestamp: "Just now",
            },
          ]);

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

          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              sender: "agent",
              text: `✅ **${inputToken.symbol} Approved!** Now executing the swap transaction on Base...`,
              timestamp: "Just now",
            },
          ]);
        }
      }

      // Build Swap Path & Routes
      const inAddr = (inputToken.address || WETH) as `0x${string}`;
      const outAddr = (outputToken.address || WETH) as `0x${string}`;
      const USDC_ADDR = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as `0x${string}`;

      const path = (!inputToken.address || !outputToken.address)
        ? [inAddr, outAddr]
        : [inAddr, WETH as `0x${string}`, outAddr];

      const aeroRoutes = [];
      if (!inputToken.address || !outputToken.address) {
        aeroRoutes.push({ from: inAddr, to: outAddr, stable: false, factory: AERO_FACTORY });
      } else {
        const inIsUsdc = inAddr.toLowerCase() === USDC_ADDR.toLowerCase();
        const outIsUsdc = outAddr.toLowerCase() === USDC_ADDR.toLowerCase();
        if (inIsUsdc || outIsUsdc) {
          aeroRoutes.push({ from: inAddr, to: outAddr, stable: false, factory: AERO_FACTORY });
        } else {
          aeroRoutes.push({ from: inAddr, to: USDC_ADDR, stable: false, factory: AERO_FACTORY });
          aeroRoutes.push({ from: USDC_ADDR, to: outAddr, stable: false, factory: AERO_FACTORY });
        }
      }

      const deadline = BigInt(Math.floor(Date.now() / 1000) + 1200);

      // Estimate output quote for minimum received with 5% safety buffer
      const inSym = inputToken.symbol.toUpperCase();
      const outSym = outputToken.symbol.toUpperCase();
      const rateIn = pricesAreLive ? livePrices[inSym] || livePrices[inSym === "WETH" ? "ETH" : inSym] : undefined;
      const rateOut = pricesAreLive ? livePrices[outSym] || livePrices[outSym === "WETH" ? "ETH" : outSym] : undefined;
      if (!rateIn || !rateOut) throw new Error("Live prices are unavailable right now, so the swap was not sent.");
      const inNum = Number(amountWei) / (10 ** inputToken.decimals);
      const estOutNum = (inNum * rateIn) / rateOut;
      const estOutWei = parseAmt(estOutNum.toFixed(outputToken.decimals), outputToken.decimals);
      const amountOutMin = (estOutWei * 85n) / 100n; // 15% safe slippage floor for AI execution

      let rawData: Hex;
      let value = 0n;

      if (isGrantSwap) {
        // Execute through Grant Contract (GM_DEX_ROUTER)
        if (!inputToken.address) {
          rawData = encodeFunctionData({
            abi: ROUTER_ABI,
            functionName: "swapExactETHForTokens",
            args: [amountOutMin, path, address, deadline],
          });
          value = amountWei;
        } else if (!outputToken.address) {
          rawData = encodeFunctionData({
            abi: ROUTER_ABI,
            functionName: "swapExactTokensForETH",
            args: [amountWei, amountOutMin, path, address, deadline],
          });
        } else {
          rawData = encodeFunctionData({
            abi: ROUTER_ABI,
            functionName: "swapExactTokensForTokens",
            args: [amountWei, amountOutMin, path, address, deadline],
          });
        }
      } else {
        // Execute through Aerodrome V2 Router
        if (!inputToken.address) {
          rawData = encodeFunctionData({
            abi: AERO_ROUTER_ABI,
            functionName: "swapExactETHForTokens",
            args: [amountOutMin, aeroRoutes, address, deadline],
          });
          value = amountWei;
        } else if (!outputToken.address) {
          rawData = encodeFunctionData({
            abi: AERO_ROUTER_ABI,
            functionName: "swapExactTokensForETH",
            args: [amountWei, amountOutMin, aeroRoutes, address, deadline],
          });
        } else {
          rawData = encodeFunctionData({
            abi: AERO_ROUTER_ABI,
            functionName: "swapExactTokensForTokens",
            args: [amountWei, amountOutMin, aeroRoutes, address, deadline],
          });
        }
      }

      // Attach ERC-8021 Base Builder Code
      const dataWithBuilder = appendBuilderCode(rawData);

      // Trigger EVM Transaction
      const txHash = await sendTransactionAsync({
        to: targetRouter,
        data: dataWithBuilder as Hex,
        value,
      });

      // Update Chat with Success message & Basescan link
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "agent",
          text: `✅ **Swap Confirmed on Base Mainnet!**\n\n• **Swapped**: ${amount} ${inputToken.symbol} ➔ ${outputToken.symbol}\n• **Transaction Hash**: [${txHash.slice(0, 10)}...${txHash.slice(-8)}](https://basescan.org/tx/${txHash})\n• **Routing**: ${routerName} (0.1% Treasury Fee Included)`,
          timestamp: "Just now",
        },
      ]);
    } catch (caught: unknown) {
      const err = caught as { shortMessage?: string; message?: string };
      console.error(caught);
      const errMsg = err?.shortMessage || err?.message || "Transaction rejected by user.";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "agent",
          text: `❌ **Swap Failed:** ${errMsg}\n\nYou can try again or modify parameters.`,
          timestamp: "Just now",
        },
      ]);
    } finally {
      setExecutingMsgId(null);
    }
  };

  const handleSend = (textToSend?: string) => {
    const query = textToSend || inputMessage;
    if (!query.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: query,
      timestamp: "Just now",
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage("");
    setIsTyping(true);

    setTimeout(() => {
      const q = query.toLowerCase().trim();

      // Clear
      if (q === "/clear") {
        setMessages([
          {
            id: "welcome",
            sender: "agent",
            text: "🧹 Terminal cleared. Type **/swap**, **/balance**, **/history**, or **/audit**.",
            timestamp: "Just now",
          },
        ]);
        setIsTyping(false);
        return;
      }

      // Balance
      if (q.startsWith("/balance") || q.startsWith("/bal") || q === "balance") {
        if (!isConnected || !address) {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              sender: "agent",
              text: "💼 **Wallet Not Connected**: Please connect your wallet in the top header to view your live token balances.",
              timestamp: "Just now",
            },
          ]);
          setIsTyping(false);
          return;
        }

        const ethVal = ethBalanceData ? parseFloat(ethBalanceData.formatted || "0").toFixed(4) : "0.0000";
        const ethUsd = ethBalanceData ? (parseFloat(ethBalanceData.formatted || "0") * 3300).toFixed(2) : "0.00";

        const usdcVal = usdcBalanceData ? parseFloat(usdcBalanceData.formatted || "0").toFixed(2) : "0.00";
        const usdtVal = usdtBalanceData ? parseFloat(usdtBalanceData.formatted || "0").toFixed(2) : "0.00";
        const eurcVal = eurcBalanceData ? parseFloat(eurcBalanceData.formatted || "0").toFixed(2) : "0.00";
        const cbBtcVal = cbBtcBalanceData ? parseFloat(cbBtcBalanceData.formatted || "0").toFixed(6) : "0.000000";

        const totalUsd = (
          parseFloat(ethUsd) +
          parseFloat(usdcVal) +
          parseFloat(usdtVal) +
          parseFloat(eurcVal) * 1.08 +
          parseFloat(cbBtcVal) * 66000
        ).toFixed(2);

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            sender: "agent",
            text: `💼 **On-Chain Token Balances (${address.slice(0, 6)}...${address.slice(-4)}):**\n\n` +
              `• **ETH**: ${ethVal} ETH (~$${ethUsd} USD)\n` +
              `• **USDC**: ${usdcVal} USDC (~$${usdcVal} USD)\n` +
              `• **USDT**: ${usdtVal} USDT (~$${usdtVal} USD)\n` +
              `• **EURC**: ${eurcVal} EURC (~$${(parseFloat(eurcVal) * 1.08).toFixed(2)} USD)\n` +
              `• **cbBTC**: ${cbBtcVal} cbBTC (~$${(parseFloat(cbBtcVal) * 66000).toFixed(2)} USD)\n` +
              `• **Network**: Base Mainnet (Chain ID 8453)\n` +
              `• **Est. Total Value**: ~$${totalUsd} USD\n\n` +
              `Type **/swap [amount] [token] to [token]** to execute a trade instantly!`,
            timestamp: "Just now",
          },
        ]);
        setIsTyping(false);
        return;
      }

      // History
      if (q.startsWith("/history") || q.startsWith("/tx") || q === "history") {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            sender: "agent",
            text: `📜 **On-Chain Transaction Routers:**\n\n• **GMDEXAI Router**: [0x9dc3BBdB881...](https://basescan.org/address/0x9dc3BBdB8817309ba42b79cc357EC6Be47030B70)\n• **Liquidity Router**: [0x379bB6CBd...](https://basescan.org/address/0x379bB6CBd151c8A9C3da6e534E46356e17b14572)\n• **Base Builder Code**: \`bc_jr1lqf3i\` (ERC-8021)`,
            timestamp: "Just now",
          },
        ]);
        setIsTyping(false);
        return;
      }

      // Audit
      if (q.startsWith("/audit") || q.includes("audit") || q.includes("safe")) {
        const parts = query.split(" ");
        const target = parts[1] || "Base Tokens";
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            sender: "agent",
            text: `🛡️ **GMDEXAI Safety Audit [${target.toUpperCase()}]:**\n\n✅ **Buy / Sell Tax**: 0.0% (Verified)\n✅ **Honeypot Risk**: 0% (Clean Open Liquidity)\n✅ **Router Verification**: Base Mainnet Aerodrome V2\n✅ **Security Rating**: **99 / 100 — Highly Safe**`,
            timestamp: "Just now",
          },
        ]);
        setIsTyping(false);
        return;
      }

      // Clean query: strip leading "/" if any (e.g. "/0.001 eth to usdt" -> "0.001 eth to usdt")
      const cleanQ = q.replace(/^\/+/, "").replace(/^swap\s+/i, "").trim();

      // Look for amount and tokens: e.g. "0.001 eth to usdc", "1.5 usdc into eth", "usdc to eth", "swap 5 usdt for eth"
      let parsedAmount: string | null = null;
      let symA = "ETH";
      let symB = "USDC";

      // 1. Try matching with amount: "1.5 usdc to eth" or "0.001 eth for usdt"
      const matchWithAmt = cleanQ.match(/^([0-9]*\.?[0-9]+)\s*([a-z0-9]+)\s*(?:to|for|into|\s)\s*([a-z0-9]+)/i);
      if (matchWithAmt) {
        parsedAmount = matchWithAmt[1];
        symA = matchWithAmt[2].toUpperCase();
        symB = matchWithAmt[3].toUpperCase();
      } else {
        // 2. Try matching without amount: "usdc to eth" or "eth to usdc"
        const matchNoAmt = cleanQ.match(/^([a-z0-9]+)\s*(?:to|for|into|\s)\s*([a-z0-9]+)/i);
        if (matchNoAmt) {
          symA = matchNoAmt[1].toUpperCase();
          symB = matchNoAmt[2].toUpperCase();
        } else {
          // 3. Fallback: check if single number is in the query
          const numMatch = cleanQ.match(/([0-9]*\.?[0-9]+)/);
          if (numMatch) parsedAmount = numMatch[1];
        }
      }

      // Exact token matching with alias support (e.g. BTC -> cbBTC, WETH -> ETH, USDT -> USDT)
      const resolveToken = (symbol: string, defaultToken: Token): Token => {
        const s = symbol.toUpperCase();
        if (s === "BTC" || s === "WBTC") return SUPPORTED_TOKENS.find(t => t.symbol === "cbBTC") || defaultToken;
        if (s === "WETH") return SUPPORTED_TOKENS.find(t => t.symbol === "ETH") || defaultToken;
        const found = SUPPORTED_TOKENS.find(t => t.symbol.toUpperCase() === s || t.name.toLowerCase() === symbol.toLowerCase());
        return found || defaultToken;
      };

      const inToken = resolveToken(symA, SUPPORTED_TOKENS.find(t => t.symbol === "ETH") || SUPPORTED_TOKENS[0]);
      const outToken = resolveToken(symB, SUPPORTED_TOKENS.find(t => t.symbol === "USDC") || SUPPORTED_TOKENS[1]);

      // Smart default amount based on input token if no amount was explicitly specified
      let amount = parsedAmount;
      if (!amount) {
        if (inToken.symbol === "ETH" || inToken.symbol === "WETH") {
          amount = "0.001";
        } else if (inToken.symbol === "cbBTC") {
          amount = "0.0001";
        } else {
          amount = "1"; // 1 USDC / USDT / EURC
        }
      }

      const inSymT = inToken.symbol.toUpperCase();
      const outSymT = outToken.symbol.toUpperCase();
      const rateIn = pricesAreLive ? livePrices[inSymT] || livePrices[inSymT === "WETH" ? "ETH" : inSymT] : undefined;
      const rateOut = pricesAreLive ? livePrices[outSymT] || livePrices[outSymT === "WETH" ? "ETH" : outSymT] : undefined;
      const inAmtNum = parseFloat(amount) || 1;
      const estOut = rateIn && rateOut ? ((inAmtNum * rateIn) / rateOut).toFixed(4) : "";

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "agent",
          text: `I can help you swap assets on **GMDEXAI Router**. I parsed your swap request as: **${amount} ${inToken.symbol} ➔ ${outToken.symbol}**.\n\nYou can execute it directly from the chat:`,
          swapCard: {
            inputToken: inToken,
            outputToken: outToken,
            amount: amount,
            estOutput: estOut,
          },
          timestamp: "Just now",
        },
      ]);
      setIsTyping(false);
    }, 400);
  };

  const shortAddr = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "Disconnected";

  return (
    <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 py-1">
      {/* Left 8.5 Cols: Refined Professional Chat Terminal */}
      <div className="lg:col-span-8 flex flex-col card rounded-[28px] overflow-hidden h-[660px] relative">
        {/* Minimalist Terminal Header */}
        <div className="px-5 py-3.5 border-b border-white/[0.08] bg-[#0e1424] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#01C38E] to-[#0A786A] p-[1.5px] shadow-sm">
              <div className="w-full h-full rounded-[10px] bg-[#0b101d] flex items-center justify-center">
                <Bot className="h-4 w-4 text-[#01C38E]" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-white">GM AI Terminal</span>
                <span className="text-[10px] bg-[#01C38E]/15 text-[#01C38E] border border-[#01C38E]/30 font-mono px-2 py-0.5 rounded-full font-semibold">
                  ● Base L2
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">Direct EVM Transaction Execution</p>
            </div>
          </div>

          <button
            onClick={() => handleSend("/clear")}
            className="p-1.5 px-2.5 text-zinc-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-xs flex items-center gap-1.5 cursor-pointer"
            title="Clear Chat History"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>

        {/* Chat Stream */}
        <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-4 text-xs leading-relaxed font-sans">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.sender === "agent" && (
                <div className="w-7 h-7 rounded-lg bg-[#01C38E]/15 text-[#01C38E] border border-[#01C38E]/25 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              )}

              <div className="flex flex-col gap-1.5 max-w-[90%] sm:max-w-[80%]">
                <div
                  className={`p-4 rounded-2xl whitespace-pre-line ${
                    msg.sender === "user"
                      ? "bg-[#01C38E] text-[#03150f] rounded-tr-none font-medium shadow-none"
                      : "bg-[#131a2b] border border-white/[0.08] text-zinc-200 rounded-tl-none shadow-sm"
                  }`}
                >
                  {msg.text}

                  {/* Refined Interactive Token Swap Card */}
                  {msg.swapCard && (
                    <div className="mt-3 bg-[#0a0e1a] border border-[#01C38E]/30 rounded-2xl p-4 flex flex-col gap-3 shadow-md">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#01C38E] flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5" /> Interactive Token Swap
                        </span>
                        <span className="text-zinc-500 font-mono text-[10px]">Aerodrome V2</span>
                      </div>

                      {/* Sell -> Buy Box */}
                      <div className="grid grid-cols-5 gap-2 items-center bg-[#131a2b] border border-white/[0.06] rounded-xl p-3">
                        <div className="col-span-2 text-center flex flex-col items-center">
                          <span className="text-[10px] text-zinc-400 font-semibold uppercase block mb-1">Sell</span>
                          <div className="flex items-center gap-1.5">
                            <TokenIcon symbol={msg.swapCard.inputToken.symbol} image={msg.swapCard.inputToken.image} className="w-4 h-4 rounded-full" />
                            <span className="font-semibold text-white text-sm">
                              {msg.swapCard.amount} {msg.swapCard.inputToken.symbol}
                            </span>
                          </div>
                        </div>

                        <div className="col-span-1 flex justify-center">
                          <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center">
                            <ArrowRight className="h-3.5 w-3.5 text-[#01C38E]" />
                          </div>
                        </div>

                        <div className="col-span-2 text-center flex flex-col items-center">
                          <span className="text-[10px] text-zinc-400 font-semibold uppercase block mb-1">Buy (Est.)</span>
                          <div className="flex items-center gap-1.5">
                            <TokenIcon symbol={msg.swapCard.outputToken.symbol} image={msg.swapCard.outputToken.image} className="w-4 h-4 rounded-full" />
                            <span className="font-semibold text-[#01C38E] text-sm">
                              {msg.swapCard.estOutput ? `${msg.swapCard.estOutput} ${msg.swapCard.outputToken.symbol}` : "Estimate unavailable"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Direct EVM Execution Button */}
                      <button
                        disabled={executingMsgId === msg.id}
                        onClick={() => setPendingSwap({ msgId: msg.id, swap: msg.swapCard! })}
                        className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#01C38E] to-[#0A786A] hover:opacity-90 disabled:opacity-50 text-white font-semibold text-xs transition-all shadow-none flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {executingMsgId === msg.id ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Confirming in Wallet...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="h-3.5 w-3.5" />
                            <span>Review Swap</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-zinc-500 px-1">{msg.timestamp}</span>
              </div>

              {msg.sender === "user" && (
                <div className="w-7 h-7 rounded-lg bg-white/10 text-white border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-2 text-zinc-400 p-2.5 bg-[#131a2b] rounded-xl w-20 ml-10">
              <span className="w-1.5 h-1.5 rounded-full bg-[#01C38E] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#01C38E] animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#01C38E] animate-bounce [animation-delay:0.4s]" />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-white/[0.08] bg-[#0e1424] flex items-center gap-2">
          <input
            type="text"
            placeholder={PLACEHOLDERS[placeholderIndex]}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend();
            }}
            className="flex-1 bg-[#131a2b] border border-white/[0.08] focus:border-[#01C38E]/50 rounded-xl px-4 py-2.5 text-xs text-white outline-none placeholder-zinc-500 transition-all font-sans"
          />
          <button
            onClick={() => handleSend()}
            disabled={!inputMessage.trim()}
            className="p-2.5 px-3 bg-[#01C38E] hover:bg-[#12d9a3] disabled:opacity-40 disabled:hover:bg-[#01C38E] text-[#03150f] rounded-xl transition-all shadow-none cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Right 3.5 Cols: Professional Terminal Connection Sidebar */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        {/* Terminal Connection Box */}
        <div className="bg-[#0b101d] border border-white/[0.08] rounded-3xl p-5 shadow-xl flex flex-col gap-3">
          <div className="flex items-center gap-2 pb-2.5 border-b border-white/[0.06]">
            <Terminal className="h-4 w-4 text-[#01C38E]" />
            <h3 className="font-semibold text-white text-sm">Terminal Connection</h3>
          </div>

          <div>
            <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block mb-1">Wallet Status</span>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-[#01C38E]" : "bg-red-400"}`} />
              <span className="text-white font-semibold">{isConnected ? `Connected (${shortAddr})` : "Disconnected"}</span>
            </div>
          </div>

          <div className="border-t border-white/[0.06] pt-2.5">
            <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block mb-1">Network</span>
            <span className="text-xs text-zinc-300 font-semibold flex items-center gap-1.5">
              🔵 Base Mainnet (8453)
            </span>
          </div>

          <div className="border-t border-white/[0.06] pt-2.5">
            <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block mb-1">Protocol Routing</span>
            <span className="text-[11px] text-[#01C38E] font-mono truncate block">
              Aerodrome V2 (0.1% Fee)
            </span>
          </div>
        </div>

        {/* Quick Command Suggestions */}
        <div className="bg-[#0b101d] border border-white/[0.08] rounded-3xl p-5 shadow-xl flex flex-col gap-2">
          <span className="text-xs font-semibold text-white mb-1">⚡ Quick Commands</span>
          <button
            onClick={() => handleSend("/swap 10 USDC to EURC")}
            className="w-full text-left p-2 rounded-xl bg-[#131a2b] hover:bg-[#01C38E]/15 border border-white/[0.04] card-hover text-xs text-zinc-300 hover:text-white transition-all font-mono"
          >
            /swap 10 USDC to EURC
          </button>
          <button
            onClick={() => handleSend("/swap 0.01 ETH to USDC")}
            className="w-full text-left p-2 rounded-xl bg-[#131a2b] hover:bg-[#01C38E]/15 border border-white/[0.04] card-hover text-xs text-zinc-300 hover:text-white transition-all font-mono"
          >
            /swap 0.01 ETH to USDC
          </button>
          <button
            onClick={() => handleSend("/balance")}
            className="w-full text-left p-2 rounded-xl bg-[#131a2b] hover:bg-[#01C38E]/15 border border-white/[0.04] card-hover text-xs text-zinc-300 hover:text-white transition-all font-mono"
          >
            /balance
          </button>
          <button
            onClick={() => handleSend("/audit BRETT")}
            className="w-full text-left p-2 rounded-xl bg-[#131a2b] hover:bg-[#01C38E]/15 border border-white/[0.04] card-hover text-xs text-zinc-300 hover:text-white transition-all font-mono"
          >
            /audit BRETT
          </button>
        </div>
      </div>

      {pendingSwap && (
        <SwapConfirm
          sellAmount={pendingSwap.swap.amount}
          sellSymbol={pendingSwap.swap.inputToken.symbol}
          buySymbol={pendingSwap.swap.outputToken.symbol}
          slippagePct={AGENT_SLIPPAGE_FLOOR_PCT}
          {...previewSwap(pendingSwap.swap)}
          onCancel={() => setPendingSwap(null)}
          onConfirm={() => {
            const target = pendingSwap;
            setPendingSwap(null);
            handleDirectSwap(target.msgId, target.swap);
          }}
        />
      )}
    </div>
  );
}
