"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import type { Event, Page } from "@/lib/api";
import type { useLoad } from "@/lib/use-load";
import { EventCard } from "./event-card";
import { BUTTON, Message } from "./message";

export const PAGE_SIZE = 12;

const GRID = "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4";

/** The page number in the URL. People count from 1. */
export function usePageNumber(): number {
  return Math.max(1, Math.floor(Number(useSearchParams().get("page"))) || 1);
}

/** Shows one page of events, or why there is none: still loading, failed, or empty. */
export function EventResults({
  state,
  page,
  events,
  empty,
}: {
  state: ReturnType<typeof useLoad<Page<Event>>>;
  page: number;
  events?: Event[];
  empty: ReactNode;
}) {
  const path = usePathname();
  const params = useSearchParams();
  // Keeps the rest of the URL, such as which list is open.
  const pageUrl = (page: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    return `${path}?${next}`;
  };

  if (state.error) {
    return (
      <Message title="That didn't load" text={state.error}>
        <button onClick={state.retry} className={BUTTON}>
          Try again
        </button>
      </Message>
    );
  }
  if (!state.data) {
    return (
      <>
        <p role="status" className={state.slow ? "mb-6 animate-rise text-muted" : "sr-only"}>
          {state.slow ? "The server is waking up. This can take a minute or two." : "Loading events"}
        </p>
        <EventSkeletons />
      </>
    );
  }
  if (state.data.total_count === 0) return empty;

  const lastPage = Math.ceil(state.data.total_count / PAGE_SIZE);
  if (state.data.items.length === 0) {
    return (
      <Message title="Nothing on this page" text="There are fewer events than that.">
        <Link href={pageUrl(1)} className={BUTTON}>
          Go to the first page
        </Link>
      </Message>
    );
  }
  return (
    <>
      <ul className={GRID}>
        {(events ?? state.data.items).map((event, index) => (
          <EventCard key={event.id} event={event} index={index} />
        ))}
      </ul>
      {lastPage > 1 && (
        <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-4 text-sm">
          <PageLink href={pageUrl(page - 1)} show={page > 1} label="Previous" />
          <span className="text-muted">
            {page} of {lastPage}
          </span>
          <PageLink href={pageUrl(page + 1)} show={page < lastPage} label="Next" />
        </nav>
      )}
    </>
  );
}

/** Grey shapes where the cards will be, so the page doesn't jump when they arrive. */
export function EventSkeletons() {
  return (
    <div aria-hidden className={GRID}>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="animate-shimmer overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="aspect-square bg-line" />
          <div className="space-y-2 p-4">
            <div className="h-5 w-3/4 rounded bg-line" />
            <div className="h-4 w-1/2 rounded bg-line" />
            <div className="h-4 w-2/5 rounded bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

function PageLink({ href, show, label }: { href: string; show: boolean; label: string }) {
  if (!show) return <span className="w-24" />;
  return (
    <Link
      href={href}
      className="w-24 rounded-full border border-line bg-surface py-2 text-center font-medium transition-colors hover:border-foreground"
    >
      {label}
    </Link>
  );
}
