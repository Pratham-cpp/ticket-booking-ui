"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { authApi, getRole, useLoginId, type Role } from "@/lib/session";
import type { Event, Page } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { EventResults, EventSkeletons, PAGE_SIZE, usePageNumber } from "./event-results";
import { BUTTON, LoginMessage, Message } from "./message";

const LISTS = {
  hosted: {
    tab: "Hosting",
    title: "Events you're hosting",
    empty: "You're not hosting anything yet",
    hint: "Events you create will show up here until they start.",
  },
  booked: {
    tab: "Going to",
    title: "Events you're going to",
    empty: "No plans yet",
    hint: "Book seats for an event and it will show up here.",
  },
};

/** The events someone has booked. Admins are the organizers, so they also get the events they host. */
export function MyEvents() {
  const loginId = useLoginId();

  if (loginId === null) return <EventSkeletons />;
  if (loginId === 0) {
    return <LoginMessage title="Your events live here" text="Log in to see the events you've booked or are hosting." />;
  }
  // The key starts this part again after a new login, so nobody sees the last person's events.
  return <Mine key={loginId} />;
}

function Mine() {
  const page = usePageNumber();
  const wantsBooked = useSearchParams().get("list") === "booked";
  const [role, setRole] = useState<Role>();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const role = await getRole();
      setRole(role);
      const list = role === "ADMIN" && !wantsBooked ? "hosted" : "booked";
      return authApi<Page<Event>>(`/events/${list}?page=${page - 1}&size=${PAGE_SIZE}`, { signal });
    },
    [page, wantsBooked],
  );
  const state = useLoad(load);
  const current = role === "ADMIN" && !wantsBooked ? "hosted" : "booked";
  const text = LISTS[current];

  return (
    <>
      <div className="mb-5 flex min-h-10 items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {role ? text.title : "My events"}
        </h1>
        {role === "ADMIN" && (
          <Link href="/my-events/new" className={`${BUTTON} shrink-0`}>
            Create event
          </Link>
        )}
      </div>
      {role === "ADMIN" && (
        <nav aria-label="Your events" className="mb-6 flex gap-2 text-sm font-medium">
          {(["hosted", "booked"] as const).map((list) => (
            <Link
              key={list}
              href={list === "hosted" ? "/my-events" : "/my-events?list=booked"}
              aria-current={list === current ? "page" : undefined}
              className={`rounded-full border px-4 py-2 transition-colors ${
                list === current
                  ? "border-foreground bg-foreground text-background"
                  : "border-line bg-surface text-muted hover:text-foreground"
              }`}
            >
              {LISTS[list].tab}
            </Link>
          ))}
        </nav>
      )}
      <EventResults
        state={state}
        page={page}
        empty={
          <Message title={text.empty} text={text.hint}>
            {current === "booked" && (
              <Link href="/" className={BUTTON}>
                Explore events
              </Link>
            )}
          </Message>
        }
      />
    </>
  );
}
