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

/** The API's limits for a new event. */
export const MAX_ROWS = 50;
export const MAX_SEATS_PER_ROW = 100;

/** Some rows with the same length and price, as typed into the form. */
export type Section = { rows: string; seatsPerRow: string; rupees: string };

/** Names rows like a spreadsheet names columns: A to Z, then AA, AB and so on. */
export function rowLabel(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26 ? letter : rowLabel(Math.floor(index / 26) - 1) + letter;
}

/** Turns sections into the rows that the API expects. The names carry on from one section to the next. */
export function toRows(sections: Section[]) {
  return sections
    .flatMap(({ rows, seatsPerRow, rupees }) =>
      Array.from({ length: Number(rows) }, () => ({
        seat_count: Number(seatsPerRow),
        // Rounded, because 1.1 * 100 is 110.00000000000001 in JavaScript.
        price_paise: Math.round(Number(rupees) * 100),
      })),
    )
    .map((row, index) => ({ label: rowLabel(index), ...row }));
}
