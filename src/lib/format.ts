import type { Event } from "./api";

/** Gives a dash for an event that has no start time yet, which is one still being created. */
export const formatStart = (event: Event, options: Intl.DateTimeFormatOptions) =>
  event.starts_at ? new Date(event.starts_at).toLocaleString("en-IN", options) : "–";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  trailingZeroDisplay: "stripIfInteger",
});

/** The API sends money as whole paise, because decimals can't hold every amount exactly. */
export const formatPrice = (paise: number) => rupees.format(paise / 100);
