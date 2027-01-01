import { z } from "zod";

import { lookupTransaction } from "@/src/server/transactions/lookup-transaction";

export const runtime = "nodejs";

const querySchema = z.object({
  chain: z.string().min(1),
  hash: z.string().min(1),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    chain: url.searchParams.get("chain"),
    hash: url.searchParams.get("hash"),
  });
  if (!parsed.success) {
    return Response.json(
      {
        kind: "invalid_transaction_id",
        title: "Transaction details required",
        message: "Choose a network and enter a transaction hash.",
      },
      { status: 400 },
    );
  }
  const result = await lookupTransaction(parsed.data.chain, parsed.data.hash);
  const status =
    result.kind === "found"
      ? 200
      : result.kind === "not_found"
        ? 404
        : result.kind === "rpc_error"
          ? 502
          : 400;
  return Response.json(result, { status });
}
