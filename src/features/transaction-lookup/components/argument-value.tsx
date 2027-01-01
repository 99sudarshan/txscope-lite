import type { DecodedArgument } from "@/src/domain/transaction";

import { formatValue, isUnlimitedApproval } from "../formatters";

export function ArgumentValue({
  argument,
  signature,
}: {
  readonly argument: DecodedArgument;
  readonly signature?: string;
}) {
  return (
    <dd className="mt-1 font-mono text-xs wrap-anywhere whitespace-pre-wrap">
      {isUnlimitedApproval(signature, argument) ? (
        <strong className="block font-sans text-sm">Unlimited</strong>
      ) : null}
      <span>{formatValue(argument.value)}</span>
    </dd>
  );
}
