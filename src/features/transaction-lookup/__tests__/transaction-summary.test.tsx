import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { chains } from "@/src/config/chains";
import type { NormalizedTransaction } from "@/src/domain/transaction";

import { TransactionSummary } from "../components/transaction-summary";

const sender = "0x00000000000000000000000000000000000000aa";
const transaction: NormalizedTransaction = {
  chain: chains[0],
  hash: `0x${"a".repeat(64)}`,
  lifecycle: "confirmed",
  outcome: "success",
  sender,
  executionResources: [],
  calls: [],
  assetChanges: [],
  events: [],
  errors: [],
  raw: { transaction: {} },
};

afterEach(cleanup);

describe("TransactionSummary", () => {
  it.each([
    ["Success", { lifecycle: "confirmed", outcome: "success" }],
    ["Failed", { lifecycle: "confirmed", outcome: "failed" }],
    [
      "Pending",
      { lifecycle: "pending", outcome: "unknown", networkFee: undefined },
    ],
  ] as const)("shows %s in the status badge", (status, state) => {
    render(
      <TransactionSummary
        transaction={{
          ...transaction,
          block: { number: "1" },
          networkFee: { amount: { baseUnits: "1" } },
          ...state,
        }}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Transaction details" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(status, { selector: "span" })).toHaveLength(1);
    expect(
      screen.queryByRole("heading", { name: status }),
    ).not.toBeInTheDocument();
  });

  it("shows the full hash and sender address", () => {
    render(<TransactionSummary transaction={transaction} />);
    expect(screen.getByText(transaction.hash)).toBeInTheDocument();
    expect(screen.getByText(sender)).toBeInTheDocument();
  });
});
