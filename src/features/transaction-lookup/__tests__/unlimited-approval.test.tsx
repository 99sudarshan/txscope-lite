import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DecodedEvents } from "../components/decoded-events";
import { TransactionInteraction } from "../components/transaction-interaction";

const maxUint256 =
  "115792089237316195423570985008687907853269984665640564039457584007913129639935";
const belowMax =
  "115792089237316195423570985008687907853269984665640564039457584007913129639934";
const address = "0x00000000000000000000000000000000000000aa";

function renderCall(name: string, value: string) {
  render(
    <TransactionInteraction
      interaction={{
        kind: "contract_call",
        address,
        action: {
          name,
          signature: `${name}(address,uint256)`,
          arguments: [
            { name: "spender", type: "address", value: address },
            { name: "amount", type: "uint256", value },
          ],
          resolution: { source: "verified_abi", confidence: "verified" },
        },
      }}
    />,
  );
}

afterEach(cleanup);

describe("unlimited approvals", () => {
  it("shows Unlimited with the full number below it", () => {
    renderCall("approve", maxUint256);
    const label = screen.getByText("Unlimited");
    expect(label.nextElementSibling).toHaveTextContent(maxUint256);
  });

  it("labels the amount in an Approval event", () => {
    render(
      <DecodedEvents
        events={[
          {
            kind: "event",
            emitter: address,
            name: "Approval",
            signature: "Approval(address,address,uint256)",
            arguments: [{ name: "value", type: "uint256", value: maxUint256 }],
            resolution: { source: "verified_abi", confidence: "verified" },
          },
        ]}
      />,
    );
    expect(screen.getByText("Unlimited")).toBeInTheDocument();
    expect(screen.getByText(maxUint256)).toBeInTheDocument();
  });

  it.each([
    ["approve", belowMax],
    ["transfer", maxUint256],
  ])("does not label %s of %s", (name, value) => {
    renderCall(name, value);
    expect(screen.queryByText("Unlimited")).not.toBeInTheDocument();
    expect(screen.getByText(value)).toBeInTheDocument();
  });
});
