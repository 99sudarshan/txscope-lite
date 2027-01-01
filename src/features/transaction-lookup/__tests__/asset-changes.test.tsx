import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AssetChanges } from "../components/asset-changes";

describe("AssetChanges", () => {
  it("renders normalized asset changes without EVM details", () => {
    render(
      <AssetChanges
        assetChanges={[
          {
            kind: "transfer",
            asset: {
              identifier: "0x00000000000000000000000000000000000000aa",
              type: "fungible_token",
              symbol: "USDC",
              decimals: 6,
              standard: "erc20",
            },
            from: "0x00000000000000000000000000000000000000bb",
            to: "0x00000000000000000000000000000000000000cc",
            amount: { baseUnits: "25500000", display: "25.5" },
          },
        ]}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Asset changes" }),
    ).toBeInTheDocument();
    expect(screen.getByText("USDC")).toBeInTheDocument();
    expect(screen.getByText("25.5 USDC")).toBeInTheDocument();
  });
});
