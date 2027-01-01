import type { ChainConfig } from "@/src/domain/chain";
import type {
  TransactionIdValidation,
  TransactionLookupResult,
} from "@/src/domain/lookup";

export interface ChainAdapter {
  readonly chain: ChainConfig;
  validateTransactionId(input: string): TransactionIdValidation;
  lookupTransaction(transactionId: string): Promise<TransactionLookupResult>;
}
