"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { useWallet } from "@/components/wallet/wallet-context";
import { WalletAccountMenu } from "@/components/wallet/wallet-account-menu";

export function Navbar() {
  const { isConnected, openConnectModal } = useWallet();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="text-background"
              >
                <path
                  d="M8 1L14.5 5.5V10.5L8 15L1.5 10.5V5.5L8 1Z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <span className="text-lg font-semibold tracking-tight text-foreground">
              Darwin
            </span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <Link
              href="/"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Explore
            </Link>
            <Link
              href="/list"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Sell
            </Link>
            <Link
              href="/integrate"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              API
            </Link>
            <Link
              href="/dashboard"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Dashboard
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {isConnected ? (
              <WalletAccountMenu />
            ) : (
              <Button
                size="sm"
                className="gap-2 bg-foreground text-background hover:bg-foreground/90 text-sm"
                onClick={openConnectModal}
              >
                <Wallet className="h-4 w-4" />
                Connect Wallet
              </Button>
            )}
          </div>
        </nav>
      </header>

    </>
  );
}
