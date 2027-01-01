import type { ChainId } from "@/src/domain/chain";
import type { RpcError } from "@/src/domain/errors";
import type { NormalizedTransaction } from "@/src/domain/transaction";

export type TransactionIdValidation =
  | { readonly valid: true; readonly value: string }
  | { readonly valid: false; readonly message: string };

export type TransactionLookupResult =
  | { readonly kind: "found"; readonly transaction: NormalizedTransaction }
  | {
      readonly kind: "invalid_transaction_id";
      readonly title: string;
      readonly message: string;
      readonly helperText?: string;
    }
  | {
      readonly kind: "not_found";
      readonly chainId: ChainId;
      readonly hash: string;
    }
  | { readonly kind: "rpc_error"; readonly error: RpcError }
  | { readonly kind: "unsupported_chain"; readonly chainId: string };
