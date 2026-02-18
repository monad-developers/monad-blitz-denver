"use client";

import {
  createWalletClient,
  custom,
  encodeFunctionData,
  parseAbi,
  type Address,
  type Hash,
} from "viem";
import { sendTransaction } from "viem/actions";
import { monad, monadTestnet } from "./monad-chain";
import { switchToChain } from "./network-switch";
import { getPaymentTokens, toPaymentUnits, type PaymentCurrency, type PaymentNetwork } from "./monad";

const ERC20_ABI = parseAbi([
  "function transfer(address to, uint256 amount) returns (bool)",
]);

export type EIP1193Provider = { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };

export interface SendPaymentParams {
  /** EIP-1193 provider (e.g. window.ethereum or Dynamic connector) */
  provider: EIP1193Provider;
  /** Payer address */
  fromAddress: Address;
  /** Recipient address (seller or escrow) */
  toAddress: Address;
  /** Amount in human-readable form (e.g. 100) */
  amount: number;
  /** Payment currency */
  currency: PaymentCurrency;
  /** Payment network: Monad mainnet or testnet */
  paymentNetwork?: PaymentNetwork;
}

/** Request wallet to switch to the given Monad network (call before payment) */
export async function ensureMonadChain(provider: EIP1193Provider, paymentNetwork: PaymentNetwork = "monad"): Promise<void> {
  await switchToChain(provider as EIP1193Provider, paymentNetwork);
}

/**
 * Send payment on Monad mainnet or testnet: native MOD (mainnet) or MON (testnet) only
 * @returns transaction hash
 */
export async function sendPayment(params: SendPaymentParams): Promise<Hash> {
  const { provider, fromAddress, toAddress, amount, currency, paymentNetwork = "monad" } = params;

  const tokens = getPaymentTokens(paymentNetwork);
  const token = tokens[currency];
  if (!token) {
    throw new Error(`Unsupported payment currency: ${currency}`);
  }

  if (!token.isNative && (!token.contractAddress || token.contractAddress === "0x0000000000000000000000000000000000000000")) {
    throw new Error(`Token ${currency} is not yet supported on this network`);
  }

  const units = toPaymentUnits(amount, currency, paymentNetwork);
  const chain = paymentNetwork === "monad-testnet" ? monadTestnet : monad;

  await ensureMonadChain(provider, paymentNetwork);

  const walletClient = createWalletClient({
    account: fromAddress as Address,
    chain,
    transport: custom(provider as EIP1193Provider),
  });

  if (token.isNative) {
    const hash = await sendTransaction(walletClient, {
      account: fromAddress,
      to: toAddress,
      value: units,
      chain,
    });
    return hash;
  }

  const data = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: "transfer",
    args: [toAddress, units],
  });
  const hash = await sendTransaction(walletClient, {
    account: fromAddress,
    to: token.contractAddress!,
    data,
    chain,
  });
  return hash;
}
