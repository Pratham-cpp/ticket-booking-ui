import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingPage } from "@/components/booking-page";
import { PageSkeleton } from "@/components/page-skeleton";

export const metadata: Metadata = { title: "Your booking" };

export default function Page() {
  // The id is in the URL, which isn't known when this page is built.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BookingPage />
    </Suspense>
  );
}
