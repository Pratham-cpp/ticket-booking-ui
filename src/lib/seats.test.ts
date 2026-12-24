import { expect, test } from "vitest";
import type { Seat } from "./api";
import { formatPrice } from "./format";
import { groupSeats } from "./seats";

const seat = (label: string, price_paise: number): Seat => ({ id: 0, label, price_paise, status: "AVAILABLE" });

test("groups rows by price and sorts seats by number", () => {
  const sections = groupSeats([seat("A1", 900), seat("A10", 900), seat("A2", 900), seat("B1", 900), seat("AA1", 500)]);
  const labels = sections.map(({ price, rows }) => [price, rows.map((row) => row.seats.map((s) => s.label))]);
  expect(labels).toEqual([
    [900, [["A1", "A2", "A10"], ["B1"]]],
    [500, [["AA1"]]],
  ]);
});

test("shows paise as rupees", () => {
  expect(formatPrice(150000)).toBe("₹1,500");
  expect(formatPrice(49950)).toBe("₹499.50");
  expect(formatPrice(0)).toBe("₹0");
});
