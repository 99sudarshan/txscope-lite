import "server-only";

import { keccak256, stringToHex } from "viem";

import type { AssetType } from "@/src/domain/transaction";

import type { EvmRpcLog } from "./evm-rpc-types";

type EvmTokenStandard = "erc20" | "erc721" | "erc1155";

export interface ParsedEvmTokenTransfer {
  readonly tokenAddress: string;
  readonly assetType: AssetType;
  readonly standard: EvmTokenStandard;
  readonly from: string;
  readonly to: string;
  readonly baseUnits: string;
  readonly tokenId?: string;
}

const transferTopic = keccak256(
  stringToHex("Transfer(address,address,uint256)"),
);
const transferSingleTopic = keccak256(
  stringToHex("TransferSingle(address,address,address,uint256,uint256)"),
);
const transferBatchTopic = keccak256(
  stringToHex("TransferBatch(address,address,address,uint256[],uint256[])"),
);
const hexPattern = /^0x[0-9a-fA-F]*$/;

export function isEvmTokenTransferTopic(topic: string | undefined): boolean {
  const normalized = topic?.toLowerCase();
  return (
    normalized === transferTopic ||
    normalized === transferSingleTopic ||
    normalized === transferBatchTopic
  );
}

function isWord(value: string): boolean {
  return /^0x[0-9a-fA-F]{64}$/.test(value);
}

function topicAddress(topic: string | undefined): string | null {
  if (!topic || !isWord(topic)) return null;
  return `0x${topic.slice(-40)}`;
}

function wordAt(data: string, wordIndex: number): string | null {
  if (!hexPattern.test(data)) return null;
  const start = 2 + wordIndex * 64;
  const value = data.slice(start, start + 64);
  return value.length === 64 ? `0x${value}` : null;
}

function uintFromWord(word: string | null): string | null {
  if (!word || !isWord(word)) return null;
  return BigInt(word).toString(10);
}

function dynamicUintArray(
  data: string,
  offsetWord: string | null,
): string[] | null {
  if (!offsetWord || !isWord(offsetWord)) return null;
  const offset = Number(BigInt(offsetWord));
  if (!Number.isSafeInteger(offset) || offset % 32 !== 0) return null;
  const length = uintFromWord(wordAt(data, offset / 32));
  if (!length) return null;
  const count = Number(BigInt(length));
  if (!Number.isSafeInteger(count)) return null;

  const values: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const value = uintFromWord(wordAt(data, offset / 32 + index + 1));
    if (value === null) return null;
    values.push(value);
  }
  return values;
}

function parseTransfer(log: EvmRpcLog): ParsedEvmTokenTransfer[] {
  const from = topicAddress(log.topics[1]);
  const to = topicAddress(log.topics[2]);
  if (!from || !to) return [];

  if (log.topics.length === 3) {
    const baseUnits = uintFromWord(wordAt(log.data, 0));
    if (!baseUnits || log.data.length !== 66) return [];
    return [
      {
        tokenAddress: log.address,
        assetType: "fungible_token",
        standard: "erc20",
        from,
        to,
        baseUnits,
      },
    ];
  }

  if (log.topics.length === 4 && log.data === "0x") {
    const tokenId = uintFromWord(log.topics[3]);
    if (!tokenId) return [];
    return [
      {
        tokenAddress: log.address,
        assetType: "nft",
        standard: "erc721",
        from,
        to,
        baseUnits: "1",
        tokenId,
      },
    ];
  }

  return [];
}

function parseTransferSingle(log: EvmRpcLog): ParsedEvmTokenTransfer[] {
  const from = topicAddress(log.topics[2]);
  const to = topicAddress(log.topics[3]);
  const tokenId = uintFromWord(wordAt(log.data, 0));
  const baseUnits = uintFromWord(wordAt(log.data, 1));
  if (!from || !to || !tokenId || !baseUnits || log.data.length !== 130)
    return [];
  return [
    {
      tokenAddress: log.address,
      assetType: "multi_token",
      standard: "erc1155",
      from,
      to,
      baseUnits,
      tokenId,
    },
  ];
}

function parseTransferBatch(log: EvmRpcLog): ParsedEvmTokenTransfer[] {
  const from = topicAddress(log.topics[2]);
  const to = topicAddress(log.topics[3]);
  if (!from || !to) return [];
  const tokenIds = dynamicUintArray(log.data, wordAt(log.data, 0));
  const amounts = dynamicUintArray(log.data, wordAt(log.data, 1));
  if (!tokenIds || !amounts || tokenIds.length !== amounts.length) return [];
  return tokenIds.map((tokenId, index) => ({
    tokenAddress: log.address,
    assetType: "multi_token",
    standard: "erc1155",
    from,
    to,
    baseUnits: amounts[index],
    tokenId,
  }));
}

export function parseEvmTokenTransfers(
  logs: readonly EvmRpcLog[],
): ParsedEvmTokenTransfer[] {
  return logs.flatMap((log) => {
    const topic = log.topics[0]?.toLowerCase();
    if (topic === transferTopic) return parseTransfer(log);
    if (topic === transferSingleTopic && log.topics.length === 4)
      return parseTransferSingle(log);
    if (topic === transferBatchTopic && log.topics.length === 4)
      return parseTransferBatch(log);
    return [];
  });
}
