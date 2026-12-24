import type { Metadata } from "next";
import { CreateEvent } from "@/components/create-event";

export const metadata: Metadata = { title: "Create an event" };

export default function Page() {
  return <CreateEvent />;
}
