"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { authApi, getRole, useLoginId, type Role } from "@/lib/session";
import type { Event, Page } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { EventResults, EventSkeletons, PAGE_SIZE, usePageNumber } from "./event-results";
import { BUTTON, LoginMessage, Message } from "./message";

const TEXT = {
  ADMIN: {
    title: "Events you're hosting",
    empty: "You're not hosting anything yet",
    hint: "Events you create will show up here until they start.",
  },
  USER: {
    title: "Events you're going to",
    empty: "No plans yet",
    hint: "Book seats for an event and it will show up here.",
  },
};

/** For admins, the events they host. For everyone else, the events they have booked. */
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
  const [role, setRole] = useState<Role>();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const role = await getRole();
      setRole(role);
      const list = role === "ADMIN" ? "hosted" : "booked";
      return authApi<Page<Event>>(`/events/${list}?page=${page - 1}&size=${PAGE_SIZE}`, { signal });
    },
    [page],
  );
  const state = useLoad(load);
  const text = TEXT[role ?? "USER"];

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
      <EventResults
        state={state}
        page={page}
        empty={
          <Message title={text.empty} text={text.hint}>
            {role === "USER" && (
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
