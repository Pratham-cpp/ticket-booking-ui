"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, type Booking, type Event } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { authApi, useLoginId } from "@/lib/session";
import { useLoad } from "@/lib/use-load";
import { EventBanner } from "./event-page";
import { BUTTON, LoginMessage, Message } from "./message";
import { PageSkeleton } from "./page-skeleton";

const HOLD_SECONDS = 5 * 60;

/** A booking, and when its hold ends by this device's own clock. */
type Loaded = { booking: Booking; endsAt: number };

const received = (booking: Booking): Loaded => ({ booking, endsAt: Date.now() + booking.expires_in * 1000 });

export function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const loginId = useLoginId();

  if (loginId === null) return <PageSkeleton />;
  if (loginId === 0) return <LoginMessage title="Log in to see this booking" text="Only you can see your bookings." />;
  // The key starts again for another booking or another user, so nothing old stays on screen.
  return <BookingDetails key={`${loginId}/${id}`} id={id} />;
}

function BookingDetails({ id }: { id: string }) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const loaded = received(await authApi<Booking>(`/bookings/${encodeURIComponent(id)}`, { signal }));
      return { ...loaded, event: await api<Event>(`/events/${loaded.booking.event_id}`, { signal }) };
    },
    [id],
  );
  const { data, error, slow, retry, refresh } = useLoad(load);

  if (error) {
    return (
      <Message title="We can't show this booking" text={error}>
        <button onClick={retry} className={BUTTON}>
          Try again
        </button>
      </Message>
    );
  }
  if (!data) return <PageSkeleton slow={slow} />;

  const { booking, endsAt, event } = data;
  return (
    <div className="mx-auto max-w-2xl">
      <EventBanner event={event} />
      <div className="mt-4 animate-rise rounded-3xl border border-line bg-surface p-6 sm:p-10">
        {booking.status === "PENDING" && <Payment booking={booking} endsAt={endsAt} onChange={refresh} />}
        {booking.status === "CONFIRMED" && <Confirmed booking={booking} onChange={refresh} />}
        {booking.status === "EXPIRED" && <TimeUp booking={booking} />}
        {booking.status === "CANCELLED" && (
          <Outcome booking={booking} title="This booking is cancelled" text="The seats are free for others again." />
        )}
      </div>
    </div>
  );
}

type Actions = { booking: Booking; onChange: () => Promise<void> };

/** Sends a change, then loads the booking again, because a refusal means that it has changed. */
function useAction(onChange: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await onChange();
    } catch (cause) {
      setError((cause as Error).message);
      if ((cause as ApiError).status === 409) await onChange();
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

const cancelBooking = (id: number) => authApi(`/bookings/${id}/cancel`, { method: "POST" });

function Payment({ booking, endsAt, onChange }: Actions & { endsAt: number }) {
  const [left, setLeft] = useState(booking.expires_in);
  const { busy, error, run } = useAction(onChange);

  useEffect(() => {
    // Works out the time from the clock each time, because browsers slow down timers in hidden tabs.
    const tick = () => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (left === 0 && !busy) return <TimeUp booking={booking} />;

  // A booking can be paid only once, so its id makes a good key: a second try, even after
  // reloading the page, sends the same key and gets the first answer.
  const pay = () =>
    authApi(`/bookings/${booking.id}/confirm`, {
      method: "POST",
      headers: { "Idempotency-Key": `pay-booking-${booking.id}` },
    });

  return (
    <>
      <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <Countdown left={left} />
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Your seats are on hold</h2>
          <p className="mt-1 text-muted">Pay before the time runs out to keep them.</p>
        </div>
      </div>
      <SeatList booking={booking} />
      <Problem text={error} />
      <button
        onClick={() => run(pay)}
        disabled={busy}
        className={`${BUTTON} mt-6 w-full py-3.5 text-base disabled:cursor-wait disabled:opacity-60`}
      >
        {busy ? "One moment…" : `Pay ${formatPrice(booking.total_paise)}`}
      </button>
      <p className="mt-3 text-center text-sm text-muted">This is a demo. No real money is taken.</p>
      <button
        onClick={() => run(() => cancelBooking(booking.id))}
        disabled={busy}
        className="mx-auto mt-4 block cursor-pointer text-sm text-muted underline hover:text-foreground"
      >
        Release these seats
      </button>
    </>
  );
}

function Countdown({ left }: { left: number }) {
  const urgent = left <= 60;
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <div role="timer" aria-label={`${time} left to pay`} className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" aria-hidden className="size-full -rotate-90">
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth="7" className="stroke-line" />
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - Math.min(1, left / HOLD_SECONDS)}
          className={`transition-[stroke-dashoffset,stroke] duration-1000 ease-linear ${urgent ? "stroke-danger" : "stroke-accent"}`}
        />
      </svg>
      <span
        aria-hidden
        className={`absolute inset-0 grid place-items-center font-display text-2xl font-bold tabular-nums ${urgent ? "text-danger" : ""}`}
      >
        {time}
      </span>
    </div>
  );
}

function Confirmed({ booking, onChange }: Actions) {
  const [asking, setAsking] = useState(false);
  const { busy, error, run } = useAction(onChange);

  return (
    <>
      <div className="text-center">
        <span className="mx-auto grid size-16 animate-pop place-items-center rounded-full bg-accent text-on-accent">
          <Check aria-hidden size={32} strokeWidth={3} />
        </span>
        <h2 className="mt-4 font-display text-3xl font-bold tracking-tight">You&apos;re going!</h2>
        <p className="mt-1 text-muted">Booking number {booking.id}</p>
      </div>
      <SeatList booking={booking} />
      <Problem text={error} />
      <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
        {asking ? (
          <>
            <span>Give up these seats?</span>
            <button
              onClick={() => run(() => cancelBooking(booking.id))}
              disabled={busy}
              className="cursor-pointer font-medium text-danger underline"
            >
              {busy ? "Cancelling…" : "Yes, cancel"}
            </button>
            <button onClick={() => setAsking(false)} disabled={busy} className="cursor-pointer font-medium underline">
              Keep them
            </button>
          </>
        ) : (
          <button onClick={() => setAsking(true)} className="cursor-pointer text-muted underline hover:text-foreground">
            Cancel this booking
          </button>
        )}
      </div>
    </>
  );
}

function SeatList({ booking }: { booking: Booking }) {
  return (
    <ul className="ticket-tear mt-8 -mx-6 px-6 pt-6 sm:-mx-10 sm:px-10">
      {booking.seats.map((seat) => (
        <li key={seat.id} className="flex justify-between py-1">
          <span>Seat {seat.label}</span>
          <span className="tabular-nums">{formatPrice(seat.price_paise)}</span>
        </li>
      ))}
      <li className="mt-2 flex justify-between border-t border-line pt-3 font-display text-lg font-bold">
        <span>Total</span>
        <span className="tabular-nums">{formatPrice(booking.total_paise)}</span>
      </li>
    </ul>
  );
}

function TimeUp({ booking }: { booking: Booking }) {
  return (
    <Outcome
      booking={booking}
      title="Time's up"
      text="The hold has ended and nothing was paid. You can pick seats again."
    />
  );
}

function Outcome({ booking, title, text }: { booking: Booking; title: string; text: ReactNode }) {
  return (
    <div className="text-center">
      <h2 className="font-display text-3xl font-bold tracking-tight">{title}</h2>
      <p className="mt-2 text-muted">{text}</p>
      <Link href={`/events/${booking.event_id}`} className={`${BUTTON} mt-6`}>
        Choose seats
      </Link>
    </div>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <p role="alert" className="mt-4 text-center text-danger empty:hidden">
      {text}
    </p>
  );
}
