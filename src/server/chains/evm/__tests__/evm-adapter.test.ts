import { describe, expect, it } from "vitest";

import { chains } from "@/src/config/chains";
import { EvmChainAdapter } from "@/src/server/chains/evm/evm-adapter";
import {
  RpcProviderError,
  type RpcProvider,
  type RpcRequest,
} from "@/src/server/rpc/types";

const hash = `0x${"a".repeat(64)}`;
const transaction = {
  blockHash: "0xblock",
  blockNumber: "0x10",
  from: "0xfrom",
  gas: "0x5208",
  gasPrice: "0x3b9aca00",
  hash,
  input: "0x",
  to: "0xto",
  value: "0xde0b6b3a7640000",
};
const receipt = {
  blockHash: "0xblock",
  blockNumber: "0x10",
  effectiveGasPrice: "0x3b9aca00",
  gasUsed: "0x5208",
  logs: [],
  status: "0x1",
};

describe("EvmChainAdapter", () => {
  it("normalizes a confirmed successful transaction", async () => {
    const provider: RpcProvider = {
      request: async <TResult>({ method }: RpcRequest): Promise<TResult> =>
        (method === "eth_getTransactionByHash"
          ? transaction
          : receipt) as TResult,
    };
    const result = await new EvmChainAdapter(
      chains[0],
      provider,
    ).lookupTransaction(hash);
    expect(result.kind).toBe("found");
    if (result.kind === "found") {
      expect(result.transaction.outcome).toBe("success");
      expect(result.transaction.nativeValue?.display).toBe("1");
      expect(result.transaction.executionResources[0]).toMatchObject({
        used: "21000",
        limit: "21000",
      });
    }
  });

  it("distinguishes malformed and missing transactions", async () => {
    const provider: RpcProvider = {
      request: async <TResult>(): Promise<TResult> => null as TResult,
    };
    const adapter = new EvmChainAdapter(chains[0], provider);
    expect(await adapter.lookupTransaction("not-a-hash")).toMatchObject({
      kind: "invalid_transaction_id",
    });
    expect(await adapter.lookupTransaction(hash)).toMatchObject({
      kind: "not_found",
    });
  });

  it("preserves pending and failed transaction states", async () => {
    const pendingProvider: RpcProvider = {
      request: async <TResult>({ method }: RpcRequest): Promise<TResult> =>
        (method === "eth_getTransactionByHash" ? transaction : null) as TResult,
    };
    const pending = await new EvmChainAdapter(
      chains[0],
      pendingProvider,
    ).lookupTransaction(hash);
    expect(pending).toMatchObject({
      kind: "found",
      transaction: { lifecycle: "pending", outcome: "unknown" },
    });

    const failedProvider: RpcProvider = {
      request: async <TResult>({ method }: RpcRequest): Promise<TResult> =>
        (method === "eth_getTransactionByHash"
          ? transaction
          : { ...receipt, status: "0x0" }) as TResult,
    };
    const failed = await new EvmChainAdapter(
      chains[0],
      failedProvider,
    ).lookupTransaction(hash);
    expect(failed).toMatchObject({
      kind: "found",
      transaction: { lifecycle: "confirmed", outcome: "failed" },
    });
  });

  it("preserves provider failures as an RPC error", async () => {
    const provider: RpcProvider = {
      request: async <TResult>(): Promise<TResult> => {
        throw new RpcProviderError({
          type: "network",
          message: "Unavailable",
          retryable: true,
        });
      },
    };
    await expect(
      new EvmChainAdapter(chains[0], provider).lookupTransaction(hash),
    ).resolves.toMatchObject({ kind: "rpc_error", error: { type: "network" } });
  });
});
