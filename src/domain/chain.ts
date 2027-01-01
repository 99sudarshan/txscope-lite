export type ChainFamily = "evm" | "solana" | "stellar";

export type ChainId = "ethereum" | "base";

export interface NativeCurrency {
  readonly symbol: string;
  readonly decimals: number;
}

export interface ChainConfig {
  readonly id: ChainId;
  readonly family: ChainFamily;
  readonly name: string;
  readonly nativeCurrency: NativeCurrency;
  readonly rpc: { readonly environmentVariable: string };
}

export type ChainReference = Pick<
  ChainConfig,
  "id" | "family" | "name" | "nativeCurrency"
>;
