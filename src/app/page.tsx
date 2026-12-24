import { Suspense } from "react";
import { EventList } from "@/components/event-list";

export default function HomePage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Upcoming events</h1>
      {/* The page number is in the URL, which isn't known when this page is built. */}
      <Suspense fallback={<p className="mt-8 text-muted">Loading events…</p>}>
        <EventList />
      </Suspense>
    </>
  );
}
