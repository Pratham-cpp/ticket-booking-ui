"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { api, ApiError, type Booking, type Event, type Seat } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { groupSeats, MAX_SEATS, seatNumber } from "@/lib/seats";
import { authApi, useLoggedIn } from "@/lib/session";
import { useAutoRefresh, useLoad } from "@/lib/use-load";
import { useOpenAuth } from "./auth-dialog";
import { BUTTON, Message } from "./message";

export function SeatMap({ event }: { event: Event }) {
  const router = useRouter();
  const loggedIn = useLoggedIn();
  const openAuth = useOpenAuth();
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const load = useCallback((signal: AbortSignal) => api<Seat[]>(`/events/${event.id}/seats`, { signal }), [event.id]);
  const { data: seats, error, retry, refresh } = useLoad(load);

  // Other people are booking too, so keep the map fresh while someone is looking at it.
  useAutoRefresh(refresh);

  if (error) {
    return (
      <div className="mt-8">
        <Message title="The seats didn't load" text={error}>
          <button onClick={retry} className={BUTTON}>
            Try again
          </button>
        </Message>
      </div>
    );
  }
  if (!seats) return <div aria-hidden className="mt-8 h-72 animate-shimmer rounded-3xl bg-line" />;

  // A picked seat that someone else has taken since then drops out here.
  const chosen = seats.filter((seat) => picked.includes(seat.id) && seat.status === "AVAILABLE");
  const total = chosen.reduce((sum, seat) => sum + seat.price_paise, 0);

  function toggle(seat: Seat) {
    setNotice("");
    if (chosen.includes(seat)) return setPicked(chosen.filter((other) => other !== seat).map(({ id }) => id));
    if (chosen.length === MAX_SEATS) return setNotice(`You can book up to ${MAX_SEATS} seats at a time.`);
    setPicked([...chosen, seat].map(({ id }) => id));
  }

  async function hold() {
    // The popup opens over this page, so the picked seats are still here afterwards.
    if (!loggedIn) return openAuth("login");
    setBusy(true);
    setNotice("");
    try {
      const body = { event_id: event.id, seat_ids: chosen.map((seat) => seat.id) };
      const booking = await authApi<Booking>("/bookings", { method: "POST", body });
      setPicked([]);
      router.push(`/bookings/${booking.id}`);
    } catch (cause) {
      const status = (cause as ApiError).status;
      if (status === 401) openAuth("login");
      else setNotice((cause as Error).message);
      // Most likely someone else was faster, so show which seats are gone.
      if (status === 409) await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="mt-8 animate-rise">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="font-display text-2xl font-bold tracking-tight">Choose your seats</h2>
          <ul className="flex gap-4 text-sm text-muted">
            <Legend className="border border-muted bg-surface" label="Free" />
            <Legend className="bg-accent" label="Yours" />
            <Legend className="bg-line" label="Taken" />
          </ul>
        </div>

        <div className="mt-5 overflow-x-auto rounded-3xl border border-line bg-surface py-8">
          <div className="mx-auto w-max min-w-full px-4 sm:px-8">
            <div className="mx-auto mb-8 w-64 text-center text-xs text-muted sm:w-96">
              <div aria-hidden className="mb-2 h-3 rounded-t-[100%] border-t-4 border-accent/60" />
              {event.icon_code === "MOVIE" ? "Screen" : event.icon_code === "SPORTS" ? "Field" : "Stage"}
            </div>
            {groupSeats(seats).map(({ price, rows }) => (
              <div key={rows[0].label} className="mb-6 last:mb-0">
                <h3 className="mb-3 text-center text-sm font-medium">{formatPrice(price)}</h3>
                {rows.map((row) => (
                  <div
                    key={row.label}
                    role="group"
                    aria-label={`Row ${row.label}`}
                    className="mb-1.5 flex justify-center"
                  >
                    <span aria-hidden className="w-8 self-center text-xs text-muted">
                      {row.label}
                    </span>
                    <div className="flex gap-1.5">
                      {row.seats.map((seat) => {
                        const isChosen = chosen.includes(seat);
                        const isFree = seat.status === "AVAILABLE";
                        return (
                          <button
                            key={seat.id}
                            onClick={() => toggle(seat)}
                            disabled={!isFree || busy}
                            aria-pressed={isChosen}
                            aria-label={`Seat ${seat.label}, ${isFree ? formatPrice(seat.price_paise) : "taken"}`}
                            className={`size-8 rounded-t-lg rounded-b-sm text-xs transition duration-200 sm:size-9 ${
                              isChosen
                                ? "scale-105 cursor-pointer bg-accent font-semibold text-on-accent"
                                : isFree
                                  ? "cursor-pointer border border-muted hover:border-accent hover:text-accent active:scale-90"
                                  : "bg-line text-transparent"
                            }`}
                          >
                            {seatNumber(seat)}
                          </button>
                        );
                      })}
                    </div>
                    <span aria-hidden className="w-8" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <p role="alert" className="mt-4 text-center text-danger empty:hidden">
          {notice}
        </p>
      </section>

      {/* Outside the section, because an animated parent would stop the bar from sticking to the screen. */}
      {chosen.length > 0 && (
        <>
          {/* Leaves room to scroll the last row out from under the bar. */}
          <div aria-hidden className="h-24" />
          <div className="fixed inset-x-4 bottom-20 z-20 mx-auto flex max-w-2xl animate-rise items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-3 pl-5 shadow-2xl sm:bottom-6">
            <p className="min-w-0">
              <strong className="block font-display text-xl">{formatPrice(total)}</strong>
              <span className="block truncate text-sm text-muted">{chosen.map((seat) => seat.label).join(", ")}</span>
            </p>
            <button
              onClick={hold}
              disabled={busy}
              className={`${BUTTON} shrink-0 disabled:cursor-wait disabled:opacity-60`}
            >
              {busy ? "Holding…" : `Hold ${chosen.length} seat${chosen.length > 1 ? "s" : ""}`}
            </button>
          </div>
        </>
      )}
    </>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden className={`size-4 rounded-t-md rounded-b-xs ${className}`} />
      {label}
    </li>
  );
}
