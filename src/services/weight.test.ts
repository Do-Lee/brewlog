import { expect, test } from "vitest";
import { validWeight, weightRange } from "./weight";

test("optional grams distinguish missing, invalid, fractional and bounded values", () => {
  expect(validWeight("")).toBe(true);
  expect(weightRange("")).toBeNull();
  for (const value of ["0", "-1", " ", "abc", "1e2", "Infinity"]) expect(validWeight(value)).toBe(false);
  expect(validWeight("18.125")).toBe(true);
  expect(weightRange("18.")).toEqual({ min: 16, max: 20 });
  expect(weightRange(".5")).toEqual({ min: 0.1, max: 2.5 });
});
