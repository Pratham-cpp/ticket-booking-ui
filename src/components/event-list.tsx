"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type Event, type EventIcon, type Page } from "@/lib/api";

const PAGE_SIZE = 12;

const ICONS: Record<EventIcon, string> = {
  MUSIC: "🎵",
  THEATRE: "🎭",
  COMEDY: "😂",
  SPORTS: "🏅",
  MOVIE: "🎬",
  CONFERENCE: "🎤",
  FESTIVAL: "🎉",
  OTHER: "🎟️",
};

type Result = { request: string; data?: Page<Event>; error?: string };

export function EventList() {
  // People count pages from 1, the API counts from 0.
  const page = Math.max(1, Math.floor(Number(useSearchParams().get("page"))) || 1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>();
  const [slowRequest, setSlowRequest] = useState("");
  const request = `${page}/${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => setSlowRequest(request), 4000);
    api<Page<Event>>(`/events?page=${page - 1}&size=${PAGE_SIZE}`, { signal: controller.signal })
      .then((data) => setResult({ request, data }))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setResult({ request, error: error.message });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, request]);

  // A result for another page is out of date, so this page is still loading.
  if (result?.request !== request) {
    return (
      <p role="status" className="mt-8 text-muted">
        {slowRequest === request
          ? "The server is waking up. This can take a minute or two."
          : "Loading events…"}
      </p>
    );
  }
  if (!result.data) {
    return (
      <div role="alert" className="mt-8">
        <p className="text-danger">{result.error}</p>
        <button
          onClick={() => setAttempt(attempt + 1)}
          className="mt-4 cursor-pointer rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium"
        >
          Try again
        </button>
      </div>
    );
  }

  const { items, total_count } = result.data;
  const lastPage = Math.max(1, Math.ceil(total_count / PAGE_SIZE));
  if (items.length === 0) {
    return (
      <p className="mt-8 text-muted">
        {total_count === 0 ? (
          "There are no upcoming events yet."
        ) : (
          <>
            This page is empty.{" "}
            <Link href="/" className="text-accent underline">
              Go to the first page
            </Link>
          </>
        )}
      </p>
    );
  }

  return (
    <>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((event) => (
          <li key={event.id} className="flex flex-col rounded-lg border border-line bg-surface">
            <div className="flex grow gap-3 p-4">
              <span aria-hidden className="text-2xl">
                {ICONS[event.icon_code]}
              </span>
              <div className="min-w-0">
                <h2 className="font-semibold wrap-break-word">{event.name}</h2>
                <p className="text-sm text-muted wrap-break-word">{event.venue}</p>
              </div>
            </div>
            <time dateTime={event.starts_at} className="border-t border-dashed border-line px-4 py-3 text-sm">
              {new Date(event.starts_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
            </time>
          </li>
        ))}
      </ul>
      {lastPage > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between text-sm">
          <PageLink page={page - 1} show={page > 1} label="Previous" />
          <span className="text-muted">
            Page {page} of {lastPage}
          </span>
          <PageLink page={page + 1} show={page < lastPage} label="Next" />
        </nav>
      )}
    </>
  );
}

function PageLink({ page, show, label }: { page: number; show: boolean; label: string }) {
  if (!show) return <span className="w-24" />;
  return (
    <Link href={`/?page=${page}`} className="w-24 rounded-md border border-line bg-surface py-2 text-center font-medium">
      {label}
    </Link>
  );
}
