import { Suspense } from "react";
import { EventList } from "@/components/event-list";
import { EventSkeletons } from "@/components/event-results";

export default function HomePage() {
  // The page number is in the URL, which isn't known when this page is built.
  return (
    <Suspense fallback={<EventSkeletons />}>
      <EventList />
    </Suspense>
  );
}
