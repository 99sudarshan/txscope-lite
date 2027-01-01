import "server-only";

import { z } from "zod";

import type { ChainConfig } from "@/src/domain/chain";

const rpcUrlSchema = z.url("RPC endpoint must be a valid URL.");

export function getRpcUrl(chain: ChainConfig): string {
  const parsed = rpcUrlSchema.safeParse(
    process.env[chain.rpc.environmentVariable],
  );
  if (!parsed.success) {
    throw new Error(
      `${chain.rpc.environmentVariable} is not configured with a valid RPC URL.`,
    );
  }
  return parsed.data;
}
