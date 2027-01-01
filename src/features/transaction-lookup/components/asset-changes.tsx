import type { AssetChange } from "@/src/domain/transaction";

import { formatAddress, formatAmount } from "../formatters";

function assetLabel(change: AssetChange): string {
  if (change.asset.symbol) return change.asset.symbol;
  if (change.asset.name) return change.asset.name;
  return formatAddress(change.asset.identifier);
}

function amountLabel(change: AssetChange): string {
  const amount = formatAmount(change.amount);
  return change.asset.symbol ? `${amount} ${change.asset.symbol}` : amount;
}

export function AssetChanges({
  assetChanges,
}: {
  readonly assetChanges: readonly AssetChange[];
}) {
  if (assetChanges.length === 0) return null;

  return (
    <section
      className="mt-6 border-t border-[#263956] pt-5"
      aria-labelledby="asset-changes-title"
    >
      <h3 id="asset-changes-title" className="mb-3 text-base font-semibold">
        Asset changes
      </h3>
      <ul className="grid list-none gap-3 p-0">
        {assetChanges.map((change, index) => (
          <li
            className="rounded-lg border border-[#263956] bg-[#0a1526] p-3.5"
            key={`${change.asset.identifier}-${change.from}-${change.to}-${change.tokenId ?? ""}-${index}`}
          >
            <div className="flex flex-wrap items-baseline gap-2.5 wrap-anywhere">
              <strong>{assetLabel(change)}</strong>
              {change.tokenId ? (
                <span className="text-xs text-[#91a0b8]">
                  Token #{change.tokenId}
                </span>
              ) : null}
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-[#91a0b8]">From</dt>
                <dd className="mt-1 font-mono text-xs wrap-anywhere">
                  {formatAddress(change.from)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#91a0b8]">To</dt>
                <dd className="mt-1 font-mono text-xs wrap-anywhere">
                  {formatAddress(change.to)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#91a0b8]">Amount</dt>
                <dd className="mt-1 font-mono text-xs wrap-anywhere">
                  {amountLabel(change)}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
