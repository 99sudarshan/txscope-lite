import "server-only";

import { formatEther, formatUnits } from "viem";

import type { ChainConfig } from "@/src/domain/chain";
import type {
  AssetChange,
  NormalizedTransaction,
  TransactionEvent,
  TransactionInteraction,
} from "@/src/domain/transaction";

import type { EvmRpcReceipt, EvmRpcTransaction } from "./evm-rpc-types";
import type { ParsedEvmTokenTransfer } from "./evm-transfer-parser";
import { EvmTokenMetadataResolver } from "./evm-token-metadata-resolver";

function toDecimal(hex: string): string {
  return BigInt(hex).toString(10);
}

function toNativeAmount(hex: string) {
  return {
    baseUnits: toDecimal(hex),
    display: formatEther(BigInt(hex)),
  };
}

export async function normalizeEvmAssetChanges(
  transfers: readonly ParsedEvmTokenTransfer[],
  metadataResolver: EvmTokenMetadataResolver,
): Promise<readonly AssetChange[]> {
  return Promise.all(
    transfers.map(async (transfer) => {
      const asset = await metadataResolver.resolve(
        transfer.tokenAddress,
        transfer.assetType,
        transfer.standard,
      );
      return {
        kind: "transfer" as const,
        asset,
        from: transfer.from,
        to: transfer.to,
        amount: {
          baseUnits: transfer.baseUnits,
          display:
            asset.decimals === undefined
              ? undefined
              : formatUnits(BigInt(transfer.baseUnits), asset.decimals),
        },
        tokenId: transfer.tokenId,
      };
    }),
  );
}

export function normalizeEvmTransaction(
  chain: ChainConfig,
  transaction: EvmRpcTransaction,
  receipt: EvmRpcReceipt | null,
  assetChanges: readonly AssetChange[] = [],
  interaction?: TransactionInteraction,
  events: readonly TransactionEvent[] = [],
): NormalizedTransaction {
  const isPending = receipt === null;
  const gasPrice = receipt?.effectiveGasPrice ?? transaction.gasPrice;
  const feeAmount =
    receipt && gasPrice
      ? toNativeAmount(
          `0x${(BigInt(receipt.gasUsed) * BigInt(gasPrice)).toString(16)}`,
        )
      : undefined;

  return {
    chain: {
      id: chain.id,
      family: chain.family,
      name: chain.name,
      nativeCurrency: chain.nativeCurrency,
    },
    hash: transaction.hash,
    lifecycle: isPending ? "pending" : "confirmed",
    outcome: isPending
      ? "unknown"
      : receipt.status === "0x1"
        ? "success"
        : "failed",
    sender: transaction.from,
    receiver: transaction.to ?? undefined,
    nativeValue: toNativeAmount(transaction.value),
    block: receipt
      ? { number: toDecimal(receipt.blockNumber), hash: receipt.blockHash }
      : transaction.blockNumber
        ? {
            number: toDecimal(transaction.blockNumber),
            hash: transaction.blockHash ?? undefined,
          }
        : undefined,
    networkFee: feeAmount ? { amount: feeAmount } : undefined,
    executionResources: receipt
      ? [
          {
            kind: "gas",
            label: "Gas used",
            used: toDecimal(receipt.gasUsed),
            limit: toDecimal(transaction.gas),
          },
        ]
      : [],
    calls: [],
    interaction,
    assetChanges,
    events,
    errors: [],
    raw: { transaction, receipt: receipt ?? undefined },
  };
}
