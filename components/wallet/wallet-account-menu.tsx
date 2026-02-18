"use client";

import { useState, useRef, useEffect } from "react";
import { useWallet } from "./wallet-context";
import { CHAIN_KEYS, SUPPORTED_CHAINS } from "@/lib/chains";
import {
  Wallet,
  Copy,
  ExternalLink,
  LogOut,
  Check,
  ChevronDown,
  Network,
} from "lucide-react";

export function WalletAccountMenu() {
  const {
    shortAddress,
    address,
    balance,
    chainName,
    chainKey,
    walletType,
    disconnect,
    switchNetwork,
  } = useWallet();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [switching, setSwitching] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  /* close on outside click */
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleCopy = async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const walletLabel: Record<string, string> = {
    metamask: "MetaMask",
    walletconnect: "WalletConnect",
    coinbase: "Coinbase",
    phantom: "Phantom",
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-sm transition-all hover:border-primary/30 hover:bg-card"
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-md bg-primary/10">
          <Wallet className="h-3 w-3 text-primary" />
        </div>
        <span className="font-mono text-xs font-medium text-foreground">
          {shortAddress}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 origin-top-right animate-in fade-in zoom-in-95 rounded-xl border border-border/60 bg-background/90 p-1 shadow-xl backdrop-blur-2xl">
          {/* Account info */}
          <div className="px-3 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Wallet className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="font-mono text-sm font-semibold text-foreground">
                  {shortAddress}
                </p>
                <p className="text-xs text-muted-foreground">
                  {walletType ? walletLabel[walletType] : "Wallet"}
                  {chainName != null && ` · ${chainName}`}
                </p>
              </div>
            </div>

            {/* Network switch */}
            <div className="mt-3">
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Network
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CHAIN_KEYS.map((key) => {
                  const chain = SUPPORTED_CHAINS[key];
                  const isActive = chainKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={switching}
                      onClick={async () => {
                        setSwitching(true);
                        try {
                          await switchNetwork(key);
                        } finally {
                          setSwitching(false);
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Network className="h-3 w-3" />
                      {chain.nameShort}
                    </button>
                  );
                })}
              </div>
            </div>

            {balance && (
              <div className="mt-3 rounded-lg border border-border/40 bg-muted/40 px-3 py-2.5">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Balance
                </p>
                <p className="mt-0.5 text-lg font-bold tracking-tight text-foreground">
                  {balance}
                </p>
              </div>
            )}
          </div>

          <div className="h-px bg-border/40" />

          {/* Actions */}
          <div className="p-1">
            <button
              type="button"
              onClick={handleCopy}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? "Copied!" : "Copy Address"}
            </button>

            {chainKey && address && (
              <a
                href={`${SUPPORTED_CHAINS[chainKey].blockExplorerUrls[0]}/address/${address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ExternalLink className="h-4 w-4" />
                View on block explorer
              </a>
            )}

            <div className="my-1 h-px bg-border/40" />

            <button
              type="button"
              onClick={() => {
                disconnect();
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              Disconnect
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
