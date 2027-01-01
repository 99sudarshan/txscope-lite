import { toFunctionSelector } from "viem";
import { describe, expect, it, vi } from "vitest";

import { EvmSignatureResolver } from "../evm-signature-resolver";

const selector = toFunctionSelector("setLimit(uint256)");

describe("EvmSignatureResolver", () => {
  it("returns a unique signature and caches it", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            results: [{ text_signature: "setLimit(uint256)" }],
          }),
          { status: 200 },
        ),
    ) as typeof fetch;
    const resolver = new EvmSignatureResolver(fetcher);
    await expect(resolver.resolve(selector)).resolves.toBe("setLimit(uint256)");
    await expect(resolver.resolve(selector)).resolves.toBe("setLimit(uint256)");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("does not select an ambiguous registry result", async () => {
    const resolver = new EvmSignatureResolver(
      (async () =>
        new Response(
          JSON.stringify({
            results: [
              { text_signature: "transfer(address,uint256)" },
              { text_signature: "many_msg_babbage(bytes1)" },
            ],
          }),
          { status: 200 },
        )) as typeof fetch,
    );
    const shared = toFunctionSelector("transfer(address,uint256)");
    expect(toFunctionSelector("many_msg_babbage(bytes1)")).toBe(shared);
    await expect(resolver.resolve(shared)).resolves.toBeNull();
  });
});
