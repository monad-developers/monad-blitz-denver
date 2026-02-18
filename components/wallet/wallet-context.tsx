"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useDynamicContext } from "@dynamic-labs/sdk-react-core";
import { getChainByChainId, type ChainKey } from "@/lib/chains";
import { switchToChain } from "@/lib/network-switch";

export type WalletType = "metamask" | "walletconnect" | "coinbase" | "phantom";

export interface WalletState {
  address: string | null;
  shortAddress: string | null;
  balance: string | null;
  chainName: string | null;
  chainId: number | null;
  chainKey: ChainKey | null;
  walletType: WalletType | null;
  isConnecting: boolean;
  isConnected: boolean;
}

interface WalletContextValue extends WalletState {
  connect: (type: WalletType) => Promise<void>;
  disconnect: () => void;
  /** Open Dynamic wallet connect modal */
  openConnectModal: () => void;
  /** Switch to the given chain (Monad mainnet / testnet / Ethereum) */
  switchNetwork: (chainKey: ChainKey) => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function shortenAddress(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function connectorNameToWalletType(name: string | undefined): WalletType | null {
  if (!name) return null;
  const n = name.toLowerCase();
  if (n.includes("metamask")) return "metamask";
  if (n.includes("walletconnect")) return "walletconnect";
  if (n.includes("coinbase")) return "coinbase";
  if (n.includes("phantom")) return "phantom";
  return "metamask";
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const {
    primaryWallet,
    setShowAuthFlow,
    handleLogOut,
    sdkHasLoaded,
  } = useDynamicContext();

  const [state, setState] = useState<WalletState>({
    address: null,
    shortAddress: null,
    balance: null,
    chainName: null,
    chainId: null,
    chainKey: null,
    walletType: null,
    isConnecting: false,
    isConnected: false,
  });

  const providerRef = useRef<{ request: (args: { method: string; params?: unknown[] }) => Promise<unknown> } | null>(null);

  /* Sync from Dynamic primaryWallet to local state and backend */
  useEffect(() => {
    if (!sdkHasLoaded) return;
    if (!primaryWallet?.address) {
      providerRef.current = null;
      setState((s) => ({
        ...s,
        address: null,
        shortAddress: null,
        balance: null,
        chainName: null,
        chainId: null,
        chainKey: null,
        walletType: null,
        isConnected: false,
      }));
      return;
    }
    const address = primaryWallet.address;
    const walletType =
      connectorNameToWalletType(primaryWallet.connector?.name) ?? "metamask";
    if (typeof window !== "undefined" && (window as unknown as { ethereum?: { request: (a: unknown) => Promise<unknown> } }).ethereum) {
      providerRef.current = (window as unknown as { ethereum: { request: (a: unknown) => Promise<unknown> } }).ethereum;
    }

    const next: WalletState = {
      address,
      shortAddress: shortenAddress(address),
      balance: null,
      chainName: null,
      chainId: null,
      chainKey: null,
      walletType,
      isConnecting: false,
      isConnected: true,
    };
    setState(next);

    /* Sync to backend user table */
    fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wallet_address: address,
        wallet_type: walletType,
        chain_name: "Ethereum",
      }),
    }).catch(() => {});
  }, [sdkHasLoaded, primaryWallet?.address, primaryWallet?.connector?.name]);

  /* Poll / listen for current chain; only when connected and provider exists */
  useEffect(() => {
    if (!state.isConnected || typeof window === "undefined") return;
    const provider = (window as unknown as { ethereum?: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown>; on?: (e: string, cb: (hex: string) => void) => void } }).ethereum;
    if (!provider?.request) return;

    let cancelled = false;
    function updateChainId(hex: string) {
      const id = parseInt(hex, 16);
      if (isNaN(id) || cancelled) return;
      const chain = getChainByChainId(id);
      setState((s) => ({
        ...s,
        chainId: id,
        chainKey: chain?.key ?? null,
        chainName: chain?.nameShort ?? null,
      }));
    }

    provider.request({ method: "eth_chainId" }).then((hex) => {
      if (cancelled) return;
      updateChainId(hex as string);
    });

    const handler = (hex: string) => updateChainId(hex);
    provider.on?.("chainChanged", handler);
    return () => {
      cancelled = true;
      provider.removeListener?.("chainChanged", handler);
    };
  }, [state.isConnected]);

  const openConnectModal = useCallback(() => {
    setShowAuthFlow(true);
  }, [setShowAuthFlow]);

  const disconnect = useCallback(async () => {
    await handleLogOut();
    providerRef.current = null;
    setState((s) => ({
      ...s,
      address: null,
      shortAddress: null,
      balance: null,
      chainName: null,
      chainId: null,
      chainKey: null,
      walletType: null,
      isConnected: false,
    }));
  }, [handleLogOut]);

  const switchNetwork = useCallback(async (chainKey: ChainKey) => {
    const provider =
      typeof window !== "undefined" &&
      (window as unknown as { ethereum?: { request: (a: unknown) => Promise<unknown> } }).ethereum;
    if (!provider?.request) return;
    await switchToChain(provider as Parameters<typeof switchToChain>[0], chainKey);
  }, []);

  /* Legacy: connect(type) now opens Dynamic modal */
  const connect = useCallback(
    async (_type: WalletType) => {
      setShowAuthFlow(true);
    },
    [setShowAuthFlow]
  );

  return (
    <WalletContext.Provider
      value={{ ...state, connect, disconnect, openConnectModal, switchNetwork }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
}
