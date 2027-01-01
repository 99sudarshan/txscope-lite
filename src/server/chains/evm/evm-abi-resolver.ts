import "server-only";

import { z } from "zod";
import type { Abi } from "viem";

import type { ChainId } from "@/src/domain/chain";

const evmChainIds: Record<ChainId, number> = { ethereum: 1, base: 8453 };

const abiParameterSchema: z.ZodType<unknown> = z.lazy(() =>
  z
    .object({
      name: z.string().optional(),
      type: z.string(),
      components: z.array(abiParameterSchema).optional(),
      indexed: z.boolean().optional(),
    })
    .passthrough(),
);

const abiItemSchema = z
  .object({
    type: z.enum([
      "constructor",
      "error",
      "event",
      "fallback",
      "function",
      "receive",
    ]),
    name: z.string().optional(),
    inputs: z.array(abiParameterSchema).optional(),
    outputs: z.array(abiParameterSchema).optional(),
    stateMutability: z.string().optional(),
    anonymous: z.boolean().optional(),
  })
  .passthrough();

const contractSchema = z.object({
  abi: z.array(abiItemSchema),
  compilation: z.object({ name: z.string().optional() }).optional(),
});

const unverifiedSchema = z.object({ match: z.null() });

export type EvmContractLookup =
  | {
      readonly status: "verified";
      readonly abi: Abi;
      readonly contractName?: string;
    }
  | { readonly status: "not_verified" }
  | { readonly status: "unavailable" };

export interface EvmAbiLookup {
  resolve(address: string): Promise<EvmContractLookup>;
}

const retryDelayMs = 300;

export class EvmAbiResolver implements EvmAbiLookup {
  private readonly cache = new Map<string, Promise<EvmContractLookup>>();

  constructor(
    private readonly chainId: ChainId,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  resolve(address: string): Promise<EvmContractLookup> {
    const key = address.toLowerCase();
    const cached = this.cache.get(key);
    if (cached) return cached;
    const resolution = this.fetchWithRetry(key);
    this.cache.set(key, resolution);
    return resolution;
  }

  private async fetchWithRetry(address: string): Promise<EvmContractLookup> {
    const first = await this.fetchContract(address);
    if (first.status !== "unavailable") return first;
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    return this.fetchContract(address);
  }

  private async fetchContract(address: string): Promise<EvmContractLookup> {
    try {
      const response = await this.fetcher(
        `https://sourcify.dev/server/v2/contract/${evmChainIds[this.chainId]}/${address}?fields=abi,compilation.name`,
        { signal: AbortSignal.timeout(5_000) },
      );
      // Sourcify answers 404 for a contract that nobody has verified, and for
      // API paths it has removed. Only the first includes a null match.
      const body: unknown = await response.json();
      if (response.status === 404 && unverifiedSchema.safeParse(body).success)
        return { status: "not_verified" };
      const parsed = contractSchema.safeParse(body);
      if (!response.ok || !parsed.success) return { status: "unavailable" };
      return {
        status: "verified",
        abi: parsed.data.abi as Abi,
        contractName: parsed.data.compilation?.name,
      };
    } catch {
      // A failed lookup must not affect the rest of the transaction.
      return { status: "unavailable" };
    }
  }
}
