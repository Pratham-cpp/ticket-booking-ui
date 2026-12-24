import type { Metadata } from "next";
import { Suspense } from "react";
import { EventPage } from "@/components/event-page";
import { PageSkeleton } from "@/components/page-skeleton";

export const metadata: Metadata = { title: "Choose seats" };

export default function Page() {
  // The id is in the URL, which isn't known when this page is built.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventPage />
    </Suspense>
  );
}
