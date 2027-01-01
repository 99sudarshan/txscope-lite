import type { RpcError } from "@/src/domain/errors";

export interface RpcRequest<TMethod extends string = string> {
  readonly method: TMethod;
  readonly params: readonly unknown[];
}

export interface RpcProvider {
  request<TResult>(request: RpcRequest): Promise<TResult>;
}

export class RpcProviderError extends Error {
  constructor(readonly rpcError: RpcError) {
    super(rpcError.message);
    this.name = "RpcProviderError";
  }
}
