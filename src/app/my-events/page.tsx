import type { Metadata } from "next";
import { Suspense } from "react";
import { EventSkeletons } from "@/components/event-results";
import { MyEvents } from "@/components/my-events";

export const metadata: Metadata = { title: "My events" };

export default function MyEventsPage() {
  return (
    <Suspense fallback={<EventSkeletons />}>
      <MyEvents />
    </Suspense>
  );
}
