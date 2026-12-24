import { Clock, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Event } from "@/lib/api";
import { EVENT_STYLE, posterBackground } from "@/lib/event-style";
import { formatStart as format } from "@/lib/format";

/** Shaped like a ticket: the poster above the tear line, the details below it. */
export function EventCard({ event, index }: { event: Event; index: number }) {
  return (
    <li className="animate-rise" style={{ animationDelay: `${index * 40}ms` }}>
      <Link
        href={`/events/${event.id}`}
        className="group block h-full overflow-hidden rounded-2xl border border-line bg-surface transition-transform duration-300 ease-out hover:-translate-y-1"
      >
        <TicketFace event={event} eager={index < 4} />
      </Link>
    </li>
  );
}

export function TicketFace({ event, eager }: { event: Event; eager: boolean }) {
  return (
    <>
      <div
        className="relative flex aspect-square items-center justify-center"
        style={{ background: posterBackground(event.icon_code) }}
      >
        <time
          dateTime={event.starts_at}
          className="absolute top-3 left-3 rounded-xl bg-white/95 px-2.5 py-1.5 text-center leading-none text-[#1b1418]"
        >
          <span className="block font-display text-lg font-bold">{format(event, { day: "numeric" })}</span>
          <span className="mt-0.5 block text-xs">{format(event, { month: "short" })}</span>
        </time>
        <Image
          src={EVENT_STYLE[event.icon_code].image}
          alt=""
          width={256}
          height={256}
          // The first row is on screen straight away. The rest load as the user scrolls.
          loading={eager ? "eager" : "lazy"}
          className="mt-6 w-1/2 drop-shadow-xl transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:rotate-6"
        />
      </div>
      <div className="ticket-tear p-3 sm:p-4">
        <h3 className="font-display font-semibold leading-snug wrap-break-word sm:text-lg">{event.name}</h3>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted sm:text-sm">
          <MapPin aria-hidden size={14} className="mt-0.5 shrink-0" />
          <span className="min-w-0 wrap-break-word">{event.venue}</span>
        </p>
        <p className="mt-1 flex items-start gap-1.5 text-xs text-muted sm:text-sm">
          <Clock aria-hidden size={14} className="mt-0.5 shrink-0" />
          {format(event, { weekday: "short", hour: "numeric", minute: "2-digit" })}
        </p>
      </div>
    </>
  );
}

/** The large banner for the event that starts next. */
export function Spotlight({ event }: { event: Event }) {
  return (
    <section
      aria-label="Next event"
      className="relative flex animate-rise items-center justify-between gap-2 overflow-hidden rounded-3xl p-6 text-white sm:p-12"
      style={{ background: posterBackground(event.icon_code) }}
    >
      {/* Darkens the side with the text, so white stays readable on every poster colour. */}
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-black/55 via-black/30 to-transparent" />
      <div className="relative min-w-0">
        <p className="text-sm font-medium text-white/90">Next up</p>
        <h2 className="mt-2 max-w-xl font-display text-3xl leading-[1.05] font-bold tracking-tight wrap-break-word sm:text-6xl">
          {event.name}
        </h2>
        <p className="mt-4 text-sm sm:text-lg">
          {format(event, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}
        </p>
        <p className="text-sm text-white/85 sm:text-lg">{event.venue}</p>
        <Link
          href={`/events/${event.id}`}
          className="mt-6 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#1b1418] transition-transform active:scale-95"
        >
          Choose seats
        </Link>
      </div>
      <Image
        src={EVENT_STYLE[event.icon_code].image}
        alt=""
        width={256}
        height={256}
        preload
        className="relative w-24 shrink-0 animate-float drop-shadow-2xl sm:w-56"
      />
    </section>
  );
}
