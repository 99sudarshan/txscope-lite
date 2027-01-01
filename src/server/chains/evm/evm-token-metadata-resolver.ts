import "server-only";

import { toFunctionSelector } from "viem";

import type { AssetMetadata, AssetType } from "@/src/domain/transaction";
import type { RpcProvider } from "@/src/server/rpc/types";

interface ResolvedFields {
  readonly symbol?: string;
  readonly name?: string;
  readonly decimals?: number;
}

const decoder = new TextDecoder();
const symbolSelector = toFunctionSelector("symbol()");
const nameSelector = toFunctionSelector("name()");
const decimalsSelector = toFunctionSelector("decimals()");
const hexPattern = /^0x[0-9a-fA-F]*$/;

function hexToBytes(value: string): Uint8Array | null {
  if (!hexPattern.test(value) || value.length % 2 !== 0) return null;
  const bytes = new Uint8Array((value.length - 2) / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    const byte = Number.parseInt(value.slice(2 + index * 2, 4 + index * 2), 16);
    if (Number.isNaN(byte)) return null;
    bytes[index] = byte;
  }
  return bytes;
}

function decodeString(value: string): string | undefined {
  const bytes = hexToBytes(value);
  if (!bytes || bytes.length < 32) return undefined;
  const offset = Number(BigInt(`0x${value.slice(2, 66)}`));
  if (
    Number.isSafeInteger(offset) &&
    offset % 32 === 0 &&
    bytes.length >= offset + 32
  ) {
    const length = Number(
      BigInt(`0x${value.slice(2 + offset * 2, 66 + offset * 2)}`),
    );
    if (Number.isSafeInteger(length) && bytes.length >= offset + 32 + length) {
      const decoded = decoder
        .decode(bytes.slice(offset + 32, offset + 32 + length))
        .trim();
      if (decoded) return decoded;
    }
  }
  const bytes32 = decoder
    .decode(bytes.slice(0, 32))
    .replaceAll("\0", "")
    .trim();
  return bytes32 || undefined;
}

function decodeDecimals(value: string): number | undefined {
  if (!/^0x[0-9a-fA-F]{64}$/.test(value)) return undefined;
  const decimals = BigInt(value);
  return decimals <= BigInt(255) ? Number(decimals) : undefined;
}

export class EvmTokenMetadataResolver {
  private readonly cache = new Map<string, Promise<ResolvedFields>>();

  constructor(
    private readonly provider: RpcProvider,
    private readonly blockTag: string,
  ) {}

  async resolve(
    address: string,
    type: AssetType,
    standard: string,
  ): Promise<AssetMetadata> {
    const key = address.toLowerCase();
    const fields = await this.getFields(key);
    return { identifier: address, type, standard, ...fields };
  }

  private getFields(address: string): Promise<ResolvedFields> {
    const cached = this.cache.get(address);
    if (cached) return cached;
    const resolution = this.resolveFields(address);
    this.cache.set(address, resolution);
    return resolution;
  }

  private async call(
    address: string,
    data: string,
  ): Promise<string | undefined> {
    // Many RPC nodes drop old state, so fall back to the token's current details.
    for (const blockTag of [this.blockTag, "latest"]) {
      try {
        return await this.provider.request<string>({
          method: "eth_call",
          params: [{ to: address, data }, blockTag],
        });
      } catch {
        // Try the next block, then leave the field empty.
      }
    }
    return undefined;
  }

  private async resolveFields(address: string): Promise<ResolvedFields> {
    const [symbolResult, nameResult, decimalsResult] = await Promise.all([
      this.call(address, symbolSelector),
      this.call(address, nameSelector),
      this.call(address, decimalsSelector),
    ]);
    return {
      symbol: symbolResult ? decodeString(symbolResult) : undefined,
      name: nameResult ? decodeString(nameResult) : undefined,
      decimals: decimalsResult ? decodeDecimals(decimalsResult) : undefined,
    };
  }
}
