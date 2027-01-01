const panelClass = "rounded-[14px] border border-[#263956] bg-[#101d30]";

export function LookupEmpty() {
  return (
    <section
      className={`${panelClass} border-dashed px-4 py-10 text-center`}
      aria-labelledby="empty-title"
    >
      <h2 id="empty-title" className="text-base font-semibold">
        No transaction yet
      </h2>
      <p className="mt-2 text-sm text-[#91a0b8]">
        Choose a network and paste a transaction hash to see its status, token
        transfers and decoded contract call.
      </p>
    </section>
  );
}

export function LookupLoading() {
  return (
    <div role="status" className={`${panelClass} p-[1.35rem]`}>
      <p className="text-sm text-[#91a0b8]">Looking up transaction…</p>
      <div
        aria-hidden="true"
        className="mt-5 grid gap-4 motion-safe:animate-pulse sm:grid-cols-2"
      >
        {["chain", "block", "from", "to", "value", "fee"].map((field) => (
          <div key={field} className="h-9 rounded-lg bg-[#1a2a43]" />
        ))}
      </div>
    </div>
  );
}
