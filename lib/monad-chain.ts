import { defineChain } from "viem";
import {
  MONAD_MAINNET_CHAIN_ID,
  MONAD_RPC_URL,
  MONAD_TESTNET_RPC_URL,
} from "./monad";

/** Monad mainnet chain definition for viem wallet and RPC */
export const monad = defineChain({
  id: MONAD_MAINNET_CHAIN_ID,
  name: "Monad",
  nativeCurrency: {
    name: "Monad",
    symbol: "MOD",
    decimals: 18,
  },
  rpcUrls: {
    default: { http: [MONAD_RPC_URL] },
  },
  blockExplorers: {
    default: {
      name: "MonadScan",
      url: "https://monadscan.com",
    },
  },
});

/** Monad testnet chain definition */
export const monadTestnet = defineChain({
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: {
    name: "Monad",
    symbol: "MON",
    decimals: 18,
  },
  rpcUrls: {
    default: { http: [MONAD_TESTNET_RPC_URL] },
  },
  blockExplorers: {
    default: {
      name: "Monad Explorer",
      url: "https://testnet.monadexplorer.com",
    },
  },
});
