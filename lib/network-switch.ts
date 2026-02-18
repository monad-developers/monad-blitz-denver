"use client";

import { getAddChainParams, type ChainKey } from "./chains";

export type EIP1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

/**
 * Request wallet to switch to the given chain (add chain first if not added, then switch)
 */
export async function switchToChain(provider: EIP1193Provider, chainKey: ChainKey): Promise<void> {
  const params = getAddChainParams(chainKey);
  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: params.chainId }],
    });
  } catch (err: unknown) {
    const message = err && typeof err === "object" && "message" in err ? String((err as { message: string }).message) : "";
    const needAdd =
      message.includes("Unrecognized chain") ||
      message.includes("chain not added") ||
      message.includes("not added") ||
      message.includes("Unknown chain");
    if (needAdd) {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [params],
      });
      // Some wallets do not switch after add; run switch again
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: params.chainId }],
      });
    } else {
      throw err;
    }
  }
}
