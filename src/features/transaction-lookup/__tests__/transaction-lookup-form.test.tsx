import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TransactionLookupForm } from "../components/transaction-lookup-form";

afterEach(() => vi.unstubAllGlobals());

describe("TransactionLookupForm", () => {
  it("shows an API validation error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => ({
          kind: "invalid_transaction_id",
          title: "Invalid transaction hash",
          message: "Check the transaction hash and try again.",
        }),
      }),
    );
    render(<TransactionLookupForm />);
    fireEvent.change(screen.getByLabelText("Transaction hash"), {
      target: { value: "bad" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid transaction hash",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Check the transaction hash and try again.",
    );
    await waitFor(() => expect(window.location.search).toContain("hash=bad"));
  });
});
