"use client";

import { useCallback } from "react";
import { api, type Event, type Page } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { Spotlight } from "./event-card";
import { EventResults, PAGE_SIZE, usePageNumber } from "./event-results";
import { Message } from "./message";

export function EventList() {
  const page = usePageNumber();
  const load = useCallback(
    (signal: AbortSignal) => api<Page<Event>>(`/events?page=${page - 1}&size=${PAGE_SIZE}`, { signal }),
    [page],
  );
  const state = useLoad(load);
  // The first page opens with the event that starts next, when there are others to list below it.
  const items = state.data?.items ?? [];
  const spotlight = page === 1 && items.length > 1 ? items[0] : undefined;

  return (
    <>
      {spotlight && <Spotlight event={spotlight} />}
      <h1 className="mt-8 mb-5 font-display text-2xl font-bold tracking-tight first:mt-0 sm:mt-12 sm:text-3xl">
        Upcoming events
      </h1>
      <EventResults
        state={state}
        page={page}
        events={spotlight && items.slice(1)}
        empty={<Message title="No events yet" text="New events will show up here as soon as they are announced." />}
      />
    </>
  );
}
