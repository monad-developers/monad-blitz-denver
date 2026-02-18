"use client";

import React from "react"

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useWallet, type WalletType } from "./wallet-context";
import { Loader2, Check, ExternalLink, Shield } from "lucide-react";

interface WalletOption {
  id: WalletType;
  name: string;
  description: string;
  icon: React.ReactNode;
  tag?: string;
}

/* ---------- wallet icons (lightweight inline SVGs) ---------- */

function MetaMaskIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-9 w-9">
      <rect width="36" height="36" rx="8" fill="#F6851B" fillOpacity="0.1" />
      <path
        d="M27.2 8L19.5 13.8l1.4-5.4L27.2 8z"
        fill="#E2761B"
        stroke="#E2761B"
        strokeWidth="0.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 8l7.6 5.9-1.3-5.5L8.8 8zM24.5 23.5l-2 3.1 4.3 1.2 1.2-4.2-3.5-.1zM8 23.6l1.2 4.2 4.3-1.2-2-3.1-3.5.1z"
        fill="#E4761B"
        stroke="#E4761B"
        strokeWidth="0.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.3 16.5l-1.2 1.8 4.3.2-.2-4.6-2.9 2.6zM22.7 16.5l-3-2.7-.1 4.7 4.3-.2-1.2-1.8z"
        fill="#E4761B"
        stroke="#E4761B"
        strokeWidth="0.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 26.6l2.6-1.3-2.2-1.7-.4 3zM19.9 25.3l2.6 1.3-.4-3-2.2 1.7z"
        fill="#E4761B"
        stroke="#E4761B"
        strokeWidth="0.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WalletConnectIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-9 w-9">
      <rect width="36" height="36" rx="8" fill="#3B99FC" fillOpacity="0.1" />
      <path
        d="M12.5 15.4c3-3 7.9-3 10.9 0l.4.3c.1.2.1.4 0 .5l-1.3 1.3c-.1.1-.2.1-.3 0l-.5-.5c-2.1-2.1-5.5-2.1-7.6 0l-.5.5c-.1.1-.2.1-.3 0l-1.3-1.3c-.1-.2-.1-.4 0-.5l.5-.3z"
        fill="#3B99FC"
      />
      <path
        d="M25.8 17.8l1.2 1.2c.1.2.1.4 0 .5l-5.2 5.2c-.2.2-.5.2-.7 0l-3.7-3.7c0-.1-.1-.1-.1 0l-3.7 3.7c-.2.2-.5.2-.7 0l-5.2-5.2c-.2-.2-.2-.4 0-.5l1.2-1.2c.2-.2.5-.2.7 0l3.7 3.7c0 .1.1.1.1 0l3.7-3.7c.2-.2.5-.2.7 0l3.7 3.7c0 .1.1.1.1 0l3.7-3.7c.2-.1.5-.1.6 0z"
        fill="#3B99FC"
      />
    </svg>
  );
}

function CoinbaseIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-9 w-9">
      <rect width="36" height="36" rx="8" fill="#0052FF" fillOpacity="0.1" />
      <circle cx="18" cy="18" r="9" fill="#0052FF" />
      <rect x="14" y="15.5" width="8" height="5" rx="1" fill="white" />
    </svg>
  );
}

function PhantomIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-9 w-9">
      <rect width="36" height="36" rx="8" fill="#AB9FF2" fillOpacity="0.1" />
      <path
        d="M27 17.5c0 4.7-3.8 8.5-8.5 8.5H12c-.6 0-1-.5-.9-1.1.5-3.2 3.2-5.6 6.4-5.6h1c.3 0 .5.2.5.5s-.2.5-.5.5h-1c-2.5 0-4.6 1.7-5.2 4h6.2c3.6 0 6.5-2.9 6.5-6.5S22.1 11 18.5 11H14c-.3 0-.5-.2-.5-.5s.2-.5.5-.5h4.5c4.7 0 8.5 3.6 8.5 7.5z"
        fill="#AB9FF2"
      />
      <circle cx="16" cy="15" r="1.2" fill="#AB9FF2" />
      <circle cx="20.5" cy="15" r="1.2" fill="#AB9FF2" />
    </svg>
  );
}

const wallets: WalletOption[] = [
  {
    id: "metamask",
    name: "MetaMask",
    description: "Connect with the most popular browser wallet",
    icon: <MetaMaskIcon />,
    tag: "Popular",
  },
  {
    id: "walletconnect",
    name: "WalletConnect",
    description: "Scan QR code with any compatible mobile wallet",
    icon: <WalletConnectIcon />,
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    description: "Use your Coinbase account to connect",
    icon: <CoinbaseIcon />,
  },
  {
    id: "phantom",
    name: "Phantom",
    description: "Connect your Solana or multi-chain wallet",
    icon: <PhantomIcon />,
  },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WalletConnectDialog({ open, onOpenChange }: Props) {
  const { connect, isConnecting } = useWallet();
  const [connectingId, setConnectingId] = useState<WalletType | null>(null);
  const [justConnected, setJustConnected] = useState<WalletType | null>(null);

  const handleConnect = async (type: WalletType) => {
    setConnectingId(type);
    setJustConnected(null);
    await connect(type);
    setConnectingId(null);
    setJustConnected(type);
    setTimeout(() => {
      onOpenChange(false);
      setJustConnected(null);
    }, 600);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-border/40 bg-background/80 p-0 shadow-2xl backdrop-blur-2xl sm:max-w-[440px] sm:rounded-2xl">
        {/* Decorative glow */}
        <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/10 blur-[80px]" />

        <div className="relative px-6 pb-2 pt-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
              Connect Wallet
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Choose a wallet to sign in to Darwin
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="relative flex flex-col gap-2 px-6 pb-4">
          {wallets.map((w) => {
            const loading = connectingId === w.id && isConnecting;
            const done = justConnected === w.id;

            return (
              <button
                key={w.id}
                type="button"
                disabled={isConnecting}
                onClick={() => handleConnect(w.id)}
                className="group flex items-center gap-4 rounded-xl border border-border/60 bg-card/60 px-4 py-3.5 text-left transition-all hover:border-primary/30 hover:bg-card hover:shadow-sm disabled:opacity-50"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/40 bg-background transition-colors group-hover:border-primary/20">
                  {w.icon}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {w.name}
                    </span>
                    {w.tag && (
                      <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                        {w.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {w.description}
                  </p>
                </div>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : done ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="relative border-t border-border/40 bg-muted/30 px-6 py-4">
          <div className="flex items-start gap-2.5">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              By connecting, you agree to the{" "}
              <span className="font-medium text-foreground underline-offset-2 hover:underline cursor-pointer">
                Terms of Service
              </span>{" "}
              and acknowledge you have read the{" "}
              <span className="font-medium text-foreground underline-offset-2 hover:underline cursor-pointer">
                Privacy Policy
              </span>
              .
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
