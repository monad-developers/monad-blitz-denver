/**
 * Monad chain and payment token config
 * Mainnet / testnet; native MOD (mainnet) and MON (testnet) only (no stablecoins)
 */

export const MONAD_MAINNET_CHAIN_ID = 143;
export const MONAD_MAINNET_CHAIN_ID_HEX = "0x8F";
export const MONAD_RPC_URL = "https://rpc.monad.xyz";
export const MONAD_TESTNET_RPC_URL = "https://testnet-rpc.monad.xyz";

/** Payment network: Monad mainnet or testnet only for payments */
export type PaymentNetwork = "monad" | "monad-testnet";

/** Payment currency: native MOD (mainnet) or MON (testnet) only */
export type PaymentCurrency = "MOD" | "MON";

export interface PaymentToken {
  symbol: PaymentCurrency;
  name: string;
  /** Native token has no contractAddress */
  contractAddress?: `0x${string}`;
  decimals: number;
  isNative: boolean;
}

/** Mainnet: MOD only */
const MAINNET_TOKENS: Partial<Record<PaymentCurrency, PaymentToken>> = {
  MOD: {
    symbol: "MOD",
    name: "Monad",
    decimals: 18,
    isNative: true,
  },
};

/** Testnet: MON only */
const TESTNET_TOKENS: Partial<Record<PaymentCurrency, PaymentToken>> = {
  MON: {
    symbol: "MON",
    name: "Monad",
    decimals: 18,
    isNative: true,
  },
};

/** Get token config by payment network (one native token per network) */
export function getPaymentTokens(network: PaymentNetwork): Partial<Record<PaymentCurrency, PaymentToken>> {
  return network === "monad-testnet" ? TESTNET_TOKENS : MAINNET_TOKENS;
}

/** Legacy: mainnet token list */
export const MONAD_PAYMENT_TOKENS = MAINNET_TOKENS;

/** Currencies available for payment: MOD on mainnet, MON on testnet */
export function getAvailablePaymentCurrencies(network: PaymentNetwork = "monad"): PaymentCurrency[] {
  const tokens = getPaymentTokens(network);
  return (Object.keys(tokens) as PaymentCurrency[]).filter((c) => tokens[c]);
}

export const PAYMENT_CURRENCIES: PaymentCurrency[] = ["MOD", "MON"];

/** Convert human-readable amount to smallest unit (wei / 10^decimals) */
export function toPaymentUnits(amount: number, currency: PaymentCurrency, network: PaymentNetwork = "monad"): bigint {
  const token = getPaymentTokens(network)[currency];
  if (!token) throw new Error(`Unsupported currency ${currency} on this network`);
  const factor = 10 ** token.decimals;
  return BigInt(Math.round(amount * factor));
}

/** Convert smallest unit to human-readable amount */
export function fromPaymentUnits(units: bigint, currency: PaymentCurrency, network: PaymentNetwork = "monad"): number {
  const token = getPaymentTokens(network)[currency];
  if (!token) throw new Error(`Unsupported currency ${currency} on this network`);
  const factor = 10 ** token.decimals;
  return Number(units) / factor;
}

/** Payment network options for UI */
export const PAYMENT_NETWORK_OPTIONS: { value: PaymentNetwork; label: string }[] = [
  { value: "monad", label: "Monad Mainnet" },
  { value: "monad-testnet", label: "Monad Testnet" },
];

/**
 * Normalize service price to a common basis (e.g. USD equivalent) for display.
 * Listings may still be stored as USDC/MOD/MON; MOD/MON use modPriceUsd for conversion.
 */
export function getPriceInUsdc(
  servicePrice: number,
  serviceCurrency: string,
  modPriceUsd: number
): number {
  const price = Number(servicePrice);
  if (serviceCurrency === "USDC" || serviceCurrency === "USDT") return price;
  if (serviceCurrency === "MOD" || serviceCurrency === "MON") return price * modPriceUsd;
  return price;
}

/**
 * Convert normalized (USD-equivalent) amount to payment currency amount (MOD or MON).
 */
export function getPaymentAmount(
  priceInUsdc: number,
  paymentCurrency: PaymentCurrency,
  modPriceUsd: number
): number {
  if (paymentCurrency === "MOD" || paymentCurrency === "MON") {
    return modPriceUsd > 0 ? priceInUsdc / modPriceUsd : priceInUsdc;
  }
  return priceInUsdc;
}
