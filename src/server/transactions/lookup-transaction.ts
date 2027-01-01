import "server-only";

import { isChainId } from "@/src/config/chains";
import type { RpcError } from "@/src/domain/errors";
import type { TransactionLookupResult } from "@/src/domain/lookup";
import { getChainAdapter } from "@/src/server/chains/registry";

const publicRpcMessages: Record<RpcError["type"], string> = {
  configuration: "This network is not configured on the server.",
  network: "The network provider could not be reached. Try again shortly.",
  http: "The network provider rejected the request. Try again later.",
  json_rpc: "The network provider could not process the request.",
  invalid_response: "The network provider returned an unexpected response.",
};

// Provider messages can contain endpoint or account details, so only fixed
// text crosses the server boundary.
function toPublicRpcError({ type, retryable }: RpcError): RpcError {
  return { type, retryable, message: publicRpcMessages[type] };
}

export async function lookupTransaction(
  chainId: string,
  hash: string,
): Promise<TransactionLookupResult> {
  if (!isChainId(chainId)) return { kind: "unsupported_chain", chainId };
  try {
    const result = await getChainAdapter(chainId).lookupTransaction(hash);
    return result.kind === "rpc_error"
      ? { kind: "rpc_error", error: toPublicRpcError(result.error) }
      : result;
  } catch {
    return {
      kind: "rpc_error",
      error: toPublicRpcError({
        type: "configuration",
        message: "",
        retryable: false,
      }),
    };
  }
}
