import type { TransactionInteraction as Interaction } from "@/src/domain/transaction";

import { formatAddress } from "../formatters";
import { ArgumentValue } from "./argument-value";

export function TransactionInteraction({
  interaction,
}: {
  readonly interaction?: Interaction;
}) {
  if (!interaction?.address) return null;
  const action = interaction.action;
  const verification = interaction.target?.verification;

  return (
    <section
      className="mt-6 border-t border-[#263956] pt-5"
      aria-labelledby="interaction-title"
    >
      <h3 id="interaction-title" className="mb-3 text-base font-semibold">
        Transaction action
      </h3>
      <dl className="grid gap-3 text-sm">
        <div>
          <dt className="text-xs text-[#91a0b8]">Target</dt>
          <dd className="mt-1 font-mono wrap-anywhere">
            {formatAddress(interaction.address)}
          </dd>
        </div>
        {interaction.target?.name ? (
          <div>
            <dt className="text-xs text-[#91a0b8]">Contract</dt>
            <dd className="mt-1 wrap-anywhere">{interaction.target.name}</dd>
          </div>
        ) : null}
        {verification === "not_verified" || verification === "unavailable" ? (
          <div>
            <dt className="text-xs text-[#91a0b8]">Contract</dt>
            <dd className="mt-1 text-[#f5d782]">
              {verification === "unavailable"
                ? "Contract details unavailable. Try again."
                : "Contract not verified on Sourcify."}
            </dd>
          </div>
        ) : null}
        {action ? (
          <>
            <div>
              <dt className="text-xs text-[#91a0b8]">Function</dt>
              <dd className="mt-1 font-medium wrap-anywhere">
                {action.name ?? "Unknown function"}
                {action.resolution.confidence === "candidate" ? (
                  <span className="ml-2 rounded-full bg-[#473914] px-2 py-1 text-xs text-[#f5d782]">
                    Candidate signature
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#91a0b8]">Signature</dt>
              <dd className="mt-1 font-mono text-xs wrap-anywhere">
                {action.signature ?? "Unavailable"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#91a0b8]">Selector</dt>
              <dd className="mt-1 font-mono text-xs wrap-anywhere">
                {action.identifier ?? "Unavailable"}
              </dd>
            </div>
          </>
        ) : null}
      </dl>
      {action?.arguments?.length ? (
        <div className="mt-4">
          <p className="mb-2 text-xs text-[#91a0b8]">Arguments</p>
          <dl className="grid gap-2">
            {action.arguments.map((argument, index) => (
              <div
                className="rounded-lg border border-[#263956] bg-[#0a1526] p-3"
                key={`${argument.name ?? "argument"}-${index}`}
              >
                <dt className="font-mono text-xs wrap-anywhere text-[#91a0b8]">
                  {argument.name ?? `Argument ${index + 1}`}
                  {argument.type ? `: ${argument.type}` : ""}
                </dt>
                <ArgumentValue
                  argument={argument}
                  signature={action.signature}
                />
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </section>
  );
}
