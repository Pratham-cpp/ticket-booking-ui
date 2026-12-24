"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { api, type Booking, type Event, type Page } from "@/lib/api";
import { EVENT_STYLE, posterBackground } from "@/lib/event-style";
import { formatStart } from "@/lib/format";
import { authApi, useLoginId } from "@/lib/session";
import { useAutoRefresh, useLoad } from "@/lib/use-load";
import { BUTTON, Message } from "./message";
import { PageSkeleton } from "./page-skeleton";
import { SeatMap } from "./seat-map";

export function EventPage() {
  const { id } = useParams<{ id: string }>();
  const loginId = useLoginId();
  const load = useCallback((signal: AbortSignal) => api<Event>(`/events/${encodeURIComponent(id)}`, { signal }), [id]);
  const { data: event, error, slow, retry } = useLoad(load);

  if (error) {
    return (
      <Message title="We can't show this event" text={error}>
        <button onClick={retry} className={BUTTON}>
          Try again
        </button>
      </Message>
    );
  }
  if (!event) return <PageSkeleton slow={slow} />;

  return (
    <>
      <EventBanner event={event} />
      {!!loginId && <OwnBookings key={loginId} eventId={event.id} />}
      <SeatMap event={event} />
    </>
  );
}

export function EventBanner({ event }: { event: Event }) {
  return (
    <section
      className="relative flex animate-rise items-center justify-between gap-4 overflow-hidden rounded-3xl p-6 text-white sm:px-10 sm:py-8"
      style={{ background: posterBackground(event.icon_code) }}
    >
      {/* Darkens the side with the text, so white stays readable on every poster colour. */}
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-black/55 via-black/30 to-transparent" />
      <div className="relative min-w-0">
        <h1 className="font-display text-3xl leading-[1.05] font-bold tracking-tight wrap-break-word sm:text-5xl">
          {event.name}
        </h1>
        <p className="mt-3 text-sm sm:text-base">
          {formatStart(event, {
            weekday: "long",
            day: "numeric",
            month: "long",
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
        <p className="text-sm text-white/85 sm:text-base">{event.venue}</p>
      </div>
      <Image
        src={EVENT_STYLE[event.icon_code].image}
        alt=""
        width={256}
        height={256}
        loading="eager"
        className="relative w-20 shrink-0 drop-shadow-2xl sm:w-36"
      />
    </section>
  );
}

/** The way back to a booking for this event, most of all to one that still has to be paid. */
function OwnBookings({ eventId }: { eventId: number }) {
  const load = useCallback(
    (signal: AbortSignal) => authApi<Page<Booking>>(`/bookings?event_id=${eventId}&size=50`, { signal }),
    [eventId],
  );
  const { data, refresh } = useLoad(load);
  useAutoRefresh(refresh);
  const active = data?.items.filter(({ status }) => status === "PENDING" || status === "CONFIRMED") ?? [];
  if (active.length === 0) return null;

  return (
    <section className="mt-6 animate-rise">
      <h2 className="sr-only">Your bookings for this event</h2>
      <ul className="space-y-2">
        {active.map((booking) => (
          <li key={booking.id}>
            <Link
              href={`/bookings/${booking.id}`}
              className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 text-sm transition-colors hover:border-foreground"
            >
              <span>
                {booking.status === "PENDING" ? "You're holding " : "You've booked "}
                <strong>{booking.seats.map((seat) => seat.label).join(", ")}</strong>
              </span>
              <span className="shrink-0 font-medium text-accent">
                {booking.status === "PENDING" ? "Pay now" : "View ticket"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
