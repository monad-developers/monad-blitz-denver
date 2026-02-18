"use client";

import {
  DynamicContextProvider,
  DynamicWidget,
} from "@dynamic-labs/sdk-react-core";
import { EthereumWalletConnectors } from "@dynamic-labs/ethereum";
import { WalletProvider } from "@/components/wallet/wallet-context";

const DYNAMIC_ENVIRONMENT_ID = "30ff29d7-8898-42c7-8743-d45cf0a9208e";

export function DynamicWalletProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DynamicContextProvider
      settings={{
        environmentId: DYNAMIC_ENVIRONMENT_ID,
        walletConnectors: [EthereumWalletConnectors],
      }}
    >
      <WalletProvider>{children}</WalletProvider>
      <DynamicWidget />
    </DynamicContextProvider>
  );
}
