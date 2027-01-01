import "server-only";

import { isHash } from "viem";

import type { ChainConfig } from "@/src/domain/chain";
import type {
  TransactionIdValidation,
  TransactionLookupResult,
} from "@/src/domain/lookup";
import { RpcProviderError, type RpcProvider } from "@/src/server/rpc/types";

import type { ChainAdapter } from "../types";
import { EvmAbiResolver } from "./evm-abi-resolver";
import { decodeEvmInteraction } from "./evm-interaction-decoder";
import type { EvmRpcReceipt, EvmRpcTransaction } from "./evm-rpc-types";
import { EvmSignatureResolver } from "./evm-signature-resolver";
import { parseEvmTokenTransfers } from "./evm-transfer-parser";
import {
  normalizeEvmAssetChanges,
  normalizeEvmTransaction,
} from "./normalize-evm-transaction";
import { EvmTokenMetadataResolver } from "./evm-token-metadata-resolver";

export class EvmChainAdapter implements ChainAdapter {
  constructor(
    readonly chain: ChainConfig,
    private readonly provider: RpcProvider,
  ) {}

  validateTransactionId(input: string): TransactionIdValidation {
    const hash = input.trim();
    if (!isHash(hash)) {
      return {
        valid: false,
        message: "Check the transaction hash and try again.",
      };
    }
    return { valid: true, value: hash };
  }

  async lookupTransaction(
    transactionId: string,
  ): Promise<TransactionLookupResult> {
    const validation = this.validateTransactionId(transactionId);
    if (!validation.valid)
      return {
        kind: "invalid_transaction_id",
        title: "Invalid transaction hash",
        message: validation.message,
        helperText:
          "Transaction hashes start with 0x and contain 64 hexadecimal characters.",
      };
    try {
      const transaction = await this.provider.request<EvmRpcTransaction | null>(
        {
          method: "eth_getTransactionByHash",
          params: [validation.value],
        },
      );
      if (!transaction)
        return {
          kind: "not_found",
          chainId: this.chain.id,
          hash: validation.value,
        };
      const receipt = await this.provider.request<EvmRpcReceipt | null>({
        method: "eth_getTransactionReceipt",
        params: [validation.value],
      });
      const assetChanges = receipt
        ? await normalizeEvmAssetChanges(
            parseEvmTokenTransfers(receipt.logs),
            new EvmTokenMetadataResolver(this.provider, receipt.blockNumber),
          )
        : [];
      const decodedInteraction = await decodeEvmInteraction(
        transaction,
        receipt,
        new EvmAbiResolver(this.chain.id),
        new EvmSignatureResolver(),
      );
      return {
        kind: "found",
        transaction: normalizeEvmTransaction(
          this.chain,
          transaction,
          receipt,
          assetChanges,
          decodedInteraction.interaction,
          decodedInteraction.events,
        ),
      };
    } catch (error) {
      if (error instanceof RpcProviderError)
        return { kind: "rpc_error", error: error.rpcError };
      return {
        kind: "rpc_error",
        error: {
          type: "invalid_response",
          message: "The transaction response could not be processed.",
          retryable: true,
        },
      };
    }
  }
}
