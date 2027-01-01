import type { ChainConfig, ChainId } from "@/src/domain/chain";

export const chains: readonly ChainConfig[] = [
  {
    id: "ethereum",
    family: "evm",
    name: "Ethereum",
    nativeCurrency: { symbol: "ETH", decimals: 18 },
    rpc: { environmentVariable: "TXSCOPE_ETHEREUM_RPC_URL" },
  },
  {
    id: "base",
    family: "evm",
    name: "Base",
    nativeCurrency: { symbol: "ETH", decimals: 18 },
    rpc: { environmentVariable: "TXSCOPE_BASE_RPC_URL" },
  },
];

export function getChainConfig(chainId: string): ChainConfig | undefined {
  return chains.find((chain) => chain.id === chainId);
}

export function isChainId(chainId: string): chainId is ChainId {
  return getChainConfig(chainId) !== undefined;
}
