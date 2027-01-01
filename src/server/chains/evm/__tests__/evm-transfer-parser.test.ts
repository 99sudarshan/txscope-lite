import { describe, expect, it } from "vitest";
import { keccak256, stringToHex } from "viem";

import { parseEvmTokenTransfers } from "../evm-transfer-parser";

const address = "0x00000000000000000000000000000000000000aa";
const from = "0x00000000000000000000000000000000000000bb";
const to = "0x00000000000000000000000000000000000000cc";
const word = (value: bigint) => value.toString(16).padStart(64, "0");
const topicAddress = (value: string) => `0x${value.slice(2).padStart(64, "0")}`;
const eventTopic = (signature: string) => keccak256(stringToHex(signature));

describe("parseEvmTokenTransfers", () => {
  it("parses ERC-20 transfers", () => {
    const transfers = parseEvmTokenTransfers([
      {
        address,
        data: `0x${word(BigInt(25_500_000))}`,
        logIndex: "0x0",
        topics: [
          eventTopic("Transfer(address,address,uint256)"),
          topicAddress(from),
          topicAddress(to),
        ],
      },
    ]);
    expect(transfers).toEqual([
      {
        tokenAddress: address,
        assetType: "fungible_token",
        standard: "erc20",
        from,
        to,
        baseUnits: "25500000",
      },
    ]);
  });

  it("preserves zero-value token transfers", () => {
    const transfers = parseEvmTokenTransfers([
      {
        address,
        data: `0x${word(BigInt(0))}`,
        logIndex: "0x0",
        topics: [
          eventTopic("Transfer(address,address,uint256)"),
          topicAddress(from),
          topicAddress(to),
        ],
      },
    ]);
    expect(transfers[0]?.baseUnits).toBe("0");
  });

  it("distinguishes ERC-721 transfers from ERC-20 transfers by topic layout", () => {
    const transfers = parseEvmTokenTransfers([
      {
        address,
        data: "0x",
        logIndex: "0x0",
        topics: [
          eventTopic("Transfer(address,address,uint256)"),
          topicAddress(from),
          topicAddress(to),
          `0x${word(BigInt(42))}`,
        ],
      },
    ]);
    expect(transfers).toEqual([
      {
        tokenAddress: address,
        assetType: "nft",
        standard: "erc721",
        from,
        to,
        baseUnits: "1",
        tokenId: "42",
      },
    ]);
  });

  it("parses ERC-1155 TransferSingle and expands TransferBatch", () => {
    const single = {
      address,
      data: `0x${word(BigInt(7))}${word(BigInt(3))}`,
      logIndex: "0x0",
      topics: [
        eventTopic("TransferSingle(address,address,address,uint256,uint256)"),
        topicAddress(address),
        topicAddress(from),
        topicAddress(to),
      ],
    };
    const batch = {
      address,
      data: `0x${word(BigInt(64))}${word(BigInt(160))}${word(BigInt(2))}${word(BigInt(8))}${word(BigInt(9))}${word(BigInt(2))}${word(BigInt(4))}${word(BigInt(5))}`,
      logIndex: "0x1",
      topics: [
        eventTopic(
          "TransferBatch(address,address,address,uint256[],uint256[])",
        ),
        topicAddress(address),
        topicAddress(from),
        topicAddress(to),
      ],
    };
    expect(parseEvmTokenTransfers([single, batch])).toEqual([
      {
        tokenAddress: address,
        assetType: "multi_token",
        standard: "erc1155",
        from,
        to,
        baseUnits: "3",
        tokenId: "7",
      },
      {
        tokenAddress: address,
        assetType: "multi_token",
        standard: "erc1155",
        from,
        to,
        baseUnits: "4",
        tokenId: "8",
      },
      {
        tokenAddress: address,
        assetType: "multi_token",
        standard: "erc1155",
        from,
        to,
        baseUnits: "5",
        tokenId: "9",
      },
    ]);
  });

  it("ignores malformed batches", () => {
    const malformed = {
      address,
      data: `0x${word(BigInt(64))}${word(BigInt(160))}${word(BigInt(2))}${word(BigInt(1))}${word(BigInt(2))}${word(BigInt(1))}${word(BigInt(3))}`,
      logIndex: "0x0",
      topics: [
        eventTopic(
          "TransferBatch(address,address,address,uint256[],uint256[])",
        ),
        topicAddress(address),
        topicAddress(from),
        topicAddress(to),
      ],
    };
    expect(parseEvmTokenTransfers([malformed])).toEqual([]);
  });
});
