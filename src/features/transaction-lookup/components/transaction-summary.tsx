import type { NormalizedTransaction } from "@/src/domain/transaction";

import { formatAddress, formatAmount, transactionStatus } from "../formatters";
import { AssetChanges } from "./asset-changes";
import { DecodedEvents } from "./decoded-events";
import { TransactionInteraction } from "./transaction-interaction";

export function TransactionSummary({
  transaction,
}: {
  readonly transaction: NormalizedTransaction;
}) {
  const status = transactionStatus(transaction);
  const resource = transaction.executionResources[0];
  const statusClass =
    transaction.outcome === "success"
      ? "bg-[#123e35] text-[#82f5d9]"
      : transaction.outcome === "failed"
        ? "bg-[#4d2431] text-[#ffa9b7]"
        : "bg-[#473914] text-[#f5d782]";
  const detailClass = "min-w-0";
  const labelClass = "mb-1 text-xs text-[#91a0b8]";
  const valueClass = "font-mono text-sm wrap-anywhere";

  return (
    <section
      aria-live="polite"
      className="rounded-[14px] border border-[#263956] bg-[#101d30] p-[1.35rem]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="mb-3 text-xs font-bold tracking-[0.14em] text-[#6ee7c8]">
            Transaction investigation
          </p>
          <h2 className="text-2xl font-semibold">Transaction details</h2>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${statusClass}`}
        >
          {status}
        </span>
      </div>
      <dl className="mt-7 grid grid-cols-1 gap-x-8 gap-y-[1.1rem] sm:grid-cols-2">
        <div className={detailClass}>
          <dt className={labelClass}>Chain</dt>
          <dd className={valueClass}>{transaction.chain.name}</dd>
        </div>
        <div className={detailClass}>
          <dt className={labelClass}>Block</dt>
          <dd className={valueClass}>
            {transaction.block?.number ?? "Pending"}
          </dd>
        </div>
        <div className={detailClass}>
          <dt className={labelClass}>From</dt>
          <dd className={valueClass}>{formatAddress(transaction.sender)}</dd>
        </div>
        <div className={detailClass}>
          <dt className={labelClass}>To</dt>
          <dd className={valueClass}>{formatAddress(transaction.receiver)}</dd>
        </div>
        <div className={detailClass}>
          <dt className={labelClass}>Value</dt>
          <dd className={valueClass}>
            {transaction.nativeValue
              ? `${formatAmount(transaction.nativeValue)} ${transaction.chain.nativeCurrency.symbol}`
              : "—"}
          </dd>
        </div>
        <div className={detailClass}>
          <dt className={labelClass}>{resource?.label ?? "Execution"}</dt>
          <dd className={valueClass}>
            {resource
              ? `${resource.used}${resource.limit ? ` / ${resource.limit}` : ""}`
              : "—"}
          </dd>
        </div>
        <div className={detailClass}>
          <dt className={labelClass}>Network fee</dt>
          <dd className={valueClass}>
            {transaction.networkFee
              ? `${formatAmount(transaction.networkFee.amount)} ${transaction.chain.nativeCurrency.symbol}`
              : "Pending"}
          </dd>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <dt className={labelClass}>Transaction hash</dt>
          <dd className={valueClass}>{transaction.hash}</dd>
        </div>
      </dl>
      <TransactionInteraction interaction={transaction.interaction} />
      <AssetChanges assetChanges={transaction.assetChanges} />
      <DecodedEvents events={transaction.events} />
    </section>
  );
}
