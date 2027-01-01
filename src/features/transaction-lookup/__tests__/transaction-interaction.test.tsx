import { cleanup, render, screen } from "@testing-library/react";
import { toFunctionSelector } from "viem";
import { afterEach, describe, expect, it } from "vitest";

import { TransactionInteraction } from "../components/transaction-interaction";

afterEach(cleanup);

describe("TransactionInteraction", () => {
  it("labels signature-registry output as a candidate", () => {
    render(
      <TransactionInteraction
        interaction={{
          kind: "contract_call",
          address: "0x00000000000000000000000000000000000000aa",
          action: {
            name: "setLimit",
            signature: "setLimit(uint256)",
            identifier: toFunctionSelector("setLimit(uint256)"),
            resolution: {
              source: "signature_registry",
              confidence: "candidate",
            },
          },
        }}
      />,
    );
    expect(screen.getByText("Candidate signature")).toBeInTheDocument();
    expect(screen.getByText("setLimit")).toBeInTheDocument();
  });

  it.each([
    ["unavailable", "Contract details unavailable. Try again."],
    ["not_verified", "Contract not verified on Sourcify."],
  ] as const)("explains %s contract details", (verification, message) => {
    render(
      <TransactionInteraction
        interaction={{
          kind: "contract_call",
          address: "0x00000000000000000000000000000000000000aa",
          target: { verification },
        }}
      />,
    );
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.getAllByText(/^Contract /)).toHaveLength(1);
  });
});
