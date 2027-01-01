"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { chains } from "@/src/config/chains";
import type { ChainId } from "@/src/domain/chain";
import type { TransactionLookupResult } from "@/src/domain/lookup";

import { LookupEmpty, LookupLoading } from "./lookup-placeholders";
import { LookupFeedback } from "./lookup-feedback";
import { TransactionSummary } from "./transaction-summary";

function resultFromResponse(payload: unknown): TransactionLookupResult | null {
  if (!payload || typeof payload !== "object" || !("kind" in payload))
    return null;
  return payload as TransactionLookupResult;
}

async function fetchLookup(
  chainId: ChainId,
  hash: string,
  signal: AbortSignal,
): Promise<TransactionLookupResult> {
  try {
    const params = new URLSearchParams({ chain: chainId, hash });
    const response = await fetch(`/api/transactions?${params.toString()}`, {
      signal,
    });
    const payload: unknown = await response.json();
    return (
      resultFromResponse(payload) ?? {
        kind: "rpc_error",
        error: {
          type: "invalid_response",
          message: "TXScope received an unexpected response.",
          retryable: true,
        },
      }
    );
  } catch {
    return {
      kind: "rpc_error",
      error: {
        type: "network",
        message: "TXScope could not reach the lookup service.",
        retryable: true,
      },
    };
  }
}

interface TransactionLookupFormProps {
  readonly initialChainId?: ChainId;
  readonly initialHash?: string;
  readonly initialResult?: TransactionLookupResult;
}

export function TransactionLookupForm({
  initialChainId = "ethereum",
  initialHash = "",
  initialResult,
}: TransactionLookupFormProps) {
  const [chainId, setChainId] = useState<ChainId>(initialChainId);
  const [hash, setHash] = useState(initialHash);
  const [result, setResult] = useState<TransactionLookupResult | null>(
    initialResult ?? null,
  );
  const linkedHash = initialResult ? "" : initialHash.trim();
  const [isLoading, setIsLoading] = useState(linkedHash !== "");
  const activeRequest = useRef<AbortController | null>(null);

  const lookup = useCallback((nextChainId: ChainId, nextHash: string) => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;

    void fetchLookup(nextChainId, nextHash, controller.signal).then(
      (nextResult) => {
        // A newer lookup or an unmount has replaced this request.
        if (controller.signal.aborted) return;
        setResult(nextResult);
        setIsLoading(false);
      },
    );
  }, []);

  // A shared link already carries a hash, so look it up without a click.
  useEffect(() => {
    if (linkedHash) lookup(initialChainId, linkedHash);
    return () => activeRequest.current?.abort();
  }, [initialChainId, linkedHash, lookup]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedHash = hash.trim();
    const params = new URLSearchParams({
      chain: chainId,
      hash: normalizedHash,
    });
    window.history.pushState(null, "", `?${params.toString()}`);
    setIsLoading(true);
    setResult(null);
    lookup(chainId, normalizedHash);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <form
        className="grid items-end gap-3 rounded-[14px] border border-[#263956] bg-[#101d30] p-4 md:grid-cols-[150px_1fr_auto]"
        onSubmit={handleSubmit}
      >
        <label className="grid gap-1.5 text-xs font-semibold text-[#91a0b8]">
          <span>Network</span>
          <span className="relative block">
            <select
              className="min-h-11 w-full appearance-none rounded-lg border border-[#263956] bg-[#0a1526] pr-10 pl-3 text-[#e6edf7] outline-none transition focus:border-[#6ee7c8] focus:ring-2 focus:ring-[#6ee7c8]/25"
              value={chainId}
              onChange={(event) => setChainId(event.target.value as ChainId)}
            >
              {chains.map((chain) => (
                <option key={chain.id} value={chain.id}>
                  {chain.name}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="pointer-events-none absolute top-1/2 right-4 size-3.5 -translate-y-1/2 fill-none stroke-current stroke-2"
            >
              <path d="m3 6 5 5 5-5" />
            </svg>
          </span>
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#91a0b8]">
          <span>Transaction hash</span>
          <input
            className="min-h-11 w-full rounded-lg border border-[#263956] bg-[#0a1526] px-3 text-[#e6edf7] outline-none transition focus:border-[#6ee7c8] focus:ring-2 focus:ring-[#6ee7c8]/25"
            value={hash}
            onChange={(event) => setHash(event.target.value)}
            placeholder="0x…"
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <button
          className="min-h-11 cursor-pointer rounded-lg bg-[#6ee7c8] px-[1.15rem] font-extrabold text-[#062016] transition hover:bg-[#8af0d7] disabled:cursor-wait disabled:opacity-70"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Analyzing…" : "Analyze"}
        </button>
      </form>
      {isLoading ? <LookupLoading /> : null}
      {!isLoading && !result ? <LookupEmpty /> : null}
      {result?.kind === "found" ? (
        <TransactionSummary transaction={result.transaction} />
      ) : null}
      {result && result.kind !== "found" ? (
        <LookupFeedback result={result} />
      ) : null}
    </div>
  );
}
