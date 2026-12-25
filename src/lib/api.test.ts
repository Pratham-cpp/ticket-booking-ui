import { expect, test } from "vitest";
import { describeProblem } from "./api";

test("names every wrong field in plain words", () => {
  const errors = [
    { field: "email", message: "must be a well-formed email address" },
    { field: "rows[0].seat_count", message: "must be greater than or equal to 1" },
  ];
  expect(describeProblem({ detail: "Some of the input is not valid.", errors })).toBe(
    "Email must be a well-formed email address. Seat count must be greater than or equal to 1.",
  );
});

test("uses the API's own words when no field is wrong", () => {
  expect(describeProblem({ detail: "A seat is no longer available" })).toBe("A seat is no longer available");
});

test("still says something when the answer was not from the API", () => {
  expect(describeProblem(undefined)).toBe("Something went wrong. Please try again.");
});
