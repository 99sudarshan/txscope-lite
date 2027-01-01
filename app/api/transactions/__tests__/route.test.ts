import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "../route";

const hash = `0x${"a".repeat(64)}`;
const marker = "private-endpoint-detail";

function lookup() {
  return GET(
    new Request(
      `http://localhost/api/transactions?chain=ethereum&hash=${hash}`,
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("GET /api/transactions errors", () => {
  it.each([200, 403])(
    "hides the provider's own message (HTTP %i)",
    async (status) => {
      vi.stubEnv("TXSCOPE_ETHEREUM_RPC_URL", `https://rpc.example/${marker}`);
      vi.stubGlobal(
        "fetch",
        vi.fn(
          async () =>
            new Response(
              JSON.stringify({
                jsonrpc: "2.0",
                id: 1,
                error: { code: -32001, message: marker, data: marker },
              }),
              { status },
            ),
        ),
      );
      const response = await lookup();
      const body = await response.text();
      expect(response.status).toBe(502);
      expect(body).not.toContain(marker);
      expect(JSON.parse(body)).toEqual({
        kind: "rpc_error",
        error: {
          type: "json_rpc",
          retryable: false,
          message: "The network provider could not process the request.",
        },
      });
    },
  );

  it("does not name the missing environment variable", async () => {
    vi.stubEnv("TXSCOPE_ETHEREUM_RPC_URL", "");
    const body = await (await lookup()).text();
    expect(body).not.toContain("TXSCOPE_");
    expect(JSON.parse(body)).toMatchObject({
      error: {
        type: "configuration",
        message: "This network is not configured on the server.",
      },
    });
  });
});
