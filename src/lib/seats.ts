import type { Seat } from "./api";

export const MAX_SEATS = 10;

type Row = { label: string; seats: Seat[] };

/** Sorts seats into rows, and puts neighbouring rows with the same price together. */
export function groupSeats(seats: Seat[]): { price: number; rows: Row[] }[] {
  const rows = new Map<string, Seat[]>();
  for (const seat of seats) {
    const label = seat.label.replace(/\d+$/, "");
    rows.set(label, [...(rows.get(label) ?? []), seat]);
  }
  const sections: { price: number; rows: Row[] }[] = [];
  for (const [label, row] of rows) {
    const price = row[0].price_paise;
    if (sections.at(-1)?.price !== price) sections.push({ price, rows: [] });
    // By number, so that A10 comes after A9 and not after A1.
    sections.at(-1)!.rows.push({ label, seats: row.toSorted((a, b) => seatNumber(a) - seatNumber(b)) });
  }
  return sections;
}

export const seatNumber = (seat: { label: string }) => Number(seat.label.match(/\d+$/)?.[0]);
