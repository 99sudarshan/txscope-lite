import { Suspense } from "react";

import { isChainId } from "@/src/config/chains";
import { TransactionLookupForm } from "@/src/features/transaction-lookup/components/transaction-lookup-form";

interface HomeProps {
  readonly searchParams: Promise<{
    readonly chain?: string | string[];
    readonly hash?: string | string[];
  }>;
}

export default function Home({ searchParams }: HomeProps) {
  return (
    <main className="mx-auto w-full max-w-[960px] px-4 py-12 sm:py-20">
      <section className="mb-10 max-w-[680px]" aria-labelledby="page-title">
        <p className="mb-3 text-xs font-bold tracking-[0.14em] text-[#6ee7c8]">
          TXSCOPE
        </p>
        <h1
          id="page-title"
          className="text-4xl leading-[0.98] font-semibold tracking-[-0.055em] sm:text-6xl lg:text-7xl"
        >
          Inspect a transaction. Understand its state.
        </h1>
        <p className="mt-5 text-[1.08rem] leading-relaxed text-[#91a0b8]">
          Paste an Ethereum or Base transaction hash to see what it did.
        </p>
      </section>
      <Suspense fallback={<div className="min-h-28" />}>
        <InitialLookup searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function InitialLookup({ searchParams }: HomeProps) {
  const params = await searchParams;
  const chain = typeof params.chain === "string" ? params.chain : undefined;
  const hash = typeof params.hash === "string" ? params.hash : undefined;

  const isUnsupported = chain !== undefined && !isChainId(chain);

  return (
    <TransactionLookupForm
      initialChainId={chain && isChainId(chain) ? chain : "ethereum"}
      initialHash={hash}
      initialResult={
        isUnsupported
          ? { kind: "unsupported_chain", chainId: chain }
          : undefined
      }
    />
  );
}
