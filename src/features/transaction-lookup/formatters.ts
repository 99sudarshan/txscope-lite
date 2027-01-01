import type {
  AssetAmount,
  DecodedArgument,
  DecodedValue,
  NormalizedTransaction,
} from "@/src/domain/transaction";

export function formatAmount(amount: AssetAmount): string {
  return amount.display ?? `${amount.baseUnits} base units`;
}

export function formatAddress(address?: string): string {
  if (!address) return "Contract creation";
  return address;
}

export function transactionStatus(transaction: NormalizedTransaction): string {
  if (transaction.lifecycle === "pending") return "Pending";
  return transaction.outcome === "success" ? "Success" : "Failed";
}

export function formatValue(value: DecodedValue): string {
  if (typeof value === "string") return value;
  if (typeof value === "boolean" || value === null) return String(value);
  return JSON.stringify(value, null, 2);
}

const maxUint256 = (BigInt(2) ** BigInt(256) - BigInt(1)).toString();
const approvalSignatures = new Set([
  "approve(address,uint256)",
  "Approval(address,address,uint256)",
]);

export function isUnlimitedApproval(
  signature: string | undefined,
  argument: DecodedArgument,
): boolean {
  return (
    signature !== undefined &&
    approvalSignatures.has(signature) &&
    argument.type === "uint256" &&
    argument.value === maxUint256
  );
}
