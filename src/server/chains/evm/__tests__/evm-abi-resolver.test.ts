import { describe, expect, it, vi } from "vitest";

import { EvmAbiResolver } from "../evm-abi-resolver";

const address = "0x00000000000000000000000000000000000000aa";

describe("EvmAbiResolver", () => {
  it("resolves and caches a verified direct-target ABI", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            abi: [{ type: "function", name: "ping", inputs: [] }],
            compilation: { name: "Ping" },
          }),
          { status: 200 },
        ),
    ) as typeof fetch;
    const resolver = new EvmAbiResolver("ethereum", fetcher);
    const [first, second] = await Promise.all([
      resolver.resolve(address),
      resolver.resolve(address),
    ]);
    expect(first).toMatchObject({ status: "verified", contractName: "Ping" });
    expect(second).toEqual(first);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      `https://sourcify.dev/server/v2/contract/1/${address}?fields=abi,compilation.name`,
      expect.anything(),
    );
  });

  it("retries a temporary failure once and then succeeds", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({ abi: [], compilation: { name: "Ping" } }),
      );
    await expect(
      new EvmAbiResolver("base", fetcher).resolve(address),
    ).resolves.toMatchObject({ status: "verified", contractName: "Ping" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["a network error", () => Promise.reject(new Error("offline"))],
    ["a rate limit", async () => Response.json({}, { status: 429 })],
    [
      "a removed API path",
      async () =>
        Response.json({ title: "API v1 is removed" }, { status: 404 }),
    ],
  ])("reports unavailable after two tries for %s", async (_, respond) => {
    const fetcher = vi.fn(respond);
    await expect(
      new EvmAbiResolver("base", fetcher).resolve(address),
    ).resolves.toEqual({ status: "unavailable" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("reports an unverified contract without retrying", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ match: null, address }, { status: 404 }),
    );
    await expect(
      new EvmAbiResolver("base", fetcher).resolve(address),
    ).resolves.toEqual({ status: "not_verified" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
