import type { ChainReference } from "@/src/domain/chain";
import type { TransactionError } from "@/src/domain/errors";

export type TransactionLifecycle = "pending" | "confirmed";
export type TransactionOutcome = "success" | "failed" | "unknown";

export interface AssetAmount {
  readonly baseUnits: string;
  readonly display?: string;
}

export type AssetType = "native" | "fungible_token" | "nft" | "multi_token";

export interface AssetMetadata {
  readonly identifier: string;
  readonly type: AssetType;
  readonly symbol?: string;
  readonly name?: string;
  readonly decimals?: number;
  readonly standard?: string;
}

export interface AssetChange {
  readonly kind: "transfer";
  readonly asset: AssetMetadata;
  readonly from: string;
  readonly to: string;
  readonly amount: AssetAmount;
  readonly tokenId?: string;
}

export interface BlockReference {
  readonly number: string;
  readonly hash?: string;
}

export interface NetworkFee {
  readonly amount: AssetAmount;
}

export interface ExecutionResource {
  readonly kind: string;
  readonly label: string;
  readonly used: string;
  readonly limit?: string;
}

export interface TransactionCall {
  readonly kind: "contract" | "program" | "operation" | "unknown";
  readonly target?: string;
  readonly label?: string;
}

export type InterpretationSource = "verified_abi" | "signature_registry";

export type InterpretationConfidence = "verified" | "candidate" | "unknown";

export interface InterpretationResolution {
  readonly source?: InterpretationSource;
  readonly confidence: InterpretationConfidence;
}

export type DecodedValue =
  | string
  | boolean
  | null
  | readonly DecodedValue[]
  | { readonly [key: string]: DecodedValue };

export interface DecodedArgument {
  readonly name?: string;
  readonly type?: string;
  readonly value: DecodedValue;
}

export type ContractVerification = "verified" | "not_verified" | "unavailable";

export interface TransactionInteraction {
  readonly kind:
    "contract_call" | "program_instruction" | "operation" | "unknown";
  readonly address?: string;
  readonly target?: {
    readonly name?: string;
    readonly verification: ContractVerification;
  };
  readonly action?: {
    readonly name?: string;
    readonly signature?: string;
    readonly identifier?: string;
    readonly arguments?: readonly DecodedArgument[];
    readonly resolution: InterpretationResolution;
  };
}

export interface TransactionEvent {
  readonly kind: "event";
  readonly emitter: string;
  readonly name: string;
  readonly signature?: string;
  readonly arguments: readonly DecodedArgument[];
  readonly resolution: InterpretationResolution;
}

export interface NormalizedTransaction {
  readonly chain: ChainReference;
  readonly hash: string;
  readonly lifecycle: TransactionLifecycle;
  readonly outcome: TransactionOutcome;
  readonly sender: string;
  readonly receiver?: string;
  readonly nativeValue?: AssetAmount;
  readonly block?: BlockReference;
  readonly networkFee?: NetworkFee;
  readonly executionResources: readonly ExecutionResource[];
  readonly calls: readonly TransactionCall[];
  readonly interaction?: TransactionInteraction;
  readonly assetChanges: readonly AssetChange[];
  readonly events: readonly TransactionEvent[];
  readonly errors: readonly TransactionError[];
  readonly raw: { readonly transaction: unknown; readonly receipt?: unknown };
}
