import type { TransactionLookupResult } from "@/src/domain/lookup";

export function LookupFeedback({
  result,
}: {
  readonly result: TransactionLookupResult;
}) {
  if (result.kind === "invalid_transaction_id")
    return (
      <div
        role="alert"
        className="rounded-[14px] border border-[#874052] bg-[#101d30] p-4 wrap-anywhere text-[#ffb4c0]"
      >
        <strong>{result.title}</strong>
        <p className="mt-1">{result.message}</p>
        {result.helperText ? (
          <small className="mt-2 block text-[#91a0b8]">
            {result.helperText}
          </small>
        ) : null}
      </div>
    );
  if (result.kind === "not_found")
    return (
      <p
        role="status"
        className="rounded-[14px] border border-[#263956] bg-[#101d30] p-4 wrap-anywhere text-[#91a0b8]"
      >
        No transaction was found on {result.chainId} for that hash.
      </p>
    );
  if (result.kind === "unsupported_chain")
    return (
      <p
        role="alert"
        className="rounded-[14px] border border-[#874052] bg-[#101d30] p-4 wrap-anywhere text-[#ffb4c0]"
      >
        {result.chainId} is not supported yet.
      </p>
    );
  if (result.kind === "rpc_error")
    return (
      <p
        role="alert"
        className="rounded-[14px] border border-[#874052] bg-[#101d30] p-4 wrap-anywhere text-[#ffb4c0]"
      >
        {result.error.message}
      </p>
    );
  return null;
}
