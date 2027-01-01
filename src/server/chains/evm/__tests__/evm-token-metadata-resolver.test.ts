import { describe, expect, it } from "vitest";

import { EvmTokenMetadataResolver } from "../evm-token-metadata-resolver";
import type { RpcProvider, RpcRequest } from "@/src/server/rpc/types";

const address = "0x00000000000000000000000000000000000000aa";
const word = (value: bigint) => value.toString(16).padStart(64, "0");
const encodedString = (value: string) => {
  const encoded = Buffer.from(value).toString("hex");
  return `0x${word(BigInt(32))}${word(BigInt(value.length))}${encoded.padEnd(Math.ceil(encoded.length / 64) * 64, "0")}`;
};

describe("EvmTokenMetadataResolver", () => {
  it("caches metadata lookups and returns decoded fields", async () => {
    let requestCount = 0;
    const provider: RpcProvider = {
      request: async <TResult>({ params }: RpcRequest): Promise<TResult> => {
        requestCount += 1;
        const call = params[0] as { data: string };
        const result =
          call.data === "0x95d89b41"
            ? encodedString("USDC")
            : call.data === "0x06fdde03"
              ? encodedString("USD Coin")
              : `0x${word(BigInt(6))}`;
        return result as TResult;
      },
    };
    const resolver = new EvmTokenMetadataResolver(provider, "0x10");
    const [first, second] = await Promise.all([
      resolver.resolve(address, "fungible_token", "erc20"),
      resolver.resolve(address, "fungible_token", "erc20"),
    ]);
    expect(first).toEqual({
      identifier: address,
      type: "fungible_token",
      standard: "erc20",
      symbol: "USDC",
      name: "USD Coin",
      decimals: 6,
    });
    expect(second).toEqual(first);
    expect(requestCount).toBe(3);
  });

  it("keeps a valid transfer usable when metadata calls fail", async () => {
    const resolver = new EvmTokenMetadataResolver(
      {
        request: async <TResult>(): Promise<TResult> => {
          throw new Error("reverted");
        },
      },
      "0x10",
    );
    await expect(resolver.resolve(address, "nft", "erc721")).resolves.toEqual({
      identifier: address,
      type: "nft",
      standard: "erc721",
    });
  });

  it("uses current details when the transaction's block cannot be read", async () => {
    const blocks: unknown[] = [];
    const provider: RpcProvider = {
      request: async <TResult>({ params }: RpcRequest): Promise<TResult> => {
        blocks.push(params[1]);
        if (params[1] !== "latest") throw new Error("state not available");
        const { data } = params[0] as { data: string };
        return (
          data === "0x313ce567" ? `0x${word(BigInt(6))}` : encodedString("USDT")
        ) as TResult;
      },
    };
    await expect(
      new EvmTokenMetadataResolver(provider, "0x10").resolve(
        address,
        "fungible_token",
        "erc20",
      ),
    ).resolves.toMatchObject({ symbol: "USDT", decimals: 6 });
    expect(blocks.filter((block) => block === "0x10")).toHaveLength(3);
    expect(blocks.filter((block) => block === "latest")).toHaveLength(3);
  });
});
