export interface EvmRpcTransaction {
  readonly blockHash: string | null;
  readonly blockNumber: string | null;
  readonly from: string;
  readonly gas: string;
  readonly gasPrice: string | null;
  readonly hash: string;
  readonly input: string;
  readonly to: string | null;
  readonly value: string;
}

export interface EvmRpcReceipt {
  readonly blockHash: string;
  readonly blockNumber: string;
  readonly effectiveGasPrice?: string;
  readonly gasUsed: string;
  readonly logs: readonly EvmRpcLog[];
  readonly status: string;
}

export interface EvmRpcLog {
  readonly address: string;
  readonly data: string;
  readonly logIndex: string;
  readonly topics: readonly string[];
}
