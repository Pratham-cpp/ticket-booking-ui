import type { Event } from "./api";

export const formatStart = (event: Event, options: Intl.DateTimeFormatOptions) =>
  new Date(event.starts_at).toLocaleString("en-IN", options);

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  trailingZeroDisplay: "stripIfInteger",
});

/** The API sends money as whole paise, because decimals can't hold every amount exactly. */
export const formatPrice = (paise: number) => rupees.format(paise / 100);
