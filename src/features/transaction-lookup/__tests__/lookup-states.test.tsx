import { StrictMode } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TransactionLookupForm } from "../components/transaction-lookup-form";

const hash = `0x${"a".repeat(64)}`;
const notFound = { kind: "not_found", chainId: "base", hash };

function stubFetch(implementation: () => Promise<unknown>) {
  const fetcher = vi.fn(implementation);
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("lookup states", () => {
  it("shows the empty state and makes no request before a lookup", () => {
    const fetcher = stubFetch(async () => ({ json: async () => notFound }));
    render(<TransactionLookupForm />);
    expect(
      screen.getByRole("heading", { name: "No transaction yet" }),
    ).toBeInTheDocument();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("shows the loading state until the lookup finishes", async () => {
    let finish: (value: unknown) => void = () => {};
    stubFetch(() => new Promise((resolve) => (finish = resolve)));
    render(<TransactionLookupForm />);
    fireEvent.change(screen.getByLabelText("Transaction hash"), {
      target: { value: hash },
    });
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Looking up transaction…",
    );
    expect(screen.queryByText("No transaction yet")).not.toBeInTheDocument();

    finish({ json: async () => notFound });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "No transaction was found on base",
      ),
    );
    expect(
      screen.queryByText("Looking up transaction…"),
    ).not.toBeInTheDocument();
  });

  it("looks up a shared link on its own network without a click", async () => {
    const fetcher = stubFetch(async () => ({ json: async () => notFound }));
    render(
      <StrictMode>
        <TransactionLookupForm initialChainId="base" initialHash={hash} />
      </StrictMode>,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Looking up transaction…",
    );
    await screen.findByText(/No transaction was found on base/);
    expect(fetcher).toHaveBeenCalledWith(
      `/api/transactions?chain=base&hash=${hash}`,
      expect.anything(),
    );
  });

  it("does not look up a shared link for an unsupported network", () => {
    const fetcher = stubFetch(async () => ({ json: async () => notFound }));
    render(
      <TransactionLookupForm
        initialHash={hash}
        initialResult={{ kind: "unsupported_chain", chainId: "other" }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "other is not supported yet.",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
