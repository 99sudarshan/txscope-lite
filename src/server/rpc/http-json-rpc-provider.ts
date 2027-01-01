import "server-only";

import {
  RpcProviderError,
  type RpcProvider,
  type RpcRequest,
} from "@/src/server/rpc/types";

interface JsonRpcEnvelope<TResult> {
  readonly result?: TResult;
  readonly error?: {
    readonly code: number;
    readonly message: string;
  };
}

function jsonRpcError(value: unknown): {
  readonly code: number;
  readonly message: string;
} | null {
  if (!value || typeof value !== "object" || !("error" in value)) return null;
  const error = (value as { readonly error?: unknown }).error;
  if (!error || typeof error !== "object") return null;
  const { code, message } = error as {
    readonly code?: unknown;
    readonly message?: unknown;
  };
  return typeof code === "number" && typeof message === "string"
    ? { code, message }
    : null;
}

export class HttpJsonRpcProvider implements RpcProvider {
  constructor(private readonly endpoint: string) {}

  async request<TResult>(request: RpcRequest): Promise<TResult> {
    let response: Response;
    try {
      response = await fetch(this.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: request.method,
          params: request.params,
        }),
        signal: AbortSignal.timeout(12_000),
      });
    } catch {
      throw new RpcProviderError({
        type: "network",
        message: "The RPC provider could not be reached.",
        retryable: true,
      });
    }
    if (!response.ok) {
      try {
        const error = jsonRpcError(await response.json());
        if (error) {
          throw new RpcProviderError({
            type: "json_rpc",
            code: error.code,
            message: error.message,
            httpStatus: response.status,
            retryable: false,
          });
        }
      } catch (error) {
        if (error instanceof RpcProviderError) throw error;
      }
      throw new RpcProviderError({
        type: "http",
        message: `The RPC provider returned HTTP ${response.status}.`,
        retryable: response.status >= 500,
      });
    }
    let envelope: JsonRpcEnvelope<TResult>;
    try {
      envelope = (await response.json()) as JsonRpcEnvelope<TResult>;
    } catch {
      throw new RpcProviderError({
        type: "invalid_response",
        message: "The RPC provider returned an unreadable response.",
        retryable: true,
      });
    }
    if (envelope.error) {
      throw new RpcProviderError({
        type: "json_rpc",
        code: envelope.error.code,
        message: envelope.error.message,
        retryable: false,
      });
    }
    if (!("result" in envelope)) {
      throw new RpcProviderError({
        type: "invalid_response",
        message: "The RPC provider response did not include a result.",
        retryable: true,
      });
    }
    return envelope.result as TResult;
  }
}
