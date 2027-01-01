import "server-only";

import { getChainConfig } from "@/src/config/chains";
import { getRpcUrl } from "@/src/config/env.server";
import type { ChainId } from "@/src/domain/chain";
import { EvmChainAdapter } from "@/src/server/chains/evm/evm-adapter";
import type { ChainAdapter } from "@/src/server/chains/types";
import { HttpJsonRpcProvider } from "@/src/server/rpc/http-json-rpc-provider";

export function getChainAdapter(chainId: ChainId): ChainAdapter {
  const chain = getChainConfig(chainId);
  if (!chain) throw new Error(`Unsupported chain: ${chainId}`);
  return new EvmChainAdapter(chain, new HttpJsonRpcProvider(getRpcUrl(chain)));
}
