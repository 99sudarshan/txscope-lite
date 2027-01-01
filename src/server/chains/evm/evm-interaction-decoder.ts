import "server-only";

import {
  decodeEventLog,
  decodeFunctionData,
  keccak256,
  stringToHex,
  type Abi,
} from "viem";

import type {
  DecodedArgument,
  DecodedValue,
  TransactionEvent,
  TransactionInteraction,
} from "@/src/domain/transaction";

import type {
  EvmRpcLog,
  EvmRpcReceipt,
  EvmRpcTransaction,
} from "./evm-rpc-types";
import type { EvmAbiLookup, EvmContractLookup } from "./evm-abi-resolver";
import type { EvmSignatureLookup } from "./evm-signature-resolver";
import { isEvmTokenTransferTopic } from "./evm-transfer-parser";

interface AbiParameter {
  readonly name?: string;
  readonly type?: string;
  readonly components?: readonly AbiParameter[];
}

interface AbiItem {
  readonly type?: string;
  readonly name?: string;
  readonly inputs?: readonly AbiParameter[];
}

export interface DecodedEvmInteraction {
  readonly interaction?: TransactionInteraction;
  readonly events: readonly TransactionEvent[];
}

function isHex(value: string): boolean {
  return /^0x[0-9a-fA-F]*$/.test(value);
}

function selectorFromInput(input: string): string | undefined {
  return isHex(input) && input.length >= 10
    ? input.slice(0, 10).toLowerCase()
    : undefined;
}

function canonicalParameterType(parameter: AbiParameter): string {
  if (!parameter.type?.startsWith("tuple")) return parameter.type ?? "unknown";
  const suffix = parameter.type.slice("tuple".length);
  return `(${(parameter.components ?? []).map(canonicalParameterType).join(",")})${suffix}`;
}

function itemSignature(item: AbiItem): string | undefined {
  if (!item.name) return undefined;
  return `${item.name}(${(item.inputs ?? []).map(canonicalParameterType).join(",")})`;
}

function findItem(
  abi: Abi,
  type: "function" | "event",
  identifier: string,
): AbiItem | undefined {
  return (abi as readonly AbiItem[]).find((item) => {
    if (item.type !== type) return false;
    const signature = itemSignature(item);
    if (!signature) return false;
    const hash = keccak256(stringToHex(signature));
    return type === "function"
      ? hash.slice(0, 10) === identifier
      : hash === identifier;
  });
}

function normalizeDecodedValue(value: unknown): DecodedValue {
  if (typeof value === "bigint") return value.toString(10);
  if (typeof value === "string" || typeof value === "boolean" || value === null)
    return value;
  if (Array.isArray(value)) return value.map(normalizeDecodedValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [
        key,
        normalizeDecodedValue(nested),
      ]),
    );
  }
  return String(value);
}

function decodedArguments(
  inputs: readonly AbiParameter[] | undefined,
  values: unknown,
): readonly DecodedArgument[] {
  const items = Array.isArray(values)
    ? values
    : values && typeof values === "object"
      ? Object.values(values)
      : [];
  return (inputs ?? []).map((input, index) => ({
    name: input.name || undefined,
    type: canonicalParameterType(input),
    value: normalizeDecodedValue(items[index]),
  }));
}

function baseInteraction(
  address: string,
  contract: EvmContractLookup | null,
): TransactionInteraction {
  return {
    kind: "contract_call",
    address,
    target: contract
      ? {
          name:
            contract.status === "verified" ? contract.contractName : undefined,
          verification: contract.status,
        }
      : undefined,
  };
}

async function decodeAction(
  address: string,
  input: string,
  contract: EvmContractLookup | null,
  signatureLookup: EvmSignatureLookup,
): Promise<TransactionInteraction> {
  const interaction = baseInteraction(address, contract);
  const selector = selectorFromInput(input);
  if (!selector) return interaction;

  if (contract?.status === "verified") {
    try {
      const decoded = decodeFunctionData({
        abi: contract.abi,
        data: input as `0x${string}`,
      });
      const item = findItem(contract.abi, "function", selector);
      const signature = item ? itemSignature(item) : undefined;
      return {
        ...interaction,
        action: {
          name: decoded.functionName,
          signature,
          identifier: selector,
          arguments: decodedArguments(item?.inputs, decoded.args),
          resolution: { source: "verified_abi", confidence: "verified" },
        },
      };
    } catch {
      // Fall through to an explicitly unverified signature candidate.
    }
  }

  const signature = await signatureLookup.resolve(selector);
  return {
    ...interaction,
    action: signature
      ? {
          name: signature.slice(0, signature.indexOf("(")),
          signature,
          identifier: selector,
          resolution: { source: "signature_registry", confidence: "candidate" },
        }
      : {
          name: "Unknown function",
          identifier: selector,
          resolution: { confidence: "unknown" },
        },
  };
}

function decodeEvents(
  logs: readonly EvmRpcLog[],
  target: string,
  contract: EvmContractLookup | null,
): readonly TransactionEvent[] {
  if (contract?.status !== "verified") return [];
  return logs.flatMap((log) => {
    if (
      log.address.toLowerCase() !== target.toLowerCase() ||
      isEvmTokenTransferTopic(log.topics[0])
    )
      return [];
    try {
      const decoded = decodeEventLog({
        abi: contract.abi,
        data: log.data as `0x${string}`,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
        strict: false,
      });
      const topic = log.topics[0]?.toLowerCase();
      const item = topic ? findItem(contract.abi, "event", topic) : undefined;
      if (!item || !decoded.eventName) return [];
      return [
        {
          kind: "event" as const,
          emitter: log.address,
          name: decoded.eventName,
          signature: itemSignature(item),
          arguments: decodedArguments(item.inputs, decoded.args),
          resolution: {
            source: "verified_abi" as const,
            confidence: "verified" as const,
          },
        },
      ];
    } catch {
      return [];
    }
  });
}

export async function decodeEvmInteraction(
  transaction: EvmRpcTransaction,
  receipt: EvmRpcReceipt | null,
  abiLookup: EvmAbiLookup,
  signatureLookup: EvmSignatureLookup,
): Promise<DecodedEvmInteraction> {
  if (!transaction.to) return { events: [] };
  const hasSelector = selectorFromInput(transaction.input) !== undefined;
  const hasTargetLogs = receipt?.logs.some(
    (log) => log.address.toLowerCase() === transaction.to?.toLowerCase(),
  );
  if (!hasSelector && !hasTargetLogs) {
    return { interaction: baseInteraction(transaction.to, null), events: [] };
  }
  try {
    const contract = await abiLookup.resolve(transaction.to);
    const interaction = await decodeAction(
      transaction.to,
      transaction.input,
      contract,
      signatureLookup,
    );
    return {
      interaction,
      events: receipt
        ? decodeEvents(receipt.logs, transaction.to, contract)
        : [],
    };
  } catch {
    return { interaction: baseInteraction(transaction.to, null), events: [] };
  }
}
