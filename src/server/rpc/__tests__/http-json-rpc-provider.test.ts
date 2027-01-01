import { describe, expect, it, vi } from "vitest";

import { HttpJsonRpcProvider } from "../http-json-rpc-provider";

const request = { method: "eth_call", params: [] };

function mockResponse(body: string, status: number) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(body, { status }));
}

async function expectRpcError(body: string, status: number, expected: object) {
  const fetcher = mockResponse(body, status);
  try {
    await expect(
      new HttpJsonRpcProvider("https://rpc.example").request(request),
    ).rejects.toMatchObject(expected);
  } finally {
    fetcher.mockRestore();
  }
}

describe("HttpJsonRpcProvider", () => {
  it("preserves a JSON-RPC error returned with HTTP 400", async () => {
    await expectRpcError(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        error: { code: -32600, message: "Invalid request" },
      }),
      400,
      {
        rpcError: {
          type: "json_rpc",
          code: -32600,
          message: "Invalid request",
          httpStatus: 400,
          retryable: false,
        },
      },
    );
  });

  it("preserves a JSON-RPC error returned with HTTP 403", async () => {
    await expectRpcError(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        error: { code: -32001, message: "Access denied" },
      }),
      403,
      {
        rpcError: {
          type: "json_rpc",
          code: -32001,
          message: "Access denied",
          httpStatus: 403,
        },
      },
    );
  });

  it("keeps the generic HTTP error for malformed non-2xx JSON", async () => {
    await expectRpcError("not json", 502, {
      rpcError: {
        type: "http",
        message: "The RPC provider returned HTTP 502.",
        retryable: true,
      },
    });
  });

  it("keeps the generic HTTP error for unrelated non-2xx JSON", async () => {
    await expectRpcError(
      JSON.stringify({ message: "not an RPC envelope" }),
      404,
      {
        rpcError: {
          type: "http",
          message: "The RPC provider returned HTTP 404.",
          retryable: false,
        },
      },
    );
  });

  it("continues to preserve a normal HTTP 200 JSON-RPC error", async () => {
    await expectRpcError(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        error: {
          code: -32602,
          message: "Invalid params",
        },
      }),
      200,
      {
        rpcError: {
          type: "json_rpc",
          code: -32602,
          message: "Invalid params",
        },
      },
    );
  });

  it("returns successful JSON-RPC results unchanged", async () => {
    const fetcher = mockResponse(
      JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x1234" }),
      200,
    );
    try {
      await expect(
        new HttpJsonRpcProvider("https://rpc.example").request<string>(request),
      ).resolves.toBe("0x1234");
    } finally {
      fetcher.mockRestore();
    }
  });
});
