/**
 * Supported chains: Monad Mainnet, Monad Testnet, Ethereum Mainnet
 * Used for network switch and wallet add/switch chain
 */

export type ChainKey = "monad" | "monad-testnet" | "ethereum";

export interface ChainConfig {
  key: ChainKey;
  chainId: number;
  chainIdHex: string;
  name: string;
  nameShort: string;
  nativeCurrency: { name: string; symbol: string; decimals: number };
  rpcUrls: string[];
  blockExplorerUrls: string[];
}

export const SUPPORTED_CHAINS: Record<ChainKey, ChainConfig> = {
  monad: {
    key: "monad",
    chainId: 143,
    chainIdHex: "0x8F",
    name: "Monad Mainnet",
    nameShort: "Monad",
    nativeCurrency: { name: "Monad", symbol: "MOD", decimals: 18 },
    rpcUrls: ["https://rpc.monad.xyz"],
    blockExplorerUrls: ["https://monadscan.com"],
  },
  "monad-testnet": {
    key: "monad-testnet",
    chainId: 10143,
    chainIdHex: "0x279F",
    name: "Monad Testnet",
    nameShort: "Monad Testnet",
    nativeCurrency: { name: "Monad", symbol: "MON", decimals: 18 },
    rpcUrls: ["https://testnet-rpc.monad.xyz"],
    blockExplorerUrls: ["https://testnet.monadexplorer.com"],
  },
  ethereum: {
    key: "ethereum",
    chainId: 1,
    chainIdHex: "0x1",
    name: "Ethereum Mainnet",
    nameShort: "Ethereum",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://eth.llamarpc.com", "https://cloudflare-eth.com"],
    blockExplorerUrls: ["https://etherscan.io"],
  },
};

export const CHAIN_KEYS: ChainKey[] = ["monad", "monad-testnet", "ethereum"];

export function getChainByKey(key: ChainKey): ChainConfig {
  return SUPPORTED_CHAINS[key];
}

export function getChainByChainId(chainId: number): ChainConfig | undefined {
  return CHAIN_KEYS.map((k) => SUPPORTED_CHAINS[k]).find((c) => c.chainId === chainId);
}

export function getChainKeyByChainId(chainId: number): ChainKey | undefined {
  const c = getChainByChainId(chainId);
  return c?.key;
}

/** Params for wallet_addEthereumChain */
export function getAddChainParams(key: ChainKey): { chainId: string; chainName: string; nativeCurrency: { name: string; symbol: string; decimals: number }; rpcUrls: string[]; blockExplorerUrls: string[] } {
  const c = SUPPORTED_CHAINS[key];
  return {
    chainId: c.chainIdHex,
    chainName: c.name,
    nativeCurrency: c.nativeCurrency,
    rpcUrls: c.rpcUrls,
    blockExplorerUrls: c.blockExplorerUrls,
  };
}
