export interface RpcError {
  readonly type:
    "configuration" | "network" | "http" | "json_rpc" | "invalid_response";
  readonly message: string;
  readonly retryable: boolean;
  readonly code?: number;
  readonly httpStatus?: number;
}

export interface TransactionError {
  readonly source: "chain" | "normalizer" | "decoder";
  readonly code: string;
  readonly message: string;
  readonly severity: "info" | "warning" | "error";
  readonly data?: unknown;
}
