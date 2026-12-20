"use client";

import { useMemo } from "react";
import { LiFiWidget, type WidgetConfig } from "@lifi/widget";

const BASE_CHAIN_ID = 8453;
const ETHEREUM_CHAIN_ID = 1;

// The route service also lists test networks. This app is mainnet only, so hide them.
// Sepolia (Ethereum, OP, Arbitrum, Base) and Arc Testnet.
const TESTNET_CHAIN_IDS = [11155111, 11155420, 421614, 84532, 5042002];

export default function BridgeWidget() {
  const config = useMemo<WidgetConfig>(() => {
    return {
      integrator: process.env.NEXT_PUBLIC_LIFI_INTEGRATOR || "GMDEXAI",
      // The app's own wallet setup only knows Base, so switching to another chain fails with
      // "Chain not configured". The bridge manages its own wallet connection with every chain.
      walletConfig: { forceInternalWalletManagement: true },
      chains: { deny: TESTNET_CHAIN_IDS },
      variant: "compact",
      appearance: "dark",
      // Default route: Ethereum to Base. Users can flip direction or pick any chain in the widget.
      fromChain: ETHEREUM_CHAIN_ID,
      toChain: BASE_CHAIN_ID,
      theme: {
        palette: {
          primary: { main: "#01C38E" },
          secondary: { main: "#12d9a3" },
          background: { default: "#080d12", paper: "#0d141b" },
          text: { primary: "#eef2f6", secondary: "#8b97a5" },
        },
        shape: { borderRadius: 16, borderRadiusSecondary: 14 },
        typography: { fontFamily: "var(--font-geist-sans), Arial, sans-serif" },
        container: {
          border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: "28px",
          boxShadow: "0 24px 48px -24px rgba(0,0,0,0.55)",
        },
      },
    };
  }, []);

  return (
    <LiFiWidget integrator={config.integrator} config={config} />
  );
}
