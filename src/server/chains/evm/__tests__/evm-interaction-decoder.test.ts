import { describe, expect, it } from "vitest";
import {
  encodeEventTopics,
  encodeFunctionData,
  parseAbi,
  type Abi,
} from "viem";

import { decodeEvmInteraction } from "../evm-interaction-decoder";
import type { EvmAbiLookup } from "../evm-abi-resolver";
import type { EvmSignatureLookup } from "../evm-signature-resolver";

const address = "0x00000000000000000000000000000000000000aa";
const sender = "0x00000000000000000000000000000000000000bb";
const abi = [
  {
    type: "function",
    name: "setValue",
    inputs: [
      { name: "account", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "event",
    name: "ValueChanged",
    inputs: [
      { name: "account", type: "address", indexed: true },
      { name: "value", type: "uint256", indexed: false },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "Transfer",
    inputs: [
      { name: "from", type: "address", indexed: true },
      { name: "to", type: "address", indexed: true },
      { name: "value", type: "uint256", indexed: false },
    ],
    anonymous: false,
  },
] as const satisfies Abi;

const transaction = (input: string) => ({
  blockHash: "0xblock",
  blockNumber: "0x1",
  from: sender,
  gas: "0x5208",
  gasPrice: "0x1",
  hash: `0x${"a".repeat(64)}`,
  input,
  to: address,
  value: "0x0",
});
const verifiedLookup: EvmAbiLookup = {
  resolve: async () => ({ status: "verified", abi, contractName: "Counter" }),
};

describe("decodeEvmInteraction", () => {
  it("normalizes a verified function and non-transfer event", async () => {
    const input = encodeFunctionData({
      abi,
      functionName: "setValue",
      args: [sender, BigInt(7)],
    });
    const topics = encodeEventTopics({
      abi,
      eventName: "ValueChanged",
      args: { account: sender },
    });
    const decoded = await decodeEvmInteraction(
      transaction(input),
      {
        blockHash: "0xblock",
        blockNumber: "0x1",
        gasUsed: "0x1",
        logs: [
          {
            address,
            data: `0x${BigInt(7).toString(16).padStart(64, "0")}`,
            logIndex: "0x0",
            topics: topics as unknown as string[],
          },
        ],
        status: "0x1",
      },
      verifiedLookup,
      { resolve: async () => null },
    );
    expect(decoded.interaction).toMatchObject({
      address,
      target: { name: "Counter", verification: "verified" },
      action: {
        name: "setValue",
        signature: "setValue(address,uint256)",
        identifier: input.slice(0, 10),
        resolution: { source: "verified_abi", confidence: "verified" },
      },
    });
    expect(decoded.interaction?.action?.arguments).toEqual([
      { name: "account", type: "address", value: sender },
      { name: "value", type: "uint256", value: "7" },
    ]);
    expect(decoded.events).toMatchObject([
      {
        name: "ValueChanged",
        signature: "ValueChanged(address,uint256)",
        resolution: { confidence: "verified" },
      },
    ]);
  });

  it("uses an explicitly candidate signature when ABI is unavailable", async () => {
    const input = encodeFunctionData({
      abi: parseAbi(["function setLimit(uint256 limit)"]),
      args: [BigInt(500)],
    });
    const signatureLookup: EvmSignatureLookup = {
      resolve: async () => "setLimit(uint256)",
    };
    const decoded = await decodeEvmInteraction(
      transaction(input),
      null,
      { resolve: async () => ({ status: "not_verified" }) },
      signatureLookup,
    );
    expect(decoded.interaction?.action).toEqual({
      name: "setLimit",
      signature: "setLimit(uint256)",
      identifier: input.slice(0, 10),
      resolution: { source: "signature_registry", confidence: "candidate" },
    });
  });

  it("keeps an unresolved selector as an unknown function", async () => {
    const decoded = await decodeEvmInteraction(
      transaction("0x12345678"),
      null,
      { resolve: async () => ({ status: "not_verified" }) },
      { resolve: async () => null },
    );
    expect(decoded.interaction?.action).toEqual({
      name: "Unknown function",
      identifier: "0x12345678",
      resolution: { confidence: "unknown" },
    });
  });

  it("does not duplicate token transfer logs as decoded events", async () => {
    const input = encodeFunctionData({
      abi,
      functionName: "setValue",
      args: [sender, BigInt(1)],
    });
    const topics = encodeEventTopics({
      abi,
      eventName: "Transfer",
      args: { from: sender, to: address },
    });
    const decoded = await decodeEvmInteraction(
      transaction(input),
      {
        blockHash: "0xblock",
        blockNumber: "0x1",
        gasUsed: "0x1",
        logs: [
          {
            address,
            data: `0x${BigInt(1).toString(16).padStart(64, "0")}`,
            logIndex: "0x0",
            topics: topics as unknown as string[],
          },
        ],
        status: "0x1",
      },
      verifiedLookup,
      { resolve: async () => null },
    );
    expect(decoded.events).toEqual([]);
  });

  it.each(["not_verified", "unavailable"] as const)(
    "reports %s contract details without losing the call",
    async (status) => {
      const decoded = await decodeEvmInteraction(
        transaction("0x12345678"),
        null,
        { resolve: async () => ({ status }) },
        { resolve: async () => null },
      );
      expect(decoded.interaction).toMatchObject({
        target: { verification: status },
        action: { identifier: "0x12345678" },
      });
    },
  );
});
