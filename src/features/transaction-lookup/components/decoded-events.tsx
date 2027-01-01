import type { TransactionEvent } from "@/src/domain/transaction";

import { ArgumentValue } from "./argument-value";

export function DecodedEvents({
  events,
}: {
  readonly events: readonly TransactionEvent[];
}) {
  if (events.length === 0) return null;
  return (
    <section
      className="mt-6 border-t border-[#263956] pt-5"
      aria-labelledby="events-title"
    >
      <h3 id="events-title" className="mb-3 text-base font-semibold">
        Decoded events
      </h3>
      <ul className="grid list-none gap-3 p-0">
        {events.map((event, index) => (
          <li
            className="rounded-lg border border-[#263956] bg-[#0a1526] p-3"
            key={`${event.emitter}-${event.signature ?? event.name}-${index}`}
          >
            <p className="font-medium wrap-anywhere">{event.name}</p>
            <p className="mt-1 font-mono text-xs wrap-anywhere text-[#91a0b8]">
              {event.signature ?? "Verified event"}
            </p>
            {event.arguments.length ? (
              <dl className="mt-3 grid gap-2">
                {event.arguments.map((argument, argumentIndex) => (
                  <div key={`${argument.name ?? "argument"}-${argumentIndex}`}>
                    <dt className="text-xs text-[#91a0b8]">
                      {argument.name ?? `Argument ${argumentIndex + 1}`}
                    </dt>
                    <ArgumentValue
                      argument={argument}
                      signature={event.signature}
                    />
                  </div>
                ))}
              </dl>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
