import { expect, test } from "vitest";
import type { Seat } from "./api";
import { formatPrice } from "./format";
import { groupSeats, rowLabel, toRows } from "./seats";

const seat = (label: string, price_paise: number): Seat => ({ id: 0, label, price_paise, status: "AVAILABLE" });

test("groups rows by price and sorts seats by number", () => {
  const sections = groupSeats([seat("A1", 900), seat("A10", 900), seat("A2", 900), seat("B1", 900), seat("AA1", 500)]);
  const labels = sections.map(({ price, rows }) => [price, rows.map((row) => row.seats.map((s) => s.label))]);
  expect(labels).toEqual([
    [900, [["A1", "A2", "A10"], ["B1"]]],
    [500, [["AA1"]]],
  ]);
});

test("names rows from A to Z and then AA", () => {
  expect([0, 25, 26, 49, 51, 52].map(rowLabel)).toEqual(["A", "Z", "AA", "AX", "AZ", "BA"]);
});

test("turns sections into rows with whole paise", () => {
  const front = { rows: "2", seatsPerRow: "3", rupees: "1.1" };
  const back = { rows: "1", seatsPerRow: "8", rupees: "0" };
  expect(toRows([front, back])).toEqual([
    { label: "A", seat_count: 3, price_paise: 110 },
    { label: "B", seat_count: 3, price_paise: 110 },
    { label: "C", seat_count: 8, price_paise: 0 },
  ]);
});

test("shows paise as rupees", () => {
  expect(formatPrice(150000)).toBe("₹1,500");
  expect(formatPrice(49950)).toBe("₹499.50");
  expect(formatPrice(0)).toBe("₹0");
});
